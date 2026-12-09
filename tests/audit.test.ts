import { describe, expect, it } from 'vitest';
import { actorLabel, describeAudit, fmtVal, fmtWhen } from '../lib/audit';
import type { AuditRow } from '../lib/audit';

const row = (o: Partial<AuditRow> = {}): AuditRow => ({
  id: 1, at: '2026-12-09T08:16:00', actor: 'u1', actor_email: 'rachmat@contoh.id', tbl: 'vessels', op: 'UPDATE',
  vessel_id: 'v1', vessel_name: 'KM A', owner: 'u1', old_data: null, new_data: null, ...o,
});

describe('fmtVal — nilai di riwayat perubahan', () => {
  it('kosong ditulis "—"', () => {
    for (const v of [null, undefined, '', []]) expect(fmtVal('x', v)).toBe('—');
  });
  it('boolean = Ya / Tidak', () => {
    expect(fmtVal('propelled', true)).toBe('Ya');
    expect(fmtVal('propelled', false)).toBe('Tidak');
  });
  it('tanggal ISO menjadi dd.mm.yyyy', () => {
    expect(fmtVal('cert_expiry', '2027-03-05')).toBe('05.03.2027');
    expect(fmtVal('finished_at', '2026-12-09T08:16:00Z')).toBe('09.12.2026');
  });
  it('daftar survei dan extension poros memakai nama lengkap; kode tak dikenal dibiarkan', () => {
    expect(fmtVal('surveys', ['PS', 'A1', 'XYZ'])).toBe('Propeller Shaft, Annual 1, XYZ');
    expect(fmtVal('shaft_exts', ['E25', 'E1'])).toBe('2,5 tahun, 1 tahun');
  });
  it('sistem poros dan method poros memakai label', () => {
    expect(fmtVal('shaft_system', 'oil')).toBe('Closed loop — oil');
    expect(fmtVal('shaft_system', 'lain')).toBe('lain');
    expect(fmtVal('last_shaft_plan', 'M1')).toBe('Method 1');
  });
  it('angka, teks, dan objek', () => {
    expect(fmtVal('year_built', 2008)).toBe('2008');
    expect(fmtVal('name', 'KM A')).toBe('KM A');
    expect(fmtVal('data', { a: 1 })).toBe('{"a":1}');
  });
});

describe('describeAudit', () => {
  it('judul menurut tabel dan operasi', () => {
    expect(describeAudit(row({ op: 'INSERT' })).title).toBe('Kapal dibuat');
    expect(describeAudit(row({ op: 'UPDATE' })).title).toBe('Data kapal diubah');
    expect(describeAudit(row({ op: 'DELETE' })).title).toBe('Kapal dihapus');
    expect(describeAudit(row({ tbl: 'agendas', op: 'INSERT' })).title).toBe('Agenda dibuat');
    expect(describeAudit(row({ tbl: 'vessel_events', op: 'DELETE' })).title).toBe('Pembaruan manual dihapus');
    expect(describeAudit(row({ tbl: 'nb_findings', op: 'INSERT' })).title).toBe('Data ditambahkan (nb_findings)');
  });
  it('UPDATE: setiap isian yang berubah tampil dengan nilai lama dan baru, kolom teknis disembunyikan', () => {
    const r = describeAudit(row({ old_data: { cert_expiry: '2026-12-01', id: 'x', updated_at: '2026-01-01' }, new_data: { cert_expiry: '2027-12-01', id: 'x', updated_at: '2026-02-02' } }));
    expect(r.lines).toEqual([{ label: 'Expiry sertifikat', from: '01.12.2026', to: '01.12.2027' }]);
  });
  it('UPDATE: isian yang baru muncul/hilang ditulis "—" di sisi yang kosong', () => {
    const r = describeAudit(row({ old_data: { anchor_notation: null }, new_data: { anchor_notation: true } }));
    expect(r.lines).toEqual([{ label: 'Notasi jangkar', from: '—', to: 'Ya' }]);
  });
  it('kolom tak dikenal memakai nama kolomnya', () => {
    expect(describeAudit(row({ old_data: { kolom_baru: 1 }, new_data: { kolom_baru: 2 } })).lines[0].label).toBe('kolom_baru');
  });
  it('INSERT: hanya isian yang berisi, tanpa nama, tanpa false/kosong, maksimal 8 baris', () => {
    const d: Record<string, unknown> = { name: 'KM A', year_built: 2008, propelled: false, last_special: '', surveys: [], completion: '2026-05-01' };
    ['last_annual', 'last_docking', 'last_shaft', 'last_intermediate', 'agenda_no', 'scenario', 'status'].forEach((k, i) => (d[k] = 'v' + i));
    const r = describeAudit(row({ op: 'INSERT', new_data: d }));
    expect(r.lines).toHaveLength(8);
    expect(r.lines.every((l) => l.from === undefined)).toBe(true);
    const labels = r.lines.map((l) => l.label);
    expect(labels).not.toContain('Nama kapal');
    expect(labels).not.toContain('Penggerak');
    expect(labels).toContain('Tahun dibangun');
  });
  it('DELETE membaca data lama', () => {
    const r = describeAudit(row({ op: 'DELETE', old_data: { year_built: 1999 }, new_data: null }));
    expect(r.lines).toEqual([{ label: 'Tahun dibangun', to: '1999' }]);
  });
  it('tanpa data tidak error', () => {
    expect(describeAudit(row({ op: 'INSERT' })).lines).toEqual([]);
    expect(describeAudit(row({ op: 'UPDATE' })).lines).toEqual([]);
  });
});

describe('actorLabel — siapa yang terlihat melakukan perubahan', () => {
  it('admin melihat email; tanpa email = sistem / SQL Editor', () => {
    expect(actorLabel(row(), { isAdmin: true })).toBe('rachmat@contoh.id');
    expect(actorLabel(row({ actor_email: null }), { isAdmin: true })).toBe('sistem / SQL Editor');
  });
  it('anggota biasa: "Anda" untuk dirinya, "Admin" untuk orang lain, "Sistem" tanpa pelaku — email tidak bocor', () => {
    const v = { isAdmin: false, userId: 'u1' };
    expect(actorLabel(row({ actor: 'u1' }), v)).toBe('Anda');
    expect(actorLabel(row({ actor: 'u9', actor_email: 'admin@contoh.id' }), v)).toBe('Admin');
    expect(actorLabel(row({ actor: null }), v)).toBe('Sistem');
    expect(actorLabel(row({ actor: 'u9', actor_email: 'admin@contoh.id' }), v)).not.toContain('@');
  });
});

describe('fmtWhen', () => {
  it('format dd.mm.yyyy HH:MM', () => {
    expect(fmtWhen('2026-12-09T08:05:00')).toBe('09.12.2026 08:05');
  });
});
