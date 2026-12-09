import { beforeEach, describe, expect, it } from 'vitest';
import { discardItem, enqueue, flushQueue, isNetworkError, retryItem } from '../lib/offlineQueue';
import type { QueueClient, QueueItem, QueueStorage } from '../lib/offlineQueue';

// penyimpanan dan server tiruan di memori
let saved: QueueItem[] = [];
const storage: QueueStorage = { load: async () => JSON.parse(JSON.stringify(saved)), save: async (x) => void (saved = JSON.parse(JSON.stringify(x))) };

type Srv = { rows: Record<string, Record<string, unknown>[]>; offline: boolean; log: string[]; rejectIds: Set<string> };
let srv: Srv;
const client = (): QueueClient => {
  const table = (t: string) => ({
    insert: async (row: Record<string, unknown>) => {
      srv.log.push(`insert ${String(row.id)}`);
      if (srv.offline) return { error: { message: 'TypeError: Failed to fetch' } };
      if (srv.rejectIds.has(String(row.id))) return { error: { message: 'violates RLS' } };
      if ((srv.rows[t] ??= []).some((r) => r.id === row.id)) return { error: { message: 'duplicate key', code: '23505' } };
      srv.rows[t].push({ version: 1, ...row });
      return { error: null };
    },
    delete: () => ({
      eq: async (_c: string, id: unknown) => {
        srv.log.push(`delete ${String(id)}`);
        if (srv.offline) return { error: { message: 'Failed to fetch' } };
        srv.rows[t] = (srv.rows[t] ?? []).filter((r) => r.id !== id);
        return { error: null };
      },
    }),
    update: (values: Record<string, unknown>) => {
      const apply = (id: unknown, ver: unknown) => {
        srv.log.push(`update ${String(id)} v${String(ver)}`);
        if (srv.offline) return { data: null, error: { message: 'Failed to fetch' } };
        const r = (srv.rows[t] ?? []).find((x) => x.id === id && (ver === undefined || x.version === ver));
        if (!r) return { data: [], error: null };
        Object.assign(r, values, { version: Number(r.version) + 1 });
        return { data: [{ id, version: r.version }], error: null };
      };
      return {
        eq: (_c: string, id: unknown) => {
          const thenable = { then: (f: (x: unknown) => unknown) => Promise.resolve(apply(id, undefined)).then(f), eq: (_c2: string, ver: unknown) => ({ select: async () => apply(id, ver) }) };
          return thenable;
        },
      };
    },
    select: () => ({ eq: (_c: string, id: unknown) => ({ maybeSingle: async () => ({ data: (srv.rows[t] ?? []).find((r) => r.id === id) ?? null, error: null }) }) }),
  });
  return { from: table } as unknown as QueueClient;
};

let n = 0;
const q = (op: Parameters<typeof enqueue>[1]) => enqueue(storage, op, () => 1000, () => 'q' + ++n);

beforeEach(() => {
  saved = [];
  n = 0;
  srv = { rows: {}, offline: false, log: [], rejectIds: new Set() };
});

describe('enqueue — peleburan', () => {
  it('ubah setelah tambah masuk ke baris tambahan (satu kiriman saja)', async () => {
    await q({ kind: 'insert', table: 'nb_findings', row: { id: 'f1', description: 'lama' } });
    const items = await q({ kind: 'update', table: 'nb_findings', id: 'f1', baseVersion: null, values: { description: 'baru', status: 'closed' } });
    expect(items).toHaveLength(1);
    expect(items[0].op).toMatchObject({ kind: 'insert', row: { id: 'f1', description: 'baru', status: 'closed' } });
  });
  it('ubah setelah ubah digabung dan version dasar tetap yang pertama', async () => {
    await q({ kind: 'update', table: 't', id: 'a', baseVersion: 3, values: { x: 1 } });
    const items = await q({ kind: 'update', table: 't', id: 'a', baseVersion: 4, values: { y: 2 } });
    expect(items).toHaveLength(1);
    expect(items[0].op).toMatchObject({ baseVersion: 3, values: { x: 1, y: 2 } });
  });
  it('hapus tambahan yang belum terkirim = tidak ada yang dikirim', async () => {
    await q({ kind: 'insert', table: 't', row: { id: 'a' } });
    expect(await q({ kind: 'delete', table: 't', id: 'a' })).toEqual([]);
  });
  it('hapus menggantikan ubah yang menunggu', async () => {
    await q({ kind: 'update', table: 't', id: 'a', baseVersion: 1, values: { x: 1 } });
    const items = await q({ kind: 'delete', table: 't', id: 'a' });
    expect(items.map((i) => i.op.kind)).toEqual(['delete']);
  });
  it('baris berbeda tidak dileburkan', async () => {
    await q({ kind: 'update', table: 't', id: 'a', baseVersion: 1, values: { x: 1 } });
    expect(await q({ kind: 'update', table: 't', id: 'b', baseVersion: 1, values: { x: 1 } })).toHaveLength(2);
  });
});

describe('flushQueue', () => {
  it('mengirim berurutan lalu mengosongkan antrean', async () => {
    await q({ kind: 'insert', table: 'nb_findings', row: { id: 'f1', description: 'a' } });
    await q({ kind: 'insert', table: 'nb_findings', row: { id: 'f2', description: 'b' } });
    const r = await flushQueue(storage, client());
    expect(r).toEqual({ done: 2, konflik: 0, gagal: 0, remaining: 0, offline: false });
    expect(srv.rows.nb_findings.map((x) => x.id)).toEqual(['f1', 'f2']);
    expect(saved).toEqual([]);
  });

  it('tanpa sinyal: semua tetap di antrean dan berhenti di item pertama', async () => {
    srv.offline = true;
    await q({ kind: 'insert', table: 't', row: { id: 'a' } });
    await q({ kind: 'insert', table: 't', row: { id: 'b' } });
    const r = await flushQueue(storage, client());
    expect(r).toMatchObject({ done: 0, remaining: 2, offline: true });
    expect(srv.log).toEqual(['insert a']); // tidak mencoba yang kedua
    expect(saved).toHaveLength(2);
  });

  it('putus di tengah lalu diulang: id kembar dianggap sudah berhasil, tidak dobel', async () => {
    await q({ kind: 'insert', table: 't', row: { id: 'a' } });
    srv.rows.t = [{ id: 'a', version: 1 }]; // ternyata sudah masuk sebelum sambungan putus
    const r = await flushQueue(storage, client());
    expect(r).toMatchObject({ done: 1, gagal: 0, remaining: 0 });
    expect(srv.rows.t).toHaveLength(1);
  });

  it('ubah dengan version cocok berhasil; ubah lanjutan memakai version baru', async () => {
    srv.rows.t = [{ id: 'a', version: 5, x: 0 }];
    await q({ kind: 'update', table: 't', id: 'a', baseVersion: 5, values: { x: 1 } });
    await flushQueue(storage, client());
    expect(srv.rows.t[0]).toMatchObject({ x: 1, version: 6 });
  });

  it('konflik: tidak menimpa, ditandai dan tetap di antrean; perubahan lanjutan baris itu tertahan', async () => {
    srv.rows.t = [{ id: 'a', version: 9, x: 'orang lain' }];
    await q({ kind: 'update', table: 't', id: 'a', baseVersion: 5, values: { x: 'saya' } });
    await q({ kind: 'insert', table: 't', row: { id: 'b' } });
    const r = await flushQueue(storage, client());
    expect(r).toMatchObject({ done: 1, konflik: 1, remaining: 1 });
    expect(srv.rows.t.find((x) => x.id === 'a')?.x).toBe('orang lain');
    expect(saved[0]).toMatchObject({ status: 'konflik' });
    // perubahan baru untuk baris yang sama tidak dikirim selama konflik belum diputuskan
    await q({ kind: 'update', table: 't', id: 'a', baseVersion: 9, values: { y: 1 } });
    srv.log.length = 0;
    await flushQueue(storage, client());
    expect(srv.log).toEqual([]);
  });

  it('retry biasa mengulang dengan version lama (tetap konflik); menimpa hanya bila dipilih', async () => {
    srv.rows.t = [{ id: 'a', version: 9, x: 'orang lain' }];
    await q({ kind: 'update', table: 't', id: 'a', baseVersion: 5, values: { x: 'saya' } });
    await flushQueue(storage, client());
    await retryItem(storage, saved[0].qid);
    expect((await flushQueue(storage, client())).konflik).toBe(1);
    await retryItem(storage, saved[0].qid, { overwrite: true });
    const r = await flushQueue(storage, client());
    expect(r).toMatchObject({ done: 1, remaining: 0 });
    expect(srv.rows.t[0].x).toBe('saya');
  });

  it('ditolak server (bukan jaringan): ditandai gagal, yang lain tetap terkirim', async () => {
    srv.rejectIds.add('a');
    await q({ kind: 'insert', table: 't', row: { id: 'a' } });
    await q({ kind: 'insert', table: 't', row: { id: 'b' } });
    const r = await flushQueue(storage, client());
    expect(r).toMatchObject({ done: 1, gagal: 1, remaining: 1, offline: false });
    expect(saved[0]).toMatchObject({ status: 'gagal', message: 'violates RLS' });
    expect(srv.rows.t.map((x) => x.id)).toEqual(['b']);
  });

  it('hapus dikirim; buang item mengeluarkannya dari antrean', async () => {
    srv.rows.t = [{ id: 'a', version: 1 }];
    await q({ kind: 'delete', table: 't', id: 'a' });
    await flushQueue(storage, client());
    expect(srv.rows.t).toEqual([]);
    await q({ kind: 'insert', table: 't', row: { id: 'z' } });
    expect(await discardItem(storage, saved[0].qid)).toEqual([]);
  });
});

describe('isNetworkError', () => {
  it('mengenali gangguan jaringan, bukan penolakan server', () => {
    expect(isNetworkError(new Error('TypeError: Failed to fetch'))).toBe(true);
    expect(isNetworkError({ message: 'Load failed' })).toBe(true);
    expect(isNetworkError('NetworkError when attempting to fetch resource')).toBe(true);
    expect(isNetworkError(new Error('new row violates row-level security policy'))).toBe(false);
    expect(isNetworkError(null)).toBe(false);
  });
});
