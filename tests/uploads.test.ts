import { beforeEach, describe, expect, it, vi } from 'vitest';

// Storage tiruan: mencatat bucket dan path yang dihapus, serta jawaban tautan bertanda waktu.
const h = vi.hoisted(() => {
  const removed: { bucket: string; paths: string[] }[] = [];
  const state = { throwFor: '' as string, signed: { data: { signedUrl: 'https://x/signed' } as { signedUrl: string } | null, error: null as { message: string } | null }, signCalls: [] as unknown[][] };
  const supabase = {
    storage: {
      from: (bucket: string) => ({
        remove: (paths: string[]) => {
          if (state.throwFor === bucket) return Promise.reject(new Error('jaringan putus'));
          removed.push({ bucket, paths });
          return Promise.resolve({ data: [], error: null });
        },
        createSignedUrl: (...a: unknown[]) => {
          state.signCalls.push([bucket, ...a]);
          return Promise.resolve(state.signed);
        },
      }),
    },
  };
  return { removed, state, supabase };
});
vi.mock('../lib/supabase', () => ({ supabase: h.supabase }));

import { BUCKET, PRIVATE_BUCKET, attachmentUrl, pathsInHtml, removeAttachments, removeFiles } from '../lib/uploads';
import type { Attachment } from '../lib/uploads';

const SB = 'https://abc.supabase.co/storage/v1/object/public/' + BUCKET + '/';
const att = (o: Partial<Attachment> = {}): Attachment => ({ name: 'a.pdf', path: 'u1/a.pdf', url: 'https://old/a.pdf', size: 10, type: 'application/pdf', ...o });

beforeEach(() => {
  h.removed.length = 0;
  h.state.throwFor = '';
  h.state.signed = { data: { signedUrl: 'https://x/signed' }, error: null };
  h.state.signCalls.length = 0;
});

describe('pathsInHtml — gambar di dalam isi entri (dasar penghapusan file yatim)', () => {
  it('kosong / null menghasilkan daftar kosong', () => {
    expect(pathsInHtml(null)).toEqual([]);
    expect(pathsInHtml(undefined)).toEqual([]);
    expect(pathsInHtml('')).toEqual([]);
    expect(pathsInHtml('<p>tanpa gambar</p>')).toEqual([]);
  });
  it('mengambil path dari alamat publik, berhenti di tanda kutip, spasi, "?" dan tanda kurung sudut', () => {
    const html = `<img src="${SB}u1/a.png"><img src='${SB}u1/b.jpg?t=1'> <a href=${SB}u1/c.webp>x</a><img src="${SB}u1/d.png"/>`;
    expect(pathsInHtml(html)).toEqual(['u1/a.png', 'u1/b.jpg', 'u1/c.webp', 'u1/d.png']);
  });
  it('nama berkas yang di-encode dikembalikan ke aslinya', () => {
    expect(pathsInHtml(`<img src="${SB}u1/foto%20kapal%20%281%29.png">`)).toEqual(['u1/foto kapal (1).png']);
  });
  it('encoding rusak tidak membuat error (path dipakai apa adanya)', () => {
    expect(pathsInHtml(`<img src="${SB}u1/%E0%A4%A.png">`)).toEqual(['u1/%E0%A4%A.png']);
  });
  it('gambar dari bucket lain atau situs lain tidak ikut (tidak boleh ikut terhapus)', () => {
    const html = `<img src="https://abc.supabase.co/storage/v1/object/public/bucket-lain/x.png"><img src="https://situs-lain.com/${BUCKET}/y.png">`;
    expect(pathsInHtml(html)).toEqual([]);
  });
  it('dipanggil berulang tetap konsisten (tanpa sisa keadaan regex)', () => {
    const html = `<img src="${SB}u1/a.png">`;
    expect(pathsInHtml(html)).toEqual(['u1/a.png']);
    expect(pathsInHtml(html)).toEqual(['u1/a.png']);
  });
});

describe('removeAttachments / removeFiles', () => {
  it('lampiran lama (publik) dan baru (privat) dihapus dari bucket masing-masing', async () => {
    await removeAttachments([att({ path: 'u1/lama.pdf' }), att({ path: 'u1/baru.pdf', bucket: PRIVATE_BUCKET }), att({ path: 'u1/lama2.pdf' })]);
    expect(h.removed).toEqual([
      { bucket: BUCKET, paths: ['u1/lama.pdf', 'u1/lama2.pdf'] },
      { bucket: PRIVATE_BUCKET, paths: ['u1/baru.pdf'] },
    ]);
  });
  it('daftar kosong: tidak memanggil Storage sama sekali', async () => {
    await removeAttachments([]);
    await removeFiles([]);
    expect(h.removed).toEqual([]);
  });
  it('satu bucket gagal tidak menghentikan bucket lain dan tidak melempar galat', async () => {
    h.state.throwFor = BUCKET;
    await removeAttachments([att({ path: 'a' }), att({ path: 'b', bucket: PRIVATE_BUCKET })]);
    expect(h.removed).toEqual([{ bucket: PRIVATE_BUCKET, paths: ['b'] }]);
  });
  it('removeFiles menghapus dari bucket gambar dan tidak melempar galat saat gagal', async () => {
    await removeFiles(['u1/a.png', 'u1/b.png']);
    expect(h.removed).toEqual([{ bucket: BUCKET, paths: ['u1/a.png', 'u1/b.png'] }]);
    h.state.throwFor = BUCKET;
    await removeFiles(['x']); // tidak melempar
  });
});

describe('attachmentUrl', () => {
  it('lampiran lama memakai alamat tersimpan, tanpa menghubungi Storage', async () => {
    expect(await attachmentUrl(att())).toBe('https://old/a.pdf');
    expect(h.state.signCalls).toHaveLength(0);
  });
  it('lampiran baru (privat) memakai tautan bertanda waktu 1 jam', async () => {
    expect(await attachmentUrl(att({ bucket: PRIVATE_BUCKET }))).toBe('https://x/signed');
    expect(h.state.signCalls).toEqual([[PRIVATE_BUCKET, 'u1/a.pdf', 3600]]);
  });
  it('akses ditolak: pesan berbahasa Indonesia yang menyuruh masuk', async () => {
    h.state.signed = { data: null, error: { message: 'Object not found' } };
    await expect(attachmentUrl(att({ bucket: PRIVATE_BUCKET }))).rejects.toThrow(/Lampiran tidak bisa dibuka: Object not found\. Masuk dulu/);
  });
});
