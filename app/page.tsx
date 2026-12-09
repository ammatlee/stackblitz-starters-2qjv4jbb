'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../components/AuthProvider';
import FleetSummary from '../components/fleet/FleetSummary';
import AttentionPanel from '../components/AttentionPanel';

export default function Home() {
  const { user, configured, approved } = useAuth();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">Class &amp; Technical</p>
      <h1 className="mt-1 text-3xl font-extrabold text-slate-900">Pilih menu</h1>

      {configured && user && approved && <FleetSummary />}
      {configured && user && approved && <AttentionPanel />}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {!(configured && user && approved) && (
          <Link href="/fleet" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-500">
            <h2 className="text-lg font-bold text-slate-900">Dashboard Armada</h2>
            <p className="mt-1 text-sm text-slate-600">Survei yang jatuh tempo dan OVERDUE di seluruh kapal.</p>
          </Link>
        )}
        <Link href="/class-validity" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-500">
          <h2 className="text-lg font-bold text-slate-900">Class Validity</h2>
          <p className="mt-1 text-sm text-slate-600">Status kelas, jendela waktu survei, reinstatement, scope &amp; checklist.</p>
        </Link>
        <Link href="/newbuilding" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-500">
          <h2 className="text-lg font-bold text-slate-900">Bangunan Baru</h2>
          <p className="mt-1 text-sm text-slate-600">Penerimaan klas: tahapan, gambar wajib BKI, dan sertifikat material.</p>
        </Link>
        <Link href="/rumus" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-500">
          <h2 className="text-lg font-bold text-slate-900">Rumus</h2>
          <p className="mt-1 text-sm text-slate-600">Hitung langsung tanpa data kapal: clearance poros, diameter, rudder, jangkar, tangki/UT, uji struktural, tipe material, sea trial.</p>
        </Link>
        <Link href="/bulletin" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-500">
          <h2 className="text-lg font-bold text-slate-900">Bulletin &amp; Artikel</h2>
          <p className="mt-1 text-sm text-slate-600">Catatan, materi, dan pengingat.</p>
        </Link>
      </div>
    </main>
  );
}