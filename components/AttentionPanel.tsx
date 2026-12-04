'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { fetchAllRows } from '../lib/fetchAll';
import { useAuth } from './AuthProvider';
import { Notice } from './Controls';
import { addDaysIso, attentionItems, REMINDER_DAYS } from '../lib/attention';
import type { AttentionItem, Reminder } from '../lib/attention';
import { todayIso } from '../lib/todayIso';

const TONE: Record<AttentionItem['level'], string> = {
  high: 'border-red-300 bg-red-50 text-red-900',
  med: 'border-amber-300 bg-amber-50 text-amber-900',
};

// proyek aktif (tidak diarsipkan); kolom archived_at baru ada setelah SQL arsip proyek dijalankan
async function activeProjectIds(sb: NonNullable<typeof supabase>): Promise<Set<string> | null> {
  const withArch = await sb.from('nb_projects').select('id,archived_at');
  if (!withArch.error) {
    const rows = (withArch.data ?? []) as unknown as { id: string; archived_at: string | null }[];
    return new Set(rows.filter((p) => !p.archived_at).map((p) => p.id));
  }
  const plain = await sb.from('nb_projects').select('id');
  if (plain.error) return null;
  return new Set(((plain.data ?? []) as unknown as { id: string }[]).map((p) => p.id));
}

/** Beranda: hal di luar dashboard armada yang perlu dibuka. Tidak tampil bila tidak ada yang perlu diurus. */
export default function AttentionPanel() {
  const { user, isAdmin } = useAuth();
  const [items, setItems] = useState<AttentionItem[] | null>(null);
  const [fails, setFails] = useState<string[]>([]);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const sb = supabase;
    const today = todayIso();
    const [rem, fnd, act, pb, pa] = await Promise.all([
      sb.from('bulletins').select('id,title,remind_on').eq('owner', user.id).not('remind_on', 'is', null).lte('remind_on', addDaysIso(today, REMINDER_DAYS)).order('remind_on'),
      fetchAllRows((a, b) => sb.from('nb_findings').select('id,project_id').eq('status', 'open').order('id').range(a, b)),
      activeProjectIds(sb),
      isAdmin ? sb.from('bulletins').select('id', { count: 'exact', head: true }).eq('status', 'pending') : null,
      isAdmin ? sb.from('profiles').select('user_id', { count: 'exact', head: true }).eq('approved', false) : null,
    ]);

    // sumber yang gagal dibaca tidak dihitung sebagai "nol"; ditulis di catatan kecil supaya tidak menyesatkan
    const failed: string[] = [];
    if (rem.error) failed.push('pengingat');
    let openFindings: { count: number; projects: number } | null = null;
    if (fnd.error || !act) failed.push('temuan Bangunan Baru');
    else {
      const rows = (fnd.data as { project_id: string }[]).filter((r) => act.has(r.project_id));
      openFindings = { count: rows.length, projects: new Set(rows.map((r) => r.project_id)).size };
    }
    if (pb?.error) failed.push('antrean Bulletin');
    if (pa?.error) failed.push('antrean akun');

    setFails(failed);
    setItems(
      attentionItems({
        today,
        reminders: rem.error ? [] : ((rem.data ?? []) as unknown as Reminder[]),
        openFindings,
        pendingBulletins: pb && !pb.error ? pb.count ?? 0 : null,
        pendingAccounts: pa && !pa.error ? pa.count ?? 0 : null,
      })
    );
  }, [user, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  if (items === null || (items.length === 0 && fails.length === 0)) return null;

  return (
    <section aria-label="Perlu perhatian" className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      {items.length > 0 && (
        <>
          <h2 className="text-sm font-bold text-slate-900">Perlu perhatian ({items.length})</h2>
          <ul className="mt-2 space-y-2">
            {items.map((a) => (
              <li key={a.id}>
                <Link href={a.href} className={`flex items-center justify-between gap-3 rounded-lg border p-2.5 text-sm font-semibold ${TONE[a.level]}`}>
                  <span className="min-w-0">{a.text}</span>
                  <span aria-hidden="true" className="shrink-0 text-xs">Buka →</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {fails.length > 0 && (
        <Notice tone="warn" size="xs" className={items.length > 0 ? 'mt-3' : ''}>
          Belum bisa dimuat: {fails.join(', ')}.{' '}
          <button type="button" onClick={load} className="font-semibold underline">Coba lagi</button>
        </Notice>
      )}
    </section>
  );
}
