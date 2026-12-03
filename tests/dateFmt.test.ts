import { describe, expect, it } from 'vitest';
import { fmtDateId } from '../lib/dateFmt';

describe('fmtDateId', () => {
  it('mengubah YYYY-MM-DD jadi DD/MM/YYYY', () => {
    expect(fmtDateId('2026-12-02')).toBe('02/12/2026');
  });
  it('menerima stempel waktu lengkap', () => {
    expect(fmtDateId('2026-01-09T08:30:00Z')).toBe('09/01/2026');
  });
  it('kosong bila tidak ada atau bukan tanggal', () => {
    expect(fmtDateId(null)).toBe('');
    expect(fmtDateId(undefined)).toBe('');
    expect(fmtDateId('')).toBe('');
    expect(fmtDateId('kemarin')).toBe('');
    expect(fmtDateId('02/12/2026')).toBe('');
  });
});
