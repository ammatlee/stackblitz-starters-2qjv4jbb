import { describe, expect, it } from 'vitest';
import { countAccounts, filterAccounts, sortAccounts } from '../lib/adminAccounts';
import type { Account } from '../lib/adminAccounts';

const A = (o: Partial<Account> & { user_id: string }): Account => ({ email: null, approved: false, created_at: '2026-12-01T00:00:00Z', ...o });
const rows = [
  A({ user_id: 'u1', email: 'Budi@contoh.id', approved: true, created_at: '2026-11-01T00:00:00Z' }),
  A({ user_id: 'u2', email: 'sari@contoh.id', approved: false, created_at: '2026-12-05T00:00:00Z' }),
  A({ user_id: 'u3', email: null, approved: false, created_at: '2026-12-08T00:00:00Z' }),
  A({ user_id: 'u4', email: 'andi@kantor.id', approved: true, created_at: '2026-12-02T00:00:00Z' }),
];

describe('daftar akun admin', () => {
  it('urutan: menunggu dulu, di dalamnya yang terbaru mendaftar; tidak mengubah array asli', () => {
    const copy = [...rows];
    expect(sortAccounts(rows).map((r) => r.user_id)).toEqual(['u3', 'u2', 'u4', 'u1']);
    expect(rows).toEqual(copy);
  });
  it('filter status', () => {
    expect(filterAccounts(rows, 'menunggu', '').map((r) => r.user_id)).toEqual(['u3', 'u2']);
    expect(filterAccounts(rows, 'disetujui', '').map((r) => r.user_id)).toEqual(['u4', 'u1']);
    expect(filterAccounts(rows, 'semua', '')).toHaveLength(4);
  });
  it('pencarian email tanpa membedakan huruf besar/kecil, dan lewat id bila email kosong', () => {
    expect(filterAccounts(rows, 'semua', ' BUDI ').map((r) => r.user_id)).toEqual(['u1']);
    expect(filterAccounts(rows, 'semua', 'contoh.id').map((r) => r.user_id)).toEqual(['u2', 'u1']);
    expect(filterAccounts(rows, 'semua', 'u3').map((r) => r.user_id)).toEqual(['u3']);
  });
  it('status dan pencarian digabung; tidak ada yang cocok = kosong', () => {
    expect(filterAccounts(rows, 'menunggu', 'contoh').map((r) => r.user_id)).toEqual(['u2']);
    expect(filterAccounts(rows, 'disetujui', 'sari')).toEqual([]);
  });
  it('hitungan per status', () => {
    expect(countAccounts(rows)).toEqual({ semua: 4, menunggu: 2, disetujui: 2 });
    expect(countAccounts([])).toEqual({ semua: 0, menunggu: 0, disetujui: 0 });
  });
});
