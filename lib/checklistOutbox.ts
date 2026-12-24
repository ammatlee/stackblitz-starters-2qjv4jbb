// Isian checklist proyek yang BELUM sampai di server (mis. sinyal putus di galangan). Disimpan di perangkat tanpa batas
// waktu sampai terkirim, supaya pembacaan data server yang lebih lama tidak menimpanya. Bila server ternyata sudah diubah
// dari tempat lain, isian perangkat dipindah ke "cadangan" dan pengguna yang memilih; tidak ada yang dibuang diam-diam.
import { canonicalJson } from './checklistStore';

const OUTBOX = 'checklist-outbox:v1:';
const STASH = 'checklist-stash:v1:';

export type Unsent = {
  data: unknown;
  /** Versi baris server saat isian ini dibuat: null = baris belum ada, undefined = server belum sempat terbaca. */
  base?: number | null;
};

function read(key: string): Unsent | null {
  try {
    const raw = window.localStorage.getItem(key);
    const d = raw ? (JSON.parse(raw) as Unsent | null) : null;
    return d && typeof d === 'object' && d.data !== undefined ? d : null;
  } catch {
    return null;
  }
}

function write(key: string, v: Unsent | null): void {
  try {
    if (v) window.localStorage.setItem(key, JSON.stringify(v));
    else window.localStorage.removeItem(key);
  } catch {
    /* penyimpanan penuh atau diblokir */
  }
}

export const readUnsent = (key: string) => read(OUTBOX + key);
export const writeUnsent = (key: string, v: Unsent | null) => write(OUTBOX + key, v);
export const readStash = (key: string) => read(STASH + key);
export const writeStash = (key: string, v: Unsent | null) => write(STASH + key, v);

/**
 * Apa yang dilakukan dengan isian belum terkirim setelah server terbaca:
 *  - synced: server sudah berisi sama, cukup dibuang dari antrean
 *  - send  : server belum berubah sejak isian dibuat (atau yang terbaca salinan lama di HP), kirim
 *  - ask   : server sudah diubah dari tempat lain, pengguna yang memilih
 */
export function decideUnsent(u: Unsent, serverData: unknown, serverVersion: number | null): 'synced' | 'send' | 'ask' {
  if (serverData != null && canonicalJson(serverData) === canonicalJson(u.data)) return 'synced';
  if (serverVersion === null) return 'send';
  if (typeof u.base !== 'number') return 'ask';
  return serverVersion <= u.base ? 'send' : 'ask';
}
