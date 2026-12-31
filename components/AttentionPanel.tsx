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
async function activeProjects(sb: NonNullable<typeof supabase>): Promise<Map<string, string> | null> {
  const withArch = await sb.from('nb_projects').select('id,name,archived_at');
  if (!withArch.error) {
    const rows = (withArch.data ?? []) as unknown as { id: string; name: string; archived_at: string | null }[];
    return new Map(rows.filter((p) => !p.archived_at).map((p): [string, string] => [p.id, p.name || 'Proyek tanpa nama']));
  }
  const plain = await sb.from('nb_projects').select('id,name');
  if (plain.error) return null;
  return new Map(((plain.data ?? []) as unknown as { id: string; name: string }[]).map((p): [string, string] => [p.id, p.name || 'Proyek tanpa nama']));
}

/** Beranda: hal di luar dashboard armada yang perlu dibuka. Tidak tampil bila tidak ada yang perlu diurus. */
export default function AttentionPanel() {
  const { user, isAdmin } = useAuth();
  const [items, setItems] = useState<AttentionItem[] | null>(null);
  const [fails, setFails] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [updatedAt, setUpdatedAt] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const sb = supabase;
    setBusy(true);
    const today = todayIso();
    const [rem, fnd, act, pb, pa] = await Promise.all([
      sb.from('bulletins').select('id,title,remind_on').eq('owner', user.id).not('remind_on', 'is', null).lte('remind_on', addDaysIso(today, REMINDER_DAYS)).order('remind_on'),
      fetchAllRows((a, b) => sb.from('nb_findings').select('id,project_id').eq('status', 'open').order('id').range(a, b)),
      activeProjects(sb),
      isAdmin ? sb.from('bulletins').select('id', { count: 'exact', head: true }).eq('status', 'pending') : null,
      isAdmin ? sb.from('profiles').select('user_id', { count: 'exact', head: true }).eq('approved', false) : null,
    ]);

    // sumber yang gagal dibaca tidak dihitung sebagai "nol"; ditulis di catatan kecil supaya tidak menyesatkan
    const failed: string[] = [];
    if (rem.error) failed.push('pengingat');
    let openFindings: { count: number; projects: number } | null = null;
    let findingProjects: { projectId: string; projectName: string; count: number }[] = [];
    if (fnd.error || !act) failed.push('temuan Bangunan Baru');
    else {
      const counts = new Map<string, number>();
      for (const row of fnd.data as { project_id: string }[]) {
        if (act.has(row.project_id)) counts.set(row.project_id, (counts.get(row.project_id) ?? 0) + 1);
      }
      findingProjects = [...counts.entries()].map(([projectId, count]) => ({
        projectId, count, projectName: act.get(projectId) ?? 'Proyek tanpa nama',
      }));
      const count = findingProjects.reduce((sum, p) => sum + p.count, 0);
      openFindings = { count, projects: findingProjects.length };
    }
    if (pb?.error) failed.push('antrean Bulletin');
    if (pa?.error) failed.push('antrean akun');

    setFails(failed);
    setItems(
      attentionItems({
        today,
        reminders: rem.error ? [] : ((rem.data ?? []) as unknown as Reminder[]),
        openFindings,
        findingProjects,
        pendingBulletins: pb && !pb.error ? pb.count ?? 0 : null,
        pendingAccounts: pa && !pa.error ? pa.count ?? 0 : null,
      })
    );
    setUpdatedAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    setBusy(false);
  }, [user, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  if (items === null || (items.length === 0 && fails.length === 0)) return null;

  return (
    <section aria-label="Perlu perhatian" className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      {items.length === 0 && fails.length > 0 && (
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">Perlu perhatian</h2>
          <button type="button" onClick={load} disabled={busy} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 disabled:opacity-50">{busy ? 'Memuat…' : 'Muat ulang'}</button>
        </div>
      )}
      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Perlu perhatian ({items.length})</h2>
            <div className="flex items-center gap-2">
              {updatedAt && <span className="text-[10px] text-slate-400">Diperbarui {updatedAt}</span>}
              <button type="button" onClick={load} disabled={busy} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{busy ? 'Memuat…' : 'Muat ulang'}</button>
            </div>
          </div>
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
