// Hasil checklist material yang disimpan per proyek di Supabase (tabel nb_material_checks, SQL: nb_material_checks.sql).
// Satu baris per (proyek, item, komponen, prosedur) lewat kunci (project_id, item_key), jadi memakai penguncian edit
// bersamaan yang sama dengan tabel status lain (lib/rowLock.ts). Isi baris berupa JSON kecil: grade, isian konteks, hasil.
// Tabel ini opsional: bila belum dibuat, loadRemote mengembalikan "unavailable" dan checklist memakai simpanan di perangkat saja.
import { saveKeyedRow } from './rowLock';
import type { KeyedClient, KeyedResult } from './rowLock';

export const CHECK_TABLE = 'nb_material_checks';

/** Konteks proyek: dari tracker material (halaman Rumus tidak punya proyek, jadi tidak ada simpanan server). */
export type CheckStore = { projectId: string; /** Kunci item material, mis. "43" atau "11|HHP / VHHP". */ itemKey: string };

export type RemoteChecklist = { gid: string; ctx: Record<string, string>; vals: Record<string, string> };

/** Slot khusus untuk pilihan material komponen (bukan nama prosedur). */
export const KIND_SLOT = 'kind';

/** Kunci baris: item, komponen yang memakai (self bila prosedur berdiri sendiri), dan slot (id prosedur atau KIND_SLOT). */
export const checkKey = (itemKey: string, scope: string | undefined, slot: string): string => `${itemKey}::${scope ?? 'self'}::${slot}`;

const strings = (o: unknown): Record<string, string> => {
  const out: Record<string, string> = {};
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o as Record<string, unknown>)) if (typeof v === 'string') out[k] = v;
  return out;
};

/** Isi baris untuk checklist grade; data rusak atau bentuk lain menghasilkan null. Nilai kosong dibuang. */
export function parseChecklist(raw: unknown): RemoteChecklist | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as { gid?: unknown; ctx?: unknown; vals?: unknown };
  if (typeof d.gid !== 'string') return null;
  const vals = Object.fromEntries(Object.entries(strings(d.vals)).filter(([, v]) => v !== ''));
  return { gid: d.gid, ctx: strings(d.ctx), vals };
}

export function parseKind(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const k = (raw as { kind?: unknown }).kind;
  return typeof k === 'string' && k !== '' ? k : null;
}

export type RemoteLoad =
  | { status: 'ok'; /** null = belum ada baris. */ data: unknown | null; /** null = baris belum ada; dipakai sebagai version di saveKeyedRow. */ version: number | null }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string };

/** Membaca satu baris. Tabel belum dibuat atau tidak bisa dibaca = "unavailable" (bukan galat bagi pengguna). */
export async function loadRemote(client: KeyedClient, store: CheckStore, scope: string | undefined, slot: string): Promise<RemoteLoad> {
  const res = await client
    .from(CHECK_TABLE)
    .select('data,version')
    .eq('project_id', store.projectId)
    .eq('item_key', checkKey(store.itemKey, scope, slot))
    .maybeSingle();
  if (res.error) {
    const message = res.error.message;
    // tabel belum dibuat = fitur tidak dipakai; galat lain (mis. jaringan) harus terlihat oleh pengguna
    return { status: /does not exist|schema cache/i.test(message) ? 'unavailable' : 'error', message };
  }
  const row = res.data as { data?: unknown; version?: unknown } | null;
  if (!row) return { status: 'ok', data: null, version: null };
  const v = Number(row.version);
  return { status: 'ok', data: row.data ?? null, version: Number.isFinite(v) ? v : 1 };
}

/** Menyimpan satu baris dengan cek edit bersamaan. version: hasil loadRemote (null = baris belum ada). */
export function saveRemote(client: KeyedClient, store: CheckStore, scope: string | undefined, slot: string, version: number | null, data: unknown): Promise<KeyedResult> {
  return saveKeyedRow(client, CHECK_TABLE, store.projectId, checkKey(store.itemKey, scope, slot), version, { data, updated_at: new Date().toISOString() });
}

/** JSON dengan urutan kunci tetap. Postgres (jsonb) mengurutkan ulang kunci, jadi perbandingan "sudah sama dengan server" harus tidak peka urutan. */
export function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}
