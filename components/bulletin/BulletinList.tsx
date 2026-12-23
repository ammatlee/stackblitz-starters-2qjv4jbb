'use client';

import React from 'react';
import type { User } from '@supabase/supabase-js';
import type { Attachment } from '../../lib/uploads';
import { fmtAttachmentMeta } from '../../lib/attachmentMeta';
import { fmtDraftTime, type Draft } from '../../lib/draft';
import { readingLabel } from '../../lib/bulletinMeta';
import { Button } from '../Controls';
import { CATS, KINDS, STATUS_LABEL, STATUS_TONE, VIS, VIS_TONE, dmy, inp, type Entry, type Form, type Msg } from './shared';

type DraftItem = Draft<Form> & { title: string };

type Props = {
  viewer?: React.ReactNode;
  user: User | null;
  canWrite: boolean;
  isAdmin: boolean;
  msg: Msg | null;
  drafts: DraftItem[];
  setDrafts: React.Dispatch<React.SetStateAction<DraftItem[]>>;
  askDiscard: (d: Draft<Form>, title: string) => Promise<boolean>;
  resumeDraft: (d: Draft<Form>) => void;
  reminders: Entry[];
  tab: 'all' | 'pending' | 'mine';
  setTab: (t: 'all' | 'pending' | 'mine') => void;
  pendingCount: number;
  q: string;
  setQ: (v: string) => void;
  cat: string;
  setCat: (v: string) => void;
  fetching: boolean;
  shown: Entry[];
  totalCount: number;
  openNew: () => void;
  openDetail: (e: Entry) => void;
  openAtt: (a: Attachment) => void;
};

/** Daftar Bulletin: draft, pengingat, tab, cari/filter, kartu entri. */
export default function BulletinList({ viewer, user, canWrite, isAdmin, msg, drafts, setDrafts, askDiscard, resumeDraft, reminders, tab, setTab, pendingCount, q, setQ, cat, setCat, fetching, shown, totalCount, openNew, openDetail, openAtt }: Props) {
  return (
    <main className="rdk-page rdk-bulletin-page">
      {viewer}
      <header className="rdk-bulletin-hero">
        <div>
          <p className="rdk-eyebrow">Technical Knowledge / Knowledge Sharing</p>
          <h1 className="rdk-page-title">Technical Bulletin</h1>
          <p className="rdk-page-subtitle">Pusat catatan teknis, materi referensi, pembelajaran, dan pengingat pekerjaan.{!user && ' Masuk untuk melihat entri anggota.'}</p>
        </div>
        {canWrite && <Button onClick={openNew} variant="primary">+ Tulis baru</Button>}
      </header>
      <div className="rdk-bulletin-overview">
        <div><span className="rdk-bulletin-stat-label">Total entries</span><strong>{totalCount.toLocaleString('id-ID')}</strong><small>Entri dalam bulletin</small></div>
        <div><span className="rdk-bulletin-stat-label">Your reminders</span><strong>{reminders.length.toLocaleString('id-ID')}</strong><small>Pengingat aktif / terlewat</small></div>
        {isAdmin && <div><span className="rdk-bulletin-stat-label">Review queue</span><strong>{pendingCount.toLocaleString('id-ID')}</strong><small>Menunggu persetujuan</small></div>}
      </div>
      {msg && <p className={'mt-2 text-sm ' + (msg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{msg.t}</p>}

      {drafts.length > 0 && (
        <section className="mt-4 rounded-2xl border border-teal-300 bg-teal-50 p-4">
          <h2 className="text-sm font-bold text-teal-900">Draft di perangkat ini</h2>
          <p className="mt-0.5 text-xs text-teal-800">Tersimpan otomatis, belum dikirim. Hanya ada di perangkat dan browser ini.</p>
          <ul className="mt-2 space-y-1.5">
            {drafts.map((d) => (
              <li key={d.entryId ?? 'new'} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                <span className="min-w-0 truncate"><b>{d.title || '(tanpa judul)'}</b> <span className="text-xs text-slate-500">· {d.entryId ? 'perubahan entri' : 'entri baru'} · {fmtDraftTime(d.savedAt)}</span></span>
                <span className="flex shrink-0 gap-3 text-xs font-semibold">
                  <button type="button" onClick={() => resumeDraft(d)} className="text-teal-700">Lanjutkan</button>
                  <button type="button" onClick={async () => { if (await askDiscard(d, d.title)) setDrafts((x) => x.filter((y) => y !== d)); }} className="text-red-700">Buang</button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {reminders.length > 0 && (
        <section className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <h2 className="text-sm font-bold text-amber-900">Pengingat (7 hari ke depan atau terlewat)</h2>
          <ul className="mt-2 space-y-1">
            {reminders.map((e) => (
              <li key={e.id}>
                <button onClick={() => openDetail(e)} className="text-left text-sm text-amber-950 underline">{dmy(e.remind_on)} — {e.title}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {canWrite && (
        <div className="mt-4 flex gap-2 text-xs font-semibold">
          {([['all', 'Semua'], ...(isAdmin ? [['pending', `Menunggu persetujuan${pendingCount ? ` (${pendingCount})` : ''}`]] : []), ['mine', 'Milik saya']] as [string, string][]).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k as 'all' | 'pending' | 'mine')} className={'rounded-full px-3 py-1.5 ' + (tab === k ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}>{l}</button>
          ))}
        </div>
      )}

      <div className="rdk-bulletin-filters">
        <div className="rdk-bulletin-search"><span aria-hidden>⌕</span><input className={inp} placeholder="Cari judul, isi, atau tag…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className={inp + ' max-w-[12rem]'} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Semua</option>
          {CATS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {fetching ? (
        <p className="mt-6 text-sm text-slate-500">Memuat…</p>
      ) : shown.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">{totalCount === 0 ? 'Belum ada entri.' : 'Tidak ada entri yang cocok.'}</p>
      ) : (
        <ul className="rdk-bulletin-list">
          {shown.map((e) => (
            <li key={e.id} className="rdk-bulletin-card">
              <button onClick={() => openDetail(e)} className="block w-full text-left">
                {e.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.cover_url} alt="" loading="lazy" className="h-44 w-full object-cover" />
                )}
                <div className="rdk-bulletin-card-body">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {e.pinned && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">📌 Disematkan</span>}
                    {e.status !== 'approved' && <span className={'rounded-full px-2.5 py-0.5 ' + STATUS_TONE[e.status]}>{STATUS_LABEL[e.status]}</span>}
                    <span className={'rounded-full px-2.5 py-0.5 ' + VIS_TONE[e.visibility]}>{VIS.find((v) => v[0] === e.visibility)?.[1]}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{KINDS.find((k) => k[0] === e.kind)?.[1]}</span>
                    {e.category && <span className="text-slate-500">{e.category}</span>}
                  </div>
                  <p className="mt-2 text-base font-bold text-slate-900">{e.title}</p>
                  <p className="mt-1 line-clamp-3 text-xs text-slate-600">{e.summary || e.body.replace(/[#*•·▪◦‣●○]/g, '').replace(/\s+/g, ' ').slice(0, 200)}</p>
                  <p className="mt-2 text-xs text-slate-600">{[dmy(e.updated_at), readingLabel(e.body)].filter(Boolean).join(' · ')}</p>
                </div>
              </button>
              {(e.attachments ?? []).length > 0 && (
                <div className="border-t border-slate-100 px-4 py-2">
                  <button
                    type="button"
                    onClick={() => ((e.attachments ?? []).length === 1 ? openAtt((e.attachments ?? [])[0]) : openDetail(e))}
                    className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold text-teal-800"
                  >
                    <span className="min-w-0 truncate">📖 {(e.attachments ?? []).length === 1 ? 'Baca dokumen lengkap' : 'Dokumen lengkap · ' + (e.attachments ?? []).length + ' file'}</span>
                    <span className="shrink-0 text-xs font-normal text-slate-500">{(e.attachments ?? []).length === 1 ? fmtAttachmentMeta((e.attachments ?? [])[0]) : 'Lihat daftar'}</span>
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
