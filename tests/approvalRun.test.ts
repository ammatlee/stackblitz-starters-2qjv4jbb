import { describe, expect, it } from 'vitest';
import { runApprovals } from '../lib/approvalRun';
import type { ApprovalDeps, PendingAccount } from '../lib/approvalRun';

function make(pending: PendingAccount[], over: Partial<ApprovalDeps> = {}) {
  const sent: string[] = [];
  const claimed: string[] = [];
  const released: string[] = [];
  const logs: string[] = [];
  const deps: ApprovalDeps = {
    listPending: async () => pending,
    claim: async (id) => {
      claimed.push(id);
      return true;
    },
    release: async (id) => {
      released.push(id);
    },
    send: async (to) => {
      sent.push(to);
    },
    log: (m) => logs.push(m),
    ...over,
  };
  return { deps, sent, claimed, released, logs };
}
const A = (id: string, email: string | null = id + '@x.id'): PendingAccount => ({ user_id: id, email });

describe('runApprovals', () => {
  it('klaim dulu, lalu kirim, satu email per akun', async () => {
    const t = make([A('u1'), A('u2')]);
    const r = await runApprovals(t.deps, { dry: false, max: 50 });
    expect(r).toEqual({ sent: 2, failed: 0, skipped: 0 });
    expect(t.claimed).toEqual(['u1', 'u2']);
    expect(t.sent).toEqual(['u1@x.id', 'u2@x.id']);
  });

  it('akun tanpa email dilewati dan tidak diklaim', async () => {
    const t = make([A('u1', null), A('u2', '  ')]);
    const r = await runApprovals(t.deps, { dry: false, max: 50 });
    expect(r).toEqual({ sent: 0, failed: 0, skipped: 2 });
    expect(t.claimed).toEqual([]);
  });

  it('kirim gagal: klaim dilepas, akun lain tetap diproses', async () => {
    const t = make([A('u1'), A('u2')], {
      send: async (to) => {
        if (to === 'u1@x.id') throw new Error('SMTP: ditolak');
      },
    });
    const r = await runApprovals(t.deps, { dry: false, max: 50 });
    expect(r).toEqual({ sent: 1, failed: 1, skipped: 0 });
    expect(t.released).toEqual(['u1']);
    expect(t.logs.join('\n')).toContain('Gagal kirim ke u1@x.id: SMTP: ditolak');
  });

  it('sudah diklaim proses lain: tidak dikirim', async () => {
    const t = make([A('u1')], { claim: async () => false });
    const r = await runApprovals(t.deps, { dry: false, max: 50 });
    expect(r).toEqual({ sent: 0, failed: 0, skipped: 1 });
    expect(t.sent).toEqual([]);
  });

  it('dry run: hanya mencetak, tanpa klaim dan tanpa kirim', async () => {
    const t = make([A('u1')]);
    const r = await runApprovals(t.deps, { dry: true, max: 50 });
    expect(r).toEqual({ sent: 0, failed: 0, skipped: 0 });
    expect(t.claimed).toEqual([]);
    expect(t.sent).toEqual([]);
    expect(t.logs.join('\n')).toContain('[DRY_RUN] u1@x.id');
  });

  it('batas per putaran: sisanya dilewati (diproses putaran berikutnya)', async () => {
    const t = make([A('u1'), A('u2'), A('u3')]);
    const r = await runApprovals(t.deps, { dry: false, max: 2 });
    expect(r).toEqual({ sent: 2, failed: 0, skipped: 1 });
    expect(t.sent).toEqual(['u1@x.id', 'u2@x.id']);
  });

  it('daftar kosong: tidak melakukan apa pun', async () => {
    const t = make([]);
    expect(await runApprovals(t.deps, { dry: false, max: 50 })).toEqual({ sent: 0, failed: 0, skipped: 0 });
  });
});
