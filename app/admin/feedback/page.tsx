'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../components/AuthProvider';

type Row = { id: string; email: string; jenis: string; pesan: string; halaman: string; perangkat: string; lampiran: string | null; status: string; tanggapan: string; created_at: string };
const STATUS = ['Baru', 'Diproses', 'Selesai', 'Ditolak'];
const field = 'rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900';

// awalan ' mencegah isi laporan dibaca Excel sebagai rumus
const cell = (v: unknown) => {
  const s = String(v ?? '');
  return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
};

export default function FeedbackAdminPage() {
  const { isAdmin, loading } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('feedback').select('*').order('created_at', { ascending: false }).limit(1000);
    if (error) setMsg('Gagal memuat: ' + error.message + ' (sudah menjalankan supabase/feedback.sql?)');
    else setRows((data ?? []) as Row[]);
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  if (loading) return <p className="p-6 text-sm">Memuat…</p>;
  if (!isAdmin) return <p className="p-6 text-sm">Khusus admin.</p>;

  const shown = rows.filter((r) => !filter || r.status === filter);

  const save = async (id: string, patch: Partial<Row>) => {
    const { error } = await supabase!.from('feedback').update(patch).eq('id', id);
    if (error) return setMsg('Gagal menyimpan: ' + error.message);
    setMsg('Tersimpan.');
    setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const view = async (path: string) => {
    const { data, error } = await supabase!.storage.from('feedback').createSignedUrl(path, 300);
    if (error) return setMsg('Gagal membuka: ' + error.message);
    window.location.assign(data.signedUrl);
  };

  const exportCsv = () => {
    const keys = ['created_at', 'email', 'jenis', 'status', 'halaman', 'pesan', 'tanggapan', 'perangkat'] as const;
    const csv = [keys.join(','), ...shown.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'masukan.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <main className="mx-auto max-w-3xl space-y-3 p-4">
      <h1 className="text-lg font-bold">Masukan pengguna ({shown.length})</h1>
      <div className="flex gap-2">
        <select aria-label="Filter status" value={filter} onChange={(e) => setFilter(e.target.value)} className={field}>
          <option value="">Semua status</option>
          {STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button type="button" onClick={exportCsv} className={field}>Ekspor CSV</button>
      </div>
      {msg && <p role="status" className="text-sm">{msg}</p>}
      {shown.map((r) => (
        <div key={r.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-slate-900">
          <p className="text-xs text-slate-500">{new Date(r.created_at).toLocaleString('id-ID')} · {r.email} · {r.jenis} · {r.halaman}</p>
          <p className="whitespace-pre-wrap text-sm">{r.pesan}</p>
          {r.lampiran && <button type="button" onClick={() => view(r.lampiran!)} className="text-xs text-teal-700 underline">Lihat screenshot</button>}
          <div className="flex flex-wrap gap-2">
            <select aria-label="Status" value={r.status} onChange={(e) => save(r.id, { status: e.target.value })} className={field}>
              {STATUS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <input aria-label="Tanggapan" defaultValue={r.tanggapan} placeholder="Tanggapan (terlihat oleh pengirim)" onBlur={(e) => e.target.value !== r.tanggapan && save(r.id, { tanggapan: e.target.value })} className={`${field} min-w-0 flex-1`} />
          </div>
        </div>
      ))}
    </main>
  );
}
