'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthProvider';
import { useDialog } from '../../components/DialogProvider';

import { Button } from '../../components/Controls';
import EmailReminderSwitch from '../../components/admin/EmailReminderSwitch';
import ApprovalMailSwitch from '../../components/admin/ApprovalMailSwitch';
import { countAccounts, filterAccounts } from '../../lib/adminAccounts';
import type { Account, AccountFilter } from '../../lib/adminAccounts';

type P = Account;
const dmy = (s: string) => s.slice(0, 10).split('-').reverse().join('.');

export default function AdminPage() {
  const { isAdmin, loading, user } = useAuth();
  const { confirm } = useDialog();
  const [rows, setRows] = useState<P[]>([]);
  const [msg, setMsg] = useState('');
  const [bulletinPending, setBulletinPending] = useState(0);
  const [filter, setFilter] = useState<AccountFilter>('semua');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (error) setMsg('Gagal memuat: ' + error.message + ' (sudah menjalankan SQL persetujuan anggota?)');
    else setRows((data ?? []) as unknown as P[]);
    const b = await supabase.from('bulletins').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    if (!b.error) setBulletinPending(b.count ?? 0);
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const setApproved = async (id: string, v: boolean) => {
    if (!supabase) return;
    // mencabut persetujuan langsung menutup akses anggota, jadi minta konfirmasi dulu
    if (!v) {
      const who = rows.find((r) => r.user_id === id)?.email ?? 'akun ini';
      const yes = await confirm({
        title: 'Cabut persetujuan?',
        message: `Cabut persetujuan ${who}? Akun ini tidak bisa lagi membuka data sampai disetujui kembali.`,
        confirmText: 'Cabut',
        tone: 'danger',
      });
      if (!yes) return;
    }
    const { error } = await supabase.from('profiles').update({ approved: v }).eq('user_id', id);
    if (error) setMsg(error.message);
    else load();
  };

  if (loading) return <p className="p-10 text-center text-sm text-slate-500">Memuat…</p>;
  if (!user || !isAdmin) return <main className="mx-auto max-w-md px-4 py-10 text-sm text-slate-600">Halaman ini khusus admin.</main>;

  const shown = filterAccounts(rows, filter, query);
  const counts = countAccounts(rows);
  const pending = counts.menunggu;

  return (
    <main className="rdk-admin-page mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <header className="rdk-admin-hero">
        <div><p className="rdk-eyebrow">ADMINISTRATION / ACCESS CONTROL</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Administrasi</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Kelola persetujuan anggota dan pengaturan notifikasi RDK-Class dari satu tempat.</p>
        </div><div className="rdk-admin-hero-mark" aria-hidden="true">⚙</div>
      </header>
      <section className="rdk-admin-stats" aria-label="Ringkasan akun">
        <div><span>Total akun</span><strong>{counts.semua}</strong><small>Terdaftar di workspace</small></div>
        <div><span>Menunggu persetujuan</span><strong>{counts.menunggu}</strong><small>Memerlukan tinjauan admin</small></div>
        <div><span>Disetujui</span><strong>{counts.disetujui}</strong><small>Dapat mengakses workspace</small></div>
      </section>
      <div className="rdk-section-heading"><div><h2>Persetujuan anggota</h2><p>{pending > 0 ? `${pending} akun menunggu persetujuan.` : 'Tidak ada akun yang menunggu persetujuan.'}</p></div></div>
      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
      {bulletinPending > 0 && (
        <Link href="/bulletin?tab=pending" className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          <span>{bulletinPending} entri Bulletin menunggu persetujuan</span>
          <span aria-hidden="true" className="shrink-0 text-xs">Tinjau →</span>
        </Link>
      )}
      <section className="rdk-admin-settings">
        <div className="rdk-admin-settings-heading"><h2>Pengaturan notifikasi</h2><p>Pengaturan pengiriman pengingat dan pemberitahuan persetujuan.</p></div>
        <EmailReminderSwitch /><ApprovalMailSwitch />
      </section>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(['semua', 'menunggu', 'disetujui'] as AccountFilter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={'rounded-full px-3 py-1 text-xs font-semibold ' + (filter === f ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}
          >
            {f === 'semua' ? 'Semua' : f === 'menunggu' ? 'Menunggu' : 'Disetujui'} ({counts[f]})
          </button>
        ))}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari email…"
          aria-label="Cari akun menurut email"
          className="min-w-[10rem] flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>
      <ul className="rdk-admin-account-list mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {shown.map((r) => (
          <li key={r.user_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div>
              <p className="text-sm font-semibold">{r.email ?? r.user_id}</p>
              <p className="text-xs text-slate-500">Mendaftar {dmy(r.created_at)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (r.approved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900')}>
                {r.approved ? 'DISETUJUI' : 'MENUNGGU'}
              </span>
              {r.user_id !== user.id &&
                (r.approved ? (
                  <button onClick={() => setApproved(r.user_id, false)} className="rounded-md px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">Cabut</button>
                ) : (
                  <Button onClick={() => setApproved(r.user_id, true)} variant="primary" size="sm">Setujui</Button>
                ))}
            </div>
          </li>
        ))}
        {rows.length === 0 && <li className="px-4 py-6 text-sm text-slate-500">Belum ada akun terdaftar.</li>}
        {rows.length > 0 && shown.length === 0 && <li className="px-4 py-6 text-sm text-slate-500">Tidak ada akun yang cocok.</li>}
      </ul>
    </main>
  );
}