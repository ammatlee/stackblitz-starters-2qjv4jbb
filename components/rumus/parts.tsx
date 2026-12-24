import React from 'react';
import { inputCls, Badge } from '../classValidity/ui';
import { cx } from '../../lib/classValidity/dateUtils';

/** Angka berformat Indonesia; null → "—". */
export const nf = (v: number | null | undefined, d = 2): string => (v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toLocaleString('id-ID', { maximumFractionDigits: d }));

/** Kolom angka: koma atau titik diterima (dibaca oleh num() di lib). */
export function NumField({ label, unit, value, onChange, hint, placeholder }: { label: React.ReactNode; unit?: string; value: string; onChange: (v: string) => void; hint?: React.ReactNode; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600">
        {label}
        {unit && <span className="font-normal text-slate-400"> ({unit})</span>}
      </span>
      <input inputMode="decimal" placeholder={placeholder} className={cx(inputCls, 'bg-yellow-50')} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="mt-1 block text-[11px] leading-snug text-slate-500">{hint}</span>}
    </label>
  );
}

export function SelectField({ label, value, onChange, children, hint }: { label: React.ReactNode; value: string; onChange: (v: string) => void; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      {hint && <span className="mt-1 block text-[11px] leading-snug text-slate-500">{hint}</span>}
    </label>
  );
}

/** Vonis rumus: COMPLIANT / NON-COMPLIANT, atau "BELUM DIUKUR" bila angkanya belum lengkap. */
export const Verdict = ({ v }: { v: string }) => <Badge v={v || 'BELUM DIUKUR'} />;

/** Kartu satu rumus: judul, rumus singkat, isi. */
export function Block({ title, formula, right, children }: { title: React.ReactNode; formula?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          {formula && <p className="mt-0.5 font-mono text-[11px] leading-snug text-slate-500">{formula}</p>}
        </div>
        {right}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Satu baris hasil besar: label kecil di atas, nilai tebal di bawah. */
export function Out({ label, value, unit, tone = 'idle' }: { label: React.ReactNode; value: string; unit?: string; tone?: 'idle' | 'ok' | 'bad' }) {
  return (
    <div className={cx('rounded-xl border px-3 py-2', tone === 'ok' ? 'border-emerald-200 bg-emerald-50' : tone === 'bad' ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-slate-50')}>
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className="text-lg font-extrabold tabular-nums text-slate-900">
        {value}
        {unit && value !== '—' && <span className="ml-1 text-xs font-semibold text-slate-500">{unit}</span>}
      </p>
    </div>
  );
}

export const toneOf = (v: string): 'idle' | 'ok' | 'bad' => (v === 'COMPLIANT' || v === 'ok' ? 'ok' : v === 'NON-COMPLIANT' || v === 'luar' ? 'bad' : 'idle');

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">{children}</p>;
}

/** Bilah tab. level 1 = tab besar (dua kolom); level 2 = deretan pil yang bisa digeser ke samping. */
export function Tabs<T extends string>({ items, value, onChange, level }: { items: { key: T; label: string }[]; value: T; onChange: (k: T) => void; level: 1 | 2 }) {
  if (level === 1) {
    return (
      <div role="tablist" className={cx('grid gap-2', items.length > 2 ? 'grid-cols-3' : 'grid-cols-2')}>
        {items.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={value === t.key}
            onClick={() => onChange(t.key)}
            className={cx('rounded-xl px-3 py-2.5 text-sm font-bold transition', value === t.key ? 'bg-slate-900 text-white shadow' : 'border border-slate-300 bg-white text-slate-600 hover:border-teal-500')}
          >
            {t.label}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div role="tablist" className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
      {items.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cx('shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition', value === t.key ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-teal-500')}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Panel yang tetap terpasang saat tersembunyi, supaya isian tidak hilang ketika pindah tab. */
export function Panel({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <div hidden={!show} className="space-y-3">
      {children}
    </div>
  );
}

/** Baris ringkas: hanya judul yang tampil; ketuk untuk membuka acuan atau kriteria. */
export function Fold({ title, right, children }: { title: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-start gap-1.5 py-0.5 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="shrink-0 text-slate-400 transition-transform group-open:rotate-90">›</span>
        <span className="min-w-0 flex-1">{title}</span>
        {right}
      </summary>
      <div className="mt-1 space-y-1 pl-3 font-normal text-slate-600">{children}</div>
    </details>
  );
}
