// Unduh pdf.js ke public/pdfjs/ supaya penampil tidak bergantung pada CDN.
// Jalankan sekali: npm run pdfjs:fetch, lalu commit folder public/pdfjs/.
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const VERSION = '3.11.174'; // samakan dengan PDFJS_VERSION di lib/pdfjs.ts
const BASE = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${VERSION}/`;
const FILES = ['pdf.min.js', 'pdf.worker.min.js'];

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'pdfjs');
await mkdir(out, { recursive: true });

for (const f of FILES) {
  const r = await fetch(BASE + f);
  if (!r.ok) throw new Error(`Gagal mengunduh ${f}: HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 10000) throw new Error(`${f} terlalu kecil (${buf.length} byte), unduhan tidak valid.`);
  await writeFile(join(out, f), buf);
  console.log(`OK ${f} (${Math.round(buf.length / 1024)} KB)`);
}
