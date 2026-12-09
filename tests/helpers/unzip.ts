/* Pembaca zip minimal untuk tes (berkas .docx = zip). Tanpa pustaka tambahan: memakai zlib bawaan Node.
   Membaca daftar isi (central directory), lalu mengembalikan isi tiap berkas sebagai byte. */
import { inflateRawSync } from 'node:zlib';

export type ZipFiles = Record<string, Uint8Array>;

export async function readZip(blob: Blob): Promise<ZipFiles> {
  const buf = Buffer.from(await blob.arrayBuffer());
  // End Of Central Directory: tanda 0x06054b50, dicari dari belakang
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('bukan berkas zip');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out: ZipFiles = {};
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('daftar isi zip rusak');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(local + 26);
    const lExtraLen = buf.readUInt16LE(local + 28);
    const start = local + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + csize);
    out[name] = new Uint8Array(method === 0 ? raw : inflateRawSync(raw));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

export const textOf = (files: ZipFiles, name: string): string => {
  const f = files[name];
  if (!f) throw new Error('tidak ada berkas ' + name + ' di dalam zip; isinya: ' + Object.keys(files).join(', '));
  return Buffer.from(f).toString('utf8');
};

const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** Teks polos dari document.xml: tiap paragraf (<w:p>) satu baris, isi <w:t> disambung. */
export function paragraphsOf(xml: string): string[] {
  const out: string[] = [];
  const re = /<w:p[ >][\s\S]*?<\/w:p>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const t = Array.from(m[0].matchAll(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>/g))
      .map((x) => decode(x[1]))
      .join('');
    out.push(t);
  }
  return out;
}
