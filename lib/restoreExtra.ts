import { supabase } from './supabase';
import { fetchAllRows } from './fetchAll';
import type { Backup } from './restore';

/**
 * Memulihkan tabel tambahan dari file cadangan: Bulletin, komentar Bulletin, pengaturan laporan (report_na), dan jenis kapal sendiri.
 * Aturan keselamatan sama dengan lib/restore.ts dan lib/restoreNb.ts:
 *  - hanya MENAMBAH baris yang belum ada; baris di server tidak pernah ditimpa, jadi memulihkan dua kali tidak membuat dobel;
 *  - hanya baris milik akun yang sedang masuk (Bulletin/pengaturan: kolom owner, komentar: kolom author) yang dipulihkan;
 *  - komentar butuh Bulletin induknya (ada di server atau berhasil dipulihkan); yang tidak punya induk dilewati (orphan);
 *  - baris dimasukkan apa adanya (status, visibilitas, dan lain-lain tidak diubah): aturan akses (RLS) server yang memutuskan;
 *  - tabel yang tidak bisa dibaca (mis. SQL komentar belum dijalankan) dilewati dan dicatat, tidak membatalkan yang lain.
 * Lampiran dan gambar di Storage tidak ikut cadangan: hanya data dan tautannya yang kembali.
 * Riwayat perubahan (audit_log), profiles, dan admins sengaja tidak dipulihkan dari aplikasi.
 */
type Row = Record<string, unknown>;

export const EXTRA_TABLES = ['bulletins', 'bulletin_comments', 'report_na', 'vessel_types_custom'] as const;
export type ExtraTable = (typeof EXTRA_TABLES)[number];

export const EXTRA_LABEL: Record<ExtraTable, string> = {
  bulletins: 'entri Bulletin',
  bulletin_comments: 'komentar Bulletin',
  report_na: 'pengaturan laporan',
  vessel_types_custom: 'jenis kapal sendiri',
};

/** Kolom yang menandai pemilik baris. */
const OWNER_COL: Record<ExtraTable, string> = { bulletins: 'owner', bulletin_comments: 'author', report_na: 'owner', vessel_types_custom: 'owner' };

/** Kolom pengenal baris (urutan baca juga memakainya). Tabel tanpa id memakai kunci gabungan. */
const KEY_COLS: Record<ExtraTable, string[]> = {
  bulletins: ['id'],
  bulletin_comments: ['id'],
  report_na: ['owner', 'vessel_type', 'col', 'item'],
  vessel_types_custom: ['owner', 'name'],
};

/** Induk yang harus ada. */
const REFS: Record<ExtraTable, { col: string; parent: ExtraTable }[]> = {
  bulletins: [],
  bulletin_comments: [{ col: 'bulletin_id', parent: 'bulletins' }],
  report_na: [],
  vessel_types_custom: [],
};

export const extraKey = (t: ExtraTable, r: Row): string => KEY_COLS[t].map((c) => String(r[c])).join('|');

const perTable = <T>(make: () => T): Record<ExtraTable, T> => Object.fromEntries(EXTRA_TABLES.map((t) => [t, make()])) as Record<ExtraTable, T>;
const zero = () => perTable(() => 0);

export type ExtraPlan = {
  toAdd: Record<ExtraTable, Row[]>;
  /** sudah ada di server (dilewati) */
  exists: Record<ExtraTable, number>;
  /** milik akun lain (dilewati) */
  notMine: Record<ExtraTable, number>;
  /** kunci baris yang sudah ada di server, dipakai runRestoreExtra untuk memeriksa induk */
  have: Record<ExtraTable, Set<string>>;
  /** tabel yang tidak bisa diperiksa di server (dilewati seluruhnya) */
  unreadable: { table: ExtraTable; message: string }[];
};

async function existingKeys(t: ExtraTable): Promise<Set<string>> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const sb = supabase;
  const cols = KEY_COLS[t];
  const r = await fetchAllRows((from, to) => {
    let q = sb.from(t).select(cols.join(',')) as unknown as { order: (c: string) => unknown; range: (a: number, b: number) => PromiseLike<{ data: unknown; error: { message: string } | null }> };
    for (const c of cols) q = q.order(c) as typeof q;
    return q.range(from, to);
  });
  if (r.error) throw new Error(r.error.message);
  return new Set((r.data as unknown as Row[]).map((x) => extraKey(t, x)));
}

/** Menghitung apa yang akan ditambahkan, TANPA mengubah apa pun di server. */
export async function planRestoreExtra(b: Backup, ownerId: string): Promise<ExtraPlan> {
  const plan: ExtraPlan = { toAdd: perTable<Row[]>(() => []), exists: zero(), notMine: zero(), have: perTable<Set<string>>(() => new Set()), unreadable: [] };
  for (const t of EXTRA_TABLES) {
    const rows = b.tables[t] ?? [];
    if (rows.length === 0) continue;
    let have: Set<string>;
    try {
      have = await existingKeys(t);
    } catch (e) {
      plan.unreadable.push({ table: t, message: e instanceof Error ? e.message : 'tidak bisa dibaca' });
      continue;
    }
    plan.have[t] = have;
    const seen = new Set<string>();
    for (const row of rows) {
      if (row[OWNER_COL[t]] !== ownerId) {
        plan.notMine[t] += 1;
        continue;
      }
      const k = extraKey(t, row);
      if (have.has(k) || seen.has(k)) {
        plan.exists[t] += 1;
        continue;
      }
      seen.add(k);
      plan.toAdd[t].push(row);
    }
  }
  return plan;
}

export type ExtraResult = {
  added: Record<ExtraTable, number>;
  failed: { table: ExtraTable; count: number; message: string }[];
  /** dilewati karena induknya (Bulletin) tidak ada */
  orphan: Record<ExtraTable, number>;
};

const CHUNK = 100;

async function insertRows(t: ExtraTable, rows: Row[]): Promise<{ okKeys: string[]; failed: number; message: string }> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const sb = supabase;
  const okKeys: string[] = [];
  let failed = 0;
  let message = '';
  for (let i = 0; i < rows.length; i += CHUNK) {
    const part = rows.slice(i, i + CHUNK);
    const all = await sb.from(t).insert(part);
    if (!all.error) {
      part.forEach((r) => okKeys.push(extraKey(t, r)));
      continue;
    }
    for (const r of part) {
      const one = await sb.from(t).insert(r);
      if (one.error) {
        failed += 1;
        if (!message) message = one.error.message;
      } else okKeys.push(extraKey(t, r));
    }
  }
  return { okKeys, failed, message };
}

/** Menjalankan pemulihan sesuai rencana dari planRestoreExtra. */
export async function runRestoreExtra(plan: ExtraPlan): Promise<ExtraResult> {
  const result: ExtraResult = { added: zero(), failed: [], orphan: zero() };
  const ok: Record<ExtraTable, Set<string>> = { ...perTable<Set<string>>(() => new Set()), bulletins: new Set(plan.have.bulletins) };
  // Bulletin yang tidak ada di cadangan tetapi dirujuk komentar: ambil dari server bila belum diketahui
  if (plan.toAdd.bulletin_comments.length > 0 && ok.bulletins.size === 0 && plan.toAdd.bulletins.length === 0) {
    try {
      ok.bulletins = await existingKeys('bulletins');
    } catch {
      /* tidak terbaca: semua komentar akan dianggap tanpa induk */
    }
  }
  for (const t of EXTRA_TABLES) {
    const usable: Row[] = [];
    for (const r of plan.toAdd[t]) {
      const lost = REFS[t].some((ref) => r[ref.col] == null || !ok[ref.parent].has(String(r[ref.col])));
      if (lost) result.orphan[t] += 1;
      else usable.push(r);
    }
    const x = await insertRows(t, usable);
    result.added[t] = x.okKeys.length;
    x.okKeys.forEach((k) => ok[t].add(k));
    if (x.failed) result.failed.push({ table: t, count: x.failed, message: x.message });
  }
  return result;
}
