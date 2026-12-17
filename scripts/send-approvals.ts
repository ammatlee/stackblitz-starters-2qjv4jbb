/**
 * Mengirim email "akun disetujui" ke semua akun yang sudah disetujui admin tetapi belum diberi tahu.
 * Dijalankan oleh .github/workflows/approvals.yml: dipicu Edge Function approval-mail begitu admin menekan Setujui,
 * dan sekali sehari sebagai jaring pengaman. Tidak dipakai oleh aplikasi web.
 *
 * Variabel lingkungan (GitHub: Settings → Secrets and variables → Actions):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   sama dengan pengingat mingguan
 *   SMTP_USER, SMTP_PASS (Gmail App Password) atau RESEND_API_KEY + MAIL_FROM; lihat lib/sendMail.ts
 *   APP_URL                                    (opsional) alamat aplikasi, mis. https://rdk-class.pages.dev
 *   DRY_RUN=1                                  hanya mencetak, tidak mengirim
 * Saklar halaman Admin (app_settings.email_approval): bila bukan 'on', atau gagal dibaca, TIDAK ada email yang dikirim.
 */
import { createClient } from '@supabase/supabase-js';
import { fetchAllRows } from '../lib/fetchAll';
import { runApprovals } from '../lib/approvalRun';
import type { PendingAccount } from '../lib/approvalRun';
import { sendMail } from '../lib/sendMail';

const need = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Variabel ${k} belum diisi.`);
  return v;
};

async function main() {
  const dry = process.env.DRY_RUN === '1';
  const sb = createClient(need('SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

  const st = await sb.from('app_settings').select('value').eq('key', 'email_approval').maybeSingle();
  if (st.error) throw new Error(`Gagal membaca pengaturan: ${st.error.message}. Tidak ada email yang dikirim.`);
  if (st.data?.value !== 'on') {
    console.log('Email akun disetujui dinonaktifkan di halaman Admin. Tidak ada yang dikirim.');
    return;
  }

  const res = await runApprovals(
    {
      listPending: async () => {
        const r = await fetchAllRows((f, t) => sb.from('profiles').select('user_id,email').eq('approved', true).is('approval_notified_at', null).order('user_id').range(f, t));
        if (r.error) throw new Error(`Gagal membaca profil: ${r.error.message}. Tidak ada email yang dikirim.`);
        return r.data as unknown as PendingAccount[];
      },
      claim: async (id) => {
        const r = await sb.from('profiles').update({ approval_notified_at: new Date().toISOString() }).eq('user_id', id).eq('approved', true).is('approval_notified_at', null).select('user_id');
        if (r.error) throw new Error(`Gagal menandai: ${r.error.message}`);
        return (r.data?.length ?? 0) > 0;
      },
      release: async (id) => {
        await sb.from('profiles').update({ approval_notified_at: null }).eq('user_id', id);
      },
      send: (to, mail) => sendMail(to, mail.subject, mail.text, mail.html),
      log: (m) => console.log(m),
    },
    { dry, max: 50, appUrl: process.env.APP_URL },
  );
  console.log(`Selesai: ${res.sent} terkirim, ${res.failed} gagal, ${res.skipped} dilewati.`);
  if (res.failed) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
