'use client';

import React from 'react';
import { Button } from '../Controls';
import { inputCls } from './ui';
import { notationFlags } from '../../lib/notationFlags';

/** Ketentuan survei dari notasi tambahan yang terbaca (hanya catatan acuan). */
export function NotationNotes({ text }: { text: string }) {
  const { survey, warnings } = notationFlags(text);
  if (!survey.length && !warnings.length) return null;
  return (
    <details className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[13px] text-slate-700">
      <summary className="cursor-pointer font-semibold">Catatan survei dari notasi: {survey.map((n) => n.label).join(', ') || 'periksa penulisan'}</summary>
      {warnings.map((w) => <p key={w} className="mt-1 text-amber-700">{w}</p>)}
      {survey.map((n) => (
        <div key={n.key} className="mt-1.5">
          <p className="font-semibold">{n.label} <span className="font-normal text-slate-500">({n.ref})</span></p>
          <ul className="list-disc pl-5">{n.points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      ))}
    </details>
  );
}

export default function NotationField({ value, onChange, onSave, message, saved }: { saved?: boolean; value: string; onChange: (v: string) => void; onSave: () => void; message: string }) {
  const f = notationFlags(value);
  const read = [
    f.anchor === null ? '' : f.anchor ? 'ada notasi jangkar' : 'tanpa notasi jangkar',
    f.machinery === null ? '' : f.machinery ? 'mesin berkelas (SM / A-SM)' : 'tanpa simbol mesin',
  ].filter(Boolean).join(' · ');
  return (
    <div className="mt-4">
      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-slate-600">Notasi kelas (opsional, salin dari sertifikat: baris lambung dan mesin)</span>
        <textarea className={`${inputCls} font-mono`} rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder={'✠ A100 (II) P Barge\n✠ A-SM'} />
      </label>
      {(value.trim() || saved) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Button onClick={onSave}>{value.trim() ? 'Simpan notasi ke data kapal' : 'Hapus notasi dari data kapal'}</Button>
          {read && <span className="text-xs text-slate-600">Terbaca: {read}</span>}
        </div>
      )}
      {message && <p role="status" className="mt-1 text-sm text-slate-700">{message}</p>}
      <NotationNotes text={value} />
    </div>
  );
}
