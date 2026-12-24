import { describe, expect, it } from 'vitest';
import { decideUnsent } from '../lib/checklistOutbox';

describe('isian checklist yang belum terkirim', () => {
  const u = (base?: number | null) => ({ data: { gid: 'a', vals: { c: '2' } }, base });

  it('server sudah berisi sama: tidak perlu dikirim', () => {
    expect(decideUnsent(u(1), { vals: { c: '2' }, gid: 'a' }, 2)).toBe('synced');
  });
  it('server belum punya baris atau belum berubah: kirim', () => {
    expect(decideUnsent(u(null), null, null)).toBe('send');
    expect(decideUnsent(u(3), { gid: 'a', vals: {} }, 3)).toBe('send');
  });
  it('yang terbaca salinan lama di HP: kirim', () => {
    expect(decideUnsent(u(4), { gid: 'a', vals: {} }, 3)).toBe('send');
  });
  it('server diubah dari tempat lain, atau versi dasar tidak diketahui: tanya pengguna', () => {
    expect(decideUnsent(u(3), { gid: 'a', vals: { c: '9' } }, 4)).toBe('ask');
    expect(decideUnsent(u(null), { gid: 'a', vals: { c: '9' } }, 1)).toBe('ask');
    expect(decideUnsent(u(undefined), { gid: 'a', vals: { c: '9' } }, 1)).toBe('ask');
  });
});
