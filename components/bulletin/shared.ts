import type { Attachment } from '../../lib/uploads';
import { pathsInHtml } from '../../lib/uploads';

/* Tipe, konstanta, dan fungsi kecil bersama untuk halaman Bulletin. */
export type Visibility = 'private' | 'members' | 'public';
export type Status = 'pending' | 'approved' | 'rejected';
export type Entry = {
  id: string;
  owner: string;
  title: string;
  kind: string;
  category: string | null;
  tags: string[];
  body: string;
  body_html?: string | null; // tidak ikut dimuat di daftar; diambil saat entri dibuka (undefined = belum diambil)
  summary: string | null;
  cover_url: string | null;
  attachments: Attachment[] | null;
  visibility: Visibility;
  remind_on: string | null;
  pinned: boolean;
  status: Status;
  review_note: string | null;
  created_at: string;
  updated_at: string;
};

// kolom untuk daftar: tanpa body_html (kolom terberat); isi lengkap diambil saat entri dibuka atau diubah
export const LIST_COLS = 'id,owner,title,kind,category,tags,body,summary,cover_url,attachments,visibility,remind_on,pinned,status,review_note,created_at,updated_at';

export const KINDS: [string, string][] = [['catatan', 'Catatan'], ['materi', 'Materi'], ['pengingat', 'Pengingat']];
export const CATS = ['Umum', 'Annual', 'Intermediate', 'Renewal', 'Docking', 'Clearance', 'Regulasi', 'Keselamatan'];
export const VIS: [Visibility, string][] = [['private', 'Hanya saya'], ['members', 'Anggota (login)'], ['public', 'Publik']];
export const VIS_TONE: Record<Visibility, string> = {
  private: 'bg-slate-100 text-slate-700',
  members: 'bg-sky-100 text-sky-800',
  public: 'bg-emerald-100 text-emerald-800',
};
export const STATUS_LABEL: Record<Status, string> = { pending: 'Menunggu persetujuan', approved: 'Disetujui', rejected: 'Ditolak' };
export const STATUS_TONE: Record<Status, string> = { pending: 'bg-amber-100 text-amber-900', approved: 'bg-emerald-100 text-emerald-800', rejected: 'bg-rose-100 text-rose-800' };
// hanya alamat http(s) yang boleh jadi tautan lampiran (mencegah alamat berbahaya dari data yang dibuat manual)
export const EMPTY = { title: '', kind: 'catatan', category: 'Umum', tags: '', body: '', body_html: '', summary: '', cover_url: '', attachments: [] as Attachment[], visibility: 'private' as Visibility, remind_on: '', pinned: false };

export const inp = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/25';
export const dmy = (s: string | null) => (s ? s.slice(0, 10).split('-').reverse().join('.') : '');
export type Form = typeof EMPTY;

// gambar pertama di isi yang tersimpan di bucket kita: dipakai sebagai sampul bila sampul tidak diisi
export const firstOwnImg = (html: string): string => {
  const re = /<img[^>]+src="([^"]+)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html || ''))) if (pathsInHtml(m[1]).length > 0) return m[1].replace(/&amp;/g, '&');
  return '';
};
// ringkasan otomatis: paragraf pertama yang cukup panjang (maks. 300 huruf)
export const autoSummary = (text: string): string => {
  const lines = (text || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const line = lines.find((l) => l.length >= 40) || lines[0] || '';
  return line.length > 300 ? line.slice(0, 297).replace(/\s+\S*$/, '') + '…' : line;
};

export type Msg = { k: 'err' | 'ok'; t: string };
export const kindLabel = (k: string) => KINDS.find((x) => x[0] === k)?.[1];
