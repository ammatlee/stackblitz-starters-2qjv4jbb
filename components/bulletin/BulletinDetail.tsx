'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type { Attachment } from '../../lib/uploads';
import { fmtAttachmentMeta } from '../../lib/attachmentMeta';
import { readingLabel, isShareable, entryUrl } from '../../lib/bulletinMeta';
import { commentsEnabled } from '../../lib/bulletinComments';
import { RichView } from '../RichEditor';
import { Button, Notice } from '../Controls';
import Body from './BodyText';
import EntryHero from './EntryHero';
import ShareBar from './ShareBar';
import RelatedEntries from './RelatedEntries';
import { IconBook, IconComment, IconShare } from './icons';
import BulletinComments from './BulletinComments';
import { VIS, VIS_TONE, STATUS_LABEL, STATUS_TONE, dmy, kindLabel, type Entry, type Msg } from './shared';

type Props = {
  cur: Entry;
  user: User | null;
  approved: boolean;
  isAdmin: boolean;
  canWrite: boolean;
  msg: Msg | null;
  related: Entry[];
  viewer?: React.ReactNode;
  onBack: () => void;
  onOpenAtt: (a: Attachment) => void;
  onCopyLink: (e: Entry) => void;
  onDuplicate: (e: Entry) => void;
  onEdit: (e: Entry) => void;
  onRemove: (e: Entry) => void;
  onReview: (e: Entry, status: 'approved' | 'rejected') => void;
  onOpenEntry: (e: Entry) => void;
};

/** Halaman baca satu entri: hero, isi, lampiran, bagikan, komentar, entri terkait. */
export default function BulletinDetail({ cur, user, approved, isAdmin, canWrite, msg, related, viewer, onBack, onOpenAtt, onCopyLink, onDuplicate, onEdit, onRemove, onReview, onOpenEntry }: Props) {
  const atts = cur.attachments ?? [];
  const mins = readingLabel(cur.body);
  const hasBar = atts.length > 0;

  // bilah baca di dasar layar disembunyikan selama bagian "Materi lengkap" atau tombol bagikan sudah terlihat
  const attRef = useRef<HTMLElement | null>(null);
  const shareRef = useRef<HTMLDivElement | null>(null);
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (!hasBar || typeof IntersectionObserver === 'undefined') return;
    const els = [attRef.current, shareRef.current].filter(Boolean) as Element[];
    if (els.length === 0) return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (list) => {
        list.forEach((en) => (en.isIntersecting ? seen.add(en.target) : seen.delete(en.target)));
        setCovered(seen.size > 0);
      },
      { rootMargin: '0px 0px -96px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [cur.id, hasBar]);

  const readAll = () => {
    if (atts.length === 1) onOpenAtt(atts[0]);
    else attRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const toComments = () => document.getElementById('komentar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const share = async () => {
    try {
      if (typeof navigator.share === 'function') await navigator.share({ title: cur.title, url: entryUrl(window.location.origin, cur.id) });
      else onCopyLink(cur);
    } catch {
      /* ditutup oleh pengguna */
    }
  };
  const pages = atts.length === 1 ? atts[0].pages : undefined;
  const readLabel = atts.length > 1 ? `Baca dokumen · ${atts.length} file` : pages ? `Baca dokumen · ${pages} hlm` : 'Baca dokumen';
  const badges = (
    <>
      {cur.status !== 'approved' && <span className={'rounded-full px-2.5 py-0.5 ' + STATUS_TONE[cur.status]}>{STATUS_LABEL[cur.status]}</span>}
      <span className={'rounded-full px-2.5 py-0.5 ' + VIS_TONE[cur.visibility]}>{VIS.find((v) => v[0] === cur.visibility)?.[1]}</span>
      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{kindLabel(cur.kind)}</span>
      {cur.category && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{cur.category}</span>}
      {cur.remind_on && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">Pengingat {dmy(cur.remind_on)}</span>}
    </>
  );

  return (
    <main className={'mx-auto max-w-3xl px-4 py-6' + (hasBar ? ' pb-28' : '')}>
      {viewer}
      <button onClick={onBack} className="text-sm font-semibold text-teal-700">← Kembali ke daftar</button>
      {msg && <p className={'mt-2 text-sm ' + (msg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{msg.t}</p>}

      <div className="mt-3">
        <EntryHero cover={cur.cover_url} badges={badges} title={cur.title} meta={['Diperbarui ' + dmy(cur.updated_at), mins].filter(Boolean).join(' · ')} />
      </div>

      <article className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {cur.summary && <Notice tone="success"><p className="text-xs font-bold uppercase tracking-wide">Ringkasan</p><p className="mt-0.5">{cur.summary}</p></Notice>}
        {cur.status === 'rejected' && cur.review_note && <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">Alasan penolakan: {cur.review_note}</p>}
        <div className={cur.summary ? 'mt-4' : ''}>{cur.body_html ? <RichView html={cur.body_html} /> : <Body text={cur.body} />}</div>

        {atts.length > 0 && (
          <section ref={attRef} className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><span aria-hidden="true">📄</span> Materi lengkap</h2>
            <p className="mt-1 text-xs text-slate-600">Versi lengkap dibuka di penampil dalam aplikasi, tanpa unduhan.</p>
            <ul className="mt-3 space-y-2">
              {atts.map((a) => (
                <li key={a.path}>
                  <button
                    type="button"
                    onClick={() => onOpenAtt(a)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-teal-200 bg-white px-3 py-2.5 text-left text-sm font-semibold text-teal-800 hover:border-teal-500"
                  >
                    <span className="min-w-0 truncate">{atts.length === 1 ? 'Baca materi lengkap' : a.name}</span>
                    <span className="shrink-0 text-xs font-normal text-slate-500">{fmtAttachmentMeta(a)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(cur.tags ?? []).length > 0 && <p className="mt-4 text-xs text-slate-500">{cur.tags.map((t) => '#' + t).join('  ')}</p>}

        {isShareable(cur) && <div ref={shareRef}><ShareBar id={cur.id} title={cur.title} onCopy={() => onCopyLink(cur)} /></div>}

        {canWrite && (
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-teal-700">
            <button type="button" onClick={() => onDuplicate(cur)} title="Buat entri baru dengan isi yang sama (tanpa gambar dan lampiran)">⧉ Duplikat sebagai entri baru</button>
          </div>
        )}

        {user && (isAdmin || (canWrite && cur.owner === user.id)) && (
          <div className="mt-5 flex flex-wrap gap-2">
            {isAdmin && cur.status !== 'approved' && <Button onClick={() => onReview(cur, 'approved')} variant="primary">Setujui</Button>}
            {isAdmin && cur.status === 'pending' && <button onClick={() => onReview(cur, 'rejected')} className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50">Tolak</button>}
            <Button onClick={() => onEdit(cur)}>Ubah</Button>
            <button onClick={() => onRemove(cur)} className="rounded-lg px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Hapus</button>
          </div>
        )}
      </article>

      {commentsEnabled(cur) && <BulletinComments key={cur.id} bulletinId={cur.id} user={user} approved={approved} isAdmin={isAdmin} />}

      <RelatedEntries items={related} onOpen={onOpenEntry} />

      {hasBar && !covered && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom,0px))] z-30 border-t border-slate-200 bg-white/95 backdrop-blur md:bottom-0 print:hidden">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2.5">
            <button type="button" onClick={readAll} className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-bold text-white hover:bg-teal-700">
              <IconBook />
              <span className="truncate">{readLabel}</span>
            </button>
            {commentsEnabled(cur) && (
              <button type="button" onClick={toComments} aria-label="Ke komentar" title="Ke komentar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700">
                <IconComment />
              </button>
            )}
            {isShareable(cur) && (
              <button type="button" onClick={share} aria-label="Bagikan" title="Bagikan" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-700">
                <IconShare />
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
