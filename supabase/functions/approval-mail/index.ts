/**
 * Edge Function: kirim email "akun disetujui" begitu admin menyetujui akun (profiles.approved false → true).
 * Dipanggil oleh Database Webhook (tabel profiles, event Update). Cara pasang: README, bagian "Email akun disetujui".
 *
 * Secret (supabase secrets set ...):
 *   RESEND_API_KEY, MAIL_FROM   sama dengan yang dipakai pengingat mingguan
 *   APP_URL                     (opsional) mis. https://rdk-class.pages.dev
 *   WEBHOOK_SECRET              string acak; harus sama dengan header x-webhook-secret di webhook
 * SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY disediakan Supabase otomatis.
 * Saklar: app_settings.email_approval = 'on' (halaman Admin). Tidak ada baris = tidak ada email.
 *
 * Cegah email ganda: penanda profiles.approval_notified_at diklaim DULU (update ... where null), baru kirim.
 * Gagal kirim: penanda dikosongkan lagi dan fungsi menjawab 500 (cabut lalu setujui ulang untuk mencoba lagi).
 * Persetujuan dicabut: penanda dikosongkan, jadi persetujuan berikutnya mengirim email lagi.
 * Berkas ini berjalan di Deno, bukan bagian build Next.js dan dikecualikan dari tsc (lihat tsconfig).
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import { buildApprovalMail } from '../_shared/approvalMail.ts';

type Profile = { user_id: string; email: string | null; approved: boolean };
type Payload = { type?: string; table?: string; record?: Profile | null; old_record?: Profile | null };

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Perbandingan waktu-tetap agar secret tidak bisa ditebak lewat selisih waktu. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i += 1) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'Gunakan POST.' });

  const secret = Deno.env.get('WEBHOOK_SECRET');
  if (!secret) return json(500, { error: 'WEBHOOK_SECRET belum diisi.' });
  if (!safeEqual(req.headers.get('x-webhook-secret') ?? '', secret)) return json(401, { error: 'Tidak berwenang.' });

  let p: Payload;
  try {
    p = (await req.json()) as Payload;
  } catch {
    return json(400, { error: 'Isi permintaan bukan JSON.' });
  }
  if (p.type !== 'UPDATE' || p.table !== 'profiles' || !p.record || !p.old_record) return json(200, { skipped: 'bukan perubahan profiles' });

  const sb = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', { auth: { persistSession: false } });
  const id = p.record.user_id;

  if (p.old_record.approved && !p.record.approved) {
    const r = await sb.from('profiles').update({ approval_notified_at: null }).eq('user_id', id);
    if (r.error) return json(500, { error: 'Gagal mengosongkan penanda: ' + r.error.message });
    return json(200, { skipped: 'persetujuan dicabut' });
  }
  if (!(p.record.approved && !p.old_record.approved)) return json(200, { skipped: 'bukan persetujuan baru' });

  const email = (p.record.email ?? '').trim();
  if (!email) return json(200, { skipped: 'akun tanpa email' });

  const s = await sb.from('app_settings').select('value').eq('key', 'email_approval').maybeSingle();
  if (s.error) return json(500, { error: 'Gagal membaca pengaturan: ' + s.error.message });
  if (s.data?.value !== 'on') return json(200, { skipped: 'saklar email_approval mati' });

  const apiKey = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('MAIL_FROM');
  if (!apiKey || !from) return json(500, { error: 'RESEND_API_KEY atau MAIL_FROM belum diisi.' });

  const claim = await sb.from('profiles').update({ approval_notified_at: new Date().toISOString() }).eq('user_id', id).is('approval_notified_at', null).select('user_id');
  if (claim.error) return json(500, { error: 'Gagal menandai: ' + claim.error.message });
  if (!claim.data || claim.data.length === 0) return json(200, { skipped: 'sudah pernah diberi tahu' });

  const mail = buildApprovalMail(email, Deno.env.get('APP_URL'));
  let failure = '';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [email], subject: mail.subject, text: mail.text, html: mail.html }),
    });
    if (!r.ok) failure = `Resend ${r.status}: ${(await r.text()).slice(0, 200)}`;
  } catch (e) {
    failure = e instanceof Error ? e.message : String(e);
  }
  if (failure) {
    await sb.from('profiles').update({ approval_notified_at: null }).eq('user_id', id);
    console.error(`Gagal kirim ke ${email}: ${failure}`);
    return json(500, { error: failure });
  }
  return json(200, { sent: true });
});
