'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import type { KeyedClient } from '../../../lib/rowLock';
import { decideUnsent, readStash, readUnsent, writeStash, writeUnsent } from '../../../lib/checklistOutbox';
import { canonicalJson, checkKey, loadRemote, saveRemote } from '../../../lib/checklistStore';
import type { CheckStore } from '../../../lib/checklistStore';

export type SyncStatus = 'off' | 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

const DEBOUNCE_MS = 800;

/**
 * Satu baris checklist di server (tabel nb_material_checks) untuk satu slot. Dibaca sekali saat tampil, disimpan dengan jeda
 * singkat setelah perubahan terakhir (dan segera saat komponen ditutup), dengan cek edit bersamaan. Isian yang belum sampai di
 * server dicatat di perangkat (lib/checklistOutbox.ts) dan dikirim lagi saat sinyal kembali. Tanpa store (halaman Rumus),
 * tanpa Supabase, atau tabel belum dibuat: available=false dan semuanya berjalan seperti sebelumnya (simpanan di perangkat).
 */
export function useRemoteRow(store: CheckStore | undefined, scope: string | undefined, slot: string) {
  const client = store && supabase ? (supabase as unknown as KeyedClient) : null;
  const [loaded, setLoaded] = useState(!client);
  const [available, setAvailable] = useState(false);
  /** Data dari server. nonce naik tiap kali data ini perlu diterapkan (pembacaan awal atau setelah bentrok). */
  const [remote, setRemote] = useState<{ data: unknown | null; nonce: number }>({ data: null, nonce: 0 });
  const [status, setStatus] = useState<SyncStatus>(client ? 'idle' : 'off');
  const [message, setMessage] = useState('');
  /** Server gagal dibaca (mis. tanpa sinyal): isian tetap dicatat untuk dikirim nanti. */
  const [loadFailed, setLoadFailed] = useState(false);
  /** Isian perangkat yang bentrok dengan perubahan dari tempat lain, menunggu pilihan pengguna. */
  const [hasStash, setHasStash] = useState(false);

  const version = useRef<number | null>(null);
  const lastJson = useRef<string | null>(null);
  const pending = useRef<unknown>(undefined);
  const running = useRef(false);
  const availableRef = useRef(false);
  const failedRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  const storeRef = useRef<CheckStore | undefined>(store);
  storeRef.current = store;

  const pid = store?.projectId;
  const ikey = store?.itemKey;
  const boxKey = store ? `${store.projectId}|${checkKey(store.itemKey, scope, slot)}` : '';

  const markAvailable = useCallback((ok: boolean, failed: boolean) => {
    availableRef.current = ok;
    failedRef.current = failed;
    setAvailable(ok);
    setLoadFailed(failed);
  }, []);
  const flushRef = useRef<() => Promise<void>>(async () => {});

  /** keepStatus: setelah bentrok, pesan bentrok harus tetap tampil (jangan ditimpa status "idle"). */
  const reload = useCallback(async (keepStatus = false) => {
    const s = storeRef.current;
    if (!client || !s) return;
    const r = await loadRemote(client, s, scope, slot);
    if (!alive.current) return;
    if (r.status === 'unavailable') {
      markAvailable(false, false);
      setStatus('off');
      setLoaded(true);
      return;
    }
    if (r.status === 'error') {
      markAvailable(false, true);
      setMessage(r.message);
      setStatus('error');
      setLoaded(true);
      return;
    }
    version.current = r.version;
    lastJson.current = r.data == null ? null : canonicalJson(r.data);
    markAvailable(true, false);
    if (!keepStatus) setStatus('idle');
    let data = r.data;
    const unsent = readUnsent(boxKey);
    if (unsent) {
      const todo = decideUnsent(unsent, r.data, r.version);
      if (todo === 'send') {
        // salinan server di HP bisa lebih lama dari versi yang sudah pernah kita capai
        if (r.version !== null && typeof unsent.base === 'number') version.current = Math.max(r.version, unsent.base);
        data = unsent.data;
        pending.current = unsent.data;
        void flushRef.current();
      } else {
        if (todo === 'ask') writeStash(boxKey, unsent);
        writeUnsent(boxKey, null);
      }
    }
    setHasStash(readStash(boxKey) !== null);
    setRemote((o) => ({ data, nonce: o.nonce + 1 }));
    setLoaded(true);
  }, [client, scope, slot, boxKey, markAvailable]);

  useEffect(() => {
    alive.current = true;
    if (client) void reload();
    return () => {
      alive.current = false;
    };
    // proyek atau item berganti = baris lain
  }, [client, reload, pid, ikey]);

  const flush = useCallback(async () => {
    const s = storeRef.current;
    if (!client || !s || running.current) return;
    running.current = true;
    try {
      while (pending.current !== undefined) {
        const data = pending.current;
        pending.current = undefined;
        const json = canonicalJson(data);
        if (json === lastJson.current) continue;
        if (alive.current) setStatus('saving');
        const r = await saveRemote(client, s, scope, slot, version.current, data);
        if (r.status === 'ok') {
          version.current = r.version ?? version.current;
          lastJson.current = json;
          const left = readUnsent(boxKey);
          if (left) writeUnsent(boxKey, canonicalJson(left.data) === json ? null : { data: left.data, base: version.current });
          if (alive.current) setStatus('saved');
        } else if (r.status === 'conflict') {
          pending.current = undefined;
          if (alive.current) {
            setMessage(r.message);
            setStatus('conflict');
          }
          await reload(true); // data terbaru dari server ditampilkan; isian perangkat yang belum terkirim disimpan sebagai cadangan
          break;
        } else {
          if (alive.current) {
            setMessage(r.message);
            setStatus('error');
          }
          break;
        }
      }
    } finally {
      running.current = false;
    }
  }, [client, scope, slot, boxKey, reload]);
  flushRef.current = flush;

  /** Jadwalkan penyimpanan. Dipanggil hanya setelah loaded; data yang sama dengan isi server dilewati. */
  const save = useCallback(
    (data: unknown) => {
      if (!client) return;
      if (!availableRef.current) {
        if (failedRef.current) writeUnsent(boxKey, { data, base: readUnsent(boxKey)?.base });
        return;
      }
      // dicatat dulu di perangkat: kalau halaman ditutup atau sinyal putus, isian ini tidak hilang
      if (!running.current && canonicalJson(data) === lastJson.current) writeUnsent(boxKey, null);
      else writeUnsent(boxKey, { data, base: version.current });
      pending.current = data;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        void flush();
      }, DEBOUNCE_MS);
    },
    [client, boxKey, flush]
  );

  /** Kirim ulang isian yang tertahan; bila server belum pernah terbaca, baca dulu. */
  const retry = useCallback(() => {
    if (!client) return;
    if (failedRef.current) {
      void reload();
      return;
    }
    const unsent = readUnsent(boxKey);
    if (!unsent || !availableRef.current) return;
    pending.current = unsent.data;
    void flush();
  }, [client, boxKey, reload, flush]);

  useEffect(() => {
    if (!client) return;
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [client, retry]);

  // komponen ditutup (mis. pindah tab) sebelum jeda habis: simpan sekarang
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (pending.current !== undefined) void flush();
    },
    [flush]
  );

  /** Baris sudah ada di server (atau akan dibuat). Dipakai agar "kosongkan" ikut menghapus isi di server. */
  const exists = useCallback(() => version.current !== null || readUnsent(boxKey) !== null, [boxKey]);

  /** Pakai isian perangkat yang dicadangkan: diterapkan ke layar, lalu tersimpan seperti ketikan biasa. */
  const applyStash = useCallback(() => {
    const kept = readStash(boxKey);
    writeStash(boxKey, null);
    setHasStash(false);
    if (kept) setRemote((o) => ({ data: kept.data, nonce: o.nonce + 1 }));
  }, [boxKey]);
  const dropStash = useCallback(() => {
    writeStash(boxKey, null);
    setHasStash(false);
  }, [boxKey]);

  return { loaded, available, keeps: available || loadFailed, remote, status, message, save, exists, retry, hasStash, applyStash, dropStash };
}
