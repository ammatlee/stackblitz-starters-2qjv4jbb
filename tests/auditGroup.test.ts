import { describe, expect, it } from 'vitest';
import { auditGroupPreview, auditPreview, filterAudit, groupAudit } from '../lib/audit';
import type { AuditRow } from '../lib/audit';

// waktu lokal supaya uji tidak bergantung zona waktu mesin
const at = (y: number, m: number, d: number, hh: number, mm: number) => new Date(y, m - 1, d, hh, mm).toISOString();
let seq = 0;
const row = (o: Partial<AuditRow> = {}): AuditRow => ({
  id: ++seq, at: at(2026, 12, 9, 8, 16), actor: 'u1', actor_email: 'a@contoh.id', tbl: 'vessels', op: 'UPDATE',
  vessel_id: 'v1', vessel_name: 'KM A', owner: 'u1', old_data: null, new_data: null, ...o,
});
const NOW = new Date(2026, 11, 9, 12, 0);

describe('groupAudit', () => {
  it('memisah per hari dengan label Hari ini / Kemarin / tanggal', () => {
    const days = groupAudit([row({ at: at(2026, 12, 9, 9, 0) }), row({ at: at(2026, 12, 8, 9, 0) }), row({ at: at(2026, 12, 1, 9, 0) })], NOW);
    expect(days.map((d) => d.label)).toEqual(['Hari ini', 'Kemarin', '01.12.2026']);
    expect(days.map((d) => d.count)).toEqual([1, 1, 1]);
  });
  it('menggabungkan baris berurutan: kapal dan pelaku sama, jarak ≤ 10 menit', () => {
    const days = groupAudit([row({ at: at(2026, 12, 9, 9, 8) }), row({ tbl: 'agendas', at: at(2026, 12, 9, 9, 3) }), row({ at: at(2026, 12, 9, 8, 50) })], NOW);
    expect(days[0].groups).toHaveLength(2);
    expect(days[0].groups[0].rows).toHaveLength(2);
    expect(days[0].count).toBe(3);
  });
  it('tidak menggabung bila kapal, pelaku, atau hari berbeda', () => {
    const base = at(2026, 12, 9, 9, 0);
    expect(groupAudit([row({ at: base }), row({ at: base, vessel_id: 'v2', vessel_name: 'KM B' })], NOW)[0].groups).toHaveLength(2);
    expect(groupAudit([row({ at: base }), row({ at: base, actor: 'u2', actor_email: 'b@contoh.id' })], NOW)[0].groups).toHaveLength(2);
    expect(groupAudit([row({ at: at(2026, 12, 9, 0, 2) }), row({ at: at(2026, 12, 8, 23, 58) })], NOW)).toHaveLength(2);
  });
  it('kapal tanpa id dibedakan menurut nama', () => {
    const t = at(2026, 12, 9, 9, 0);
    expect(groupAudit([row({ at: t, vessel_id: null, vessel_name: 'X' }), row({ at: t, vessel_id: null, vessel_name: 'X' })], NOW)[0].groups).toHaveLength(1);
    expect(groupAudit([row({ at: t, vessel_id: null, vessel_name: 'X' }), row({ at: t, vessel_id: null, vessel_name: 'Y' })], NOW)[0].groups).toHaveLength(2);
  });
  it('daftar kosong menghasilkan daftar kosong', () => {
    expect(groupAudit([], NOW)).toEqual([]);
  });
});

describe('filterAudit', () => {
  const rows = [
    row({ at: at(2026, 12, 9, 9, 0), op: 'INSERT', tbl: 'agendas', vessel_name: 'KM Alpha' }),
    row({ at: at(2026, 12, 5, 9, 0), op: 'DELETE', vessel_name: 'KM Beta', actor_email: 'cari@contoh.id' }),
    row({ at: at(2026, 12, 1, 9, 0), op: 'UPDATE', vessel_name: 'KM Gamma' }),
  ];
  it('menurut jenis data dan aksi', () => {
    expect(filterAudit(rows, { kind: 'agendas' })).toHaveLength(1);
    expect(filterAudit(rows, { op: 'DELETE' })).toHaveLength(1);
    expect(filterAudit(rows, { kind: 'all', op: 'all' })).toHaveLength(3);
  });
  it('rentang tanggal inklusif', () => {
    expect(filterAudit(rows, { from: '2026-12-05', to: '2026-12-09' })).toHaveLength(2);
    expect(filterAudit(rows, { from: '2026-12-06' })).toHaveLength(1);
    expect(filterAudit(rows, { to: '2026-12-01' })).toHaveLength(1);
  });
  it('pencarian: email pelaku hanya untuk admin', () => {
    expect(filterAudit(rows, { q: 'beta' })).toHaveLength(1);
    expect(filterAudit(rows, { q: 'cari@', isAdmin: false })).toHaveLength(0);
    expect(filterAudit(rows, { q: 'cari@', isAdmin: true })).toHaveLength(1);
  });
});

describe('ringkasan satu baris', () => {
  it('UPDATE menampilkan perubahan pertama dan jumlah sisanya', () => {
    const r = row({ old_data: { cert_expiry: '2026-12-01', year_built: 2000 }, new_data: { cert_expiry: '2027-12-01', year_built: 2001 } });
    expect(auditPreview(r)).toBe('Data kapal diubah: Expiry sertifikat 01.12.2026 → 01.12.2027 (+1)');
  });
  it('INSERT/DELETE hanya judul', () => {
    expect(auditPreview(row({ op: 'DELETE' }))).toBe('Kapal dihapus');
  });
  it('kelompok: judul berbeda digabung, maksimal dua ditulis', () => {
    expect(auditGroupPreview([row({ tbl: 'agendas' }), row({ tbl: 'vessels' }), row({ tbl: 'vessel_events' })])).toBe('Agenda diubah · Data kapal diubah · +1');
    expect(auditGroupPreview([row(), row()])).toBe('Data kapal diubah');
  });
});
