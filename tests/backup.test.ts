import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Database tiruan: select('*').order(...).range(a, b). Mencatat urutan kolom dan jumlah halaman per tabel.
const h = vi.hoisted(() => {
  const db: Record<string, Record<string, unknown>[]> = {};
  const failTables = new Set<string>();
  const orders: Record<string, string[]> = {};
  const ranges: Record<string, number> = {};
  const supabase = {
    from: (table: string) => ({
      select: () => {
        const q = {
          order: (col: string) => {
            (orders[table] = orders[table] ?? []).push(col);
            return q;
          },
          range: (f: number, t: number) => {
            ranges[table] = (ranges[table] ?? 0) + 1;
            if (failTables.has(table)) return Promise.resolve({ data: null, error: { message: 'relation "' + table + '" does not exist' } });
            return Promise.resolve({ data: (db[table] ?? []).slice(f, t + 1), error: null });
          },
        };
        return q;
      },
    }),
  };
  return { db, failTables, orders, ranges, supabase };
});
vi.mock('../lib/supabase', () => ({ supabase: h.supabase }));

import { downloadBackup } from '../lib/backup';
import { NB_LABEL, NB_TABLES } from '../lib/restoreNbTables';

type Saved = { app: string; format: number; exportedAt: string; tables: Record<string, Record<string, unknown>[]>; skipped: { table: string; error: string }[] };

let blobs: Blob[] = [];
let clicks: { download: string }[] = [];
const origCreate = URL.createObjectURL;
const origRevoke = URL.revokeObjectURL;

beforeEach(() => {
  Object.keys(h.db).forEach((k) => delete h.db[k]);
  Object.keys(h.orders).forEach((k) => delete h.orders[k]);
  Object.keys(h.ranges).forEach((k) => delete h.ranges[k]);
  h.failTables.clear();
  blobs = [];
  clicks = [];
  URL.createObjectURL = ((b: Blob) => {
    blobs.push(b);
    return 'blob:tes';
  }) as typeof URL.createObjectURL;
  URL.revokeObjectURL = (() => {}) as typeof URL.revokeObjectURL;
  vi.stubGlobal('document', {
    createElement: () => {
      const a = { href: '', download: '', click: () => clicks.push({ download: a.download }), remove: () => {} };
      return a;
    },
    body: { appendChild: () => {} },
  });
});
afterEach(() => {
  URL.createObjectURL = origCreate;
  URL.revokeObjectURL = origRevoke;
  vi.unstubAllGlobals();
});

const saved = async (): Promise<Saved> => JSON.parse(await blobs[0].text()) as Saved;
const rows = (n: number, prefix = 'r') => Array.from({ length: n }, (_, i) => ({ id: prefix + i }));

describe('cadangan JSON', () => {
  it('isi berkas: penanda aplikasi, format 2, waktu, dan data apa adanya', async () => {
    h.db.vessels = [{ id: 'v1', name: 'KM A' }, { id: 'v2', name: 'KM B' }];
    h.db.agendas = [{ id: 'a1' }];
    const res = await downloadBackup();
    const f = await saved();
    expect(f.app).toBe('rdk-class');
    expect(f.format).toBe(2);
    expect(isNaN(new Date(f.exportedAt).getTime())).toBe(false);
    expect(f.tables.vessels).toEqual([{ id: 'v1', name: 'KM A' }, { id: 'v2', name: 'KM B' }]);
    expect(f.tables.agendas).toEqual([{ id: 'a1' }]);
    expect(res.counts.vessels).toBe(2);
    expect(res.counts.agendas).toBe(1);
    expect(res.skipped).toEqual([]);
    expect(f.skipped).toEqual([]);
  });

  it('nama berkas rdk-cadangan-YYYY-MM-DD.json dan diunduh satu kali', async () => {
    await downloadBackup();
    expect(clicks).toHaveLength(1);
    expect(clicks[0].download).toMatch(/^rdk-cadangan-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it('semua tabel inti, bulletin, riwayat, dan seluruh tabel Bangunan Baru ikut dicadangkan', async () => {
    await downloadBackup();
    const keys = Object.keys((await saved()).tables);
    for (const t of ['vessels', 'agendas', 'vessel_events', 'bulletins', 'bulletin_comments', 'audit_log', 'report_na', 'vessel_types_custom', 'profiles', 'admins']) expect(keys).toContain(t);
    // tabel yang dipulihkan (NB_TABLES) harus semuanya ikut dicadangkan; kalau tidak, cadangan tidak bisa memulihkan penuh
    for (const t of NB_TABLES) expect(keys).toContain(t);
  });

  it('tabel inti gagal dibaca: dibatalkan dan tidak ada berkas yang terunduh', async () => {
    h.failTables.add('vessels');
    await expect(downloadBackup()).rejects.toThrow(/Gagal membaca tabel vessels/);
    expect(clicks).toHaveLength(0);
    expect(blobs).toHaveLength(0);
  });

  it('tabel tambahan gagal dibaca: dilewati, tetapi dicatat di berkas dan di hasil', async () => {
    h.db.vessels = [{ id: 'v1' }];
    h.failTables.add('audit_log');
    const res = await downloadBackup();
    const f = await saved();
    expect(res.skipped).toEqual(['audit_log']);
    expect(f.skipped).toHaveLength(1);
    expect(f.skipped[0].table).toBe('audit_log');
    expect(f.skipped[0].error).toContain('audit_log');
    expect(Object.keys(f.tables)).not.toContain('audit_log');
    expect(f.tables.vessels).toEqual([{ id: 'v1' }]); // sisanya tetap utuh
  });

  it('tabel besar dibaca per halaman (2.500 baris = 3 permintaan) tanpa ada yang terpotong', async () => {
    h.db.vessels = rows(2500, 'v');
    const res = await downloadBackup();
    const f = await saved();
    expect(f.tables.vessels).toHaveLength(2500);
    expect(res.counts.vessels).toBe(2500);
    expect(h.ranges.vessels).toBe(3);
    expect(f.tables.vessels[2499]).toEqual({ id: 'v2499' });
  });

  it('urutan baca memakai kolom yang unik (paging tidak tumpang tindih), termasuk tabel tanpa kolom id', async () => {
    await downloadBackup();
    expect(h.orders.vessels).toEqual(['id']);
    expect(h.orders.report_na).toEqual(['owner', 'vessel_type', 'col', 'item']);
    expect(h.orders.nb_stage_status).toEqual(['project_id', 'item_key']);
    expect(h.orders.vessel_types_custom).toEqual(['owner', 'name']);
    expect(h.orders.bulletin_comments).toEqual(['id']);
    expect(h.orders.profiles).toEqual(['user_id']);
    expect(h.orders.admins).toEqual(['user_id']);
  });
});

describe('daftar tabel pemulihan Bangunan Baru', () => {
  it('induk dipulihkan lebih dulu: nb_projects paling awal, tanpa duplikat', () => {
    expect(NB_TABLES[0]).toBe('nb_projects');
    expect(new Set(NB_TABLES).size).toBe(NB_TABLES.length);
  });
  it('tiap tabel punya label Indonesia untuk pesan hasil pemulihan', () => {
    for (const t of NB_TABLES) expect(NB_LABEL[t].length).toBeGreaterThan(3);
    expect(Object.keys(NB_LABEL).sort()).toEqual([...NB_TABLES].sort());
  });
});
