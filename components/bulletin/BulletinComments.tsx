'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import { useDialog } from '../DialogProvider';
import { Button } from '../Controls';
import {
  COMMENT_MAX,
  authorNameOf,
  canDeleteComment,
  canWriteComment,
  cleanComment,
  fmtCommentTime,
  isMissingTableError,
  type CommentRow,
} from '../../lib/bulletinComments';

const COLS = 'id,bulletin_id,author,author_name,body,created_at';
const PAGE = 200;

/** Komentar satu entri. Dipasang dengan key={id entri} supaya keadaannya mulai bersih di tiap entri.
    Tabelnya opsional (sql/bulletin_comments.sql): bila belum ada, seluruh bagian ini tidak tampil. */
export default function BulletinComments({ bulletinId, user, approved, isAdmin }: { bulletinId: string; user: User | null; approved: boolean; isAdmin: boolean }) {
  const { confirm } = useDialog();
  const [rows, setRows] = useState<CommentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const userId = user?.id;
  const canWrite = canWriteComment({ loggedIn: !!user, approved, isAdmin });

  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    setLoading(true);
    const { data, error } = await supabase.from('bulletin_comments').select(COLS).eq('bulletin_id', bulletinId).order('created_at', { ascending: true }).limit(PAGE);
    setLoading(false);
    if (error) {
      if (isMissingTableError(error)) setHidden(true);
      else setErr('Gagal memuat komentar: ' + error.message);
      return;
    }
    setErr(null);
    setRows((data ?? []) as unknown as CommentRow[]);
  }, [bulletinId, userId]);

  useEffect(() => {
    load();
  }, [load]);

  if (hidden || !supabase) return null;

  const send = async () => {
    if (!supabase || !user || sending) return;
    const c = cleanComment(text);
    if (!c.ok) return setErr(c.error);
    setSending(true);
    setErr(null);
    const { data, error } = await supabase
      .from('bulletin_comments')
      .insert({ bulletin_id: bulletinId, author: user.id, author_name: authorNameOf(user), body: c.text })
      .select(COLS)
      .single();
    setSending(false);
    if (error) return setErr(isMissingTableError(error) ? 'Fitur komentar belum diaktifkan.' : 'Komentar belum terkirim: ' + error.message);
    setRows((p) => [...p, data as unknown as CommentRow]);
    setText('');
  };

  const remove = async (c: CommentRow) => {
    if (!supabase) return;
    const yes = await confirm({ title: 'Hapus komentar?', message: 'Komentar ini dihapus permanen.', confirmText: 'Hapus', tone: 'danger' });
    if (!yes) return;
    const { error } = await supabase.from('bulletin_comments').delete().eq('id', c.id);
    if (error) return setErr('Gagal menghapus: ' + error.message);
    setRows((p) => p.filter((x) => x.id !== c.id));
  };

  const over = text.length > COMMENT_MAX;

  return (
    <section id="komentar" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="komentar-h">
      <h2 id="komentar-h" className="text-base font-bold text-slate-900">
        Komentar <span className="font-normal text-slate-500">({rows.length})</span>
      </h2>

      {!user ? (
        <p className="mt-2 text-sm text-slate-600">
          <Link href="/login" className="font-semibold text-teal-700 underline">Masuk</Link> untuk membaca dan menulis komentar.
        </p>
      ) : (
        <>
          {canWrite ? (
            <div className="mt-3">
              <textarea
                className={'w-full rounded-lg border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 ' + (over ? 'border-red-400 focus:ring-red-400/30' : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600/25')}
                rows={3}
                value={text}
                placeholder="Tulis komentar…"
                aria-label="Tulis komentar"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <div className="mt-1.5 flex items-center justify-between gap-3">
                <span className={'text-xs ' + (over ? 'font-semibold text-red-700' : 'text-slate-500')}>{text.length} / {COMMENT_MAX} · Ctrl + Enter untuk kirim</span>
                <Button size="sm" variant="primary" disabled={sending || !text.trim() || over} onClick={send}>{sending ? 'Mengirim…' : 'Kirim'}</Button>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-600">Akun Anda belum disetujui admin, jadi baru bisa membaca komentar.</p>
          )}

          {err && <p className="mt-2 text-sm text-red-700" role="alert">{err}</p>}

          {loading && rows.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">Memuat komentar…</p>
          ) : rows.length === 0 ? (
            <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-500">Belum ada komentar.{canWrite ? ' Jadilah yang pertama.' : ''}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
              {rows.map((c) => (
                <li key={c.id} className="py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
                      {c.author_name} <span className="text-xs font-normal text-slate-500">· {fmtCommentTime(c.created_at)}</span>
                    </p>
                    {canDeleteComment(c, userId, isAdmin) && (
                      <button type="button" onClick={() => remove(c)} className="shrink-0 text-xs font-semibold text-red-700 hover:underline">Hapus</button>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{c.body}</p>
                </li>
              ))}
            </ul>
          )}
          {rows.length >= PAGE && <p className="mt-2 text-xs text-slate-500">Menampilkan {PAGE} komentar pertama.</p>}
        </>
      )}
    </section>
  );
}
