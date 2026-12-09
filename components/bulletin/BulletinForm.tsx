'use client';

import React from 'react';
import { MAX_MB, type Attachment } from '../../lib/uploads';
import { fmtAttachmentMeta } from '../../lib/attachmentMeta';
import { fmtDraftTime, type Draft } from '../../lib/draft';
import { TEMPLATES, type BulletinTemplate } from '../../lib/bulletinTemplates';
import { readingLabel } from '../../lib/bulletinMeta';
import DateInput from '../DateInput';
import RichEditor, { RichView } from '../RichEditor';
import TagInput from '../TagInput';
import { Button, Chip, Notice } from '../Controls';
import EntryHero from './EntryHero';
import { CATS, KINDS, VIS, autoSummary, dmy, firstOwnImg, inp, type Entry, type Form, type Msg } from './shared';

type Props = {
  cur: Entry | null;
  f: Form;
  setF: React.Dispatch<React.SetStateAction<Form>>;
  set: (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  pending: Draft<Form> | null;
  draftAt: number | null;
  preview: boolean;
  setPreview: React.Dispatch<React.SetStateAction<boolean>>;
  editorKey: number;
  upBusy: boolean;
  busy: boolean;
  isAdmin: boolean;
  msg: Msg | null;
  tagHints: string[];
  leaveEdit: () => void;
  restorePending: () => void;
  dropPending: () => void;
  applyTemplate: (t: BulletinTemplate) => void;
  addFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
  dropAtt: (a: Attachment) => void;
  addCover: (e: React.ChangeEvent<HTMLInputElement>) => void;
  dropCover: () => void;
  save: () => void;
};

/** Form tulis / ubah entri (termasuk pratinjau, banner draft, lampiran, sampul). Keadaannya dipegang halaman. */
export default function BulletinForm({ cur, f, setF, set, pending, draftAt, preview, setPreview, editorKey, upBusy, busy, isAdmin, msg, tagHints, leaveEdit, restorePending, dropPending, applyTemplate, addFiles, dropAtt, addCover, dropCover, save }: Props) {
    const coverShown = f.cover_url || firstOwnImg(f.body_html);
    const tagList = f.tags.split(',').map((t) => t.trim()).filter(Boolean);
    const stale = pending && cur && pending.baseUpdated && pending.baseUpdated !== cur.updated_at;
    return (
      <main className="mx-auto max-w-3xl px-4 py-6">
        <div className="flex items-center justify-between gap-2">
          <button onClick={leaveEdit} className="text-sm font-semibold text-teal-700">← Kembali</button>
          <div className="flex items-center gap-3">
            {draftAt && !pending && <span className="text-xs text-slate-500">Draft tersimpan di perangkat ini · {fmtDraftTime(draftAt)}</span>}
            <Button size="sm" variant={preview ? 'primary' : 'secondary'} onClick={() => setPreview((v) => !v)}>
              {preview ? '← Lanjut menulis' : 'Pratinjau'}
            </Button>
          </div>
        </div>

        {pending && (
          <Notice tone="warn" className="mt-3">
            <p className="font-semibold">Ada draft di perangkat ini{pending.form.title ? ` ("${pending.form.title}")` : ''}, disimpan {fmtDraftTime(pending.savedAt)}.</p>
            {stale && <p className="mt-1 text-xs">Perhatian: entri ini sudah diubah sejak draft dibuat. Memulihkan draft akan menimpa perubahan tersebut saat Anda menyimpan.</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" onClick={restorePending}>Pulihkan draft</Button>
              <Button size="sm" onClick={dropPending}>Buang draft</Button>
            </div>
          </Notice>
        )}

        {preview && (
          <>
            <div className="mt-3">
              <Notice tone="info" size="xs" className="mb-3">Pratinjau: begini tampilan entri setelah disimpan. Belum ada yang tersimpan.</Notice>
              <EntryHero
                cover={coverShown}
                badges={
                  <>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{KINDS.find((k) => k[0] === f.kind)?.[1]}</span>
                    {f.category && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{f.category}</span>}
                    {f.remind_on && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">Pengingat {dmy(f.remind_on)}</span>}
                  </>
                }
                title={f.title || <span className="text-slate-300">(judul belum diisi)</span>}
                meta={readingLabel(f.body)}
              />
            </div>
            <article className="mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            {f.summary && <Notice tone="success" className="mb-4"><p className="text-xs font-bold uppercase tracking-wide">Ringkasan</p><p className="mt-0.5">{f.summary}</p></Notice>}
            <div>{f.body_html ? <RichView html={f.body_html} /> : <p className="text-sm text-slate-400">(isi masih kosong)</p>}</div>
            {f.attachments.length > 0 && (
              <ul className="mt-5 space-y-1.5">
                {f.attachments.map((a) => (
                  <li key={a.path} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-teal-800">📖 {a.name} <span className="text-xs text-slate-500">· {fmtAttachmentMeta(a)}</span></li>
                ))}
              </ul>
            )}
            {tagList.length > 0 && <p className="mt-4 text-xs text-slate-500">{tagList.map((t) => '#' + t).join('  ')}</p>}
          </article>
          </>
        )}

        <div className={'mt-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ' + (preview ? 'hidden' : '')}>
          <h1 className="text-lg font-bold">{cur ? 'Ubah entri' : 'Tulis baru'}</h1>
          <div className="mt-4 space-y-4">
            {!cur && !f.body_html && !pending && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3">
                <p className="text-xs font-semibold text-teal-900">Mulai dari template <span className="font-normal text-teal-800">(opsional, kerangka tinggal diisi)</span></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TEMPLATES.map((t) => (
                    <Chip key={t.id} selected={false} title={t.hint} onClick={() => applyTemplate(t)}>{t.label}</Chip>
                  ))}
                </div>
              </div>
            )}
            <label className="block text-xs font-semibold text-slate-600">Judul
              <input className={inp + ' mt-1 text-base font-semibold'} value={f.title} onChange={set('title')} placeholder="Judul entri" />
            </label>

            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600">Isi <span className="font-normal text-slate-400">· ketik ## lalu spasi untuk judul, - lalu spasi untuk poin; tempel dari Word atau tombol Impor Word</span></p>
              <RichEditor
                key={(cur ? cur.id : 'baru') + '-' + editorKey}
                value={f.body_html}
                titleEmpty={!f.title.trim()}
                onTitle={(t) => setF((p) => (p.title.trim() ? p : { ...p, title: t }))}
                onChange={(html, text) => setF((p) => ({ ...p, body_html: html, body: text }))}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="b-summary" className="text-xs font-semibold text-slate-600">Ringkasan <span className="font-normal text-slate-400">· tampil di kartu daftar, maks. 300 huruf{f.kind === 'materi' ? ' · disarankan untuk Materi' : ''}</span></label>
                <button type="button" onClick={() => setF((p) => ({ ...p, summary: autoSummary(p.body) }))} disabled={!f.body.trim()} className="text-xs font-semibold text-teal-700 disabled:opacity-40">Ambil dari paragraf pertama</button>
              </div>
              <textarea id="b-summary" className={inp + ' mt-1'} rows={3} maxLength={300} value={f.summary} onChange={set('summary')} placeholder="Poin penting saja. Kosongkan untuk memakai cuplikan isi secara otomatis." />
              <p className="mt-0.5 text-right text-xs text-slate-400">{f.summary.length}/300</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600">Lampiran (PDF atau gambar JPG/PNG/WEBP; maks. {MAX_MB} MB; hanya bisa dibaca di penampil)</p>
              {f.attachments.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {f.attachments.map((a) => (
                    <li key={a.path} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                      <span className="min-w-0 truncate">📎 {a.name} <span className="text-slate-400">({fmtAttachmentMeta(a)})</span></span>
                      <button type="button" onClick={() => dropAtt(a)} className="shrink-0 font-semibold text-red-700">Buang</button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="mt-2 inline-block cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">
                {upBusy ? 'Mengunggah…' : '+ Tambah file'}
                <input type="file" multiple disabled={upBusy} className="hidden" onChange={addFiles}
                  accept=".pdf,.jpg,.jpeg,.png,.webp" />
              </label>
            </div>

            <details className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <summary className="cursor-pointer text-sm font-semibold text-slate-700">
                Detail: {KINDS.find((k) => k[0] === f.kind)?.[1]} · {f.category || 'tanpa kategori'}
                {tagList.length > 0 && ` · ${tagList.length} tag`}
                {coverShown ? ' · ada sampul' : ''}
              </summary>
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-semibold text-slate-600">Jenis
                    <select className={inp + ' mt-1'} value={f.kind} onChange={set('kind')}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  </label>
                  <label className="block text-xs font-semibold text-slate-600">Kategori
                    <select className={inp + ' mt-1'} value={f.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
                  </label>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-600">Foto sampul <span className="font-normal text-slate-400">· kosongkan untuk memakai gambar pertama di isi</span></p>
                  {coverShown && (
                    <div className="mt-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={coverShown} alt="" className="h-40 w-full rounded-lg object-cover" />
                      {f.cover_url ? (
                        <button type="button" onClick={dropCover} className="mt-1 text-xs font-semibold text-red-700">Buang foto sampul</button>
                      ) : (
                        <p className="mt-1 text-xs text-slate-500">Otomatis dari gambar pertama di isi.</p>
                      )}
                    </div>
                  )}
                  <label className="mt-2 inline-block cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50">
                    {upBusy ? 'Mengunggah…' : f.cover_url ? 'Ganti foto' : '+ Pilih foto'}
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" disabled={upBusy} className="hidden" onChange={addCover} />
                  </label>
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold text-slate-600">Tag</p>
                  <TagInput value={f.tags} onChange={(v) => setF((p) => ({ ...p, tags: v }))} suggestions={tagHints} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {isAdmin && (
                    <label className="block text-xs font-semibold text-slate-600">Siapa yang boleh baca
                      <select className={inp + ' mt-1'} value={f.visibility} onChange={set('visibility')}>{VIS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                    </label>
                  )}
                  <label className="block text-xs font-semibold text-slate-600">Tanggal pengingat (opsional)
                    <div className="mt-1"><DateInput className={inp} value={f.remind_on} onChange={(iso) => setF({ ...f, remind_on: iso })} /></div>
                  </label>
                </div>
                {isAdmin && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <input type="checkbox" className="h-4 w-4 accent-teal-600" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} />
                    Sematkan di atas daftar
                  </label>
                )}
              </div>
            </details>

            {!isAdmin && (
              <Notice tone="warn" size="xs">
                Entri ini akan tampil untuk umum setelah disetujui admin.{cur && cur.status === 'approved' ? ' Perubahan akan dikirim ulang untuk persetujuan, dan entri disembunyikan sampai disetujui.' : ''} Selama belum dikirim, tulisan Anda tersimpan otomatis sebagai draft di perangkat ini.
              </Notice>
            )}
          </div>
          {msg && <p className={'mt-3 text-sm ' + (msg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{msg.t}</p>}
          <Button disabled={busy || upBusy} onClick={save} variant="primary" className="mt-4 w-full">
            {busy ? 'Menyimpan…' : isAdmin ? 'Simpan' : 'Kirim untuk persetujuan'}
          </Button>
        </div>
      </main>
    );
}
