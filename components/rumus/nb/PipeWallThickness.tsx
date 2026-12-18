'use client';

import React, { useState } from 'react';
import { CERT_LABEL, COPPER_SIGMA, CORROSION_ALLOWANCE, PIPE_MEDIUM_LABEL, pipeClassFor, toleranceAllowance, SIGMA_AB, copperPipeMinThickness, copperSigmaPerm, pipeCertificate, pipeWallThickness, stainlessPipeMinThickness, steelPipeMinThickness, steelSigmaPerm } from '../../../lib/vol3Materials';
import type { PipeMedium, SteelPipeGroup, SteelPipeMaterial } from '../../../lib/vol3Materials';
import type { PipeClass } from '../../../lib/materialProcedures';

const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';
const TD = 'border border-slate-200 px-2 py-1 align-top';

const calcC = (k: string) => CORROSION_ALLOWANCE.find((x) => x.key === k)?.c ?? null;

/** Pipa menurut Vol.III Juli 2026 Sec. 11: sertifikat, tebal minimum, tegangan izin, dan tebal hitung. */
export default function PipeWallThickness() {
  const [v, setV] = useState<Record<string, string>>({});
  const n = (k: string) => {
    const x = Number((v[k] ?? '').replace(',', '.'));
    return v[k] && Number.isFinite(x) && x > 0 ? x : null;
  };
  const set = (k: string, val: string) => setV((o) => ({ ...o, [k]: val }));
  const inp = (k: string, label: string) => <input key={k} inputMode="decimal" aria-label={label} placeholder={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} />;
  const sel = (k: string, label: string, options: [string, string][]) => (
    <select key={k} aria-label={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
    </select>
  );
  const auto = pipeClassFor((v.med || '') as PipeMedium | '', n('pc'), n('t'));
  const cls = ((v.cls || auto) || null) as PipeClass | null;
  const da = n('da');
  const kind = v.kind || 'steel';
  const minS = kind === 'steel' ? steelPipeMinThickness(da, (v.grp || '') as SteelPipeGroup | '') : kind === 'stainless' ? stainlessPipeMinThickness(da) : copperPipeMinThickness(da, kind === 'copper' ? 'copper' : 'alloy');
  const cert = pipeCertificate(cls, n('dn'));
  const sig = kind === 'steel' ? steelSigmaPerm({ material: (v.mat || '') as SteelPipeMaterial | '', cls, rm20: n('rm'), yieldT: n('re'), tempC: n('t') }) : null;
  const cuSig = kind === 'copper' || kind === 'alloy' ? copperSigmaPerm(v.cu || '', n('t')) : null;
  const sigma = sig?.sigma ?? cuSig;
  const calc = pipeWallThickness({ da, pc: n('pc'), sigma, v: n('v'), c: n('c') ?? (v.cc ? calcC(v.cc) : null), bendRadius: n('r') });
  const t = n('ts');
  const rows: [string, string, string][] = [
    ['Kelas pipa dari media', auto ? `Kelas ${auto} (dipakai bila kelas di atas kosong)` : 'pilih media; untuk uap, minyak, air, dan udara isi pc dan suhu', 'Tabel 11.1'],
    ['Sertifikat material pipa', cert ? `${cert.cert ? CERT_LABEL[cert.cert] : '—'}. ${cert.basis}` : 'isi kelas dan DN', 'Tabel 11.3'],
    ['Tebal minimum', minS === null ? 'isi diameter luar (dan kelompok N, M, D untuk baja); di luar tabel bila tidak muncul' : `${minS} mm`, kind === 'steel' ? 'Tabel 11.6' : kind === 'stainless' ? 'Tabel 11.7' : 'Tabel 11.8'],
    ['σperm', sigma === null ? 'isi data (baja: sampai 350 °C; tembaga: 50 sampai 300 °C)' : `${sigma} N/mm²${sig ? ` (Rm/A = ${sig.byTensile}; Re/B = ${sig.byYield})` : ''}`, kind === 'steel' ? 'C.2.3.1, Tabel 11.10' : 'Tabel 11.9'],
    ['Tebal hitung s = s0 + c + b', calc ? `s0 ${calc.s0}; b ${calc.b}; s ${calc.s} mm${minS !== null ? `; dipakai terbesar dari s dan minimum: ${Math.max(calc.s, minS)} mm` : ''}` : 'isi da, pc, σperm (v, c, R opsional)', 'Rumus (1), (1a), (2)'],
    ['Korosi c dan toleransi', `${v.cc ? `c ${CORROSION_ALLOWANCE.find((x) => x.key === v.cc)?.c} mm` : 'pilih sistem untuk c'}; toleransi t = ${calc && n('tol') ? toleranceAllowance(calc.s0, n('tol')) : 'isi toleransi negatif (%)'}${calc && n('tol') ? ' mm' : ''}`, 'Tabel 11.11a/b; C.2.7'],
    ['Tebal terukur', t === null ? 'isi tebal terukur' : minS !== null && t < minS ? `${t} mm: di bawah minimum ${minS} mm` : calc && t < calc.s ? `${t} mm: di bawah tebal hitung ${calc.s} mm` : `${t} mm: memenuhi yang terisi`, 'Sec. 11 C.1 dan C.2'],
  ];
  return (
    <div className="mt-3 text-xs">
      <p className="font-bold text-slate-800">Pipa menurut Vol.III Sec. 11 (tebal dan sertifikat)</p>
      <div className="my-1 grid grid-cols-2 gap-1">
        {sel('cls', 'Kelas pipa', [['I', 'I'], ['II', 'II'], ['III', 'III']])}
        {inp('dn', 'DN')}
        {sel('kind', 'Jenis pipa', [['steel', 'Baja'], ['stainless', 'Stainless austenitik'], ['copper', 'Tembaga'], ['alloy', 'Paduan tembaga']])}
        {inp('da', 'Diameter luar da (mm)')}
        {kind === 'steel' && sel('grp', 'Kelompok tebal', [['N', 'N'], ['M', 'M'], ['D', 'D']])}
        {kind === 'steel' && sel('mat', 'Material (A, B)', (Object.keys(SIGMA_AB) as SteelPipeMaterial[]).map((k) => [k, SIGMA_AB[k].label] as [string, string]))}
        {kind === 'steel' && inp('rm', 'Rm 20 °C (N/mm²)')}
        {kind === 'steel' && inp('re', 'ReH atau Rp0,2 pada suhu desain')}
        {(kind === 'copper' || kind === 'alloy') && sel('cu', 'Bahan (Tabel 11.9)', Object.keys(COPPER_SIGMA).map((k) => [k, COPPER_SIGMA[k].label] as [string, string]))}
        {inp('t', 'Suhu desain (°C)')}
        {inp('pc', 'Tek. desain pc (bar)')}
        {inp('v', 'Faktor las v (kosong = 1)')}
        {sel('cc', 'Sistem untuk korosi c', CORROSION_ALLOWANCE.map((x) => [x.key, `${x.label}: ${x.c} mm`] as [string, string]))}
        {inp('c', 'Korosi c (mm)')}
        {inp('tol', 'Toleransi negatif tebal (%)')}
        {sel('med', 'Media (kelas dari Tabel 11.1)', (Object.keys(PIPE_MEDIUM_LABEL) as PipeMedium[]).map((k) => [k, PIPE_MEDIUM_LABEL[k]] as [string, string]))}
        {inp('r', 'Radius tekuk R (mm)')}
        {inp('ts', 'Tebal terukur (mm)')}
      </div>
      <table className="w-full border-collapse">
        <tbody>
          {rows.map(([a, b, c]) => (
            <tr key={a}><td className={`${TD} font-semibold`}>{a}<span className="block text-[10px] font-normal text-slate-500">Vol.III {c}</span></td><td className={TD}>{b}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-slate-500">Matriks kelompok tebal per sistem dan lokasi (Tabel 11.5) belum dimasukkan; pilih kelompok N, M, atau D dari tabel itu.</p>
    </div>
  );
}
