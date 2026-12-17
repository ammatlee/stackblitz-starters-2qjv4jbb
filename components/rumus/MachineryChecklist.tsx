'use client';

import React, { useState } from 'react';
import { airVesselClass, valveTestPressure, vesselTestPressure } from '../../../lib/materialProcedures';
import type { PipeClass } from '../../../lib/materialProcedures';
import { CHAIN } from './LoadCheck';

/** Checklist uji komponen permesinan, BKI Vol.III (Machinery). Template sama dengan material. */
export const MACHINERY_IDS = ['C-M06E', 'C-M07E', 'C-M15E', 'C-M17E', 'C-M18E'];

const TD = 'border border-slate-200 px-2 py-1 align-top';
const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';
const bar = (x: number | null) => (x === null ? 'isi data' : `${Math.round(x * 100) / 100} bar`);
/** [pengujian, batas terima, acuan] */
type Row = [string, string, string];

export default function MachineryChecklist({ id }: { id: string }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Record<string, string>>({});
  const n = (k: string) => {
    const x = Number((v[k] ?? '').replace(',', '.'));
    return v[k] && x > 0 ? x : null;
  };
  const set = (k: string, val: string) => setV((o) => ({ ...o, [k]: val }));
  const inp = (k: string, label: string) => <input key={k} inputMode="decimal" aria-label={label} placeholder={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} />;
  const sel = (k: string, label: string, options: [string, string][]) => (
    <select key={k} aria-label={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
    </select>
  );

  let inputs: React.ReactNode[] = [];
  let rows: Row[] = [];
  if (id === 'C-M06E') {
    const p = n('p');
    inputs = [inp('p', 'Tekanan akhir stage (bar)')];
    rows = [
      ['Hidrolik silinder dan liner', bar(p && 1.5 * p), 'Sec. 2 M.5.1.1'],
      ['Hidrolik ruang udara intercooler/aftercooler', bar(p && 1.5 * p), 'Sec. 2 M.5.1.2'],
      ['Performance test di pabrik + final inspection', 'Disaksikan BKI', 'Sec. 2 M.5.2'],
    ];
  } else if (id === 'C-M07E') {
    const pb = n('pb'), t = n('t');
    const test = vesselTestPressure(pb, n('pr'));
    const cls = airVesselClass(n('pr') ?? pb, t);
    inputs = [inp('pb', 'MAWP (bar)'), inp('pr', 'Tek. desain (bar)'), inp('t', 'Suhu desain (°C)')];
    rows = [
      ['Kelas bejana', cls ? `Kelas ${cls}` : 'isi data', 'Sec. 8 Tabel 8.1'],
      ['Uji hidrostatik', `${bar(test?.bar ?? null)}, tanpa deformasi permanen; tegangan ≤ ReH/1,1`, 'Sec. 8 F.1.1–1.2'],
    ];
  } else if (id === 'C-M15E') {
    const test = valveTestPressure(n('p'), (v.cls || null) as PipeClass | null, v.ship === 'ya');
    inputs = [inp('p', 'Tek. desain (bar)'), sel('cls', 'Kelas pipa', [['I', 'I'], ['II', 'II'], ['III', 'III']]), sel('ship', 'Valve sisi kapal?', [['ya', 'Ya'], ['tidak', 'Tidak']])];
    rows = [['Uji hidrolik body', !test ? 'isi data' : test.bar === null ? 'Tidak diwajibkan' : bar(test.bar), 'Sec. 11 B.4.4']];
  } else if (id === 'C-M17E') {
    const row = CHAIN.find((r) => String(r[0]) === v.d);
    const bl = row && v.g ? row[2 + Number(v.g) * 2] : null;
    const f = v.stop === 'ya' ? 0.45 : 0.8;
    inputs = [
      sel('d', 'Diameter rantai (mm)', CHAIN.map((r) => [String(r[0]), String(r[0])])),
      sel('g', 'Grade rantai', [['0', 'KI-K1'], ['1', 'KI-K2'], ['2', 'KI-K3']]),
      sel('stop', 'Chain stopper disetujui?', [['ya', 'Ada'], ['tidak', 'Tidak ada']]),
    ];
    rows = [
      ['Beban tahan rem cable lifter', bl && v.stop ? `${Math.round(bl * f)} kN (${f * 100} % × ${bl} kN), tanpa slip dan deformasi permanen` : 'isi data', 'Sec. 14 D.4.2.2'],
      ['Penggerak manual (windlass manual)', 'min. 0,033 m/s, gaya engkol ≤ 150 N', 'Sec. 14 D.4.1.5'],
      ['Kopling dapat dilepas manual saat darurat', 'Berfungsi', 'Sec. 14 D.3'],
    ];
  } else {
    const da = n('da'), load = n('q');
    const lub = v.lub ?? '';
    const k: Record<string, [number, number]> = { wm: [2, 0.8], syn: [2, 0.8], water: [4, 1.5], grease: [2.5, 1] };
    const limit = lub === 'wm' ? 0.8 : lub === 'syn' ? 0.6 : null;
    const reduced = limit !== null && load !== null && load < limit;
    const len = (f: number) => (da && lub ? `± ${Math.round(f * da)} mm (${f} × da)` : 'isi data');
    const oil = lub === 'wm' || lub === 'syn';
    inputs = [
      sel('lub', 'Jenis bearing', [['wm', 'Oli, white metal'], ['syn', 'Oli, sintetis'], ['water', 'Air (lignum vitae, karet, plastik)'], ['grease', 'Grease, besi cor kelabu']]),
      inp('da', 'Diameter poros da (mm)'),
      ...(limit !== null ? [inp('q', 'Beban kontak (MPa)')] : []),
    ];
    rows = [
      ['Visual dan dimensi', 'Sesuai gambar stern tube yang disetujui', 'Vol.V Sec. 7 A.10.3 / Sec. 6 B.5.3'],
      ['NDT sambungan las (UT), bila fabrikasi las', 'Kriteria menunggu Vol.VI', 'Vol.VI Sec. 12'],
      ['Stern tube cor: kekedapan sebelum dipasang', '2 bar, kondisi finish machined', 'Vol.III Sec. 4 E.2'],
      ['Stern tube cor: kekedapan setelah dipasang', 'Tidak bocor', 'Vol.III Sec. 4 E.2'],
      ['Stern tube pelat las: kekedapan', 'Saat uji tekan ruang lambung yang dilewati', 'Vol.III Sec. 4 E.2'],
      ['Panjang bearing belakang', `${len(k[lub]?.[0] ?? 0)}${reduced && da ? `; boleh ${Math.round(1.5 * da)} mm (1,5 × da)` : ''}`, 'Vol.III Sec. 4 D.5.2'],
      ['Panjang bearing depan', `${len(k[lub]?.[1] ?? 0)}; boleh ditiadakan pada stern tube pendek`, 'Vol.III Sec. 4 D.5.2'],
      ...(lub === 'syn' || lub === 'water' ? [['Bearing sintetis', 'Type Approved', 'Vol.III Sec. 4 D.5.2'] as Row] : []),
      ...(oil ? [
        ['Header tank di atas garis muat, isi dapat dicek', 'Terpasang', 'Vol.III Sec. 4 D.5.4'] as Row,
        ['Indikasi suhu bearing belakang (poros < 400 mm boleh suhu oli)', 'Terpasang', 'Vol.III Sec. 4 D.5.4'] as Row,
        ['Sambungan isi, uji, drain, dan vent', 'Terpasang', 'Vol.III Sec. 4 D.5.5'] as Row,
      ] : []),
      ...(lub === 'water' ? [['Flushing line di depan bearing depan', 'Terpasang', 'Vol.III Sec. 4 D.5.5'] as Row] : []),
      ['Alignment bearing sebelum poros dipasang', 'Sudah diperiksa', 'Vol.III Sec. 4 D'],
    ];
  }
  const failed = rows.filter(([name]) => res[name] === 'TL').length;

  return (
    <div className="mb-3 text-xs">
      {inputs.length > 0 && <div className="mb-2 grid grid-cols-2 gap-1">{inputs}</div>}
      <table className="w-full border-collapse">
        <thead><tr>{['Pengujian', 'Batas terima', 'L/TL'].map((h) => <th key={h} className={`${TD} bg-slate-100 text-left`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(([name, req, ref]) => (
            <tr key={name}>
              <td className={`${TD} font-semibold`}>{name}<span className="block text-[10px] font-normal text-slate-500">{ref.startsWith('Vol.') ? ref : `Vol.III ${ref}`}</span></td>
              <td className={TD}>{req}</td>
              <td className={TD}>
                <select aria-label={`Status ${name}`} value={res[name] ?? ''} onChange={(e) => setRes((o) => ({ ...o, [name]: e.target.value }))}>
                  <option value="">—</option><option>L</option><option>TL</option><option>N/A</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-1 font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} item tidak lulus</p>
    </div>
  );
}
