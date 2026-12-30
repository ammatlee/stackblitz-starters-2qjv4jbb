'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthProvider';

type Mine = { id: string; jenis: string; pesan: string; status: string; tanggapan: string };
const field = 'w-full rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900';

export default function FeedbackButton() {
  const { user, approved, isAdmin } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [jenis, setJenis] = useState('Bug');
  const [pesan, setPesan] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<Mine[]>([]);

  if (!supabase || !user || !approved) return null;

  const load = async () => {
    const { data } = await supabase!.from('feedback').select('id,jenis,pesan,status,tanggapan')
      .eq('user_id', user.id).order('created_at', { ascending: false }).limit(5);
    setMine((data ?? []) as Mine[]);
  };

  const send = async () => {
    if (pesan.trim().length < 5) return setMsg('Tulis pesan minimal 5 karakter.');
    if (file && file.size > 3 * 1024 * 1024) return setMsg('Screenshot maksimal 3 MB.');
    setBusy(true);
    setMsg('');
    let lampiran: string | null = null;
    if (file) {
      lampiran = `${user.id}/${Date.now()}.${file.type.split('/')[1]}`;
      const up = await supabase!.storage.from('feedback').upload(lampiran, file);
      if (up.error) {
        setBusy(false);
        return setMsg('Gagal mengunggah: ' + up.error.message);
      }
    }
    const { error } = await supabase!.from('feedback').insert({
      email: user.email, jenis, pesan: pesan.trim(), halaman: path + window.location.search, perangkat: navigator.userAgent, lampiran,
    });
    setBusy(false);
    if (error) return setMsg('Gagal mengirim: ' + error.message);
    setPesan('');
    setFile(null);
    setMsg('Terkirim. Terima kasih.');
    load();
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 print:hidden">
      {open && (
        <div className="mb-2 max-h-[70vh] w-[min(20rem,calc(100vw-2rem))] space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
          <p className="font-bold">Kirim masukan</p>
          <select aria-label="Jenis" value={jenis} onChange={(e) => setJenis(e.target.value)} className={field}>
            <option>Bug</option>
            <option>Saran</option>
            <option>Data/Rules</option>
          </select>
          <textarea aria-label="Pesan" rows={4} maxLength={4000} value={pesan} onChange={(e) => setPesan(e.target.value)} placeholder="Apa yang terjadi atau perlu diperbaiki?" className={field} />
          <input key={file ? 'ada' : 'kosong'} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="w-full text-xs" />
          <p className="text-xs text-slate-500">Jangan lampirkan dokumen atau data rahasia.</p>
          <button type="button" onClick={send} disabled={busy} className="w-full rounded-lg bg-teal-600 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? 'Mengirim…' : 'Kirim'}
          </button>
          {msg && <p role="status" className="text-xs">{msg}</p>}
          {mine.length > 0 && <p className="pt-2 text-xs font-bold">Laporan saya</p>}
          {mine.map((m) => (
            <div key={m.id} className="rounded-lg bg-slate-50 p-2 text-xs">
              <p><b>{m.status}</b> · {m.jenis}: {m.pesan.slice(0, 80)}</p>
              {m.tanggapan && <p className="text-teal-700">Tanggapan: {m.tanggapan}</p>}
            </div>
          ))}
          {isAdmin && <Link href="/admin/feedback" onClick={() => setOpen(false)} className="block text-xs text-teal-700 underline">Kelola semua masukan</Link>}
        </div>
      )}
      <button type="button" aria-expanded={open} aria-label={open ? 'Tutup masukan' : 'Kirim masukan'} title={open ? 'Tutup' : 'Kirim masukan'} onClick={() => { if (!open) load(); setOpen(!open); }} className="ml-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg hover:bg-teal-800">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2zM12 7v4M12 14h.01" />}
        </svg>
      </button>
    </div>
  );
}
