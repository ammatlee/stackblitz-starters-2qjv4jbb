import { describe, expect, it } from 'vitest';
import { CHECK_TABLE, KIND_SLOT, canonicalJson, checkKey, loadRemote, parseChecklist, parseKind, saveRemote } from '../lib/checklistStore';
import type { KeyedClient } from '../lib/rowLock';

type Row = { project_id: string; item_key: string; data: unknown; version: number; updated_at?: string };

/** Klien tiruan: satu tabel di memori, kolom version naik saat UPDATE (seperti trigger nb_bump_version). */
function fakeClient(o: { error?: string } = {}) {
  const rows: Row[] = [];
  const match = (f: [string, unknown][]) => rows.filter((r) => f.every(([c, v]) => (r as unknown as Record<string, unknown>)[c] === v));
  const err = o.error ? { message: o.error } : null;
  const client = {
    from: (table: string) => {
      if (table !== CHECK_TABLE) throw new Error('tabel salah: ' + table);
      return {
        select: (_cols: string) => {
          const f: [string, unknown][] = [];
          const q = {
            eq: (c: string, v: unknown) => (f.push([c, v]), q),
            maybeSingle: () => Promise.resolve({ data: err ? null : (match(f)[0] ?? null), error: err }),
            then: (a: (v: { data: unknown; error: typeof err }) => unknown) => Promise.resolve({ data: err ? null : match(f), error: err }).then(a),
          };
          return q as never;
        },
        insert: (v: Record<string, unknown>) => ({
          select: () => {
            if (match([['project_id', v.project_id], ['item_key', v.item_key]]).length) return Promise.resolve({ data: null, error: { message: 'duplicate key value violates unique constraint' } });
            rows.push({ ...(v as unknown as Row), version: 1 });
            return Promise.resolve({ data: [{ version: 1 }], error: null });
          },
        }),
        update: (v: Record<string, unknown>) => {
          const f: [string, unknown][] = [];
          const w = {
            eq: (c: string, x: unknown) => (f.push([c, x]), w),
            select: () => {
              const hit = match(f);
              hit.forEach((r) => Object.assign(r, v, { version: r.version + 1 }));
              return Promise.resolve({ data: hit.map((r) => ({ version: r.version })), error: null });
            },
          };
          return w as never;
        },
        upsert: () => Promise.resolve({ data: null, error: null }),
      };
    },
  } as unknown as KeyedClient;
  return { client, rows };
}

const store = { projectId: 'p1', itemKey: '43' };
const payload = { gid: 'CMn-400', ctx: { t: '40' }, vals: { C: '0,2' } };

describe('kunci dan penguraian', () => {
  it('kunci baris: item, komponen (atau self), slot', () => {
    expect(checkKey('43', 'C-M18E', 'C-H03E')).toBe('43::C-M18E::C-H03E');
    expect(checkKey('11|HHP / VHHP', undefined, 'C-H04E')).toBe('11|HHP / VHHP::self::C-H04E');
    expect(checkKey('43', 'C-M18E', KIND_SLOT)).toBe('43::C-M18E::kind');
  });
  it('parseChecklist membuang nilai kosong dan data bentuk lain', () => {
    expect(parseChecklist({ gid: 'g', ctx: { a: 'b', n: 1 }, vals: { C: '0,2', Si: '' } })).toEqual({ gid: 'g', ctx: { a: 'b' }, vals: { C: '0,2' } });
    expect(parseChecklist(null)).toBeNull();
    expect(parseChecklist({ gid: 5 })).toBeNull();
    expect(parseChecklist('x')).toBeNull();
  });
  it('parseKind', () => {
    expect(parseKind({ kind: 'cast' })).toBe('cast');
    expect(parseKind({ kind: '' })).toBeNull();
    expect(parseKind({ kind: 3 })).toBeNull();
    expect(parseKind(undefined)).toBeNull();
  });
  it('canonicalJson tidak peka urutan kunci (jsonb Postgres mengurutkan ulang)', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: [1, { z: 1, y: 2 }] } })).toBe(canonicalJson({ a: { c: [1, { y: 2, z: 1 }], d: 2 }, b: 1 }));
    expect(canonicalJson({ a: 1 })).not.toBe(canonicalJson({ a: 2 }));
  });
});

describe('baca dan simpan satu baris', () => {
  it('belum ada baris: ok dengan data null dan version null', async () => {
    const { client } = fakeClient();
    expect(await loadRemote(client, store, 'C-M18E', 'C-H03E')).toEqual({ status: 'ok', data: null, version: null });
  });
  it('tabel belum dibuat atau tidak bisa dibaca: unavailable', async () => {
    const { client } = fakeClient({ error: 'relation "public.nb_material_checks" does not exist' });
    const r = await loadRemote(client, store, undefined, 'C-H03E');
    expect(r.status).toBe('unavailable');
  });
  it('simpan pertama (insert), lalu ubah (update) dengan version naik, dan terbaca kembali', async () => {
    const { client, rows } = fakeClient();
    const a = await saveRemote(client, store, 'C-M18E', 'C-H03E', null, payload);
    expect(a).toEqual({ status: 'ok', version: 1 });
    const b = await saveRemote(client, store, 'C-M18E', 'C-H03E', 1, { ...payload, vals: { C: '0,3' } });
    expect(b).toEqual({ status: 'ok', version: 2 });
    expect(rows).toHaveLength(1);
    expect(rows[0].item_key).toBe('43::C-M18E::C-H03E');
    const r = await loadRemote(client, store, 'C-M18E', 'C-H03E');
    expect(r.status).toBe('ok');
    expect((r as { version: number }).version).toBe(2);
    expect((r as { data: typeof payload }).data.vals).toEqual({ C: '0,3' });
  });
  it('slot dan komponen berbeda = baris berbeda', async () => {
    const { client, rows } = fakeClient();
    await saveRemote(client, store, 'C-M18E', 'C-H03E', null, payload);
    await saveRemote(client, store, undefined, 'C-H03E', null, payload);
    await saveRemote(client, store, 'C-M18E', KIND_SLOT, null, { kind: 'cast' });
    expect(rows.map((r) => r.item_key).sort()).toEqual(['43::C-M18E::C-H03E', '43::C-M18E::kind', '43::self::C-H03E']);
  });
  it('dua perangkat: simpan dengan version usang = bentrok, tidak menimpa', async () => {
    const { client, rows } = fakeClient();
    await saveRemote(client, store, undefined, 'C-H03E', null, payload); // perangkat A membuat baris (v1)
    const bSave = await saveRemote(client, store, undefined, 'C-H03E', 1, { ...payload, vals: { C: '0,1' } }); // B menyimpan (v2)
    expect(bSave.status).toBe('ok');
    const aStale = await saveRemote(client, store, undefined, 'C-H03E', 1, { ...payload, vals: { C: '0,9' } }); // A masih memegang v1
    expect(aStale.status).toBe('conflict');
    expect((rows[0].data as typeof payload).vals).toEqual({ C: '0,1' });
  });
  it('insert ganda (baris sudah dibuat perangkat lain) = bentrok', async () => {
    const { client } = fakeClient();
    await saveRemote(client, store, undefined, 'C-H03E', null, payload);
    expect((await saveRemote(client, store, undefined, 'C-H03E', null, payload)).status).toBe('conflict');
  });
});
