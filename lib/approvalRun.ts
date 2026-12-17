/**
 * Logika kirim email "akun disetujui" (dipakai scripts/send-approvals.ts; fungsi dipisah supaya bisa dites tanpa jaringan).
 * Aturan: tiap akun disetujui yang penandanya (approval_notified_at) masih kosong diklaim DULU, baru dikirimi email.
 * Kirim gagal: klaim dilepas lagi (dicoba pada putaran berikutnya). Akun tanpa email dilewati dan penandanya dibiarkan.
 * Mode dry: hanya mencetak, tidak mengklaim, tidak mengirim.
 */
import { buildApprovalMail } from '../supabase/functions/_shared/approvalMail';
import type { ApprovalMail } from '../supabase/functions/_shared/approvalMail';

export type PendingAccount = { user_id: string; email: string | null };
export type ApprovalDeps = {
  listPending: () => Promise<PendingAccount[]>;
  /** true bila klaim berhasil (penanda masih kosong saat diklaim); false bila sudah diklaim proses lain. */
  claim: (userId: string) => Promise<boolean>;
  release: (userId: string) => Promise<void>;
  send: (to: string, mail: ApprovalMail) => Promise<void>;
  log: (msg: string) => void;
};
export type ApprovalResult = { sent: number; failed: number; skipped: number };

export async function runApprovals(deps: ApprovalDeps, opts: { dry: boolean; max: number; appUrl?: string | null }): Promise<ApprovalResult> {
  const res: ApprovalResult = { sent: 0, failed: 0, skipped: 0 };
  const pending = await deps.listPending();
  deps.log(`${pending.length} akun disetujui menunggu email.`);
  let handled = 0;
  for (const a of pending) {
    const email = (a.email ?? '').trim();
    if (!email) {
      res.skipped += 1;
      deps.log(`Dilewati (tanpa email): ${a.user_id}`);
      continue;
    }
    if (handled >= opts.max) {
      res.skipped += 1;
      continue;
    }
    handled += 1;
    const mail = buildApprovalMail(email, opts.appUrl);
    if (opts.dry) {
      deps.log(`[DRY_RUN] ${email}: ${mail.subject}`);
      continue;
    }
    if (!(await deps.claim(a.user_id))) {
      res.skipped += 1;
      deps.log(`Dilewati (sudah diklaim): ${email}`);
      continue;
    }
    try {
      await deps.send(email, mail);
      res.sent += 1;
      deps.log(`Terkirim: ${email}`);
    } catch (e) {
      res.failed += 1;
      await deps.release(a.user_id);
      deps.log(`Gagal kirim ke ${email}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return res;
}
