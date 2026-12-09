'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useDialog } from '../DialogProvider';

/** Saklar pengingat email mingguan (khusus admin). Nilai disimpan di app_settings, kunci 'email_reminders' ('on' / 'off'). */
export default function EmailReminderSwitch() {
  const { confirm } = useDialog();
  const [on, setOn] = useState<boolean | null>(null); // null = belum terbaca
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('app_settings').select('value').eq('key', 'email_reminders').maybeSingle();
    if (error) {
      setOn(null);
      setMsg('Gagal membaca pengaturan: ' + error.message + ' (sudah menjalankan SQL app_settings?)');
    } else {
      setOn(data?.value === 'on'); // tidak ada baris = mati
      setMsg('');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async () => {
    if (!supabase || on === null || busy) return;
    const next = !on;
    if (next) {
      const yes = await confirm({
        title: 'Aktifkan pengingat email?',
        message: 'Setiap Senin 08.00 WIB, semua akun yang disetujui dan punya email akan menerima ringkasan pengingat dari data di aplikasi ini. Pastikan datanya bukan data contoh.',
        confirmText: 'Aktifkan',
      });
      if (!yes) return;
    }
    setBusy(true);
    const { error } = await supabase.from('app_settings').upsert({ key: 'email_reminders', value: next ? 'on' : 'off', updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) setMsg('Gagal menyimpan: ' + error.message);
    else {
      setMsg('');
      setOn(next);
    }
  };

  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold">Pengingat email mingguan</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {on === null ? 'Memuat…' : on ? 'AKTIF: email dikirim setiap Senin 08.00 WIB.' : 'MATI: tidak ada email yang dikirim.'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on === true}
          aria-label="Pengingat email mingguan"
          disabled={on === null || busy}
          onClick={toggle}
          className={'relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ' + (on ? 'bg-teal-600' : 'bg-slate-300')}
        >
          <span className={'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ' + (on ? 'left-5' : 'left-0.5')} />
        </button>
      </div>
      {msg && <p className="mt-2 text-xs text-red-700">{msg}</p>}
    </section>
  );
}
