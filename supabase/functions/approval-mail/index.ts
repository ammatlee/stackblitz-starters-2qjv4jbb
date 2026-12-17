/**
 * Edge Function: begitu admin menyetujui akun (profiles.approved false → true), picu GitHub Actions
 * (.github/workflows/approvals.yml) yang mengirim email "akun disetujui" lewat pengirim yang sama dengan pengingat mingguan
 * (Gmail/SMTP). Fungsi ini TIDAK mengirim email sendiri dan tidak butuh kunci Resend.
 * Dipanggil oleh Database Webhook (tabel profiles, event Update). Cara pasang: README, bagian "Email akun disetujui".
 *
 * Secret (Edge Functions → Secrets):
 *   WEBHOOK_SECRET   string acak; harus sama dengan header x-webhook-secret di webhook
 *   GH_TOKEN         token GitHub fine-grained, hanya untuk repo ini, izin "Actions: Read and write"
 *   GH_REPO          pemilik/nama repo, mis. budi/rdk-class
 *   GH_REF           (opsional) cabang tempat workflow berada; bawaan "main"
 * SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY disediakan Supabase otomatis.
 * Saklar: app_settings.email_approval = 'on' (halaman Admin). Tidak ada baris = tidak ada email.
 * Persetujuan dicabut: penanda profiles.approval_notified_at dikosongkan, jadi persetujuan berikutnya mengirim email lagi.
 * Berkas ini berjalan di Deno, bukan bagian build Next.js dan dikecualikan dari tsc (lihat tsconfig).
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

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

  const s = await sb.from('app_settings').select('value').eq('key', 'email_approval').maybeSingle();
  if (s.error) return json(500, { error: 'Gagal membaca pengaturan: ' + s.error.message });
  if (s.data?.value !== 'on') return json(200, { skipped: 'saklar email_approval mati' });

  const token = Deno.env.get('GH_TOKEN');
  const repo = Deno.env.get('GH_REPO');
  if (!token || !repo) return json(500, { error: 'GH_TOKEN atau GH_REPO belum diisi.' });
  const ref = Deno.env.get('GH_REF') || 'main';

  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/approvals.yml/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'rdk-approval-mail',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref }),
    });
    if (r.status !== 204) {
      const msg = `GitHub ${r.status}: ${(await r.text()).slice(0, 200)}`;
      console.error(msg);
      return json(500, { error: msg });
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(msg);
    return json(500, { error: msg });
  }
  return json(200, { dispatched: true });
});
