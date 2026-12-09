'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useDialog } from '../DialogProvider';

/**
 * Pengaturan pengingat email mingguan (khusus admin), disimpan di tabel app_settings:
 *   email_reminders          'on' / 'off'  (saklar utama; tidak ada baris = mati)
 *   email_reminders_reports  'on' / 'off'  (laporan; tidak ada baris = aktif)
 *   email_reminders_surveys  'on' / 'off'  (survei lewat batas / segera jatuh tempo; tidak ada baris = aktif)
 * Pengingat Bulletin selalu ikut bila saklar utama aktif.
 */
const KEYS = ['email_reminders', 'email_reminders_reports', 'email_reminders_surveys'] as const;
type Key = (typeof KEYS)[number];

/** Tombol geser. data-compact: lepas dari aturan tinggi minimal 40px di layar sentuh (globals.css) yang membuat tombol melar. */
function Switch({ on, disabled, label, onClick }: { on: boolean; disabled?: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      data-compact
      disabled={disabled}
      onClick={onClick}
      style={{ width: 48, height: 28, minWidth: 48, minHeight: 28, padding: 0 }}
      className={'relative inline-block shrink-0 rounded-full transition-colors disabled:opacity-50 ' + (on ? 'bg-teal-600' : 'bg-slate-300')}
    >
      <span
        aria-hidden="true"
        style={{ width: 22, height: 22, top: 3, left: on ? 23 : 3 }}
        className="absolute rounded-full bg-white shadow transition-all"
      />
    </button>
  );
}

export default function EmailReminderSwitch() {
  const { confirm } = useDialog();
  const [vals, setVals] = useState<Record<Key, boolean> | null>(null); // null = belum terbaca
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('app_settings').select('key,value').in('key', [...KEYS]);
    if (error) {
      setVals(null);
      setMsg('Gagal membaca pengaturan: ' + error.message + ' (sudah menjalankan SQL app_settings?)');
      return;
    }
    const get = (k: Key) => (data ?? []).find((r) => r.key === k)?.value as string | undefined;
    setVals({
      email_reminders: get('email_reminders') === 'on',
      email_reminders_reports: get('email_reminders_reports') !== 'off',
      email_reminders_surveys: get('email_reminders_surveys') !== 'off',
    });
    setMsg('');
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (key: Key, next: boolean) => {
    if (!supabase || !vals || busy) return;
    setBusy(true);
    const { error } = await supabase.from('app_settings').upsert({ key, value: next ? 'on' : 'off', updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) setMsg('Gagal menyimpan: ' + error.message);
    else {
      setMsg('');
      setVals({ ...vals, [key]: next });
    }
  };

  const toggleMain = async () => {
    if (!vals) return;
    if (!vals.email_reminders) {
      const isi = [vals.email_reminders_reports && 'laporan', vals.email_reminders_surveys && 'survei', 'pengingat Bulletin'].filter(Boolean).join(', ');
      const yes = await confirm({
        title: 'Aktifkan pengingat email?',
        message: `Setiap Senin 08.00 WIB, semua akun yang disetujui dan punya email akan menerima ringkasan dari data di aplikasi ini.\n\nIsi email: ${isi}.\n\nPastikan datanya bukan data contoh.`,
        confirmText: 'Aktifkan',
      });
      if (!yes) return;
    }
    await save('email_reminders', !vals.email_reminders);
  };

  const main = vals?.email_reminders ?? false;
  const sub = (key: Key, title: string, hint: string) => (
    <div className={'flex items-center justify-between gap-3 border-t border-slate-100 py-3 ' + (main ? '' : 'opacity-60')}>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-xs text-slate-600">{hint}</p>
      </div>
      <Switch on={vals?.[key] ?? false} disabled={!vals || busy} label={title} onClick={() => vals && save(key, !vals[key])} />
    </div>
  );

  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white px-4 pt-4 pb-1 shadow-sm">
      <div className="flex items-center justify-between gap-3 pb-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold">Pengingat email mingguan</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {vals === null ? 'Memuat…' : main ? 'AKTIF: email dikirim setiap Senin 08.00 WIB.' : 'MATI: tidak ada email yang dikirim.'}
          </p>
        </div>
        <Switch on={main} disabled={!vals || busy} label="Pengingat email mingguan" onClick={toggleMain} />
      </div>
      {sub('email_reminders_reports', 'Laporan', 'Laporan yang belum selesai atau lewat batas (inspeksi selesai + 7 hari).')}
      {sub('email_reminders_surveys', 'Survei', 'Survei yang lewat batas atau segera jatuh tempo (Annual, Intermediate, Docking, Special, Propeller Shaft).')}
      <p className="border-t border-slate-100 py-3 text-xs text-slate-500">Pengingat Bulletin selalu ikut bila pengingat email aktif.</p>
      {msg && <p className="pb-3 text-xs text-red-700">{msg}</p>}
    </section>
  );
}
