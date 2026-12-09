import { describe, it, expect } from 'vitest';
import { COMMENT_MAX, cleanComment, commentsEnabled, canWriteComment, canDeleteComment, authorNameOf, isMissingTableError, fmtCommentTime } from '../lib/bulletinComments';

describe('cleanComment', () => {
  it('menolak komentar kosong atau hanya spasi', () => {
    expect(cleanComment('')).toEqual({ ok: false, error: 'Komentar tidak boleh kosong.' });
    expect(cleanComment('  \n\t ').ok).toBe(false);
  });
  it('membuang spasi pinggir dan menyeragamkan baris baru', () => {
    expect(cleanComment('  halo\r\ndunia  ')).toEqual({ ok: true, text: 'halo\ndunia' });
  });
  it('maksimal satu baris kosong berturut-turut', () => {
    expect(cleanComment('a\n\n\n\nb')).toEqual({ ok: true, text: 'a\n\nb' });
  });
  it('batas panjang: 1000 boleh, 1001 ditolak dengan jumlahnya', () => {
    expect(cleanComment('x'.repeat(COMMENT_MAX)).ok).toBe(true);
    const r = cleanComment('x'.repeat(COMMENT_MAX + 1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain('1001');
  });
  it('tag HTML tidak diubah (React yang meng-escape saat tampil)', () => {
    expect(cleanComment('<b>x</b>')).toEqual({ ok: true, text: '<b>x</b>' });
  });
});

describe('hak komentar', () => {
  it('komentar hanya untuk entri disetujui yang bukan "Hanya saya"', () => {
    expect(commentsEnabled({ status: 'approved', visibility: 'public' })).toBe(true);
    expect(commentsEnabled({ status: 'approved', visibility: 'members' })).toBe(true);
    expect(commentsEnabled({ status: 'approved', visibility: 'private' })).toBe(false);
    expect(commentsEnabled({ status: 'pending', visibility: 'public' })).toBe(false);
  });
  it('menulis: harus login dan (disetujui atau admin)', () => {
    expect(canWriteComment({ loggedIn: false, approved: true, isAdmin: true })).toBe(false);
    expect(canWriteComment({ loggedIn: true, approved: false, isAdmin: false })).toBe(false);
    expect(canWriteComment({ loggedIn: true, approved: true, isAdmin: false })).toBe(true);
    expect(canWriteComment({ loggedIn: true, approved: false, isAdmin: true })).toBe(true);
  });
  it('menghapus: penulis sendiri atau admin', () => {
    expect(canDeleteComment({ author: 'u1' }, 'u1', false)).toBe(true);
    expect(canDeleteComment({ author: 'u1' }, 'u2', false)).toBe(false);
    expect(canDeleteComment({ author: 'u1' }, 'u2', true)).toBe(true);
    expect(canDeleteComment({ author: 'u1' }, undefined, true)).toBe(false);
  });
});

describe('nama penulis', () => {
  it('bagian email sebelum @', () => {
    expect(authorNameOf({ email: 'rachmat@example.com' })).toBe('rachmat');
  });
  it('tanpa email = Anggota; dipotong 60 huruf', () => {
    expect(authorNameOf(null)).toBe('Anggota');
    expect(authorNameOf({ email: '@x.com' })).toBe('Anggota');
    expect(authorNameOf({ email: 'a'.repeat(100) + '@x.com' })).toHaveLength(60);
  });
});

describe('tabel komentar belum ada', () => {
  it('dikenali dari kode Postgres / PostgREST', () => {
    expect(isMissingTableError({ code: '42P01' })).toBe(true);
    expect(isMissingTableError({ code: 'PGRST205' })).toBe(true);
  });
  it('dikenali dari pesan yang menyebut tabelnya', () => {
    expect(isMissingTableError({ message: "Could not find the table 'public.bulletin_comments' in the schema cache" })).toBe(true);
    expect(isMissingTableError({ message: 'relation "bulletin_comments" does not exist' })).toBe(true);
  });
  it('galat lain (mis. izin ditolak, jaringan) bukan tabel hilang', () => {
    expect(isMissingTableError(null)).toBe(false);
    expect(isMissingTableError({ code: '42501', message: 'permission denied for table bulletin_comments' })).toBe(false);
    expect(isMissingTableError({ message: 'Failed to fetch' })).toBe(false);
  });
});

describe('waktu komentar', () => {
  it('format DD/MM/YYYY HH:MM', () => {
    expect(fmtCommentTime('2026-12-09T08:16:00')).toBe('09/12/2026 08:16');
  });
  it('nilai rusak tidak membuat error', () => {
    expect(fmtCommentTime('bukan tanggal')).toBe('');
  });
});
