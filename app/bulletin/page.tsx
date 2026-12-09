'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { fetchAllRows } from '../../lib/fetchAll';
import { useAuth } from '../../components/AuthProvider';
import { useDialog } from '../../components/DialogProvider';
import FileViewer from '../../components/FileViewer';
import { legacyToHtml } from '../../lib/legacyBody';
import { saveDraft, loadDraft, clearDraft, listDrafts, type Draft } from '../../lib/draft';
import { uploadAttachment, uploadImage, removeFiles, removeAttachments, attachmentUrl, pathsInHtml, type Attachment } from '../../lib/uploads';
import { hasPlaceholder, stripImages, type BulletinTemplate } from '../../lib/bulletinTemplates';
import { entryUrl, relatedEntries } from '../../lib/bulletinMeta';
import BulletinList from '../../components/bulletin/BulletinList';
import BulletinDetail from '../../components/bulletin/BulletinDetail';
import BulletinForm from '../../components/bulletin/BulletinForm';
import { EMPTY, LIST_COLS, firstOwnImg, type Entry, type Form } from '../../components/bulletin/shared';

/* Halaman Bulletin: memegang keadaan, pemuatan data, dan aksi (simpan, hapus, setujui, draft).
   Tampilan dipisah ke components/bulletin/: BulletinList (daftar), BulletinDetail (baca), BulletinForm (tulis/ubah). */

function BulletinInner() {
  const { user, configured, loading, approved, isAdmin } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const { confirm, prompt } = useDialog();
  const canWrite = !!user && (approved || isAdmin);
  const [tab, setTab] = useState<'all' | 'pending' | 'mine'>('all');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [fetching, setFetching] = useState(true);
  const [view, setView] = useState<'list' | 'detail' | 'edit'>('list');
  const [cur, setCur] = useState<Entry | null>(null);
  const [viewing, setViewing] = useState<{ att: Attachment; label: string } | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [upBusy, setUpBusy] = useState(false);
  const [msg, setMsg] = useState<{ k: 'err' | 'ok'; t: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [pending, setPending] = useState<Draft<Form> | null>(null); // draft di perangkat ini yang menunggu dipilih: pulihkan / buang
  const [draftAt, setDraftAt] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<(Draft<Form> & { title: string })[]>([]);
  const baselineRef = useRef('');
  const fRef = useRef(f);
  fRef.current = f;
  const savedRef = useRef(false); // setelah berhasil disimpan ke database, draft tidak boleh ditulis lagi

  // alamat halaman menentukan tampilan: /bulletin = daftar, ?e=ID = baca, ?e=ID&edit=1 = ubah, ?new=1 = tulis baru
  const eParam = params?.get('e') ?? '';
  const fromParam = params?.get('from') ?? '';
  const urlKey = params?.get('new') === '1' ? 'new' + (fromParam ? ':' + fromParam : '') : eParam ? eParam + (params?.get('edit') === '1' ? ':edit' : '') : '';
  const [applied, setApplied] = useState<string | null>(null); // alamat yang sudah diterapkan ke tampilan
  const [missing, setMissing] = useState<string | null>(null); // alamat yang entrinya tidak ditemukan / tidak boleh dibuka
  const resumeRef = useRef(false); // buka form dengan draft langsung dipulihkan
  const tokenRef = useRef(0);
  const nav = (url: string, replace = false) => (replace ? router.replace(url) : router.push(url));
  const tabParam = params?.get('tab') ?? '';
  useEffect(() => {
    if (tabParam === 'pending' && isAdmin) setTab('pending'); // tautan dari beranda / halaman admin
  }, [tabParam, isAdmin]);

  const load = useCallback(async () => {
    const sb = supabase;
    if (!sb) return;
    setFetching(true);
    const { data, error } = await fetchAllRows((from, to) =>
      sb.from('bulletins').select(LIST_COLS).order('pinned', { ascending: false }).order('created_at', { ascending: false }).order('id').range(from, to)
    );
    setFetching(false);
    if (error) setMsg({ k: 'err', t: 'Gagal memuat: ' + error.message + ' (sudah menjalankan SQL Bulletin?)' });
    else setEntries(data as unknown as Entry[]);
  }, []);

  // ambil satu entri lengkap (dengan body_html) dan simpan ke daftar
  const fetchFull = async (id: string): Promise<Entry | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase.from('bulletins').select('*').eq('id', id).maybeSingle();
    if (error || !data) return null;
    const full = data as unknown as Entry;
    setEntries((prev) => prev.map((x) => (x.id === id ? full : x)));
    return full;
  };

  useEffect(() => {
    if (!loading) load();
  }, [load, loading, user]);

  // terapkan alamat ke tampilan (juga saat tombol Kembali browser ditekan atau tautan dibuka langsung)
  useEffect(() => {
    if (!supabase || loading || fetching || applied === urlKey) return;
    const token = ++tokenRef.current;
    const fin = () => {
      if (token === tokenRef.current) {
        setApplied(urlKey);
        setMissing(null);
      }
    };
    const notFound = () => {
      if (token !== tokenRef.current) return;
      setView('list');
      setCur(null);
      setMissing(urlKey);
      setMsg({ k: 'err', t: 'Entri tidak ditemukan, atau Anda perlu masuk untuk membukanya.' });
    };
    (async () => {
      if (!urlKey) {
        if (view === 'edit') persistRef.current(); // keluar dari form lewat Kembali browser: tulis draft terakhir
        setView('list');
        setCur(null);
        return fin();
      }
      if (urlKey === 'new' || urlKey.indexOf('new:') === 0) {
        if (!canWrite) {
          setView('list');
          setMsg({ k: 'err', t: 'Masuk dengan akun yang sudah disetujui untuk menulis entri.' });
          return fin();
        }
        const resume = resumeRef.current;
        resumeRef.current = false;
        let seed: Form | undefined;
        let copied = false;
        if (urlKey !== 'new') {
          // duplikat: salin kerangka entri lain (tanpa gambar dan lampiran, karena file-nya milik entri asal)
          const src = entries.find((x) => x.id === urlKey.slice(4));
          const full = !src ? null : src.body_html === undefined ? await fetchFull(src.id) : src;
          if (token !== tokenRef.current) return;
          if (!full) return notFound();
          const cleaned = stripImages(formOf(full).body_html);
          seed = { ...EMPTY, title: full.title + ' (salinan)', kind: full.kind, category: full.category ?? 'Umum', tags: (full.tags ?? []).join(', '), body: full.body, body_html: cleaned.html, summary: full.summary ?? '' };
          copied = true;
        }
        begin(null, resume, seed);
        if (copied) setMsg({ k: 'ok', t: 'Salinan dibuat. Gambar dan lampiran tidak ikut disalin; tambahkan lagi bila perlu.' });
        return fin();
      }
      const base = entries.find((x) => x.id === eParam);
      if (!base) return notFound(); // dicoba lagi otomatis saat data berubah (mis. setelah masuk akun)
      const full = base.body_html === undefined ? await fetchFull(eParam) : base;
      if (token !== tokenRef.current) return;
      if (!full) return notFound();
      if (urlKey.endsWith(':edit')) {
        if (!user || !(isAdmin || (canWrite && full.owner === user.id))) return nav('/bulletin?e=' + eParam, true); // tidak berhak mengubah: tampilkan saja
        const resume = resumeRef.current;
        resumeRef.current = false;
        begin(full, resume);
        return fin();
      }
      if (missing === urlKey) setMsg(null);
      setCur(full);
      setView('detail');
      fin();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey, applied, entries, fetching, loading, user, canWrite, isAdmin]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (!cat || e.category === cat) &&
        (tab === 'all' || (tab === 'pending' ? e.status === 'pending' : !!user && e.owner === user.id)) &&
        (!s || e.title.toLowerCase().includes(s) || e.body.toLowerCase().includes(s) || (e.summary ?? '').toLowerCase().includes(s) || (e.tags ?? []).some((t) => t.toLowerCase().includes(s)))
    );
  }, [entries, q, cat, tab, user]);

  const reminders = useMemo(() => {
    if (!user) return [];
    const limit = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    return entries.filter((e) => e.owner === user.id && e.remind_on && e.remind_on <= limit).sort((a, b) => (a.remind_on ?? '').localeCompare(b.remind_on ?? ''));
  }, [entries, user]);

  const pendingCount = useMemo(() => entries.filter((e) => e.status === 'pending').length, [entries]);

  // entri yang mirip dengan yang sedang dibaca (hanya dihitung di tampilan baca)
  const related = useMemo(() => (view === 'detail' && cur ? relatedEntries(cur, entries, { canSeeMembers: !!user }) : []), [view, cur, entries, user]);

  const tagHints = useMemo(() => {
    const n = new Map<string, number>();
    entries.forEach((e) => (e.tags ?? []).forEach((t) => n.set(t, (n.get(t) ?? 0) + 1)));
    return Array.from(n.entries()).sort((x, y) => y[1] - x[1]).map((x) => x[0]);
  }, [entries]);

  const formOf = (e: Entry | null): Form =>
    e
      ? { title: e.title, kind: e.kind, category: e.category ?? 'Umum', tags: (e.tags ?? []).join(', '), body: e.body, body_html: e.body_html || legacyToHtml(e.body), summary: e.summary ?? '', cover_url: e.cover_url ?? '', attachments: e.attachments ?? [], visibility: e.visibility, remind_on: e.remind_on ?? '', pinned: e.pinned }
      : EMPTY;

  // buka form tulis / ubah. Bila ada draft di perangkat ini: pulihkan langsung (resume) atau tawarkan lewat banner
  const begin = (e: Entry | null, resume = false, seed?: Form) => {
    const base = formOf(e);
    baselineRef.current = JSON.stringify(base);
    savedRef.current = false;
    const d = user ? loadDraft<Form>(user.id, e ? e.id : null) : null;
    const usable = d && JSON.stringify({ ...EMPTY, ...d.form }) !== baselineRef.current ? d : null;
    if (d && !usable && user) clearDraft(user.id, e ? e.id : null);
    setCur(e);
    setMsg(null);
    setPreview(false);
    setDraftAt(null);
    setEditorKey((k) => k + 1);
    if (usable && resume) {
      setF({ ...EMPTY, ...usable.form });
      setPending(null);
    } else {
      setF(seed ?? base); // seed (hasil duplikat) dianggap belum tersimpan, jadi ikut disimpan sebagai draft
      setPending(usable);
    }
    setView('edit');
  };
  const openNew = () => nav('/bulletin?new=1');
  const openEdit = (e: Entry) => nav('/bulletin?e=' + e.id + '&edit=1');

  // tulis draft ke perangkat; bila isi sama dengan versi tersimpan, draft dihapus
  const persistDraft = () => {
    if (!user || savedRef.current) return;
    const id = cur ? cur.id : null;
    if (JSON.stringify(fRef.current) === baselineRef.current) clearDraft(user.id, id);
    else if (saveDraft(user.id, id, fRef.current, cur ? cur.updated_at : null)) setDraftAt(Date.now());
  };
  const persistRef = useRef(persistDraft);
  persistRef.current = persistDraft;

  // simpan otomatis 0,8 detik setelah perubahan terakhir (ditunda selama banner pemulihan masih tampil)
  useEffect(() => {
    if (view !== 'edit' || !user || pending) return;
    const t = setTimeout(() => persistRef.current(), 800);
    return () => clearTimeout(t);
  }, [f, view, user, pending]);

  // tab ditutup / disembunyikan / halaman dimuat ulang: tulis draft terakhir
  useEffect(() => {
    if (view !== 'edit' || pending) return;
    const flush = () => persistRef.current();
    const hide = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', hide);
      flush(); // pindah halaman di dalam aplikasi (bukan muat ulang) juga menulis draft terakhir
    };
  }, [view, pending]);

  // daftar draft di perangkat ini (hanya untuk entri yang masih ada)
  useEffect(() => {
    if (view !== 'list' || !user) return;
    setDrafts(listDrafts<Form>(user.id).filter((d) => d.entryId === null || entries.some((e) => e.id === d.entryId)));
  }, [view, user, entries]);

  // buang draft beserta file (gambar / lampiran) yang hanya ada di draft itu
  const discardDraft = async (d: Draft<Form>): Promise<boolean> => {
    if (!user) return false;
    let e: Entry | null = d.entryId ? entries.find((x) => x.id === d.entryId) ?? null : null;
    if (e && e.body_html === undefined) {
      e = await fetchFull(e.id); // daftar tidak memuat isi lengkap; tanpa ini gambar yang sudah tersimpan bisa ikut terhapus
      if (!e) {
        setMsg({ k: 'err', t: 'Draft belum dibuang: entri aslinya tidak bisa dimuat. Coba lagi saat koneksi baik.' });
        return false;
      }
    }
    const saved = e ? [...pathsInHtml(e.body_html), ...pathsInHtml(e.cover_url)] : [];
    const savedAtt = (e?.attachments ?? []).map((a) => a.path);
    const form = { ...EMPTY, ...d.form };
    await removeFiles([...pathsInHtml(form.body_html), ...pathsInHtml(form.cover_url)].filter((x) => saved.indexOf(x) < 0));
    await removeAttachments(form.attachments.filter((a) => savedAtt.indexOf(a.path) < 0));
    clearDraft(user.id, d.entryId);
    return true;
  };
  const askDiscard = async (d: Draft<Form>, title: string) => {
    const yes = await confirm({ title: 'Buang draft?', message: `Draft "${title || 'tanpa judul'}" di perangkat ini dibuang, termasuk gambar dan lampiran yang belum pernah disimpan.`, confirmText: 'Buang draft', tone: 'danger' });
    if (!yes) return false;
    return await discardDraft(d);
  };
  const restorePending = () => {
    if (!pending) return;
    setF({ ...EMPTY, ...pending.form });
    setEditorKey((k) => k + 1);
    setPending(null);
  };
  const dropPending = async () => {
    if (pending && (await askDiscard(pending, pending.form.title))) setPending(null);
  };
  const resumeDraft = (d: Draft<Form>) => {
    resumeRef.current = true;
    nav(d.entryId === null ? '/bulletin?new=1' : '/bulletin?e=' + d.entryId + '&edit=1');
  };
  const applyTemplate = (t: BulletinTemplate) => {
    setF((p) => ({ ...p, kind: t.kind ?? p.kind, category: t.category ?? p.category, body_html: t.html, body: t.text }));
    setEditorKey((k) => k + 1); // editor dimuat ulang dengan kerangka template
  };
  const leaveEdit = () => {
    const was = user && JSON.stringify(fRef.current) !== baselineRef.current;
    persistDraft();
    if (was) setMsg({ k: 'ok', t: 'Draft tersimpan di perangkat ini. Lanjutkan dari daftar kapan saja.' });
    nav(cur ? '/bulletin?e=' + cur.id : '/bulletin', true);
  };

  const openDetail = (e: Entry) => {
    setMsg(null);
    nav('/bulletin?e=' + e.id);
  };
  const copyLink = async (e: Entry) => {
    const url = entryUrl(window.location.origin, e.id);
    try {
      await navigator.clipboard.writeText(url);
      setMsg({ k: 'ok', t: 'Tautan disalin.' });
    } catch {
      await prompt({ title: 'Salin tautan', message: 'Salin alamat di bawah ini:', defaultValue: url, confirmText: 'Tutup' });
    }
  };

  const save = async () => {
    if (!supabase || !user) return;
    if (!f.title.trim()) return setMsg({ k: 'err', t: 'Judul wajib diisi.' });
    if (hasPlaceholder(f.body)) {
      const ok = await confirm({ title: 'Template belum terisi semua', message: 'Masih ada bagian bertanda [isi: …] di entri ini. Tetap simpan?', confirmText: 'Tetap simpan', cancelText: 'Kembali mengedit' });
      if (!ok) return;
    }
    if (f.kind === 'materi' && !f.summary.trim()) {
      const ok = await confirm({ title: 'Ringkasan belum diisi', message: 'Materi tanpa ringkasan hanya menampilkan cuplikan isi di kartu. Tetap simpan?', confirmText: 'Tetap simpan', cancelText: 'Kembali mengedit' });
      if (!ok) return;
    }
    const finalCover = f.cover_url || firstOwnImg(f.body_html);
    setBusy(true);
    setMsg(null);
    const payload = {
      title: f.title.trim(),
      kind: f.kind,
      category: f.category || null,
      tags: f.tags.split(',').map((s) => s.trim()).filter(Boolean),
      body: f.body,
      body_html: f.body_html || null,
      summary: f.summary.trim() || null,
      cover_url: finalCover || null,
      attachments: f.attachments,
      // anggota biasa: selalu untuk umum, tidak bisa menyematkan, dan harus disetujui admin dulu (juga dipaksa di database)
      visibility: isAdmin ? f.visibility : 'public',
      remind_on: f.remind_on || null,
      pinned: isAdmin ? f.pinned : false,
      updated_at: new Date().toISOString(),
    };
    const r = cur
      ? await supabase.from('bulletins').update(payload).eq('id', cur.id)
      : await supabase.from('bulletins').insert({ owner: user.id, ...(isAdmin ? {} : { status: 'pending' }), ...payload });
    setBusy(false);
    if (r.error) return setMsg({ k: 'err', t: r.error.message });
    if (cur) {
      // hapus file yang sudah tidak dipakai lagi (lampiran yang dibuang, gambar yang dihapus dari isi)
      const keepAtt = f.attachments.map((a) => a.path);
      const keepImg = [...pathsInHtml(f.body_html), ...pathsInHtml(finalCover)]; // gambar isi dan sampul saling dijaga
      await removeAttachments((cur.attachments ?? []).filter((a) => keepAtt.indexOf(a.path) < 0));
      await removeFiles([
        ...pathsInHtml(cur.body_html).filter((x) => keepImg.indexOf(x) < 0),
        ...pathsInHtml(cur.cover_url).filter((x) => keepImg.indexOf(x) < 0),
      ]);
    }
    savedRef.current = true;
    clearDraft(user.id, cur ? cur.id : null);
    await load();
    setMsg({ k: 'ok', t: isAdmin ? 'Tersimpan.' : 'Terkirim — menunggu persetujuan admin sebelum tampil untuk umum.' });
    nav('/bulletin', true);
  };

  const remove = async (e: Entry) => {
    if (!supabase) return;
    const yes = await confirm({ title: 'Hapus entri?', message: `Hapus "${e.title}"? Lampiran entri ini ikut terhapus.`, confirmText: 'Hapus', tone: 'danger' });
    if (!yes) return;
    const { error } = await supabase.from('bulletins').delete().eq('id', e.id);
    if (error) return setMsg({ k: 'err', t: error.message });
    await removeAttachments(e.attachments ?? []);
    await removeFiles([...pathsInHtml(e.body_html), ...pathsInHtml(e.cover_url)]);
    if (user) clearDraft(user.id, e.id);
    await load();
    nav('/bulletin', true);
  };

  // admin: setujui atau tolak entri anggota
  const review = async (e: Entry, status: 'approved' | 'rejected') => {
    if (!supabase || !isAdmin) return;
    let note: string | null = null;
    if (status === 'rejected') {
      const r = await prompt({ title: 'Tolak entri', message: 'Alasan penolakan (opsional):', confirmText: 'Tolak', tone: 'danger' });
      if (r === null) return;
      note = r.trim() || null;
    }
    const { error } = await supabase.from('bulletins').update({ status, review_note: note }).eq('id', e.id);
    if (error) return setMsg({ k: 'err', t: error.message });
    await load();
    nav('/bulletin', true);
    setMsg({ k: 'ok', t: status === 'approved' ? 'Disetujui dan tampil untuk umum.' : 'Ditolak.' });
  };

  // lampiran: tambah dan buang file di form
  const addFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from((e.target.files ?? []) as ArrayLike<File>);
    e.target.value = '';
    if (!list.length) return;
    setUpBusy(true);
    setMsg(null);
    for (const file of list) {
      try {
        const a = await uploadAttachment(file);
        setF((p) => ({ ...p, attachments: [...p.attachments, a] }));
      } catch (err) {
        setMsg({ k: 'err', t: (err as Error).message });
      }
    }
    setUpBusy(false);
  };
  // buka lampiran di penampil; lampiran di bucket privat memakai tautan bertanda waktu
  const openAtt = async (a: Attachment) => {
    try {
      const url = await attachmentUrl(a);
      setViewing({ att: { ...a, url }, label: 'RDK · Class & Technical' });
    } catch (err) {
      setMsg({ k: 'err', t: (err as Error).message });
    }
  };
  const dropAtt = async (a: Attachment) => {
    setF((p) => ({ ...p, attachments: p.attachments.filter((x) => x.path !== a.path) }));
    const saved = (cur?.attachments ?? []).some((x) => x.path === a.path);
    if (!saved) await removeAttachments([a]); // yang sudah tersimpan baru dihapus setelah tombol Simpan
  };

  // foto sampul kartu (opsional)
  const addCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUpBusy(true);
    setMsg(null);
    try {
      const url = await uploadImage(file);
      const old = f.cover_url;
      setF((p) => ({ ...p, cover_url: url }));
      if (old && old !== (cur?.cover_url ?? '')) await removeFiles(pathsInHtml(old));
    } catch (err) {
      setMsg({ k: 'err', t: (err as Error).message });
    }
    setUpBusy(false);
  };
  const dropCover = async () => {
    const old = f.cover_url;
    setF((p) => ({ ...p, cover_url: '' }));
    if (old && old !== (cur?.cover_url ?? '')) await removeFiles(pathsInHtml(old)); // yang sudah tersimpan baru dihapus setelah Simpan
  };

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  const viewerEl = viewing ? <FileViewer url={viewing.att.url} name={viewing.att.name} type={viewing.att.type} label={viewing.label} onClose={() => setViewing(null)} /> : null;

  if (!configured) return <main className="mx-auto max-w-3xl px-4 py-10 text-sm text-slate-600">Supabase belum dikonfigurasi.</main>;
  if (urlKey && applied !== urlKey && missing !== urlKey) return <main className="mx-auto max-w-3xl px-4 py-10 text-sm text-slate-500">Memuat…</main>;

  if (view === 'edit')
    return (
      <BulletinForm
        cur={cur}
        f={f}
        setF={setF}
        set={set}
        pending={pending}
        draftAt={draftAt}
        preview={preview}
        setPreview={setPreview}
        editorKey={editorKey}
        upBusy={upBusy}
        busy={busy}
        isAdmin={isAdmin}
        msg={msg}
        tagHints={tagHints}
        leaveEdit={leaveEdit}
        restorePending={restorePending}
        dropPending={dropPending}
        applyTemplate={applyTemplate}
        addFiles={addFiles}
        dropAtt={dropAtt}
        addCover={addCover}
        dropCover={dropCover}
        save={save}
      />
    );

  if (view === 'detail' && cur)
    return (
      <BulletinDetail
        cur={cur}
        user={user}
        approved={approved}
        isAdmin={isAdmin}
        canWrite={canWrite}
        msg={msg}
        related={related}
        viewer={viewerEl}
        onBack={() => nav('/bulletin')}
        onOpenAtt={openAtt}
        onCopyLink={copyLink}
        onDuplicate={(e) => nav('/bulletin?new=1&from=' + e.id)}
        onEdit={openEdit}
        onRemove={remove}
        onReview={review}
        onOpenEntry={openDetail}
      />
    );

  return (
    <BulletinList
      viewer={viewerEl}
      user={user}
      canWrite={canWrite}
      isAdmin={isAdmin}
      msg={msg}
      drafts={drafts}
      setDrafts={setDrafts}
      askDiscard={askDiscard}
      resumeDraft={resumeDraft}
      reminders={reminders}
      tab={tab}
      setTab={setTab}
      pendingCount={pendingCount}
      q={q}
      setQ={setQ}
      cat={cat}
      setCat={setCat}
      fetching={fetching}
      shown={shown}
      totalCount={entries.length}
      openNew={openNew}
      openDetail={openDetail}
      openAtt={openAtt}
    />
  );
}

export default function BulletinPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-10 text-sm text-slate-500">Memuat…</main>}>
      <BulletinInner />
    </Suspense>
  );
}
