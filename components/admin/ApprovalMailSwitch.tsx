'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Switch } from './EmailReminderSwitch';

/**
 * Saklar email "akun disetujui" (khusus admin), tabel app_settings, kunci email_approval: 'on' / 'off'.
 * Tidak ada baris = mati (sama dengan pengingat mingguan). Email dikirim oleh Edge Function supabase/functions/approval-mail.
 */
export default function ApprovalMailSwitch() {
  const [on, setOn] = useState<boolean | null>(null); // null = belum terbaca
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from('app_settings').select('value').eq('key', 'email_approval').maybeSingle();
    if (error) {
      setOn(null);
      setMsg('Gagal membaca pengaturan: ' + error.message);
      return;
    }
    setOn((data as { value: string } | null)?.value === 'on');
    setMsg('');
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async () => {
    if (!supabase || on === null || busy) return;
    setBusy(true);
    const { error } = await supabase.from('app_settings').upsert({ key: 'email_approval', value: on ? 'off' : 'on', updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) setMsg('Gagal menyimpan: ' + error.message);
    else {
      setMsg('');
      setOn(!on);
    }
  };

  return (
    <section className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
      <div className="min-w-0">
        <h2 className="text-sm font-bold">Email akun disetujui</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          {on === null ? 'Memuat…' : on ? 'AKTIF: anggota menerima email berisi tautan masuk saat Anda menyetujui akunnya.' : 'MATI: tidak ada email yang dikirim saat akun disetujui.'}
        </p>
        {msg && <p className="mt-1 text-xs text-red-700">{msg}</p>}
      </div>
      <Switch on={on === true} disabled={on === null || busy} label="Email akun disetujui" onClick={toggle} />
    </section>
  );
}
