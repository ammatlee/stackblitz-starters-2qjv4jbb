/**
 * Mengirim email pengingat mingguan: satu email per pemilik data (survei lewat batas / segera jatuh tempo + pengingat Bulletin).
 * Dijalankan oleh .github/workflows/reminders.yml (jadwal mingguan) atau manual. Tidak dipakai oleh aplikasi web.
 *
 * Variabel lingkungan (di GitHub: Settings → Secrets and variables → Actions):
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   kunci service role: HANYA di secret CI, jangan di NEXT_PUBLIC_*
 *   RESEND_API_KEY, MAIL_FROM                  pengirim email lewat Resend (mis. "RDK <rdk@domain-anda.id>")
 *   APP_URL                                    (opsional) tautan "Buka aplikasi"
 *   DRY_RUN=1                                  hanya mencetak ringkasan, tidak mengirim
 * Prinsip yang sama dengan aplikasi: bila kapal, agenda selesai, atau pembaruan manual gagal dibaca, TIDAK ada email yang dikirim
 * (status dari data kosong menyesatkan).
 */
import { createClient } from '@supabase/supabase-js';
import { fetchAllRows } from '../lib/fetchAll';
import { buildFleet } from '../lib/fleet';
import type { AgInput, EvInput, VesselInput } from '../lib/fleet';
import { plansQuery, withPlans } from '../lib/shaftPlans';
import type { PlanRow } from '../lib/shaftPlans';
import { digestsByOwner } from '../lib/reminderDigest';
import type { DigestReminder } from '../lib/reminderDigest';

const need = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Variabel ${k} belum diisi.`);
  return v;
};

async function send(to: string, subject: string, text: string, html: string): Promise<void> {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${need('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: need('MAIL_FROM'), to: [to], subject, text, html }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

async function main() {
  const dry = process.env.DRY_RUN === '1';
  const sb = createClient(need('SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [v, a, m, pl, p, b] = await Promise.all([
    fetchAllRows((f, t) => sb.from('vessels').select('*').order('name').order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('agendas').select('vessel_id,agenda_no,surveys,inspection_start,inspection_completion,scenario,finished_at').eq('finished', true).order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('vessel_events').select('*').order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('agendas').select(plansQuery).eq('finished', true).order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('profiles').select('user_id,email,approved').order('user_id').range(f, t)),
    fetchAllRows((f, t) => sb.from('bulletins').select('id,owner,title,remind_on').not('remind_on', 'is', null).order('id').range(f, t)),
  ]);
  const bad = v.error ? ['kapal', v.error] : a.error ? ['agenda selesai', a.error] : m.error ? ['pembaruan manual', m.error] : p.error ? ['profil', p.error] : b.error ? ['Bulletin', b.error] : null;
  if (bad) throw new Error(`Gagal membaca ${bad[0]}: ${(bad[1] as { message: string }).message}. Tidak ada email yang dikirim.`);

  const vessels = v.data as unknown as VesselInput[];
  const ags = withPlans(a.data as unknown as AgInput[], (pl.error ? [] : pl.data) as unknown as PlanRow[]);
  const items = buildFleet(vessels, ags, m.data as unknown as EvInput[], today);

  const emails: Record<string, string> = {};
  for (const r of p.data as { user_id: string; email: string | null; approved: boolean }[]) if (r.approved && r.email) emails[r.user_id] = r.email;
  const rem: Record<string, DigestReminder[]> = {};
  for (const r of b.data as (DigestReminder & { owner: string })[]) (rem[r.owner] ??= []).push(r);

  const { mails, skipped } = digestsByOwner(items, rem, emails, todayIso, { appUrl: process.env.APP_URL });
  console.log(`${items.length} kapal dihitung; ${mails.length} email akan dikirim; ${skipped.length} pemilik dilewati (tanpa email atau belum disetujui).`);

  let failed = 0;
  for (const mail of mails) {
    if (dry) {
      console.log(`[DRY_RUN] ${mail.to}: ${mail.digest.subject}`);
      continue;
    }
    try {
      await send(mail.to, mail.digest.subject, mail.digest.text, mail.digest.html);
      console.log(`Terkirim: ${mail.to}`);
    } catch (e) {
      failed += 1;
      console.error(`Gagal kirim ke ${mail.to}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (failed) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
