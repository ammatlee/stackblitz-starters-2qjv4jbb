'use client';

/** General Dry Cargo: tindak lanjut temuan tangki ballast dan form laporan (ITS Part A Sec. 4-II.B).
 *  Alat bantu saja: pilihan tidak disimpan dan tidak mengubah status. */
import { useState } from 'react';
import type { StatusCalc } from '../../lib/classValidity/statusCalc';
import { isAnnual } from '../../lib/classValidity/surveyRules';

const WBT_ANNUAL = 'Memorandum: WBT diperiksa internal tiap Annual, pengukuran tebal dilakukan bila dianggap perlu. Double bottom WBT dapat diperiksa internal tiap Annual.';
const FOLLOW = 'Lakukan extended thickness measurement. Bila rata-rata luasan substantial: memorandum WBT diperiksa internal tiap Annual dan thickness measurement pada suspect areas. Bila tidak: tanpa memorandum.';
const FINDINGS = {
  'Tanpa coating / soft / semi-hard / POOR tidak diperbarui': WBT_ANNUAL,
  'Rapid corrosion / excessive wastage': `Tambah thickness measurement. Bila ada indikasi awal substantial: ${FOLLOW}`,
  'Indikasi awal substantial corrosion': FOLLOW,
} as const;

export default function DryCargoCard({ A }: { A: StatusCalc }) {
  const [finding, setFinding] = useState<keyof typeof FINDINGS | ''>('');
  const has = (f: (k: string) => boolean) => A.rows.some((r) => f(r.key));
  const old = A.age != null && A.age > 15;
  const base = 'F21.3.01, F21.3.03 (bila ada recommendation), F21.3.04';

  const forms: [string, string][] = [];
  if (has((k) => isAnnual(k as never)))
    forms.push(['Annual', `${base}, ${A.age == null ? 'F21.3.12 (≤15 th) / F21.3.13 (>15 th)' : old ? 'F21.3.13' : 'F21.3.12'}`]);
  if (has((k) => k === 'INT'))
    forms.push(['Intermediate', `F11.1.05, ${base}, ${old ? 'form hull >15 th tidak tercantum di ITS' : 'F21.3.14 (≤15 th)'}`]);
  if (has((k) => k === 'REN')) forms.push(['Renewal', `F11.1.05, ${base}, F21.3.05`]);

  // Tambahan scope survey ada di checklist modul Scope.
  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
      <summary className="cursor-pointer font-semibold">General Dry Cargo (ITS Part A 4-II.B)</summary>

      <label className="mt-3 block font-semibold" htmlFor="wbt-finding">Temuan tangki ballast (WBT)</label>
      <select id="wbt-finding" className="mt-1 w-full rounded-lg border border-slate-300 p-2" value={finding} onChange={(e) => setFinding(e.target.value as keyof typeof FINDINGS | '')}>
        <option value="">— pilih temuan —</option>
        {Object.keys(FINDINGS).map((k) => <option key={k} value={k}>{k}</option>)}
      </select>
      {finding && <p className="mt-2 rounded-xl bg-slate-50 p-3 leading-relaxed">{FINDINGS[finding]}</p>}

      {forms.length > 0 && (
        <div className="mt-3">
          <p className="font-semibold">Form laporan</p>
          {forms.map(([k, v]) => <p key={k} className="mt-1 leading-relaxed"><b>{k}.</b> {v}</p>)}
        </div>
      )}
      {has((k) => k === 'REN') && <p className="mt-2 leading-relaxed">Setelah Renewal selesai: terbitkan Provisional Class Certificate, berlaku maksimum 6 bulan.</p>}
    </details>
  );
}
