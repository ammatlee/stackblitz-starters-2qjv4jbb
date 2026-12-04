// Pemuat pdf.js untuk penampil dan penghitung halaman.
// Salinan sendiri di /pdfjs/ dipakai lebih dulu (isi dengan `npm run pdfjs:fetch`); CDN hanya cadangan bila salinan itu belum ada.

export const PDFJS_VERSION = '3.11.174';
const SOURCES = ['/pdfjs/', 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/' + PDFJS_VERSION + '/'];

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

let loader: Promise<any> | null = null;

function inject(base: string): Promise<any> {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = base + 'pdf.min.js';
    s.onload = () => {
      const lib = window.pdfjsLib;
      if (!lib) {
        s.remove();
        rej(new Error('Pustaka PDF tidak dikenali.'));
        return;
      }
      lib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
      res(lib);
    };
    s.onerror = () => {
      s.remove();
      rej(new Error('Pustaka PDF gagal dimuat.'));
    };
    document.head.appendChild(s);
  });
}

export function loadPdfJs(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Hanya bisa dijalankan di peramban.'));
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!loader) {
    const p = (async () => {
      for (const base of SOURCES) {
        try {
          return await inject(base);
        } catch {
          /* coba sumber berikutnya */
        }
      }
      throw new Error('Pustaka PDF gagal dimuat. Periksa koneksi internet.');
    })();
    loader = p;
    p.catch(() => {
      loader = null;
    });
  }
  return loader;
}

/** Jumlah halaman PDF; undefined bila tidak bisa dihitung (unggahan tetap jalan tanpa angka ini). */
export async function countPdfPages(file: Blob): Promise<number | undefined> {
  try {
    const lib = await loadPdfJs();
    const doc = await lib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    const n = doc.numPages;
    try {
      doc.destroy();
    } catch {
      /* abaikan */
    }
    return typeof n === 'number' && n > 0 ? n : undefined;
  } catch {
    return undefined;
  }
}
