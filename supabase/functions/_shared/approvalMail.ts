/**
 * Isi email "akun disetujui admin" (fungsi murni, tanpa Deno/Node/React).
 * Satu sumber: dipakai Edge Function supabase/functions/approval-mail dan dites di tests/approvalMail.test.ts.
 * Impor di Edge Function memakai akhiran .ts (aturan Deno); jangan menambah impor lain ke file ini.
 */
export const DEFAULT_APP_URL = 'https://rdk-class.pages.dev';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Tautan halaman masuk. appUrl kosong atau bukan http(s) memakai DEFAULT_APP_URL; garis miring di ujung dibuang. */
export function loginUrl(appUrl?: string | null): string {
  const raw = (appUrl ?? '').trim();
  const base = /^https?:\/\/[^\s]+$/i.test(raw) ? raw : DEFAULT_APP_URL;
  return base.replace(/\/+$/, '') + '/login';
}

export type ApprovalMail = { subject: string; text: string; html: string };

export function buildApprovalMail(email: string, appUrl?: string | null): ApprovalMail {
  const url = loginUrl(appUrl);
  const subject = 'Akun RDK Anda sudah disetujui';
  const text = [
    'Kabar baik: akun RDK Anda sudah disetujui admin.',
    '',
    `Akun: ${email}`,
    'Anda sekarang bisa masuk dan membuka data lewat tautan ini:',
    url,
    '',
    'Email ini dikirim otomatis, tidak perlu dibalas. Bila Anda tidak merasa mendaftar di RDK, abaikan email ini.',
  ].join('\n');
  const html =
    '<div style="font-family:system-ui,sans-serif;font-size:14px;color:#0f172a">' +
    '<h2 style="margin:0 0 8px">Akun RDK Anda sudah disetujui</h2>' +
    `<p style="margin:0 0 4px">Kabar baik: akun <b>${esc(email)}</b> sudah disetujui admin.</p>` +
    '<p style="margin:0 0 16px">Anda sekarang bisa masuk dan membuka data.</p>' +
    `<p style="margin:0 0 16px"><a href="${esc(url)}" style="display:inline-block;background:#0d9488;color:#ffffff;text-decoration:none;font-weight:600;padding:10px 20px;border-radius:8px">Masuk ke RDK</a></p>` +
    `<p style="margin:0 0 16px;color:#475569;font-size:12px">Bila tombol tidak berfungsi, salin tautan ini ke browser:<br>${esc(url)}</p>` +
    '<p style="margin:0;color:#64748b;font-size:12px">Email ini dikirim otomatis, tidak perlu dibalas. Bila Anda tidak merasa mendaftar di RDK, abaikan email ini.</p>' +
    '</div>';
  return { subject, text, html };
}
