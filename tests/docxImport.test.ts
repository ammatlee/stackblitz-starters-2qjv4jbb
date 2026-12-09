import { afterEach, describe, expect, it, vi } from 'vitest';
import { docxToHtml } from '../lib/docxImport';

/** Zip minimal tanpa kompresi (method 0) dengan satu atau lebih berkas, cukup untuk pembaca zip di docxImport. */
function storedZip(files: Record<string, string>): Uint8Array {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nm = enc.encode(name);
    const data = enc.encode(text);
    const lh = new DataView(new ArrayBuffer(30 + nm.length + data.length));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint32(18, data.length, true);
    lh.setUint32(22, data.length, true);
    lh.setUint16(26, nm.length, true);
    const local = new Uint8Array(lh.buffer);
    local.set(nm, 30);
    local.set(data, 30 + nm.length);
    const ch = new DataView(new ArrayBuffer(46 + nm.length));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint32(20, data.length, true);
    ch.setUint32(24, data.length, true);
    ch.setUint16(28, nm.length, true);
    ch.setUint32(42, offset, true);
    const central = new Uint8Array(ch.buffer);
    central.set(nm, 46);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const cdSize = centrals.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, centrals.length, true);
  end.setUint16(10, centrals.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, offset, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let p = 0;
  for (const part of [...locals, ...centrals, new Uint8Array(end.buffer)]) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

const fileOf = (bytes: Uint8Array, name = 'x.docx') => new File([bytes as BlobPart], name);
const noSave = async () => {
  throw new Error('tidak boleh dipanggil');
};

describe('docxToHtml — penanganan berkas yang salah', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('berkas yang bukan zip ditolak dengan pesan berbahasa Indonesia', async () => {
    await expect(docxToHtml(fileOf(new TextEncoder().encode('ini hanya teks biasa, bukan Word')), noSave)).rejects.toThrow('Ini bukan file Word (.docx) yang valid.');
  });

  it('berkas kosong ditolak', async () => {
    await expect(docxToHtml(fileOf(new Uint8Array(0)), noSave)).rejects.toThrow(/bukan file Word/);
  });

  it('zip tanpa word/document.xml ditolak: isi dokumen tidak ditemukan', async () => {
    const zip = storedZip({ 'readme.txt': 'halo' });
    await expect(docxToHtml(fileOf(zip), noSave)).rejects.toThrow('Isi dokumen tidak ditemukan');
  });

  it('peramban tanpa DecompressionStream: pesan agar memperbarui peramban', async () => {
    vi.stubGlobal('DecompressionStream', undefined);
    await expect(docxToHtml(fileOf(storedZip({ 'a.txt': 'x' })), noSave)).rejects.toThrow('Perbarui Chrome atau Safari');
  });

  it('gambar tidak diunggah bila dokumen ditolak', async () => {
    let called = 0;
    await expect(docxToHtml(fileOf(storedZip({ 'a.txt': 'x' })), async () => (called++, 'u'))).rejects.toThrow();
    expect(called).toBe(0);
  });
});
