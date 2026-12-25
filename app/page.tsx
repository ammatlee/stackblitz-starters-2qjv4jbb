'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../components/AuthProvider';
import FleetSummary from '../components/fleet/FleetSummary';
import AttentionPanel from '../components/AttentionPanel';
import ReportFollowUpPanel from '../components/ReportFollowUpPanel';

const modules = [
  { href: '/fleet', icon: 'M3 18h18l-2-9H5l-2 9ZM7 9l1.5-5h7L17 9M8 13h.01M16 13h.01', title: 'Dashboard Armada', category: 'Survey management', description: 'Pantau jadwal survei, status jatuh tempo, dan kapal yang membutuhkan perhatian.' },
  { href: '/class-validity', icon: 'M12 3 20 6v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3ZM9 12l2 2 4-4', title: 'Class Validity', category: 'Survey management', description: 'Status kelas, survey window, reinstatement, scope, dan checklist.' },
  { href: '/newbuilding', icon: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6', title: 'Bangunan Baru', category: 'Survey management', description: 'Tahapan penerimaan klasifikasi, gambar wajib, dan sertifikat material.' },
  { href: '/rumus', icon: 'M5 3h14v18H5zM8 7h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2', title: 'Technical Tools', category: 'Technical resources', description: 'Kalkulator dan alat bantu perhitungan teknis untuk pekerjaan surveyor.' },
  { href: '/bulletin', icon: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5ZM4 17a2.5 2.5 0 0 1 2.5-2.5H20M8 7h8M8 10h8', title: 'Bulletin & Artikel', category: 'Technical resources', description: 'Informasi teknis, catatan pekerjaan, materi, dan pengingat.' },
  { href: '/audit', icon: 'M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5m4-1v5l3 2', title: 'Riwayat Aktivitas', category: 'Administration', description: 'Telusuri aktivitas dan perubahan data yang tercatat dalam aplikasi.' },
];

function ModuleIcon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
}

export default function Home() {
  const { user, configured, approved } = useAuth();
  const signedIn = configured && user && approved;

  return (
    <main className="rdk-page">
      <section className="relative overflow-hidden rounded-2xl bg-[#102b46] px-5 py-6 text-white shadow-sm sm:px-7 sm:py-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[30px] border-white/[0.045]" />
        <div className="pointer-events-none absolute -bottom-24 right-28 h-48 w-48 rounded-full border-[22px] border-teal-300/[0.07]" />
        <div className="relative max-w-2xl">
          <p className="text-[10px] font-extrabold uppercase tracking-[.19em] text-teal-300">Surveyor workspace</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Technical resources, <span className="text-teal-300">within reach.</span></h1>
          <p className="mt-2 max-w-xl text-xs leading-6 text-slate-300 sm:text-sm">Akses alat bantu teknis, referensi, dan kebutuhan pendukung pekerjaan survei dalam satu ruang kerja digital.</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold text-slate-100"><span className="h-1.5 w-1.5 rounded-full bg-teal-300" /> Class &amp; Technical Assistant</span>
            {!configured && <span className="rounded-full bg-amber-300/15 px-3 py-1.5 text-[10px] font-bold text-amber-200">Demo mode</span>}
            {configured && user && !approved && <span className="rounded-full bg-amber-300/15 px-3 py-1.5 text-[10px] font-bold text-amber-200">Menunggu persetujuan akun</span>}
          </div>
        </div>
      </section>

      {signedIn && <>
        <FleetSummary />
        <ReportFollowUpPanel />
        <AttentionPanel />
      </>}

      <section className="mt-7" aria-labelledby="quick-access-title">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="rdk-eyebrow">Quick access</p>
            <h2 id="quick-access-title" className="mt-1 text-lg font-extrabold tracking-tight text-[#17324b]">Pilih area kerja</h2>
            <p className="mt-1 text-xs text-slate-500">Akses modul sesuai kebutuhan pekerjaanmu.</p>
          </div>
          <span className="hidden rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-500 sm:inline-flex">{modules.length} modules</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((m) => (
            <Link key={m.href} href={m.href} className="rdk-quick-card group">
              <div className="flex items-start justify-between gap-3">
                <span className="rdk-quick-icon"><ModuleIcon d={m.icon}/></span>
                <span className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-700" aria-hidden="true">↗</span>
              </div>
              <p className="!mt-3 !text-[9px] !font-bold !uppercase !tracking-[.12em] !text-teal-700">{m.category}</p>
              <h2>{m.title}</h2>
              <p>{m.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <footer className="mt-8 flex flex-col gap-1 border-t border-slate-200 pt-4 text-[10px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <span>RDK-Class · Integrated Digital Working Assistant</span>
        <span>Developed to support classification survey activities</span>
      </footer>
    </main>
  );
}
