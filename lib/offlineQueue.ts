/**
 * Antrean perubahan offline (mesin murni, tanpa React/IndexedDB; penyimpanan dan klien disuntikkan supaya mudah diuji).
 *
 * Aturan keselamatan (bila data tidak boleh ganda atau saling menimpa):
 *  - TAMBAH memakai id buatan klien: bila sinkronisasi terulang (jaringan putus di tengah), server menolak id kembar
 *    (kode 23505) dan itu dianggap SUDAH berhasil, jadi tidak pernah dobel.
 *  - UBAH membawa version saat baris dibuka (baseVersion). Bila server sudah berversi lain, perubahan TIDAK menimpa:
 *    ia ditandai "konflik" dan tetap di antrean untuk diputuskan pengguna (ulangi atau buang).
 *  - HAPUS pada baris yang belum pernah terkirim hanya membatalkan tambahannya.
 *  - Perubahan pada baris yang sama dilebur supaya urutan tetap benar: ubah-setelah-tambah masuk ke baris tambahan,
 *    ubah-setelah-ubah digabung (version dasar tetap yang pertama).
 *  - Gangguan jaringan menghentikan sinkronisasi dan SEMUA isi tetap aman di antrean; kesalahan lain dari server
 *    ("gagal") hanya menahan baris itu beserta perubahan lanjutannya, yang lain jalan terus.
 */
import { updateWithVersion } from './optimisticLock';
import type { LockClient } from './optimisticLock';

type Row = Record<string, unknown>;
type Err = { message: string; code?: string } | null;
type Res = PromiseLike<{ data?: unknown; error: Err }>;

export type QueueOp =
  | { kind: 'insert'; table: string; row: Row & { id: string } }
  | { kind: 'update'; table: string; id: string; baseVersion: number | null; values: Row }
  | { kind: 'delete'; table: string; id: string };

export type QueueStatus = 'menunggu' | 'konflik' | 'gagal';
export type QueueItem = { qid: string; at: number; status: QueueStatus; message?: string; op: QueueOp };

export type QueueStorage = { load: () => Promise<QueueItem[]>; save: (items: QueueItem[]) => Promise<void> };
/** Bagian klien Supabase yang dipakai: tambah, hapus, dan (lewat optimisticLock) ubah. */
export type QueueClient = {
  from: (table: string) => {
    insert: (row: Row) => Res;
    delete: () => { eq: (col: string, val: unknown) => Res };
    update: (values: Row) => unknown;
    select: (cols: string) => unknown;
  };
};

// kunci baris: tabel + id
const keyOf = (op: QueueOp) => `${op.table}|${op.kind === 'insert' ? op.row.id : op.id}`;

/** Kesalahan jaringan (bukan penolakan server): sinkronisasi dihentikan dan dicoba lagi nanti. */
export function isNetworkError(e: unknown): boolean {
  const m = e instanceof Error ? e.message : typeof e === 'string' ? e : (e as { message?: string } | null)?.message ?? '';
  return /failed to fetch|networkerror|network request failed|load failed|timeout|timed out|offline|econn|enotfound/i.test(m);
}

/** Memasukkan perubahan ke antrean, meleburnya dengan perubahan yang belum terkirim untuk baris yang sama. */
export async function enqueue(storage: QueueStorage, op: QueueOp, now: () => number = Date.now, newId: () => string = () => Math.random().toString(36).slice(2)): Promise<QueueItem[]> {
  const items = await storage.load();
  const k = keyOf(op);
  const at = items.findIndex((x) => keyOf(x.op) === k && x.status === 'menunggu');

  if (op.kind === 'update' && at >= 0) {
    const prev = items[at].op;
    if (prev.kind === 'insert') prev.row = { ...prev.row, ...op.values };
    else if (prev.kind === 'update') prev.values = { ...prev.values, ...op.values };
    else return items; // baris sudah akan dihapus: perubahan diabaikan
    items[at].at = now();
  } else if (op.kind === 'delete' && at >= 0 && items[at].op.kind === 'insert') {
    // tambahan yang belum pernah terkirim lalu dihapus = tidak ada yang perlu dikirim (hapus juga perubahan lanjutannya)
    return commit(storage, items.filter((x) => keyOf(x.op) !== k));
  } else if (op.kind === 'delete') {
    // hapus menggantikan perubahan yang belum terkirim untuk baris itu
    return commit(storage, [...items.filter((x) => !(keyOf(x.op) === k && x.status === 'menunggu')), { qid: newId(), at: now(), status: 'menunggu', op }]);
  } else {
    items.push({ qid: newId(), at: now(), status: 'menunggu', op });
  }
  return commit(storage, items);
}

async function commit(storage: QueueStorage, items: QueueItem[]): Promise<QueueItem[]> {
  await storage.save(items);
  return items;
}

export type FlushResult = { done: number; konflik: number; gagal: number; remaining: number; offline: boolean };

/** Mengirim antrean berurutan. Berhenti bila jaringan putus; item yang selesai dibuang dari antrean. */
export async function flushQueue(storage: QueueStorage, client: QueueClient): Promise<FlushResult> {
  let items = await storage.load();
  const res: FlushResult = { done: 0, konflik: 0, gagal: 0, remaining: 0, offline: false };
  const blocked = new Set<string>(); // baris yang tertahan (konflik/gagal): perubahan lanjutannya ikut tertahan
  const versions = new Map<string, number>(); // version terbaru yang diketahui setelah ubah berhasil
  const finished = new Set<string>();

  for (const it of items) {
    if (it.status !== 'menunggu') {
      blocked.add(keyOf(it.op));
      continue;
    }
    const k = keyOf(it.op);
    if (blocked.has(k)) continue;
    try {
      const op = it.op;
      if (op.kind === 'insert') {
        const r = await client.from(op.table).insert(op.row);
        if (r.error && r.error.code !== '23505') throw new Error(r.error.message);
      } else if (op.kind === 'delete') {
        const r = await client.from(op.table).delete().eq('id', op.id);
        if (r.error) throw new Error(r.error.message);
      } else {
        const base = versions.get(k) ?? op.baseVersion;
        if (base === null || base === undefined) {
          const r = await (client.from(op.table).update(op.values) as { eq: (c: string, v: unknown) => Res }).eq('id', op.id);
          if (r.error) throw new Error(r.error.message);
        } else {
          const r = await updateWithVersion(client as unknown as LockClient, op.table, op.id, base, op.values);
          if (r.status === 'conflict') {
            it.status = 'konflik';
            it.message = r.message;
            blocked.add(k);
            res.konflik += 1;
            continue;
          }
          if (r.status !== 'ok') throw new Error(r.message);
          versions.set(k, r.version);
        }
      }
      finished.add(it.qid);
      res.done += 1;
    } catch (e) {
      if (isNetworkError(e)) {
        res.offline = true;
        break;
      }
      it.status = 'gagal';
      it.message = e instanceof Error ? e.message : 'Gagal menyimpan.';
      blocked.add(k);
      res.gagal += 1;
    }
  }
  items = items.filter((x) => !finished.has(x.qid));
  await storage.save(items);
  res.remaining = items.length;
  return res;
}

/** Mencoba lagi item yang tertahan (konflik/gagal): statusnya dikembalikan ke menunggu. Untuk konflik, baseVersion dikosongkan hanya bila pengguna memilih menimpa. */
export async function retryItem(storage: QueueStorage, qid: string, opts: { overwrite?: boolean } = {}): Promise<QueueItem[]> {
  const items = await storage.load();
  const it = items.find((x) => x.qid === qid);
  if (it) {
    it.status = 'menunggu';
    delete it.message;
    if (opts.overwrite && it.op.kind === 'update') it.op.baseVersion = null;
  }
  return commit(storage, items);
}

/** Membuang item dari antrean (pengguna memilih tidak mengirimnya). */
export async function discardItem(storage: QueueStorage, qid: string): Promise<QueueItem[]> {
  return commit(storage, (await storage.load()).filter((x) => x.qid !== qid));
}

export const pendingCount = (items: QueueItem[]) => items.length;
