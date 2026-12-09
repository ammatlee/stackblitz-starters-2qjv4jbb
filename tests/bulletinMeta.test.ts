import { describe, it, expect } from 'vitest';
import { readingMinutes, readingLabel, relatedEntries, relatedScore, isShareable, entryPath, entryUrl, whatsappUrl, type RelatableEntry } from '../lib/bulletinMeta';

const words = (n: number) => Array.from({ length: n }, () => 'kata').join(' ');
const E = (id: string, o: Partial<RelatableEntry> = {}): RelatableEntry => ({
  id,
  category: 'Umum',
  tags: [],
  status: 'approved',
  visibility: 'public',
  created_at: '2026-11-01T00:00:00Z',
  ...o,
});

describe('estimasi waktu baca', () => {
  it('teks kosong tidak menampilkan apa-apa', () => {
    expect(readingMinutes('')).toBe(0);
    expect(readingMinutes('   \n ')).toBe(0);
    expect(readingMinutes(null)).toBe(0);
    expect(readingLabel('')).toBe('');
  });
  it('dibulatkan ke atas, minimal 1 menit', () => {
    expect(readingMinutes(words(1))).toBe(1);
    expect(readingMinutes(words(200))).toBe(1);
    expect(readingMinutes(words(201))).toBe(2);
    expect(readingMinutes(words(1200))).toBe(6);
  });
  it('label berbahasa Indonesia', () => {
    expect(readingLabel(words(1200))).toBe('6 menit baca');
  });
  it('baris baru dan spasi ganda dihitung sebagai satu pemisah', () => {
    expect(readingMinutes('a\n\n  b\tc')).toBe(1);
  });
});

describe('artikel terkait', () => {
  const cur = E('cur', { category: 'Docking', tags: ['Sea trial', 'Propeller'] });

  it('skor: tag sama bernilai 2, kategori sama bernilai 1', () => {
    expect(relatedScore(cur, E('x', { tags: ['sea trial'] }))).toBe(2); // huruf besar/kecil diabaikan
    expect(relatedScore(cur, E('x', { category: 'Docking' }))).toBe(1);
    expect(relatedScore(cur, E('x', { category: 'Docking', tags: ['propeller', 'Sea trial'] }))).toBe(5);
  });
  it('kategori "Umum" tidak dihitung sebagai topik yang sama', () => {
    expect(relatedScore(E('a', { category: 'Umum' }), E('b', { category: 'Umum' }))).toBe(0);
  });
  it('tag ganda di satu entri tidak menggandakan skor', () => {
    expect(relatedScore(E('a', { tags: ['x'] }), E('b', { tags: ['x', 'X', ' x '] }))).toBe(2);
  });
  it('urut dari yang paling mirip; seri: yang terbaru; maksimal 3 secara bawaan', () => {
    const all = [
      cur,
      E('lama', { tags: ['sea trial'], created_at: '2026-01-01T00:00:00Z' }),
      E('baru', { tags: ['sea trial'], created_at: '2026-12-01T00:00:00Z' }),
      E('top', { category: 'Docking', tags: ['sea trial', 'propeller'] }),
      E('kat', { category: 'Docking' }),
      E('tak-mirip', { category: 'Annual' }),
    ];
    expect(relatedEntries(cur, all, { canSeeMembers: false }).map((e) => e.id)).toEqual(['top', 'baru', 'lama']);
    expect(relatedEntries(cur, all, { canSeeMembers: false, limit: 4 }).map((e) => e.id)).toEqual(['top', 'baru', 'lama', 'kat']);
  });
  it('entri itu sendiri dan yang tidak mirip tidak muncul; tanpa kemiripan = daftar kosong', () => {
    expect(relatedEntries(cur, [cur, E('a', { category: 'Annual' })], { canSeeMembers: true })).toEqual([]);
  });
  it('belum disetujui, ditolak, dan "Hanya saya" tidak pernah muncul', () => {
    const all = [
      E('pending', { tags: ['sea trial'], status: 'pending' }),
      E('rejected', { tags: ['sea trial'], status: 'rejected' }),
      E('private', { tags: ['sea trial'], visibility: 'private' }),
      E('ok', { tags: ['sea trial'] }),
    ];
    expect(relatedEntries(cur, all, { canSeeMembers: true }).map((e) => e.id)).toEqual(['ok']);
  });
  it('entri "Anggota" hanya untuk pembaca yang login', () => {
    const all = [E('anggota', { tags: ['sea trial'], visibility: 'members' }), E('publik', { tags: ['sea trial'] })];
    expect(relatedEntries(cur, all, { canSeeMembers: false }).map((e) => e.id)).toEqual(['publik']);
    expect(relatedEntries(cur, all, { canSeeMembers: true }).map((e) => e.id).sort()).toEqual(['anggota', 'publik']);
  });
  it('tag kosong / null tidak error', () => {
    const a = { ...E('a'), tags: null };
    expect(relatedEntries(a, [E('b', { tags: null })], { canSeeMembers: true })).toEqual([]);
  });
});

describe('bagikan', () => {
  it('hanya entri disetujui dan publik yang boleh dibagikan', () => {
    expect(isShareable({ status: 'approved', visibility: 'public' })).toBe(true);
    expect(isShareable({ status: 'approved', visibility: 'members' })).toBe(false);
    expect(isShareable({ status: 'approved', visibility: 'private' })).toBe(false);
    expect(isShareable({ status: 'pending', visibility: 'public' })).toBe(false);
  });
  it('alamat entri', () => {
    expect(entryPath('abc-1')).toBe('/bulletin?e=abc-1');
    expect(entryUrl('https://rdk.example', 'abc-1')).toBe('https://rdk.example/bulletin?e=abc-1');
  });
  it('tautan WhatsApp memuat judul dan alamat yang di-encode', () => {
    const u = whatsappUrl('https://rdk.example/bulletin?e=1', 'Capping & Bevel');
    expect(u.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(u.slice('https://wa.me/?text='.length))).toBe('Capping & Bevel\nhttps://rdk.example/bulletin?e=1');
    expect(u).not.toContain(' ');
  });
});
