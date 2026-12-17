'use client';

import React, { useState } from 'react';

/** Checklist surveyor: pipa baja unalloyed umum (Vol.V Juli 2026, Sec. 5 A dan B). */
type Grade = 'KI-R 360' | 'KI-R 410' | 'KI-R 490';
const G = {
  'KI-R 360': { c: 0.17, si: 0.35, mn: 1.2, rm: [360, 500], reh: 235, aL: 25, aT: 23 },
  'KI-R 410': { c: 0.21, si: 0.35, mn: 1.4, rm: [410, 570], reh: 255, aL: 21, aT: 19 },
  'KI-R 490': { c: 0.22, si: 0.55, mn: 1.6, rm: [490, 650], reh: 310, aL: 19, aT: 17 },
} as const;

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
type Row = { id: string; test: string; sample: string; req: string; by: string; min?: number; max?: number };

export default function PipeChecklist() {
  const [grade, setGrade] = useState<Grade>('KI-R 360');
  const [type, setType] = useState('seamless');
  const [info, setInfo] = useState({ n: '', od: '', t: '', p: '' });
  const [res, setRes] = useState<Record<string, string>>({});
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));
  const n = num(info.n), od = num(info.od), t = num(info.t), p = num(info.p);
  const g = G[grade];
  const s = n > 0 && od > 0 ? pipeSamples(n, od) : null;
  const sample = s ? `${s.pipes} pipa (${s.batches} batch)` : 'isi jumlah dan OD';
  const ring = od > 0 && t > 0 ? ringTest(od, t) : null;
  const ringNeeded = type !== 'seamless' || grade === 'KI-R 490';
  const ringReq = !ring ? 'isi OD dan tebal'
    : ring === 'Flattening' ? `H = ${(((1 + (grade === 'KI-R 360' ? 0.09 : 0.07)) * t) / ((grade === 'KI-R 360' ? 0.09 : 0.07) + t / od)).toFixed(1)} mm, tanpa cacat`
    : ring === 'Expanding' ? `ekspansi min. ${[[0.9, 8], [0.8, 10], [0.7, 12], [0.6, 20], [0.5, 25], [-9, 30]].find(([r]) => (od - 2 * t) / od >= r)![1]} %`
    : 'deformasi sesuai A.8.5';
  const trans = od >= 200;
  const heat = 'per heat';
  const chem = (id: string, label: string, max: number): Row => ({ id, test: label, sample: heat, req: `≤ ${max} %`, by: 'Manufaktur', max });

  const rows: (Row | string)[] = [
    'Komposisi kimia',
    chem('c', 'C', g.c), chem('si', 'Si', g.si), chem('mn', 'Mn', g.mn), chem('P', 'P', 0.025), chem('S', 'S', 0.02),
    { id: 'al', test: 'Al total (kecuali ada pengikat N lain)', sample: heat, req: '≥ 0.020 %', by: 'Manufaktur', min: 0.02 },
    'Mekanik dan teknologi',
    { id: 'rm', test: 'Tensile Rm', sample, req: `${g.rm[0]}–${g.rm[1]} N/mm²`, by: 'Surveyor', min: g.rm[0], max: g.rm[1] },
    { id: 'reh', test: 'Yield ReH', sample, req: `≥ ${g.reh} N/mm²`, by: 'Surveyor', min: g.reh },
    { id: 'a', test: 'Elongation A5 (longitudinal)', sample, req: `≥ ${g.aL} % (transv. ≥ ${g.aT} %)`, by: 'Surveyor', min: g.aL },
    ...(t > 0 && t <= 10 ? [] : [{ id: 'kv', test: `Impak KV 0 °C, rata-rata 3 (${trans ? 'transversal' : 'longitudinal boleh'}), bila t > 10 mm`, sample, req: trans ? '≥ 27 J' : '≥ 41 J (transv. ≥ 27 J)', by: 'Surveyor', min: trans ? 27 : 41 }]),
    ...(ringNeeded ? [{ id: 'ring', test: `Ring test ${ring ?? ''}`, sample: '2 pipa dari 1 batch', req: ringReq, by: 'Surveyor' }] : []),
    'Pemeriksaan',
    { id: 'vis', test: 'Permukaan, diameter, tebal', sample: 'setiap pipa', req: 'A.8.6 dan standar pipa', by: 'Manufaktur, lalu diserahkan ke surveyor' },
    { id: 'ndt', test: 'NDT seluruh panjang (ISO 10893-1)', sample: 'setiap pipa', by: 'Manufaktur', req:
      type === 'seamless' ? 'Cacat longitudinal: 10893-10 U2/C atau 10893-3 F2'
      : type === 'erw' ? (grade === 'KI-R 490' ? 'UT las: 10893-10 U2/C' : 'Las: 10893-2 E3, -3 F3, -10 U3/C, atau -11 U3')
      : grade === 'KI-R 490' ? 'Las: 10893-11 U2 atau -6 R2; logam induk -9 U2; ujung -8' : 'Las: 10893-11 U3 atau -6 R2' },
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
        <select aria-label="Grade" className={IN} value={grade} onChange={(e) => { setGrade(e.target.value as Grade); setRes({}); }}>
          {Object.keys(G).map((k) => <option key={k}>{k}</option>)}
        </select>
        <select aria-label="Jenis pipa" className={IN} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="seamless">Seamless</option><option value="erw">Pressure welded</option><option value="saw">Fusion welded</option>
        </select>
        {([['n', 'Jumlah pipa'], ['od', 'OD (mm)'], ['t', 'Tebal (mm)'], ['p', 'Tekanan operasi (bar)']] as const).map(([k, l]) => (
          <input key={k} inputMode="decimal" aria-label={l} placeholder={l} className={IN} value={info[k]} onChange={(e) => setInfo((o) => ({ ...o, [k]: e.target.value }))} />
        ))}
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse text-xs">
          <thead><tr>{['Pengujian', 'Sampel', 'Batas terima', 'Pelaksana', 'Hasil', 'L/TL'].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => typeof r === 'string' ? (
              <tr key={r}><th colSpan={6} className={`${TD} bg-teal-50 text-left`}>{r}</th></tr>
            ) : (
              <tr key={r.id}>
                <td className={`${TD} font-semibold`}>{r.test}</td><td className={TD}>{r.sample}</td><td className={TD}>{r.req}</td><td className={TD}>{r.by}</td>
                <td className={TD}><input aria-label={`Hasil ${r.test}`} className={`${IN} min-w-[4rem]`} value={res[r.id] === 'L' || res[r.id] === 'TL' ? '' : res[r.id] ?? ''} disabled={verdict(r) === null} onChange={(e) => setRes((o) => ({ ...o, [r.id]: e.target.value }))} /></td>
                <td className={`${TD} font-bold ${(verdict(r) ?? res[r.id]) === 'TL' ? 'text-red-700' : 'text-teal-700'}`}>
                  {verdict(r) ?? (
                    <select aria-label={`Status ${r.test}`} value={res[r.id] ?? ''} onChange={(e) => setRes((o) => ({ ...o, [r.id]: e.target.value }))}>
                      <option value="">—</option><option>L</option><option>TL</option>
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={`mt-1 text-xs font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} item tidak lulus. Retest: A.8.9 dan Sec. 2 H (impak: nilai tunggal min. 70 % dari rata-rata wajib).</p>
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
  const h = (c: number) => (((1 + c) * t) / (c + t / od)).toFixed(1);
  const table = (title: string, head: string[], body: (string | number)[][]) => (
    <div className="mb-3 overflow-x-auto">
      <p className="text-xs font-bold text-slate-800">{title}</p>
      <table className="mt-1 w-full border-collapse whitespace-nowrap text-xs">
        <thead><tr>{head.map((x) => <th key={x} className={TH}>{x}</th>)}</tr></thead>
        <tbody>{body.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`${TD} ${i ? '' : 'font-bold'}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
  const grades = Object.entries(G);
  return (
    <div>
      {table('Komposisi kimia, % (Tabel 5.4)', ['Grade', 'C maks', 'Si maks', 'Mn maks', 'P maks', 'S maks', 'Al min*'],
        grades.map(([k, g]) => [k, g.c, g.si, g.mn, 0.025, 0.02, 0.02]))}
      {table('Sifat mekanik (Tabel 5.5)', ['Grade', 'Rm N/mm²', 'ReH min', 'A5 long/transv %', 'KV 0 °C long/transv J**'],
        grades.map(([k, g]) => [k, `${g.rm[0]}–${g.rm[1]}`, g.reh, `${g.aL}/${g.aT}`, '41/27']))}
      <p className="mb-2 text-[10px] text-slate-500">* Tidak berlaku bila ada unsur pengikat nitrogen lain yang cukup. ** Untuk tebal dinding &gt; 10 mm.</p>
      <div className="mb-2 grid grid-cols-3 gap-1 text-xs">
        {([['n', 'Jumlah pipa'], ['od', 'OD (mm)'], ['t', 'Tebal (mm)']] as const).map(([k, l]) => (
          <input key={k} inputMode="decimal" aria-label={l} placeholder={l} className={IN} value={v[k]} onChange={(e) => setV((o) => ({ ...o, [k]: e.target.value }))} />
        ))}
      </div>
      {table('Hitung cepat', ['Hitungan', 'Hasil'], [
        ['Jumlah batch', s ? s.batches : '—'],
        ['Pipa sampel uji tarik', s ? s.pipes : '—'],
        ['Jenis ring test', ring ?? '—'],
        ['Jarak pelat flattening H, KI-R 360', ring === 'Flattening' ? `${h(0.09)} mm` : '—'],
        ['Jarak pelat flattening H, KI-R 410/490', ring === 'Flattening' ? `${h(0.07)} mm` : '—'],
      ])}
    </div>
  );
}
