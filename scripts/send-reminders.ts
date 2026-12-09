/**
 * Mengirim email pengingat mingguan: satu email per pemilik data (survei lewat batas / segera jatuh tempo + pengingat Bulletin).
 * Dijalankan oleh .github/workflows/reminders.yml (jadwal mingguan) atau manual. Tidak dipakai oleh aplikasi web.
 *
 * Variabel lingkungan (di GitHub: Settings → Secrets and variables → Actions):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   kunci service role: HANYA di secret CI, jangan di NEXT_PUBLIC_*
 *   Pilih SATU cara kirim:
 *   (a) Gmail/SMTP: SMTP_USER (alamat Gmail), SMTP_PASS (App Password), opsional SMTP_HOST (bawaan smtp.gmail.com), SMTP_PORT (bawaan 465), MAIL_FROM
 *   (b) Resend: RESEND_API_KEY, MAIL_FROM (mis. "RDK <rdk@domain-anda.id>")
 *   Bila SMTP_USER dan SMTP_PASS terisi, SMTP yang dipakai.
 *   APP_URL                                    (opsional) tautan "Buka aplikasi"
 *   DRY_RUN=1                                  hanya mencetak ringkasan, tidak mengirim
 *   TEST_TO=email@anda                         mode tes: semua email dialihkan ke alamat ini (maks. 3), saklar Admin diabaikan
 * Saklar di halaman Admin (tabel app_settings, kunci email_reminders): bila bukan 'on', atau gagal dibaca, TIDAK ada email yang dikirim.
 * Isi email bisa dipilih di Admin: email_reminders_reports (laporan) dan email_reminders_surveys (survei); bila barisnya tidak ada, dianggap aktif. Pengingat Bulletin selalu ikut.
 * Prinsip yang sama dengan aplikasi: bila kapal, agenda selesai, atau pembaruan manual gagal dibaca, TIDAK ada email yang dikirim
 * (status dari data kosong menyesatkan).
 */
import { createClient } from '@supabase/supabase-js';
import { fetchAllRows } from '../lib/fetchAll';
import { buildFleet } from '../lib/fleet';
import type { AgInput, EvInput, VesselInput } from '../lib/fleet';
import { plansQuery, withPlans } from '../lib/shaftPlans';
import type { PlanRow } from '../lib/shaftPlans';
import { sendSmtp } from '../lib/smtpMail';
import { digestsByOwner, pendingReports } from '../lib/reminderDigest';
import type { DigestReminder, ReportLine, ReportRow } from '../lib/reminderDigest';

const need = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Variabel ${k} belum diisi.`);
  return v;
};

async function send(to: string, subject: string, text: string, html: string): Promise<void> {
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

async function main() {
  const dry = process.env.DRY_RUN === '1';
  const testTo = (process.env.TEST_TO ?? '').trim();
  const sb = createClient(need('SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  const setting = await sb.from('app_settings').select('key,value').in('key', ['email_reminders', 'email_reminders_reports', 'email_reminders_surveys']);
  const setVal = (k: string) => (setting.data as { key: string; value: string }[] | null)?.find((r) => r.key === k)?.value;
  const inclReports = setVal('email_reminders_reports') !== 'off';
  const inclSurveys = setVal('email_reminders_surveys') !== 'off';
  if (setting.error) throw new Error(`Gagal membaca pengaturan pengingat: ${setting.error.message}. Tidak ada email yang dikirim.`);
  if (testTo) {
    console.log(`MODE TES: semua email dialihkan ke ${testTo} (maks. 3 email; saklar utama Admin diabaikan, pilihan isi email tetap dipakai).`);
  } else if (setVal('email_reminders') !== 'on') {
    console.log('Pengingat email dinonaktifkan di halaman Admin.');
    if (!dry) return;
    console.log('(dry run tetap dilanjutkan sebagai pratinjau; tidak ada email yang dikirim)');
  }
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [v, a, m, pl, p, b, rp] = await Promise.all([
    fetchAllRows((f, t) => sb.from('vessels').select('*').order('name').order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('agendas').select('vessel_id,agenda_no,surveys,inspection_start,inspection_completion,scenario,finished_at').eq('finished', true).order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('vessel_events').select('*').order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('agendas').select(plansQuery).eq('finished', true).order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('profiles').select('user_id,email,approved').order('user_id').range(f, t)),
    fetchAllRows((f, t) => sb.from('bulletins').select('id,owner,title,remind_on').not('remind_on', 'is', null).order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('agendas').select('id,owner,agenda_no,inspection_completion,report_done:data->>reportDone,visits:data->visits,vessels(name)').eq('finished', true).not('inspection_completion', 'is', null).order('id').range(f, t)),
  ]);
  const bad = v.error ? ['kapal', v.error] : a.error ? ['agenda selesai', a.error] : m.error ? ['pembaruan manual', m.error] : p.error ? ['profil', p.error] : b.error ? ['Bulletin', b.error] : rp.error ? ['laporan', rp.error] : null;
  if (bad) throw new Error(`Gagal membaca ${bad[0]}: ${(bad[1] as { message: string }).message}. Tidak ada email yang dikirim.`);

  const vessels = v.data as unknown as VesselInput[];
  const ags = withPlans(a.data as unknown as AgInput[], (pl.error ? [] : pl.data) as unknown as PlanRow[]);
  const items = inclSurveys ? buildFleet(vessels, ags, m.data as unknown as EvInput[], today) : [];

  const emails: Record<string, string> = {};
  for (const r of p.data as { user_id: string; email: string | null; approved: boolean }[]) if (r.approved && r.email) emails[r.user_id] = r.email;
  const rem: Record<string, DigestReminder[]> = {};
  for (const r of b.data as (DigestReminder & { owner: string })[]) (rem[r.owner] ??= []).push(r);

  type RawReport = { id: string; owner: string; agenda_no: string; inspection_completion: string | null; report_done: string | null; visits: unknown; vessels: { name: string } | { name: string }[] | null };
  const repRows: ReportRow[] = (rp.data as unknown as RawReport[]).map((r) => ({
    id: r.id,
    owner: r.owner,
    agendaNo: r.agenda_no,
    vessel: (Array.isArray(r.vessels) ? r.vessels[0] : r.vessels)?.name ?? '',
    completion: r.inspection_completion,
    reportDone: r.report_done,
    visits: Array.isArray(r.visits) ? r.visits.length : 0,
  }));
  const reportsByOwner: Record<string, ReportLine[]> = {};
  for (const owner of new Set(repRows.map((r) => r.owner))) {
    const lines = pendingReports(repRows.filter((r) => r.owner === owner), todayIso);
    if (inclReports && lines.length) reportsByOwner[owner] = lines;
  }

  const { mails, skipped } = digestsByOwner(items, rem, emails, todayIso, { appUrl: process.env.APP_URL, reportsByOwner });
  console.log(`Isi email: laporan ${inclReports ? 'ya' : 'tidak'}, survei ${inclSurveys ? 'ya' : 'tidak'}.`);
  console.log(`${items.length} kapal dihitung; ${mails.length} email akan dikirim; ${skipped.length} pemilik dilewati (tanpa email atau belum disetujui).`);

  let failed = 0;
  let attempted = 0;
  for (const mail of mails) {
    if (dry) {
      console.log(`[DRY_RUN] ${mail.to}: ${mail.digest.subject}`);
      continue;
    }
    if (testTo && attempted >= 3) {
      console.log('Mode tes: berhenti di 3 email.');
      break;
    }
    attempted += 1;
    const to = testTo || mail.to;
    const subject = testTo ? `[TES untuk ${mail.to}] ${mail.digest.subject}` : mail.digest.subject;
    try {
      await send(to, subject, mail.digest.text, mail.digest.html);
      console.log(`Terkirim: ${to}${testTo ? ` (seharusnya ${mail.to})` : ''}`);
    } catch (e) {
      failed += 1;
      console.error(`Gagal kirim ke ${to}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (failed) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
