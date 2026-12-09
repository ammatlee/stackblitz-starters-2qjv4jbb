/* Logika murni komentar Bulletin (tanpa React/Supabase). Dites di tests/bulletinComments.test.ts.
   Tabelnya: sql/bulletin_comments.sql (opsional: tanpa SQL itu bagian komentar tersembunyi). */
import { fmtDateId } from './dateFmt';

export const COMMENT_MAX = 1000;
export const NAME_MAX = 60;

export type CommentRow = { id: string; bulletin_id: string; author: string; author_name: string; body: string; created_at: string };

export type CleanResult = { ok: true; text: string } | { ok: false; error: string };

/** Rapikan komentar: baris baru seragam, spasi pinggir dibuang, maksimal satu baris kosong berturut-turut. */
export function cleanComment(raw: string): CleanResult {
  const text = (raw ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) return { ok: false, error: 'Komentar tidak boleh kosong.' };
  if (text.length > COMMENT_MAX) return { ok: false, error: `Komentar maksimal ${COMMENT_MAX} huruf (sekarang ${text.length}).` };
  return { ok: true, text };
}

/** Komentar hanya untuk entri yang sudah disetujui dan bukan "Hanya saya". */
export const commentsEnabled = (e: { status: string; visibility: string }) => e.status === 'approved' && e.visibility !== 'private';

/** Boleh menulis: sudah login, akun disetujui (atau admin), dan entrinya membuka komentar. */
export const canWriteComment = (a: { loggedIn: boolean; approved: boolean; isAdmin: boolean }) => a.loggedIn && (a.approved || a.isAdmin);

/** Hapus: penulisnya sendiri atau admin. */
export const canDeleteComment = (c: { author: string }, userId: string | undefined, isAdmin: boolean) => !!userId && (isAdmin || c.author === userId);

/** Nama tampilan: bagian email sebelum "@" (maks. 60 huruf); tanpa email = "Anggota". */
export function authorNameOf(user: { email?: string | null } | null | undefined): string {
  const local = (user?.email ?? '').split('@')[0].trim();
  return (local || 'Anggota').slice(0, NAME_MAX);
}

/** Tabel komentar belum dibuat (SQL belum dijalankan): bagian komentar disembunyikan, bukan dianggap galat. */
export function isMissingTableError(err: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true;
  return /bulletin_comments/i.test(err.message ?? '') && /(does not exist|schema cache|could not find)/i.test(err.message ?? '');
}

/** "09/12/2026 08:16" (jam dan tanggal perangkat). */
export function fmtCommentTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return fmtDateId(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
