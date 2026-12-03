/* Logika aksi massal (menulis banyak baris sekaligus) yang dipakai Dokumen, Sea trial, dan Uji tangki.
   Bagian ini murni (tanpa React dan tanpa Supabase): fungsi simpan diberikan oleh pemanggil, jadi perilaku
   saat ada yang gagal di tengah jalan bisa dites.

   Aturan fungsi simpan: mengembalikan null bila berhasil, atau pesan galat (boleh kosong) bila gagal. */

import type { SeaItem, SeaResolved, SeaRow } from './newbuildingSeaTrial';
import type { TankTestRow } from './newbuildingTankTests';

export type SaveResult = string | null;

/** Pesan dari galat yang dilempar (jaringan putus, dsb.), supaya satu kegagalan tidak membatalkan seluruh aksi. */
const messageOf = (e: unknown): string => (e instanceof Error && e.message ? e.message : 'gagal disimpan');

/** Membagi daftar menjadi gelombang berukuran paling banyak `size`. Ukuran di bawah 1 dianggap 1. */
export function chunk<T>(list: readonly T[], size: number): T[][] {
  const n = Math.max(1, Math.floor(size) || 1);
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

export type WaveResult<T> = { ok: T[]; failed: { item: T; message: string }[] };

/**
 * Simpan bergelombang: satu gelombang (paling banyak `size` butir) berjalan bersamaan, gelombang berikutnya menunggu.
 * Butir yang gagal tidak menghentikan yang lain: semua gelombang tetap dijalankan, hasilnya dipilah jadi berhasil dan gagal
 * (urutan sesuai daftar awal). Fungsi simpan yang melempar galat dihitung gagal.
 */
export async function saveInWaves<T>(items: readonly T[], size: number, save: (item: T) => Promise<SaveResult>): Promise<WaveResult<T>> {
  const out: WaveResult<T> = { ok: [], failed: [] };
  for (const wave of chunk(items, size)) {
    const res = await Promise.all(
      wave.map(async (item): Promise<SaveResult> => {
        try {
          return await save(item);
        } catch (e) {
          return messageOf(e);
        }
      }),
    );
    res.forEach((m, i) => (m === null ? out.ok.push(wave[i]) : out.failed.push({ item: wave[i], message: m })));
  }
  return out;
}

export type SequenceResult<T> = {
  /** Banyak butir yang berhasil disimpan sebelum berhenti. */
  done: number;
  total: number;
  /** Butir yang gagal; null bila semuanya berhasil. Butir sesudahnya tidak disentuh. */
  stoppedAt: T | null;
  message: string;
};

/** Simpan satu per satu dan BERHENTI di kegagalan pertama: butir sesudahnya tidak disimpan. Galat yang dilempar dihitung gagal. */
export async function saveUntilFailure<T>(items: readonly T[], save: (item: T) => Promise<SaveResult>): Promise<SequenceResult<T>> {
  let done = 0;
  for (const item of items) {
    let m: SaveResult;
    try {
      m = await save(item);
    } catch (e) {
      m = messageOf(e);
    }
    if (m !== null) return { done, total: items.length, stoppedAt: item, message: m };
    done += 1;
  }
  return { done, total: items.length, stoppedAt: null, message: '' };
}

/** Pesan bila aksi berhenti di tengah jalan, mis. "Berhenti setelah 3 dari 8 kompartemen. <pesan>". */
export const stoppedText = (done: number, total: number, unit: string, message: string): string => `Berhenti setelah ${done} dari ${total} ${unit}.${message.trim() === '' ? '' : ` ${message.trim()}`}`;

const MAX_FAILED_NAMES = 3;

/** Pesan bila sebagian butir gagal disimpan: tiga nama pertama, sisanya "dst.". */
export function failedText(names: readonly string[], total: number, unit = 'dokumen'): string {
  const shown = names.slice(0, MAX_FAILED_NAMES).join(', ');
  return `${names.length} dari ${total} ${unit} gagal disimpan (${shown}${names.length > MAX_FAILED_NAMES ? ', dst.' : ''}). Tampilan dimuat ulang; ulangi untuk yang gagal.`;
}

/** Rincian tambahan dalam kurung, mis. "2 dilewati, 1 sudah sama". Hitungan nol tidak ditulis; kosong bila semuanya nol. */
export const extraText = (parts: readonly [number, string][]): string =>
  parts
    .filter(([n]) => n > 0)
    .map(([n, label]) => `${n} ${label}`)
    .join(', ');

/** "<ringkasan> (<rincian>)." atau "<ringkasan>." bila tidak ada rincian. */
export const summaryText = (base: string, extra: string): string => `${base}${extra ? ` (${extra})` : ''}.`;

/* ---------- Sea trial: tandai N/A satu grup ---------- */

/** Item grup yang BELUM diisi (status Belum). Item yang sudah Selesai atau N/A tidak disentuh. */
export const seaNaTargets = (items: readonly SeaResolved[], groupKey: string): SeaResolved[] => items.filter((r) => r.item.group === groupKey && r.status === 'belum');

/** Alasan dari ketikan: dipangkas; kosong = null (aksi dibatalkan, alasan wajib). */
export const normalizeReason = (raw: string): string | null => {
  const t = raw.trim();
  return t === '' ? null : t;
};

/** Catatan baru: alasan ditambahkan di belakang catatan yang sudah ada (dipisah "; "), bukan menimpanya. */
export const mergeNote = (prev: string | null | undefined, reason: string): string => (prev && prev.trim() !== '' ? `${prev}; ${reason}` : reason);

/** Baris yang akan ditulis: N/A dengan alasan; angka ukur lama dipertahankan, tanggal selesai dikosongkan. */
export function seaNaRow(item: Pick<SeaItem, 'key'>, prev: SeaRow | undefined, reason: string): SeaRow {
  return { item_key: item.key, status: 'tidak_ada', done_date: null, value: prev?.value ?? null, note: mergeNote(prev?.note, reason) };
}

/** Berapa dari target yang wajib (Class atau prosedur), untuk kalimat konfirmasi. */
export const countMandatory = (targets: readonly SeaResolved[], isMandatory: (it: SeaItem) => boolean): number => targets.filter((r) => isMandatory(r.item)).length;

/* ---------- Uji tangki: structural test "Tidak perlu" ---------- */

/** Perubahan satu kompartemen yang ditandai structural test Tidak perlu: rincian hasil uji ikut dikosongkan. */
export const STRUCT_NONE_PATCH: Partial<Omit<TankTestRow, 'id'>> = { struct_status: 'tidak_perlu', struct_date: null, struct_head: null, struct_leak: false, struct_deform: false };

/** Kompartemen yang structural test-nya masih Belum (yang akan ditandai). */
export const structPendingOf = <T extends { struct_status: TankTestRow['struct_status'] }>(rows: readonly T[]): T[] => rows.filter((r) => r.struct_status === 'belum');
