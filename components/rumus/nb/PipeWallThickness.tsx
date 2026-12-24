'use client';

import React, { useState } from 'react';
import { buildMachineryReport } from '../../../lib/machineryReport';
import type { MachField } from '../../../lib/machineryReport';
import type { PipeClass } from '../../../lib/materialProcedures';
import {
  CERT_LABEL, COPPER_SIGMA, CORROSION_ALLOWANCE, PIPE_MEDIUM_LABEL, SIGMA_AB,
  AIR_PIPE_LOCATION_LABEL, T115_LOCATIONS, T115_SYSTEMS, airPipeGroupFor, airPipeMinThickness, pipeGroupFor, copperPipeMinThickness, copperSigmaPerm, fuelPipeDesignPressure, heatingCoilTestPressure, pipeCertificate, pipeClassFor, pipeHydroTestPressure, pipeWallThickness,
  stainlessPipeMinThickness, steelPipeMinThickness, steelSigmaPerm, toleranceAllowance,
} from '../../../lib/vol3Materials';
import type { AirPipeGroup, AirPipeLocation, PipeMedium, SteelPipeGroup, SteelPipeMaterial } from '../../../lib/vol3Materials';
import { DraftBar, STATUS_SELECT_CLS, useMachineryDraft } from './checklistPersist';

const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';
const TD = 'border border-slate-200 px-2 py-1 align-top';
const calcC = (k: string) => CORROSION_ALLOWANCE.find((x) => x.key === k)?.c ?? null;

/** Pipa menurut Vol.III Juli 2026 Sec. 11: kelas, sertifikat, tebal minimum, tegangan izin, tebal hitung, dan tekanan uji. */
export default function PipeWallThickness({ title = 'Pipa baja' }: { title?: string }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Record<string, string>>({});
  const draft = useMachineryDraft('mach|pipe-vol3', v, res, setV, setRes);
  const fields: MachField[] = [];
  const n = (k: string) => {
    const x = Number((v[k] ?? '').replace(',', '.'));
    return v[k] && Number.isFinite(x) && x > 0 ? x : null;
  };
  const set = (k: string, val: string) => setV((o) => ({ ...o, [k]: val }));
  const inp = (k: string, label: string) => {
    fields.push({ key: k, label });
    return (
      <label key={k} className="block">
        <span className="block truncate text-[10px] text-slate-500">{label}</span>
        <input inputMode="decimal" aria-label={label} placeholder={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
      </label>
    );
  };
  const sel = (k: string, label: string, options: [string, string][]) => {
    fields.push({ key: k, label, options });
    return (
      <label key={k} className="block">
        <span className="block truncate text-[10px] text-slate-500">{label}</span>
        <select aria-label={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)}>
          <option value="">{label}</option>
          {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
        </select>
      </label>
    );
  };
  const auto = pipeClassFor((v.med || '') as PipeMedium | '', n('pc'), n('t'));
  const cls = ((v.cls || auto) || null) as PipeClass | null;
  const da = n('da');
  const kind = v.kind || 'steel';
  const locGroup = pipeGroupFor(v.sys ? Number(v.sys) : null, v.loc ? Number(v.loc) : null);
  const grpEff = (v.grp || locGroup?.group || '') as SteelPipeGroup | '';
  const minS = kind === 'steel' ? steelPipeMinThickness(da, grpEff) : kind === 'stainless' ? stainlessPipeMinThickness(da) : copperPipeMinThickness(da, kind === 'copper' ? 'copper' : 'alloy');
  const cert = pipeCertificate(cls, n('dn'));
  const sig = kind === 'steel' ? steelSigmaPerm({ material: (v.mat || '') as SteelPipeMaterial | '', cls, rm20: n('rm'), yieldT: n('re'), tempC: n('t') }) : null;
  const cuSig = kind === 'copper' || kind === 'alloy' ? copperSigmaPerm(v.cu || '', n('t')) : null;
  const sigma = sig?.sigma ?? cuSig;
  const calc = pipeWallThickness({ da, pc: n('pc'), sigma, v: n('v'), c: n('c') ?? (v.cc ? calcC(v.cc) : null), bendRadius: n('r') });
  const t = n('ts');
  const fuelP = v.med === 'fuel_oil' ? fuelPipeDesignPressure(n('pc'), n('t')) : null;
  const test = pipeHydroTestPressure({ pc: n('pc'), steel: kind === 'steel', tempC: n('t'), sigma100: n('s100'), sigmaT: n('st') });
  const airGroup = (v.ag || airPipeGroupFor((v.al || '') as AirPipeLocation | '') || '') as AirPipeGroup | '';
  const airMin = airPipeMinThickness(da, airGroup);
  const coil = heatingCoilTestPressure(n('pc'));
  const rows: [string, string, string][] = [
    ['Kelas pipa dari media', auto ? `Kelas ${auto} (dipakai bila kelas di atas kosong)` : 'pilih media; untuk uap, minyak, air, dan udara isi pc dan suhu', 'Sec. 11 Tabel 11.1'],
    ['Sertifikat material pipa', cert ? `${cert.cert ? CERT_LABEL[cert.cert] : '—'}. ${cert.basis}` : 'isi kelas dan DN', 'Sec. 11 Tabel 11.3'],
    ['Kelompok tebal dari sistem dan lokasi (baja)', locGroup ? `${locGroup.text}${locGroup.group && v.grp && v.grp !== locGroup.group ? `; kelompok yang dipilih manual (${v.grp}) dipakai` : ''}. Dibaca dari gambar Tabel 11.5, konfirmasi dengan Rules` : 'pilih sistem dan lokasi pipa', 'Sec. 11 Tabel 11.5'],
    ['Tebal minimum', minS === null ? 'isi diameter luar (dan kelompok N, M, D untuk baja); di luar tabel bila tidak muncul' : `${minS} mm`, kind === 'steel' ? 'Sec. 11 Tabel 11.6' : kind === 'stainless' ? 'Sec. 11 Tabel 11.7' : 'Sec. 11 Tabel 11.8'],
    ['σperm', sigma === null ? 'isi data (baja: sampai 350 °C; tembaga: 50 sampai 300 °C)' : `${sigma} N/mm²${sig ? ` (Rm/A = ${sig.byTensile}; Re/B = ${sig.byYield})` : ''}`, kind === 'steel' ? 'Sec. 11 C.2.3.1, Tabel 11.10' : 'Sec. 11 Tabel 11.9'],
    ['Tebal hitung s = s0 + c + b', calc ? `s0 ${calc.s0}; b ${calc.b}; s ${calc.s} mm${minS !== null ? `; dipakai terbesar dari s dan minimum: ${Math.max(calc.s, minS)} mm` : ''}` : 'isi da, pc, σperm (v, c, R opsional)', 'Sec. 11 rumus (1), (1a), (2)'],
    ['Korosi c dan toleransi', `${v.cc ? `c ${calcC(v.cc)} mm` : 'pilih sistem untuk c'}; toleransi t = ${calc && n('tol') ? toleranceAllowance(calc.s0, n('tol')) : 'isi toleransi negatif (%)'}${calc && n('tol') ? ' mm' : ''}`, 'Sec. 11 Tabel 11.11a/b, C.2.7'],
    ...(v.med === 'steam' || v.med === 'water_air' ? [['Suhu desain minimum', 'Pipa uap, pipa pengisian dari kompresor udara, dan pipa udara start mesin: suhu desain minimal 200 °C', 'Sec. 11 C.2.4.1'] as [string, string, string]] : []),
    ...(v.med === 'fuel_oil' && (n('t') ?? 0) > 60 ? [['BBM dipanaskan di atas 60 °C', 'Catatan kaki 6 menyebut tekanan desain tidak kurang dari 14 bar; Tabel 11.4 tidak menyebutnya untuk PB ≤ 7 bar. Konfirmasi ke BKI', 'Sec. 11 C.2.1, catatan kaki 6'] as [string, string, string]] : []),
    ...(v.med === 'fuel_oil' ? [['Tekanan desain pipa BBM', fuelP === null ? 'isi pc (sebagai PB) dan suhu' : `${fuelP} bar`, 'Sec. 11 Tabel 11.4'] as [string, string, string]] : []),
    ['Uji hidrolik sebelum dipasang (kelas I dan II, serta uap, air umpan, udara tekan, BBM dengan PR > 3,5 bar)', test ? `${test.bar} bar. ${test.basis}` : n('t') !== null && (n('t') as number) > 300 && kind === 'steel' ? 'baja di atas 300 °C: isi σperm pada 100 °C dan pada suhu desain' : 'isi pc', 'Sec. 11 B.4.2.1'],
    ['Uji koil pemanas di tangki dan pipa BBM', coil === null ? 'isi pc' : `≥ ${coil} bar (tidak kurang dari 1,5 · PR dan 4 bar)`, 'Sec. 11 B.4.3.2'],
    ['Pipa udara, overflow, sounding, sanitary: tebal minimum', airMin === null ? 'pilih lokasi pipa udara atau kelompok A, B, C (Tabel 11.22a) dan isi da (38 sampai 457,2 mm)' : `kelompok ${airGroup}: ${airMin} mm`, 'Sec. 11 Tabel 11.22b'],
    ['Pipa material khusus (selang, komposit): uji tahan api', 'Untuk pipa BBM, oli lumas, oli hidrolik, dan air laut yang kebocorannya dapat menyebabkan kebakaran atau banjir di kamar mesin: pipa pada tekanan desain (min. 0,5 MPa) dan suhu desain (min. 80 °C) dengan fluida mengalir, dikenai api 800 °C selama 30 menit; lalu uji tekan 2 × tekanan desain (min. 1 MPa) tanpa kelainan', 'Vol.W Sec. 3 N Tabel 3.13'],
    ['Tebal terukur', t === null ? 'isi tebal terukur' : minS !== null && t < minS ? `${t} mm: di bawah minimum ${minS} mm` : calc && t < calc.s ? `${t} mm: di bawah tebal hitung ${calc.s} mm` : `${t} mm: memenuhi yang terisi`, 'Sec. 11 C.1 dan C.2'],
  ];
  const failed = rows.filter(([name]) => res[name] === 'TL').length;
  return (
    <div className="mt-3 text-xs">
      <p className="font-bold text-slate-800">Pipa menurut Vol.III Sec. 11: kelas (<i>pipe class</i>), tebal (<i>wall thickness</i>), sertifikat, dan tekanan uji (<i>test pressure</i>)</p>
      <div className="my-1 grid grid-cols-2 gap-1">
        {sel('med', 'Media (kelas dari Tabel 11.1)', (Object.keys(PIPE_MEDIUM_LABEL) as PipeMedium[]).map((k) => [k, PIPE_MEDIUM_LABEL[k]] as [string, string]))}
        {sel('cls', 'Kelas pipa', [['I', 'I'], ['II', 'II'], ['III', 'III']])}
        {inp('dn', 'DN')}
        {sel('kind', 'Jenis pipa', [['steel', 'Baja'], ['stainless', 'Stainless austenitik'], ['copper', 'Tembaga'], ['alloy', 'Paduan tembaga']])}
        {inp('da', 'Diameter luar da (mm)')}
        {kind === 'steel' && sel('sys', 'Sistem pipa (Tabel 11.5)', T115_SYSTEMS.map((x, i) => [String(i), x] as [string, string]))}
        {kind === 'steel' && sel('loc', 'Lokasi pipa (Tabel 11.5)', T115_LOCATIONS.map((x, i) => [String(i), x] as [string, string]))}
        {kind === 'steel' && sel('grp', 'Kelompok tebal (kosong = dari sistem dan lokasi)', [['N', 'N'], ['M', 'M'], ['D', 'D']])}
        {kind === 'steel' && sel('mat', 'Material (A, B)', (Object.keys(SIGMA_AB) as SteelPipeMaterial[]).map((k) => [k, SIGMA_AB[k].label] as [string, string]))}
        {kind === 'steel' && inp('rm', 'Rm 20 °C (N/mm²)')}
        {kind === 'steel' && inp('re', 'ReH atau Rp0,2 pada suhu desain')}
        {kind === 'steel' && inp('s100', 'σperm 100 °C (uji, bila suhu > 300 °C)')}
        {kind === 'steel' && inp('st', 'σperm suhu desain (uji, bila suhu > 300 °C)')}
        {(kind === 'copper' || kind === 'alloy') && sel('cu', 'Bahan (Tabel 11.9)', Object.keys(COPPER_SIGMA).map((k) => [k, COPPER_SIGMA[k].label] as [string, string]))}
        {inp('t', 'Suhu desain (°C)')}
        {inp('pc', 'Tekanan desain pc (bar; PB untuk BBM)')}
        {inp('v', 'Faktor las v (kosong = 1)')}
        {sel('cc', 'Sistem untuk korosi c', CORROSION_ALLOWANCE.map((x) => [x.key, `${x.label}: ${x.c} mm`] as [string, string]))}
        {inp('c', 'Korosi c (mm)')}
        {inp('tol', 'Toleransi negatif tebal (%)')}
        {inp('r', 'Radius tekuk R (mm)')}
        {sel('al', 'Lokasi pipa udara (Tabel 11.22a)', (Object.keys(AIR_PIPE_LOCATION_LABEL) as AirPipeLocation[]).map((k) => [k, AIR_PIPE_LOCATION_LABEL[k]] as [string, string]))}
        {sel('ag', 'Kelompok pipa udara manual (A, B, C)', [['A', 'A'], ['B', 'B'], ['C', 'C']])}
        {inp('ts', 'Tebal terukur (mm)')}
      </div>
      <table className="w-full table-fixed border-collapse">
        <colgroup><col className="w-[34%]" /><col /><col className="w-16" /></colgroup>
        <thead><tr>{[<>Pemeriksaan (<i>check</i>)</>, <>Hasil (<i>result</i>)</>, 'L/TL'].map((h, i) => <th key={i} className={`${TD} bg-slate-100 text-left`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(([a, b, c]) => (
            <tr key={a}>
              <td className={`${TD} font-semibold`}>{a}<span className="block text-[10px] font-normal text-slate-500">{/^Sec\./.test(c) ? `Vol.III ${c}` : c}</span></td>
              <td className={TD}>{b}</td>
              <td className={TD}>
                <select aria-label={`Status ${a}`} className={STATUS_SELECT_CLS} value={res[a] ?? ''} onChange={(e) => setRes((o) => ({ ...o, [a]: e.target.value }))}>
                  <option value="">—</option><option>L</option><option>TL</option><option>N/A</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-1 font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} item tidak lulus (TL, <i>failed</i>)</p>
      <DraftBar
        restoredAt={draft.restoredAt}
        hasData={draft.hasData}
        onClear={draft.clearAll}
        fileBase="Pipa-Vol3"
        report={() => buildMachineryReport({ procedureTitle: title, heading: 'Pipa, Vol.III Sec. 11 Juli 2026', fields, v, rows: rows.map(([a, b, c]) => [a, b, c] as [string, string, string]), res, source: 'Rules for Machinery Installations (Pt.1, Vol.III), BKI edisi Juli 2026, Sec. 11' })}
      />
      <p className="mt-1 text-[11px] text-slate-500">Pada Tabel 11.22a, hanya baris pipa udara (<i>air pipe</i>), <i>overflow</i>, dan <i>sounding</i> yang terisi otomatis; untuk pipa pembuangan (<i>discharge</i>) dan <i>sanitary</i>, pilih kelompok A, B, atau C secara manual dari tabel.</p>
    </div>
  );
}
