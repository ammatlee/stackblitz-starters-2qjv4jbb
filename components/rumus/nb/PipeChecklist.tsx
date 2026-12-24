'use client';

import { Fold } from '../parts';
import { DeviceNote, STATUS_SELECT_CLS, useDraftState } from './checklistPersist';
import React, { useState } from 'react';
import { ringExpandMin } from '../../../lib/pipeRules';
import { useDialog } from '../../DialogProvider';

/** Pipa baja: seluruh kelompok di Vol.V Juli 2026 Sec. 5 (B umum, C suhu tinggi, D suhu rendah, E austenitik). */
type Cat = 'B' | 'C' | 'D' | 'E';
const CAT: Record<Cat, string> = { B: 'Pipa umum', C: 'Suhu tinggi', D: 'Suhu rendah', E: 'Stainless austenitik' };
type Lim = [string, number | null, number | null];
type Pipe = { id: string; cat: Cat; chem: Lim[]; rm: [number, number | null]; re: number; aL: number; aT: number; c: number; kvT?: string; note?: string };
const mx = (el: string, max: number): Lim => [el, null, max];
const rg = (el: string, min: number, max: number): Lim => [el, min, max];
const mn = (el: string, min: number): Lim => [el, min, null];
const lim = ([, a, b]: Lim) => (a !== null && b !== null ? `${a}–${b}` : a !== null ? `≥ ${a}` : `≤ ${b}`);

const bB = (c: number, si: number, m: number): Lim[] => [mx('C', c), mx('Si', si), mx('Mn', m), mx('P', 0.025), mx('S', 0.02), mn('Al', 0.02)];
const bC = (c: number, si: number, m: Lim): Lim[] => [mx('C', c), mx('Si', si), m, mx('P', 0.025), mx('S', 0.02), mx('Cr', 0.3), mx('Mo', 0.08), mn('Al', 0.02)];
const alloy = (c: Lim, si: number, m: Lim, ...x: Lim[]): Lim[] => [c, mx('Si', si), m, mx('P', 0.025), mx('S', 0.02), ...x, mx('Al', 0.04)];
const dT = (c: number, si: Lim, m: Lim): Lim[] => [mx('C', c), si, m, mx('P', 0.025), mx('S', 0.02), mx('Cr', 0.3), mx('Ni', 0.3), mx('Mo', 0.08), mx('Al met', 0.015)];
const ni = (c: number, p: number, lo: number, hi: number, ...x: Lim[]): Lim[] => [mx('C', c), rg('Si', 0.15, 0.35), rg('Mn', 0.3, 0.85), mx('P', p), mx('S', 0.01), rg('Ni', lo, hi), ...x, mx('V', 0.05)];
const dA = (c: number, cr: Lim, nik: Lim, ...x: Lim[]): Lim[] => [mx('C', c), mx('Si', 1), mx('Mn', 2), mx('P', 0.04), mx('S', 0.03), cr, nik, ...x];
const eA = (c: number, si: number, nik: Lim, cr: Lim, ...x: Lim[]): Lim[] => [mx('C', c), mx('Si', si), mx('Mn', 2), mx('P', 0.04), mx('S', 0.03), nik, cr, ...x];
const P = (id: string, cat: Cat, chem: Lim[], rm: [number, number | null], re: number, aL: number, aT: number, c: number, kvT?: string, note?: string): Pipe => ({ id, cat, chem, rm, re, aL, aT, c, kvT, note });

export const PIPES: Pipe[] = [
  P('KI-R 360', 'B', bB(0.17, 0.35, 1.2), [360, 500], 235, 25, 23, 0.09),
  P('KI-R 410', 'B', bB(0.21, 0.35, 1.4), [410, 570], 255, 21, 19, 0.07),
  P('KI-R 490', 'B', bB(0.22, 0.55, 1.6), [490, 650], 310, 19, 17, 0.07),
  P('KI-R 360 W', 'C', bC(0.16, 0.35, mx('Mn', 1.2)), [360, 500], 235, 25, 23, 0.09),
  P('KI-R 410 W', 'C', bC(0.2, 0.4, mx('Mn', 1.4)), [410, 570], 255, 21, 19, 0.07),
  P('KI-R 460 W', 'C', bC(0.22, 0.4, mx('Mn', 1.4)), [460, 580], 270, 23, 21, 0.07),
  P('KI-R 510 W', 'C', bC(0.23, 0.55, rg('Mn', 0.8, 1.5)), [510, 650], 355, 19, 17, 0.07),
  P('0.3Mo', 'C', alloy(rg('C', 0.12, 0.2), 0.35, rg('Mn', 0.4, 0.9), rg('Mo', 0.25, 0.35)), [450, 600], 270, 22, 20, 0.07),
  P('1Cr0.5Mo', 'C', alloy(rg('C', 0.1, 0.17), 0.35, rg('Mn', 0.4, 0.7), rg('Cr', 0.7, 1.15), rg('Mo', 0.4, 0.6)), [440, 590], 290, 22, 20, 0.07),
  P('2.25Cr1Mo', 'C', alloy(rg('C', 0.08, 0.14), 0.5, rg('Mn', 0.3, 0.7), rg('Cr', 2, 2.5), rg('Mo', 0.9, 1.1)), [480, 630], 280, 20, 18, 0.07),
  P('KI-R 360 T', 'D', dT(0.16, mx('Si', 0.4), rg('Mn', 0.4, 1.2)), [360, 490], 255, 25, 23, 0.09, '5 K di bawah suhu desain, min. -20 °C', 'Residu: Cu ≤ 0,20; Cr + Cu + Mo ≤ 0,45. Al met boleh diganti unsur butir halus lain.'),
  P('KI-R 390 T', 'D', dT(0.16, mx('Si', 0.4), rg('Mn', 0.5, 1.5)), [390, 510], 275, 24, 22, 0.07, '5 K di bawah suhu desain, min. -20 °C', 'Residu: Cu ≤ 0,20; Cr + Cu + Mo ≤ 0,45. Al met boleh diganti unsur butir halus lain.'),
  P('KI-R 490 T', 'D', dT(0.18, rg('Si', 0.1, 0.5), mx('Mn', 0.9)), [490, 630], 355, 22, 20, 0.07, '5 K di bawah suhu desain, min. -20 °C', 'Residu: Cu ≤ 0,20; Cr + Cu + Mo ≤ 0,45. Al met boleh diganti unsur butir halus lain.'),
  P('KI-R 0.5 Ni', 'D', [mx('C', 0.16), mx('Si', 0.5), rg('Mn', 0.85, 1.7), mx('P', 0.025), mx('S', 0.015), mx('Cr', 0.15), rg('Ni', 0.3, 0.85), mx('Mo', 0.1), mx('Al met', 0.015)], [490, 610], 355, 22, 20, 0.07, '-60 °C', 'Residu: Nb ≤ 0,05; Cu ≤ 0,15; V ≤ 0,05; total ≤ 0,30. Al met boleh diganti unsur butir halus lain.'),
  P('KI-R 3.5 Ni', 'D', ni(0.15, 0.025, 3.25, 3.75), [440, 620], 345, 22, 20, 0.08, '-95 °C'),
  P('KI-R 9 Ni', 'D', ni(0.13, 0.02, 8.5, 9.5, mx('Mo', 0.1)), [690, 840], 510, 20, 18, 0.06, '-196 °C'),
  P('1.4306', 'D', dA(0.03, rg('Cr', 17, 19), rg('Ni', 9, 12)), [480, 680], 215, 40, 35, 0.1, '-196 °C'),
  P('1.4404', 'D', dA(0.03, rg('Cr', 16.5, 18.5), rg('Ni', 11, 14), rg('Mo', 2, 2.5)), [490, 690], 225, 40, 35, 0.1, '-196 °C'),
  P('1.4541', 'D', dA(0.08, rg('Cr', 17, 19), rg('Ni', 9, 12)), [510, 710], 235, 35, 30, 0.1, '-196 °C', 'Ti ≥ 5×C, maks. 0,70'),
  P('1.4550', 'D', dA(0.08, rg('Cr', 17, 19), rg('Ni', 9, 12)), [510, 740], 240, 35, 30, 0.1, '-196 °C', 'Nb ≥ 10×C, maks. 1,00'),
  P('1.4571', 'D', dA(0.08, rg('Cr', 16.5, 18.5), rg('Ni', 11, 14), rg('Mo', 2, 2.5)), [510, 710], 245, 35, 30, 0.1, '-196 °C', 'Ti ≥ 5×C, maks. 0,80'),
  ...([
    ['KI 304TP', 0.08, 1, 8, 11, 18, 20, 205, 520], ['KI 304LTP', 0.03, 1, 9, 13, 18, 20, 175, 480],
    ['KI 309STP', 0.08, 1, 12, 15, 22, 24, 205, 520], ['KI 310STP', 0.08, 1.5, 19, 22, 24, 26, 205, 520],
    ['KI 316TP', 0.08, 1, 10, 14, 16, 18, 205, 520], ['KI 316LTP', 0.03, 1, 12, 16, 16, 18, 175, 480],
    ['KI 317TP', 0.08, 1, 11, 15, 18, 20, 205, 520], ['KI 317LTP', 0.03, 1, 11, 15, 18, 20, 175, 480],
    ['KI 321TP', 0.08, 1, 9, 13, 17, 19, 205, 520], ['KI 347TP', 0.08, 1, 9, 13, 17, 19, 205, 520],
  ] as [string, number, number, number, number, number, number, number, number][]).map(([id, c, si, n1, n2, c1, c2, re, rm]) => {
    const mo = id.includes('316') ? [rg('Mo', 2, 3)] : id.includes('317') ? [rg('Mo', 3, 4)] : [];
    return P(id, 'E', eA(c, si, rg('Ni', n1, n2), rg('Cr', c1, c2), ...mo), [rm, null], re, 26, 22, 0.1, undefined, id.includes('321') ? 'Ti ≥ 5×C' : id.includes('347') ? 'Nb ≥ 10×C' : undefined);
  }),
];
const rmText = (g: Pipe) => (g.rm[1] ? `${g.rm[0]}–${g.rm[1]}` : `≥ ${g.rm[0]}`);

/** Jumlah batch dan pipa sampel (Sec. 5 A.8.2). Sisa sampai 50 pipa dibagi ke batch lain. */
export function pipeSamples(n: number, od: number) {
  const size = od > 500 ? 50 : 100;
  const rest = n % size;
  const batches = Math.max(1, Math.floor(n / size) + (od > 500 ? (rest ? 1 : 0) : rest > 50 ? 1 : 0));
  const pipes = n <= 10 ? 1 : 2 * Math.min(batches, 2) + Math.max(0, batches - 2);
  return { batches, pipes };
}

/** Jenis ring test (Tabel 5.1). */
export function ringTest(od: number, t: number): string {
  if (t > 40 || (od <= 21.3 && t > 16)) return 'Tidak ditetapkan di Tabel 5.1';
  if (od <= 21.3) return 'Flattening';
  if (od <= 146) return t >= 2 && t <= 16 ? 'Expanding' : 'Flattening';
  return t < 2 ? 'Tidak ditetapkan di Tabel 5.1' : 'Ring tensile';
}

const TH = 'border border-slate-200 bg-slate-100 px-2 py-1 text-left font-bold';
const TD = 'border border-slate-200 px-2 py-1 align-top';
const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';
const SECTION: Record<string, React.ReactNode> = {
  'Komposisi kimia (%)': <>Komposisi kimia (<i>chemical composition</i>), %</>,
  'Mekanik dan teknologi': <>Uji mekanik dan teknologi (<i>mechanical and technological tests</i>)</>,
  Pemeriksaan: <>Pemeriksaan (<i>inspection</i>)</>,
  Dokumen: <>Dokumen (<i>documents</i>)</>,
};
type Row = { id: string; test: string; sample: string; req: string; by: string; min?: number; max?: number };

export default function PipeChecklist() {
  const [form, setForm, reset] = useDraftState('pipe', { grade: 'KI-R 360', type: 'seamless', info: { n: '', od: '', t: '', p: '' }, res: {} as Record<string, string> });
  const { grade, type, info, res } = form;
  const setType = (x: string) => setForm((o) => ({ ...o, type: x }));
  const setInfo = (f: (o: typeof info) => typeof info) => setForm((o) => ({ ...o, info: f(o.info) }));
  const setRes = (f: (o: Record<string, string>) => Record<string, string>) => setForm((o) => ({ ...o, res: f(o.res) }));
  const { confirm } = useDialog();
  const filled = Object.values(res).some((x) => x !== '');
  const changeGrade = async (id: string) => {
    if (filled && !(await confirm({ message: 'Ganti grade akan mengosongkan hasil uji pipa. Lanjutkan?', confirmText: 'Ganti grade', tone: 'danger' }))) return;
    setForm((o) => ({ ...o, grade: id, res: {} }));
  };
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
  const n = num(info.n), od = num(info.od), t = num(info.t), p = num(info.p);
  const g = PIPES.find((x) => x.id === grade)!;
  const s = n > 0 && od > 0 ? pipeSamples(n, od) : null;
  const sample = s ? `${s.pipes} pipa (${s.batches} batch)` : 'isi jumlah dan OD';
  const ring = od > 0 && t > 0 ? ringTest(od, t) : null;
  const cat = g.cat;
  const ringNeeded = cat !== 'B' || type !== 'seamless' || g.id === 'KI-R 490';
  const ringReq = !ring ? 'isi OD dan tebal'
    : ring === 'Flattening' ? `H = ${(((1 + g.c) * t) / (g.c + t / od)).toFixed(1)} mm, tanpa cacat`
    : ring === 'Expanding' ? `ekspansi min. ${ringExpandMin(g.id, cat, od, t) ?? '—'} % (Tabel 5.2, rasio ID/OD ${(((od - 2 * t) / od)).toFixed(2).replace('.', ',')})`
    : 'deformasi sesuai A.8.5';
  const trans = od >= 200;
  const kvOn = cat === 'B' ? !(t <= 10) : cat === 'D' ? !(t < 6) : cat === 'C';
  const icc = cat === 'E' || (cat === 'D' && g.c === 0.1);
  const weld = type === 'saw';
  const ndt = cat === 'B'
    ? type === 'seamless' ? '10893-10 U2/C atau 10893-3 F2' : type === 'erw' ? (g.id === 'KI-R 490' ? 'Las: 10893-10 U2/C' : 'Las: 10893-2 E3, -3 F3, -10 U3/C, atau -11 U3') : g.id === 'KI-R 490' ? 'Las: 10893-11 U2 atau -6 R2; logam induk -9 U2' : 'Las: 10893-11 U3 atau -6 R2'
    : cat === 'E' ? '10893-10 U2/C'
    : weld ? 'Las: 10893-12 U2 atau -6 R2; logam induk -9 U2' : cat === 'D' ? '10893-10 U2/C atau 10893-3 F2 (feromagnetik)' : '10893-10 U2/C';

  const rows: (Row | string)[] = [
    'Komposisi kimia (%)',
    ...g.chem.map(([el, min, max]): Row => ({ id: el, test: el, sample: 'per heat', req: lim([el, min, max]), by: 'Manufaktur', min: min ?? undefined, max: max ?? undefined })),
    ...(g.note ? [{ id: 'stab', test: 'Unsur penstabil', sample: 'per heat', req: g.note, by: 'Manufaktur' }] : []),
    'Mekanik dan teknologi',
    { id: 'rm', test: 'Tensile Rm', sample, req: `${rmText(g)} N/mm²`, by: 'Surveyor', min: g.rm[0], max: g.rm[1] ?? undefined },
    { id: 're', test: cat === 'E' ? 'Proof stress' : 'Yield / proof stress', sample, req: `≥ ${g.re} N/mm²`, by: 'Surveyor', min: g.re },
    { id: 'a', test: 'Elongation A5 (longitudinal)', sample, req: `≥ ${g.aL} % (transv. ≥ ${g.aT} %)`, by: 'Surveyor', min: g.aL },
    ...(kvOn ? [{ id: 'kv', test: `Impak KV rata-rata 3, ${g.kvT ?? (cat === 'B' ? '0 °C' : 'suhu ruang')}`, sample, req: cat === 'D' ? '≥ 41 J long. / 27 J transv. (tunggal min. 29 / 19)' : trans ? '≥ 27 J transversal' : '≥ 41 J long. (transv. ≥ 27 J)', by: 'Surveyor', min: trans ? 27 : 41 }] : []),
    ...(cat === 'E' ? [{ id: 'kve', test: 'Impak (suhu ruang)', sample, req: 'sesuai standar pipa yang diakui', by: 'Surveyor' }] : []),
    ...(ringNeeded ? [{ id: 'ring', test: `Ring test ${ring ?? ''}`, sample: cat === 'E' ? (n > 0 ? `${Math.ceil(n * 0.02)} pipa (2 %)` : '2 % pipa') : '2 pipa dari 1 batch', req: ringReq, by: 'Surveyor' }] : []),
    ...(cat === 'C' && weld ? [{ id: 'bend', test: 'Weld seam bend test', sample: 'sesuai Vol.VI', req: 'Mandrel 3t (Vol.VI Sec. 11 D)', by: 'Surveyor' }] : []),
    ...(cat === 'C' || cat === 'E' ? [{ id: 'ht', test: 'Tarik suhu tinggi (bila diminta)', sample: 'A.8.3 / order', req: cat === 'C' ? 'Rp0.2 sesuai Tabel 5.9' : 'Sesuai standar pipa', by: 'Surveyor' }] : []),
    ...(icc ? [{ id: 'icc', test: 'Korosi intergranular (ISO 3651-2)', sample: 'min. 2 sampel per heat', req: cat === 'D' ? 'Bila diminta order atau tanpa C rendah/penstabil' : 'Chemical tanker, atau tanpa C rendah/penstabil', by: 'Surveyor' }] : []),
    'Pemeriksaan',
    { id: 'vis', test: 'Permukaan, diameter, tebal', sample: 'setiap pipa', req: 'A.8.6 dan standar pipa', by: 'Manufaktur, lalu diserahkan ke surveyor' },
    { id: 'ndt', test: 'NDT seluruh panjang (ISO 10893-1)', sample: 'setiap pipa', req: ndt, by: 'Manufaktur' },
    { id: 'hyd', test: 'Uji kekedapan', sample: 'setiap pipa', by: 'Manufaktur', req: `${p > 0 && p <= 25 ? '50 bar (boleh)' : '80 bar'}, tidak bocor; dibatasi agar yield tidak terlampaui` },
    'Dokumen',
    { id: 'mark', test: 'Marking: grade, tanda pabrik, heat no.', sample: '± 300 mm dari ujung', req: 'A.9', by: 'Surveyor cek' },
    { id: 'cert', test: 'Sertifikat pabrik (dan steelmaker bila beda pabrik)', sample: 'per kiriman', req: 'A.10', by: 'Surveyor cek' },
  ];

  const verdict = (r: Row) => {
    const v = res[r.id] ?? '';
    if (r.min === undefined && r.max === undefined) return null;
    const x = num(v);
    if (Number.isNaN(x)) return '—';
    return (r.min === undefined || x >= r.min) && (r.max === undefined || x <= r.max) ? 'L' : 'TL';
  };
  const failed = rows.filter((r): r is Row => typeof r !== 'string').filter((r) => (verdict(r) ?? res[r.id]) === 'TL').length;

  return (
    <div>
      <div className="grid grid-cols-2 gap-1 text-xs">
        <select aria-label="Grade" className={IN} value={grade} onChange={(e) => void changeGrade(e.target.value)}>
          {(Object.keys(CAT) as Cat[]).map((c) => <optgroup key={c} label={CAT[c]}>{PIPES.filter((x) => x.cat === c).map((x) => <option key={x.id}>{x.id}</option>)}</optgroup>)}
        </select>
        <select aria-label="Jenis pipa" className={IN} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="seamless">Seamless</option><option value="erw">Pressure welded</option><option value="saw">Fusion welded</option>
        </select>
        {([['n', 'Jumlah pipa'], ['od', 'OD (mm)'], ['t', 'Tebal (mm)'], ['p', 'Tekanan operasi (bar)']] as const).map(([k, l]) => (
          <input key={k} inputMode="decimal" aria-label={l} placeholder={l} className={IN} value={info[k]} onChange={(e) => setInfo((o) => ({ ...o, [k]: e.target.value }))} />
        ))}
      </div>
      <div className="mt-2">
        <table className="w-full border-collapse text-xs">
          <thead><tr>{['Pengujian (ketuk untuk detail)', 'Hasil', 'L/TL'].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => typeof r === 'string' ? (
              <tr key={r}><th colSpan={3} className={`${TD} bg-teal-50 text-left`}>{SECTION[r] ?? r}</th></tr>
            ) : (
              <tr key={r.id}>
                <td className={TD}>
                  <Fold title={<span className="font-semibold">{r.test}</span>}>
                    <p><span className="font-semibold">Sampel (<i>sample</i>):</span> {r.sample}</p>
                    <p><span className="font-semibold">Batas terima (<i>acceptance criteria</i>):</span> {r.req}</p>
                    <p><span className="font-semibold">Pelaksana (<i>carried out by</i>):</span> {r.by}</p>
                  </Fold>
                </td>
                <td className={`${TD} w-20`}><input aria-label={`Hasil ${r.test}`} className={`${IN} w-full`} value={res[r.id] === 'L' || res[r.id] === 'TL' ? '' : res[r.id] ?? ''} disabled={verdict(r) === null} onChange={(e) => setRes((o) => ({ ...o, [r.id]: e.target.value }))} /></td>
                <td className={`${TD} font-bold ${(verdict(r) ?? res[r.id]) === 'TL' ? 'text-red-700' : 'text-teal-700'}`}>
                  {verdict(r) ?? (
                    <select aria-label={`Status ${r.test}`} className={STATUS_SELECT_CLS} value={res[r.id] ?? ''} onChange={(e) => setRes((o) => ({ ...o, [r.id]: e.target.value }))}>
                      <option value="">—</option><option>L</option><option>TL</option>
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={`mt-1 text-xs font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} item tidak lulus (TL, <i>failed</i>). Uji ulang (<i>retest</i>): A.8.9 dan Sec. 2 H (uji impak: nilai tunggal minimal 70 % dari rata-rata wajib).</p>
      <DeviceNote onClear={reset} />
    </div>
  );
}

/** Tabel parameter tiap grade dan hitung cepat jumlah sampel serta ring test. */
export function PipeParams() {
  const [v, setV] = useState({ n: '', od: '', t: '' });
  const num = (s: string) => Number(s.replace(',', '.'));
  const n = num(v.n), od = num(v.od), t = num(v.t);
  const s = n > 0 && od > 0 ? pipeSamples(n, od) : null;
  const ring = od > 0 && t > 0 ? ringTest(od, t) : null;
  const [cat, setCat] = useState<Cat>('B');
  const list = PIPES.filter((g) => g.cat === cat);
  const els = Array.from(new Set(list.flatMap((g) => g.chem.map((c) => c[0]))));
  const table = (title: string, head: string[], body: (string | number)[][]) => (
    <div className="mb-3 overflow-x-auto">
      <p className="text-xs font-bold text-slate-800">{title}</p>
      <table className="mt-1 w-full border-collapse whitespace-nowrap text-xs">
        <thead><tr>{head.map((x) => <th key={x} className={TH}>{x}</th>)}</tr></thead>
        <tbody>{body.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`${TD} ${i ? '' : 'font-bold'}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
  return (
    <div>
      <select aria-label="Kelompok pipa" className={`${IN} mb-2 text-xs`} value={cat} onChange={(e) => setCat(e.target.value as Cat)}>
        {(Object.keys(CAT) as Cat[]).map((c) => <option key={c} value={c}>{CAT[c]}</option>)}
      </select>
      {table('Komposisi kimia (chemical composition), %', ['Grade', ...els], list.map((g) => [g.id, ...els.map((el) => { const c = g.chem.find((x) => x[0] === el); return c ? lim(c) : '—'; })]))}
      {table('Sifat mekanik (mechanical properties)', ['Grade', 'Rm N/mm²', 'Yield/proof min', 'A5 long/transv %', 'Impak', 'Catatan'],
        list.map((g) => [g.id, rmText(g), g.re, `${g.aL}/${g.aT}`, cat === 'E' ? 'per standar' : `41/27 J ${g.kvT ?? (cat === 'B' ? '0 °C' : 'suhu ruang')}`, g.note ?? '—']))}
      <div className="mb-2 grid grid-cols-3 gap-1 text-xs">
        {([['n', 'Jumlah pipa'], ['od', 'OD (mm)'], ['t', 'Tebal (mm)']] as const).map(([k, l]) => (
          <input key={k} inputMode="decimal" aria-label={l} placeholder={l} className={IN} value={v[k]} onChange={(e) => setV((o) => ({ ...o, [k]: e.target.value }))} />
        ))}
      </div>
      {table('Hitung cepat', ['Hitungan', 'Hasil'], [
        ['Jumlah batch', s ? s.batches : '—'],
        ['Pipa sampel uji tarik', s ? s.pipes : '—'],
        ['Jenis ring test', ring ?? '—'],
        ...list.map((g) => [`Flattening H, ${g.id}`, ring === 'Flattening' ? `${(((1 + g.c) * t) / (g.c + t / od)).toFixed(1)} mm` : '—']),
      ])}
    </div>
  );
}
