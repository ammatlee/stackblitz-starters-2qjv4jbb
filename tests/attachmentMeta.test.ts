import { describe, it, expect } from 'vitest';
import { fmtAttachmentMeta, fmtSize } from '../lib/attachmentMeta';

describe('fmtAttachmentMeta', () => {
  it('menampilkan halaman dan ukuran bila halaman diketahui', () => {
    expect(fmtAttachmentMeta({ size: 2516582, pages: 12 })).toBe('12 hlm · 2.4 MB');
  });
  it('hanya ukuran bila halaman tidak ada atau 0', () => {
    expect(fmtAttachmentMeta({ size: 20480 })).toBe('20 KB');
    expect(fmtAttachmentMeta({ size: 20480, pages: 0 })).toBe('20 KB');
  });
  it('fmtSize: minimal 1 KB', () => {
    expect(fmtSize(10)).toBe('1 KB');
  });
});
