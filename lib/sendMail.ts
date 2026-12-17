/**
 * Pengirim email untuk script CI (scripts/send-reminders.ts, scripts/send-approvals.ts). TIDAK dipakai oleh aplikasi web.
 * Pilih SATU cara kirim lewat variabel lingkungan; bila SMTP_USER dan SMTP_PASS terisi, SMTP yang dipakai:
 *   (a) Gmail/SMTP: SMTP_USER (alamat Gmail), SMTP_PASS (App Password), opsional SMTP_HOST (bawaan smtp.gmail.com), SMTP_PORT (bawaan 465), MAIL_FROM
 *   (b) Resend: RESEND_API_KEY, MAIL_FROM (domain pengirim harus terverifikasi; tanpa itu Resend hanya mengirim ke pemilik akunnya)
 */
import { sendSmtp } from './smtpMail';

const need = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Variabel ${k} belum diisi.`);
  return v;
};

export async function sendMail(to: string, subject: string, text: string, html: string): Promise<void> {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (user && pass) {
    const from = process.env.MAIL_FROM?.trim() || `RDK <${user}>`;
    await sendSmtp({ host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com', port: Number(process.env.SMTP_PORT) || 465, user, pass }, { from, to, subject, text, html });
    return;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${need('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: need('MAIL_FROM'), to: [to], subject, text, html }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}
