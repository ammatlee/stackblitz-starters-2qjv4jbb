import { describe, expect, it } from 'vitest';
import { buildDigest, digestsByOwner, pendingReports, reportDueInfo } from '../lib/reminderDigest';
import type { ReportRow } from '../lib/reminderDigest';

const TODAY = '2026-12-09';
const R = (o: Partial<ReportRow> & { id: string }): ReportRow => ({ owner: 'u1', agendaNo: 'A-' + o.id, vessel: 'KM A', completion: '2026-12-05', reportDone: null, visits: 1, ...o });

describe('reportDueInfo', () => {
  it('batas = selesai + 7 hari; sisa hari dihitung dari hari ini', () => {
    expect(reportDueInfo('2026-12-05', TODAY)).toEqual({ dueISO: '2026-12-12', days: 3 });
    expect(reportDueInfo('2026-12-02', TODAY)).toEqual({ dueISO: '2026-12-09', days: 0 });
    expect(reportDueInfo('2026-11-25', TODAY)).toEqual({ dueISO: '2026-12-02', days: -7 });
  });
  it('tanggal kosong atau tidak valid: null', () => {
    expect(reportDueInfo(null, TODAY)).toBeNull();
    expect(reportDueInfo('09/12/2026', TODAY)).toBeNull();
  });
});

describe('pendingReports', () => {
  it('melewati laporan yang sudah selesai; paling terlambat di atas', () => {
    const l = pendingReports([R({ id: '1' }), R({ id: '2', reportDone: '2026-12-06' }), R({ id: '3', completion: '2026-11-28' })], TODAY);
    expect(l.map((x) => x.id)).toEqual(['3', '1']);
    expect(l[0].days).toBe(-4);
  });
  it('agenda lama tanpa kunjungan dan lewat > 30 hari dianggap sudah dilaporkan; yang punya kunjungan tetap tampil', () => {
    const l = pendingReports([R({ id: '1', completion: '2026-09-01', visits: 0 }), R({ id: '2', completion: '2026-09-01', visits: 2 })], TODAY);
    expect(l.map((x) => x.id)).toEqual(['2']);
  });
});

describe('laporan di email', () => {
  it('memuat bagian laporan dan judulnya; tanpa laporan, hitungan lama tidak berubah', () => {
    const reports = pendingReports([R({ id: '1', completion: '2026-11-28' }), R({ id: '2' })], TODAY);
    const d = buildDigest([], [], TODAY, { reports })!;
    expect(d.subject).toBe('RDK: 1 laporan lewat batas, 1 laporan belum selesai');
    expect(d.counts.reports).toBe(2);
    expect(d.text).toContain('Laporan lewat batas (1)');
    expect(d.text).toContain('KM A — Laporan agenda A-1: lewat 4 hari');
    expect(buildDigest([], [], TODAY, { reports: [] })).toBeNull();
  });
  it('hanya laporan milik pemilik itu yang masuk ke emailnya', () => {
    const reportsByOwner = { u1: pendingReports([R({ id: '1' })], TODAY), u2: pendingReports([R({ id: '2', owner: 'u2', vessel: 'KM B' })], TODAY) };
    const { mails } = digestsByOwner([], {}, { u1: 'a@x.id', u2: 'b@x.id' }, TODAY, { reportsByOwner });
    expect(mails.find((m) => m.to === 'a@x.id')!.digest.text).not.toContain('KM B');
    expect(mails.find((m) => m.to === 'b@x.id')!.digest.text).toContain('KM B');
  });
});

describe('tata letak email', () => {
  const F = (name: string, days: number) => ({ id: name, owner: 'u1', name, type: 'Tug', expiry: null, pending: [{ kind: 'Annual 1', urgency: 'OVERDUE' as const, days, deadline: new Date('2026-12-01T00:00:00Z'), windowStart: null }], next: null });
  it('laporan tampil sebelum survei; ada baris ringkasan di atas; tanggal laporan memakai titik', () => {
    const reports = pendingReports([R({ id: '1', completion: '2026-11-28' })], TODAY);
    const d = buildDigest([F('KM A', -5)], [], TODAY, { reports })!;
    expect(d.text.indexOf('Laporan lewat batas')).toBeLessThan(d.text.indexOf('Survei lewat batas'));
    expect(d.text).toContain('1 laporan lewat batas · 1 survei lewat batas');
    expect(d.text).toContain('(batas 05.12.2026)');
  });
  it('survei lewat batas > 1 tahun diringkas jadi satu baris; yang baru tetap dirinci', () => {
    const d = buildDigest([F('KM LAMA', -900), F('KM LAMA2', -500), F('KM BARU', -10)], [], TODAY)!;
    expect(d.counts.overdue).toBe(3);
    expect(d.text).toContain('KM BARU — Annual 1');
    expect(d.text).not.toContain('KM LAMA — Annual 1');
    expect(d.text).toContain('2 survei lewat batas lebih dari 1 tahun (KM LAMA, KM LAMA2)');
  });
  it('baris "dan N lainnya" mengajak membuka aplikasi bila APP_URL ada', () => {
    const many = Array.from({ length: 12 }, (_, i) => R({ id: String(i), completion: '2026-11-28', vessel: 'KM ' + i }));
    const d = buildDigest([], [], TODAY, { reports: pendingReports(many, TODAY), appUrl: 'https://rdk.example' })!;
    expect(d.text).toContain('...dan 2 lainnya (lihat semua di aplikasi)');
  });
});
