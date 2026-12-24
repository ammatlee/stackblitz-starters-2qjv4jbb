'use client';

import { Fold } from '../parts';
import { DeviceNote, STATUS_SELECT_CLS, useDraftState } from './checklistPersist';
import React from 'react';

/** Mesin diesel: Vol.III Juli 2026 Sec. 2 (Tabel 2.6, E.2.3 FAT dan E.3 sea trial). */
type App = 'D>300' | 'D<=300' | 'D>400' | 'all' | 'CH' | 'CH400' | 'kw400' | 'kw800' | 'acc';
/** [bagian, material, NDE, uji hidrolik, dimensi/visual, berlaku, sertifikat BKI] */
type Part = [string, string, string, string, string, App, boolean?];
const WUC = 'W(UT+CD)', CM = 'W(C+M)', BCM = 'BC(C+M)';
const PARTS: Part[] = [
  ['Welded bedplate', CM, WUC, '', 'Visual fit-up + setelah las', 'all', true],
  ['Bearing transverse girder GS', CM, WUC, '', 'Visual', 'all', true],
  ['Welded frame box', CM, WUC, '', 'Visual fit-up + setelah las', 'all', true],
  ['Cylinder block GJL/GJS', '', '', 'W', '', 'kw400'],
  ['Welded cylinder frame', CM, WUC, '', 'Visual fit-up + setelah las', 'CH', true],
  ['Engine block GJL', '', '', 'W', '', 'kw400'],
  ['Engine block GJS', 'W(M)', '', 'W', '', 'kw400'],
  ['Cylinder liner', CM, '', 'W', '', 'D>300'],
  ['Cylinder head GJL/GJS', '', '', 'W', '', 'D>300'],
  ['Cylinder head GS / forged', CM, WUC, 'W', 'Visual', 'D>300', true],
  ['Piston crown GS / forged', CM, WUC, '', 'Visual', 'D>400', true],
  ['Crankshaft satu bagian', BCM, WUC, '', 'W dimensi; visual acak fillet dan lubang oli', 'all', true],
  ['Crankshaft semi-built', BCM, WUC, '', 'Visual acak fillet dan shrink fit', 'all', true],
  ['Exhaust gas valve cage', '', '', 'W', '', 'CH'],
  ['Piston rod', BCM, WUC, '', 'Visual acak', 'CH400', true],
  ['Crosshead', BCM, WUC, '', 'Visual acak', 'CH', true],
  ['Connecting rod + cap', BCM, WUC, '', 'W dimensi; visual acak', 'all', true],
  ['Coupling bolt crankshaft', BCM, WUC, '', 'W dimensi; visual interference fit', 'all', true],
  ['Baut/stud main bearing', CM, WUC, '', '', 'D>300'],
  ['Baut/stud cylinder head', CM, WUC, '', '', 'D>300'],
  ['Baut/stud connecting rod', CM, WUC, '', 'TR pembuatan ulir', 'D>300'],
  ['Tie rod', CM, WUC, '', 'TR ulir; visual acak', 'CH', true],
  ['Body pompa injeksi BBM tekanan tinggi', CM, '', 'W', '', 'D>300'],
  ['Body pompa injeksi BBM tekanan tinggi', CM, '', 'TR', '', 'D<=300'],
  ['Injection valve (non-autofretted)', '', '', 'W', '', 'D>300'],
  ['Injection valve (non-autofretted)', '', '', 'TR', '', 'D<=300'],
  ['Pipa injeksi + common rail', CM, '', 'W (non-autofretted)', '', 'D>300'],
  ['Pipa injeksi + common rail', CM, '', 'TR (non-autofretted)', '', 'D<=300'],
  ['Common servo oil system', CM, '', 'W', '', 'D>300'],
  ['Common servo oil system', CM, '', 'TR', '', 'D<=300'],
  ['Cooler, kedua sisi (charge air: sisi air)', CM, '', 'W', '', 'D>300'],
  ['Accumulator > 0,5 liter', CM, '', 'W', '', 'acc'],
  ['Pipa/pompa/aktuator hidrolik katup', CM, '', 'W', '', 'kw800'],
  ['Pompa digerakkan mesin (oli, air, BBM, bilga)', '', '', 'W', '', 'kw800'],
  ['Bearing main, crosshead, crankpin', 'TR(C)', 'TR (UT ikatan metal)', '', 'W dimensi', 'kw800'],
];

const applies = (a: App, d: number, kw: number, ch: boolean) =>
  a === 'all' || a === 'acc' || (a === 'CH' && ch) || (a === 'CH400' && ch && d > 400) || (a === 'D>300' && d > 300) || (a === 'D<=300' && d <= 300) || (a === 'D>400' && d > 400) || (a === 'kw400' && kw > 400) || (a === 'kw800' && kw > 800);

/** Beban uji di pabrik per penggunaan (E.2.3.6.2, berlaku 1 Jan 2027). */
const COMMON = '75 %, 50 %, 25 %';
const FAT: Record<string, [string, string[][]]> = {
  prop: ['Propulsi (propeller/impeller)', [['100 % MCR pada n0', 'min. 60 menit'], ['110 % (FPP: 1,032 n0; CPP: n0)', 'min. 15 menit'], ['Overload intermiten (bila disetujui)', 'sesuai kesepakatan'], [`90 %, ${COMMON} sesuai kurva`, 'setelah stabil'], ['Manuver balik (bila berlaku)', 'berfungsi']]],
  elec: ['Generator (propulsi listrik / bantu)', [['100 % MCR pada n0', 'min. 60 menit'], ['110 % pada n0', 'min. 15 menit'], ['Governor test (generator sinkron)', 'Sec. 2 F.1.1'], [`${COMMON} dan idle`, 'setelah stabil']]],
  pto: ['Propulsi dengan PTO', [['100 % MCR pada n0', 'min. 60 menit'], ['110 % pada n0', 'min. 15 menit'], ['Overload intermiten (bila disetujui)', 'sesuai kesepakatan'], [`90 %, ${COMMON}`, 'setelah stabil']]],
  aux: ['Bantu selain generator', [['100 % MCR pada n0', 'min. 30 menit'], ['110 % pada n0', 'min. 15 menit'], [`${COMMON} (variable speed)`, 'setelah stabil']]],
};
const SEA: Record<string, string[][]> = {
  prop: [['FPP: pada n0', 'min. 4 jam'], ['FPP: 1,032 n0 (bila beban tidak diblok)', '30 menit'], ['CPP: pitch untuk daya rating', 'min. 4 jam'], ['Putaran minimum ditentukan; uji mundur', 'berfungsi']],
  elec: [['100 % daya generator', 'min. 60 menit'], ['110 % daya generator', 'min. 10 menit']],
};

const TD = 'border border-slate-200 px-2 py-1 align-top';
const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';

export default function DieselChecklist() {
  const [form, setForm, reset] = useDraftState('diesel', { v: { d: '', kw: '', type: 'trunk', app: 'prop', p: '' }, res: {} as Record<string, string> });
  const { v, res } = form;
  const setRes = (f: (o: Record<string, string>) => Record<string, string>) => setForm((o) => ({ ...o, res: f(o.res) }));
  const num = (s: string) => Number(s.replace(',', '.')) || 0;
  const d = num(v.d), kw = num(v.kw), p = num(v.p);
  const set = (k: keyof typeof v, val: string) => setForm((o) => ({ ...o, v: { ...o.v, [k]: val } }));
  const parts = d > 0 && kw > 0 ? PARTS.filter((x) => applies(x[5], d, kw, v.type === 'cross')) : [];
  const failed = Object.values(res).filter((x) => x === 'TL').length;

  const status = (key: string) => (
    <select aria-label={`Status ${key}`} className={STATUS_SELECT_CLS} value={res[key] ?? ''} onChange={(e) => setRes((o) => ({ ...o, [key]: e.target.value }))}>
      <option value="">—</option><option>L</option><option>TL</option><option>N/A</option>
    </select>
  );
  const table = (title: string, head: string[], rows: string[][], shown: React.ReactNode = title) => (
    <div className="mb-3">
      <p className="font-bold text-slate-800">{shown}</p>
      <table className="mt-1 w-full table-fixed border-collapse">
        <colgroup><col /><col className="w-16" /></colgroup>
        <thead><tr>{[`${head[0]} (ketuk untuk detail)`, 'L/TL'].map((h) => <th key={h} className={`${TD} bg-slate-100 text-left`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              <td className={TD}>
                <Fold title={<span className="font-semibold">{r[0]}</span>}>
                  {r.slice(1).map((c, i) => <p key={head[i + 1]}><span className="font-semibold">{head[i + 1]}:</span> {c || '—'}</p>)}
                </Fold>
              </td>
              <td className={TD}>{status(`${title}|${r[0]}`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="mb-3 text-xs">
      <div className="mb-2 grid grid-cols-2 gap-1">
        <input inputMode="decimal" aria-label="Bore silinder" placeholder="Bore D (mm)" className={IN} value={v.d} onChange={(e) => set('d', e.target.value)} />
        <input inputMode="decimal" aria-label="kW per silinder" placeholder="kW / silinder" className={IN} value={v.kw} onChange={(e) => set('kw', e.target.value)} />
        <select aria-label="Tipe mesin" className={IN} value={v.type} onChange={(e) => set('type', e.target.value)}><option value="trunk">Trunk piston</option><option value="cross">Crosshead</option></select>
        <select aria-label="Penggunaan" className={IN} value={v.app} onChange={(e) => { set('app', e.target.value); setRes(() => ({})); }}>{Object.entries(FAT).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</select>
        <input inputMode="decimal" aria-label="Tekanan kerja maksimum" placeholder="Tek. kerja maks. komponen (bar)" className={IN} value={v.p} onChange={(e) => set('p', e.target.value)} />
      </div>
      <p className="mb-2">Uji hidrolik (<i>hydraulic test</i>): <b>{p ? `${1.5 * p} bar` : '1,5 × tekanan kerja'}</b>. Bagian injeksi BBM tekanan tinggi (<i>high-pressure fuel injection</i>): <b>{p ? `${Math.min(1.5 * p, p + 300)} bar` : 'terkecil dari 1,5 × p atau p + 300 bar'}</b>.</p>
      {parts.length === 0 ? <p className="mb-2 text-slate-500">Isi bore dan kW/silinder untuk menampilkan komponen.</p> : table('1. Komponen (Tabel 2.6)', ['Bagian', 'Material', 'NDE', 'Hidrolik', 'Dimensi/visual', 'Sertifikat'], parts.map((x) => [x[0], x[1], x[2], x[3], x[4], x[6] ? 'BC' : '']), <>1. Komponen (<i>components</i>) — Tabel 2.6</>)}
      <p className="mb-2 text-[10px] text-slate-500">BC = sertifikat BKI (disaksikan surveyor, kecuali ACS); W = work certificate; TR = test report. C+M = komposisi kimia dan mekanik; CD = crack detection.</p>
      <p className="mb-2 rounded bg-amber-50 p-1">Bagian 2 dan 3 memakai ketentuan yang <b>berlaku mulai 1 Januari 2027</b>.</p>
      {table('2. Factory acceptance test', ['Pengujian', 'Batas'], [...FAT[v.app][1], ['Alat pengaman: overspeed, tekanan LO rendah, oil mist', 'trip/alarm bekerja'], ['Proteksi kebakaran: jacket pipa BBM HP, screening, isolasi panas', 'terpasang'], ['Integration test sub-system', 'lingkup disetujui BKI'], ...(v.app === 'prop' ? [['Surge margin turbocharger', '4-tak: tanpa surging; 2-tak: ≥ 10 % atau metode B/C']] : [])], <>2. Uji penerimaan di pabrik (<i>factory acceptance test</i>)</>)}
      {table('3. Sea trial', ['Pengujian', 'Batas'], [['Kapasitas start', 'jumlah start sesuai Sec. 2 H'], ['Monitoring dan alarm', 'berfungsi penuh'], ...(v.app === 'aux' ? [] : SEA[v.app === 'elec' ? 'elec' : 'prop']), ['Uji bahan bakar yang akan dipakai', 'mesin sesuai']], <>3. Uji berlayar (<i>sea trial</i>)</>)}
      {table('4. Turbocharger', ['Pengujian', 'Batas'], [
        ['Sertifikat material', 'Poros, rotor kompresor dan turbin, dan blade: BKI Material Certificate. Casing: Manufacturer Test Report (Tabel 3.4)'],
        ['NDT roda, blade, dan sambungan las bagian berputar', 'Oleh pabrik, hasil dan metode didokumentasikan dalam sertifikat'],
        ['Uji hidrostatik ruang air pendingin dan sistem LO darurat casing gas masuk dan keluar', `pp = 4 bar, tidak kurang dari 1,5 × pc${p ? ` (dari tekanan yang diisi: ${Math.max(4, 1.5 * p)} bar)` : ''}`],
        ['Uji overspeed roda kompresor dan turbin', '3 menit pada 120 % kecepatan operasi maks. (suhu ruang) atau 110 % kecepatan izin maks. pada suhu kerja maks.; tidak perlu bila tiap roda diperiksa NDT yang disetujui BKI'],
        ['Balancing dinamis', 'Tiap poros, roda berbilah, dan rakitan lengkap sesuai prosedur mutu yang disetujui (acuan DIN ISO 1940)'],
        ['Bench test, disaksikan surveyor', '20 menit pada 110 % daya terpasang mesin, atau unit terpisah 20 menit pada kecepatan dan suhu kerja maks.; bongkar hanya bila ada getaran, bunyi, atau parameter menyimpang'],
        ['Type test turbocharger (kategori B dan C), Vol.W Sec. 3 K.3', 'Minimal 500 siklus beban pada batas operasi (boleh dibebaskan bila diuji bersama mesin); karakteristik getaran rotor dicatat; hot running test pada kecepatan dan suhu izin maks. minimal 1 jam, disaksikan surveyor, lalu dibongkar; boleh diganti 1 jam pada 110 % daya mesin'],
        ['Containment test (kategori B dan C)', 'Kompresor ≥ 120 % dan turbin ≥ 140 % kecepatan izin maks. (atau kecepatan pecah alami, mana yang lebih rendah), pada suhu tidak kurang dari suhu izin maks.; boleh diganti simulasi FEM yang tervalidasi (7.7)'],
      ], <>4. Turbocharger gas buang (<i>exhaust gas turbocharger</i>) — Vol.III Sec. 3, catatan 5 Tabel 2.6</>)}
      {table('5. Perlengkapan', ['Perlengkapan', 'Batas'], [
        ['Crankcase explosion relief valve, Vol.W Sec. 3 I.I', 'Type approval: tiga valve per ukuran dipilih surveyor dari produksi normal; sebelumnya diuji di pabrik, tekanan buka dalam ±20 % spesifikasi dan kedap udara minimal 30 detik di bawah tekanan buka; uji ledakan dengan campuran udara dan metana 9,5 % ± 0,5 %; luas bebas minimal 115 cm² per m³ volume kotor crankcase (volume bejana uji dalam ±15 % rasio desain)'],
        ['Deteksi kabut oli crankcase dan alarm, Vol.W Sec. 3 J', 'Type test menurut Tabel 3.12; periksa sertifikat type approval yang berlaku untuk model yang dipasang'],
      ], <>5. Perlengkapan mesin yang wajib uji tipe (<i>type test</i>) — catatan 6 dan 7 Tabel 2.6, Vol.W Sec. 3</>)}
      <p className={`font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} item tidak lulus (TL, <i>failed</i>)</p>
    </div>
  );
}
