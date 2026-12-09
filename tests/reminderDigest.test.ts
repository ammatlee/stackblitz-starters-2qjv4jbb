import { describe, expect, it } from 'vitest';
import { buildDigest, digestsByOwner } from '../lib/reminderDigest';
import type { FleetItem, Pending } from '../lib/fleet';

const D = (iso: string) => new Date(iso + 'T00:00:00Z');
const P = (kind: string, days: number, urgency: Pending['urgency'] = days < 0 ? 'OVERDUE' : 'DALAM WINDOW'): Pending => ({ kind, urgency, days, deadline: D('2026-12-09'), windowStart: null });
const F = (name: string, owner: string, pending: Pending[]): FleetItem => ({ id: name, owner, name, type: 'Tug', expiry: null, pending, next: pending[0] ?? null });
const TODAY = '2026-12-09';

describe('buildDigest', () => {
  it('tidak ada yang perlu disampaikan: null (email tidak dikirim)', () => {
    expect(buildDigest([F('KM A', 'u1', [P('Annual 1', 200, 'AKAN DATANG')])], [], TODAY)).toBeNull();
    expect(buildDigest([], [], TODAY)).toBeNull();
  });

  it('memilah lewat batas dan dalam 30 hari; judul memuat hitungannya', () => {
    const d = buildDigest([F('KM A', 'u1', [P('Annual 1', -12), P('Docking', 20)]), F('KM B', 'u1', [P('Intermediate', 45)])], [], TODAY)!;
    expect(d.counts).toEqual({ overdue: 1, soon: 1, reminders: 0 });
    expect(d.subject).toBe('RDK: 1 survei lewat batas, 1 survei dalam 30 hari');
    expect(d.text).toContain('KM A — Annual 1: lewat 12 hari');
    expect(d.text).toContain('KM A — Docking: 20 hari lagi');
    expect(d.text).not.toContain('Intermediate'); // 45 hari: di luar jendela
  });

  it('lewat batas diurutkan dari yang paling lama; jendela bisa diatur', () => {
    const d = buildDigest([F('KM A', 'u1', [P('X', -3), P('Y', -30)]), F('KM B', 'u1', [P('Z', 60)])], [], TODAY, { windowDays: 90 })!;
    expect(d.text.indexOf('Y:')).toBeLessThan(d.text.indexOf('X:'));
    expect(d.counts.soon).toBe(1);
  });

  it('pengingat Bulletin: sampai 7 hari ke depan dan yang terlewat; yang jauh atau tanpa tanggal diabaikan', () => {
    const d = buildDigest([], [
      { id: '1', title: 'Terlewat', remind_on: '2026-12-01' },
      { id: '2', title: 'Minggu ini', remind_on: '2026-12-16' },
      { id: '3', title: 'Jauh', remind_on: '2026-12-17' },
      { id: '4', title: 'Tanpa tanggal', remind_on: null },
    ], TODAY)!;
    expect(d.counts.reminders).toBe(2);
    expect(d.text).toContain('01/12/2026 — Terlewat');
    expect(d.text).not.toContain('Jauh');
    expect(d.text).not.toContain('Tanpa tanggal');
  });

  it('daftar panjang dipotong dengan "dan N lainnya"', () => {
    const many = Array.from({ length: 5 }, (_, i) => P('S' + i, -1 - i));
    const d = buildDigest([F('KM A', 'u1', many)], [], TODAY, { maxRows: 2 })!;
    expect(d.text).toContain('...dan 3 lainnya');
    expect(d.counts.overdue).toBe(5);
  });

  it('HTML aman: nama kapal dan judul dengan < & " tidak menyisipkan markup', () => {
    const d = buildDigest([F('KM <b>&"A"', 'u1', [P('Annual 1', -1)])], [{ id: '1', title: '<script>x</script>', remind_on: TODAY }], TODAY, { appUrl: 'https://rdk.example/?a=1&b="2"' })!;
    expect(d.html).not.toContain('<script>');
    expect(d.html).not.toContain('<b>&');
    expect(d.html).toContain('KM &lt;b&gt;&amp;&quot;A&quot;');
    expect(d.html).toContain('href="https://rdk.example/?a=1&amp;b=&quot;2&quot;"');
  });

  it('tautan aplikasi opsional dan catatan "hanya pengingat" selalu ada', () => {
    const d = buildDigest([F('KM A', 'u1', [P('Annual 1', -1)])], [], TODAY)!;
    expect(d.text).not.toContain('Buka aplikasi');
    expect(d.text).toContain('hanya pengingat');
    expect(buildDigest([F('KM A', 'u1', [P('Annual 1', -1)])], [], TODAY, { appUrl: 'https://rdk.example/' })!.text).toContain('Buka aplikasi: https://rdk.example');
  });
});

describe('digestsByOwner', () => {
  const items = [F('KM A', 'u1', [P('Annual 1', -5)]), F('KM B', 'u2', [P('Docking', 10)]), F('KM C', 'u3', [P('Annual 2', -1)]), F('KM D', 'u1', [P('Docking', 5)])];

  it('satu email per pemilik, hanya berisi kapal miliknya', () => {
    const { mails, skipped } = digestsByOwner(items, {}, { u1: 'a@x.id', u2: 'b@x.id', u3: 'c@x.id' }, TODAY);
    expect(mails.map((m) => m.to)).toEqual(['a@x.id', 'b@x.id', 'c@x.id']);
    expect(skipped).toEqual([]);
    const a = mails.find((m) => m.owner === 'u1')!;
    expect(a.digest.text).toContain('KM A');
    expect(a.digest.text).toContain('KM D');
    expect(a.digest.text).not.toContain('KM B');
  });

  it('pemilik tanpa email (atau belum disetujui) dilewati dan dilaporkan, tidak dikirim ke orang lain', () => {
    const { mails, skipped } = digestsByOwner(items, {}, { u1: 'a@x.id' }, TODAY);
    expect(mails.map((m) => m.to)).toEqual(['a@x.id']);
    expect(skipped).toEqual(['u2', 'u3']);
  });

  it('pemilik yang hanya punya pengingat Bulletin tetap mendapat email', () => {
    const { mails } = digestsByOwner([], { u9: [{ id: '1', title: 'Cek sertifikat', remind_on: TODAY }] }, { u9: 'z@x.id' }, TODAY);
    expect(mails).toHaveLength(1);
    expect(mails[0].digest.text).toContain('Cek sertifikat');
  });

  it('tidak ada yang perlu dikirim: daftar kosong', () => {
    expect(digestsByOwner([F('KM A', 'u1', [P('X', 300, 'AKAN DATANG')])], {}, { u1: 'a@x.id' }, TODAY)).toEqual({ mails: [], skipped: [] });
  });
});
