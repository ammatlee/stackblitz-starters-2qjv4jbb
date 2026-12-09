import { describe, it, expect, beforeEach, vi } from 'vitest';

// Database tiruan di memori (pola sama dengan restoreNb.test.ts): select(...).order(...).range(...) dan insert(...).
const h = vi.hoisted(() => {
  const db: Record<string, Record<string, unknown>[]> = {};
  const failIds = new Set<string>();
  const missing = new Set<string>(); // tabel yang "belum dibuat"
  const supabase = {
    from: (table: string) => ({
      select: () => {
        const q = {
          order: () => q,
          range: (f: number, t: number) =>
            missing.has(table)
              ? Promise.resolve({ data: null, error: { message: `relation "${table}" does not exist` } })
              : Promise.resolve({ data: (db[table] ?? []).slice(f, t + 1).map((r) => ({ ...r })), error: null }),
        };
        return q;
      },
      insert: (x: Record<string, unknown> | Record<string, unknown>[]) => {
        const arr = Array.isArray(x) ? x : [x];
        if (arr.some((r) => failIds.has(String(r.id)))) return Promise.resolve({ error: { message: 'ditolak: ' + arr.map((r) => r.id).join(',') } });
        db[table] = [...(db[table] ?? []), ...arr];
        return Promise.resolve({ error: null });
      },
    }),
  };
  return { db, failIds, missing, supabase };
});
vi.mock('../lib/supabase', () => ({ supabase: h.supabase }));

import { parseBackup } from '../lib/restore';
import { EXTRA_LABEL, EXTRA_TABLES, extraKey, planRestoreExtra, runRestoreExtra } from '../lib/restoreExtra';

const ME = 'u1';
const backup = () =>
  parseBackup(
    JSON.stringify({
      app: 'rdk-class',
      format: 2,
      tables: {
        bulletins: [
          { id: 'b1', owner: ME, title: 'A', status: 'approved' },
          { id: 'b2', owner: 'u2', title: 'milik lain' },
          { id: 'b9', owner: ME, title: 'sudah ada' },
        ],
        bulletin_comments: [
          { id: 'c1', bulletin_id: 'b1', author: ME, body: 'ok' }, // induk ikut dipulihkan
          { id: 'c2', bulletin_id: 'bX', author: ME, body: 'induk hilang' }, // induk tidak ada di mana pun
          { id: 'c3', bulletin_id: 'b9', author: ME, body: 'induk sudah di server' },
          { id: 'c4', bulletin_id: 'b1', author: 'u2', body: 'penulis lain' },
        ],
        report_na: [
          { owner: ME, vessel_type: 'Tug', col: 'ps', item: 'x1' },
          { owner: ME, vessel_type: 'Tug', col: 'ps', item: 'x2' }, // sudah ada di server
          { owner: 'u2', vessel_type: 'Tug', col: 'ps', item: 'x1' },
        ],
        vessel_types_custom: [{ owner: ME, name: 'Kapal Riset' }],
        audit_log: [{ id: 1 }], // tidak dipulihkan oleh modul ini
      },
    }),
  );

beforeEach(() => {
  h.failIds.clear();
  h.missing.clear();
  for (const t of EXTRA_TABLES) h.db[t] = [];
  h.db.bulletins = [{ id: 'b9', owner: ME }];
  h.db.report_na = [{ owner: ME, vessel_type: 'Tug', col: 'ps', item: 'x2' }];
});

describe('parseBackup membawa tabel tambahan', () => {
  it('tabel Bulletin dan lainnya terbaca; tabel yang tidak ada jadi kosong', () => {
    const b = backup();
    expect(b.tables.bulletins).toHaveLength(3);
    expect(parseBackup('{"app":"rdk-class","format":2,"tables":{}}').tables.bulletin_comments).toEqual([]);
  });
  it('setiap tabel punya label Indonesia', () => {
    for (const t of EXTRA_TABLES) expect(EXTRA_LABEL[t].length).toBeGreaterThan(3);
  });
  it('kunci tabel tanpa id memakai kunci gabungan', () => {
    expect(extraKey('report_na', { owner: 'u', vessel_type: 'Tug', col: 'ps', item: 'x' })).toBe('u|Tug|ps|x');
    expect(extraKey('bulletins', { id: 'b1' })).toBe('b1');
  });
});

describe('planRestoreExtra — hanya menambah yang belum ada', () => {
  it('memilah: baru, sudah ada, milik akun lain', async () => {
    const p = await planRestoreExtra(backup(), ME);
    expect(p.toAdd.bulletins.map((r) => r.id)).toEqual(['b1']);
    expect(p.exists.bulletins).toBe(1);
    expect(p.notMine.bulletins).toBe(1);
    expect(p.toAdd.bulletin_comments.map((r) => r.id)).toEqual(['c1', 'c2', 'c3']);
    expect(p.notMine.bulletin_comments).toBe(1); // penulisnya akun lain
    expect(p.toAdd.report_na).toHaveLength(1);
    expect(p.exists.report_na).toBe(1);
    expect(p.notMine.report_na).toBe(1);
    expect(p.toAdd.vessel_types_custom).toHaveLength(1);
  });

  it('tidak mengubah apa pun di server', async () => {
    await planRestoreExtra(backup(), ME);
    expect(h.db.bulletins).toHaveLength(1);
    expect(h.db.bulletin_comments).toHaveLength(0);
  });

  it('tabel yang belum dibuat di server dilewati dan dicatat, yang lain tetap diproses', async () => {
    h.missing.add('bulletin_comments');
    const p = await planRestoreExtra(backup(), ME);
    expect(p.unreadable.map((u) => u.table)).toEqual(['bulletin_comments']);
    expect(p.unreadable[0].message).toContain('bulletin_comments');
    expect(p.toAdd.bulletin_comments).toHaveLength(0);
    expect(p.toAdd.bulletins).toHaveLength(1);
  });

  it('tabel yang tidak ada di cadangan tidak dibaca dari server', async () => {
    h.missing.add('report_na');
    const b = parseBackup('{"app":"rdk-class","format":2,"tables":{"bulletins":[{"id":"b1","owner":"u1"}]}}');
    expect((await planRestoreExtra(b, ME)).unreadable).toEqual([]);
  });
});

describe('runRestoreExtra', () => {
  it('Bulletin lebih dulu, komentar menyusul; komentar tanpa induk dilewati', async () => {
    const r = await runRestoreExtra(await planRestoreExtra(backup(), ME));
    expect(r.added.bulletins).toBe(1);
    expect(r.added.bulletin_comments).toBe(2); // c1 (induk baru) dan c3 (induk di server)
    expect(r.orphan.bulletin_comments).toBe(1); // c2
    expect(r.added.report_na).toBe(1);
    expect(r.added.vessel_types_custom).toBe(1);
    expect(r.failed).toEqual([]);
    expect(h.db.bulletin_comments.map((c) => c.id)).toEqual(['c1', 'c3']);
  });

  it('baris dimasukkan apa adanya (tidak ada kolom yang diubah)', async () => {
    await runRestoreExtra(await planRestoreExtra(backup(), ME));
    expect(h.db.bulletins.find((x) => x.id === 'b1')).toEqual({ id: 'b1', owner: ME, title: 'A', status: 'approved' });
  });

  it('Bulletin ditolak server: komentarnya ikut dilewati', async () => {
    h.failIds.add('b1');
    const r = await runRestoreExtra(await planRestoreExtra(backup(), ME));
    expect(r.failed[0]).toMatchObject({ table: 'bulletins', count: 1 });
    expect(r.added.bulletin_comments).toBe(1); // hanya c3
    expect(r.orphan.bulletin_comments).toBe(2); // c1 dan c2
  });

  it('memulihkan dua kali tidak membuat data dobel', async () => {
    const b = backup();
    await runRestoreExtra(await planRestoreExtra(b, ME));
    const again = await planRestoreExtra(b, ME);
    for (const t of ['bulletins', 'report_na', 'vessel_types_custom'] as const) expect(again.toAdd[t]).toHaveLength(0);
    expect(again.toAdd.bulletin_comments.map((r) => r.id)).toEqual(['c2']); // hanya yang induknya memang tidak ada
  });

  it('komentar saja di cadangan: induk dicari di server', async () => {
    const b = parseBackup(JSON.stringify({ app: 'rdk-class', format: 2, tables: { bulletin_comments: [{ id: 'c3', bulletin_id: 'b9', author: ME }, { id: 'c5', bulletin_id: 'bX', author: ME }] } }));
    const r = await runRestoreExtra(await planRestoreExtra(b, ME));
    expect(r.added.bulletin_comments).toBe(1);
    expect(r.orphan.bulletin_comments).toBe(1);
  });
});
