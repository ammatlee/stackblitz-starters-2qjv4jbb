'use client';

import React, { useState } from 'react';
import { Badge } from '../../classValidity/ui';
import { num } from '../../../lib/classValidity/dateUtils';
import { INCLINING, inclineGM, lightshipCalc, limitVerdict } from '../../../lib/rumus';
import type { LightRow } from '../../../lib/rumus';
import { Block, NumField, Out, Note, Panel, nf } from '../parts';
import SubChips from './SubChips';

const tone = (v: 'ok' | 'luar' | null) => (v === 'ok' ? 'ok' : v === 'luar' ? 'bad' : 'idle') as 'ok' | 'bad' | 'idle';
const word = (v: 'ok' | 'luar' | null) => (v === 'ok' ? 'Memenuhi' : v === 'luar' ? 'Tidak memenuhi' : '—');

/* ------------------------------------------------------------------ GM dari pendulum */
function GmPanel() {
  const [pl, setPl] = useState('');
  const [df, setDf] = useState('');
  const [w, setW] = useState('');
  const [d, setD] = useState('');
  const [disp, setDisp] = useState('');
  const [fsc, setFsc] = useState('');
  const [km, setKm] = useState('');
  const r = inclineGM({ pendulumM: num(pl), deflectCm: num(df), weightT: num(w), shiftM: num(d), dispT: num(disp), fscM: num(fsc), km: num(km) });
  const heelV = r ? r.heel : null;
  return (
    <>
      <Block title="GM dari satu pemindahan beban" formula="tan θ = defleksi / panjang pendulum · GM = w·d / (Δ·tan θ) · GM padat = GM + koreksi free surface · KG = KM − GM">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <NumField label="Panjang pendulum" unit="m" value={pl} onChange={setPl} hint="Titik gantung ke batten pencatat (3.4.3)" />
          <NumField label="Defleksi pendulum" unit="cm" value={df} onChange={setDf} hint="Untuk satu pemindahan beban" />
          <NumField label="Displacement saat uji Δ" unit="t" value={disp} onChange={setDisp} />
          <NumField label="Berat yang dipindah w" unit="t" value={w} onChange={setW} />
          <NumField label="Jarak pindah melintang d" unit="m" value={d} onChange={setD} />
          <NumField label="Koreksi free surface" unit="m" value={fsc} onChange={setFsc} hint="Kehilangan GM karena cairan bebas; kosong = 0" />
          <NumField label="KM (opsional)" unit="m" value={km} onChange={setKm} hint="Dari hydrostatic curves pada sarat uji" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Out label="Sudut heel θ" value={nf(r?.heelDeg ?? null, 2)} unit="°" tone={tone(heelV)} />
          <Out label="Momen w·d" value={nf(r?.moment ?? null, 2)} unit="t·m" />
          <Out label="GM (dengan cairan)" value={nf(r?.gmFluid ?? null, 3)} unit="m" />
          <Out label="GM padat" value={nf(r?.gmSolid ?? null, 3)} unit="m" tone={tone(r?.gm ?? null)} />
          <Out label="KG" value={nf(r?.kg ?? null, 3)} unit="m" />
        </div>
        <div className="mt-3 space-y-1.5 text-xs text-slate-700">
          <p className="flex items-center gap-2"><Badge v={r ? (r.heel === 'ok' ? 'COMPLIANT' : 'NON-COMPLIANT') : 'BELUM DIUKUR'} />Sudut inklinasi {INCLINING.minHeelDeg}° sampai {INCLINING.maxHeelDeg}° tiap sisi (2.5.3)</p>
          <p className="flex items-center gap-2"><Badge v={r?.deflect ? (r.deflect === 'ok' ? 'COMPLIANT' : 'NON-COMPLIANT') : 'BELUM DIUKUR'} />Defleksi ≥ {INCLINING.minDeflectCm} cm (2.6.1)</p>
          <p className="flex items-center gap-2"><Badge v={r?.gm ? (r.gm === 'ok' ? 'COMPLIANT' : 'NON-COMPLIANT') : 'BELUM DIUKUR'} />GM awal ≥ {String(INCLINING.minGM).replace('.', ',')} m (2.7.3)</p>
        </div>
        <Note>Rumus baku inclining. Pakai pembacaan hasil rata-rata atau garis lurus plot heel terhadap momen (3.4.6), bukan satu titik, untuk analisis akhir. Syarat defleksi 15 cm berlaku pada total pemindahan ke tiap sisi posisi awal; di sini diisi defleksi yang Anda ukur. Kalkulator ini alat bantu cek di lapangan; analisis resmi tetap di laporan inclining yang diajukan ke BKI.</Note>
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Lightship */
type Row = { id: number; w: string; kg: string; lcg: string; kind: 'remove' | 'add' };
let seq = 1;
const newRow = (): Row => ({ id: seq++, w: '', kg: '', lcg: '', kind: 'remove' });

function LightshipPanel() {
  const [disp, setDisp] = useState('');
  const [kg, setKg] = useState('');
  const [lcg, setLcg] = useState('');
  const [rows, setRows] = useState<Row[]>(() => [newRow()]);
  const patch = (id: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const parsed: LightRow[] = rows.map((r) => ({ w: num(r.w), kg: num(r.kg), lcg: num(r.lcg), kind: r.kind }));
  const res = lightshipCalc({ dispT: num(disp), kg: num(kg), lcg: num(lcg) }, parsed);
  return (
    <Block title="Dari kondisi uji ke lightship" formula="Δls = Δ − Σ(dikeluarkan) + Σ(ditambah) · KGls dan LCGls dari keseimbangan momen · kurang ≤ 2% dan lebih ≤ 4% dari Δls">
      <div className="grid grid-cols-3 gap-2">
        <NumField label="Displacement uji Δ" unit="t" value={disp} onChange={setDisp} />
        <NumField label="KG kondisi uji" unit="m" value={kg} onChange={setKg} hint="KM − GM padat" />
        <NumField label="LCG kondisi uji" unit="m" value={lcg} onChange={setLcg} hint="Dari acuan yang sama dengan baris di bawah" />
      </div>

      <p className="mt-4 text-xs font-bold text-slate-700">Bobot yang dikoreksi</p>
      <ul className="mt-1 space-y-2">
        {rows.map((r, i) => (
          <li key={r.id} className="rounded-xl border border-slate-200 p-2">
            <div className="flex items-center justify-between gap-2">
              <div role="group" className="flex gap-1.5 text-xs font-semibold">
                <button type="button" aria-pressed={r.kind === 'remove'} onClick={() => patch(r.id, { kind: 'remove' })} className={`rounded-full border px-2.5 py-1 ${r.kind === 'remove' ? 'border-amber-600 bg-amber-100 text-amber-900' : 'border-slate-300 text-slate-600'}`}>Dikeluarkan (lebih)</button>
                <button type="button" aria-pressed={r.kind === 'add'} onClick={() => patch(r.id, { kind: 'add' })} className={`rounded-full border px-2.5 py-1 ${r.kind === 'add' ? 'border-teal-600 bg-teal-100 text-teal-900' : 'border-slate-300 text-slate-600'}`}>Ditambah (kurang)</button>
              </div>
              {rows.length > 1 && (
                <button type="button" aria-label={`Hapus baris ${i + 1}`} onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))} className="text-xs font-semibold text-red-700">Hapus</button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <NumField label="Berat" unit="t" value={r.w} onChange={(v) => patch(r.id, { w: v })} />
              <NumField label="KG" unit="m" value={r.kg} onChange={(v) => patch(r.id, { kg: v })} />
              <NumField label="LCG" unit="m" value={r.lcg} onChange={(v) => patch(r.id, { lcg: v })} />
            </div>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setRows((rs) => [...rs, newRow()])} className="mt-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">+ Tambah baris</button>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Out label="Displacement lightship" value={nf(res?.dispLs ?? null, 2)} unit="t" />
        <Out label="KG lightship" value={nf(res?.kgLs ?? null, 3)} unit="m" />
        <Out label="LCG lightship" value={nf(res?.lcgLs ?? null, 3)} unit="m" />
        <Out label={`Bobot kurang (≤ ${INCLINING.maxMissingPct}%)`} value={nf(res?.missingPct ?? null, 2)} unit="%" tone={tone(res?.missing ?? null)} />
        <Out label={`Bobot lebih (≤ ${INCLINING.maxSurplusPct}%)`} value={nf(res?.surplusPct ?? null, 2)} unit="%" tone={tone(res?.surplus ?? null)} />
      </div>
      <Note>Ballast cair tidak dihitung sebagai bobot lebih untuk batas 4% (2.2.1); isi baris hanya dengan bobot padat dan perlengkapan, atau keluarkan ballast cair dari persentase secara terpisah. Kapal kecil boleh persentase lebih tinggi. Gunakan acuan LCG dan KG (mis. AP/midship, baseline) yang sama untuk semua baris. Baris yang belum lengkap diabaikan.</Note>
    </Block>
  );
}

/* ------------------------------------------------------------------ Cek kondisi */
function CheckPanel() {
  const [list, setList] = useState('');
  const [nw, setNw] = useState('');
  const [nd, setNd] = useState('');
  const [hmax, setHmax] = useState('');
  const v = {
    list: limitVerdict(num(list), '<=', INCLINING.maxInitialListDeg),
    nw: limitVerdict(num(nw), '>=', INCLINING.minWeights),
    nd: limitVerdict(num(nd), '>=', INCLINING.minDevices),
    hmax: limitVerdict(num(hmax), '<=', INCLINING.maxHeelDeg),
  };
  return (
    <Block title="Cek cepat kondisi uji" formula="List awal ≤ 0,5° (2.7.1) · ≥ 4 beban (2.5.4) · ≥ 2 perangkat ukur (2.6.1) · heel maks. 4° tiap sisi (2.5.3)">
      <div className="grid grid-cols-2 gap-2">
        <NumField label="List awal" unit="°" value={list} onChange={setList} />
        <NumField label="Heel terbesar tiap sisi" unit="°" value={hmax} onChange={setHmax} />
        <NumField label="Jumlah beban / set beban" value={nw} onChange={setNw} />
        <NumField label="Jumlah perangkat ukur" value={nd} onChange={setNd} hint="Direkomendasikan tiga, minimal dua dengan satu pendulum/U-tube" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Out label="List awal" value={word(v.list)} tone={tone(v.list)} />
        <Out label="Heel maksimum" value={word(v.hmax)} tone={tone(v.hmax)} />
        <Out label="Jumlah beban" value={word(v.nw)} tone={tone(v.nw)} />
        <Out label="Perangkat ukur" value={word(v.nd)} tone={tone(v.nd)} />
      </div>
      <Note>Acuan BKI R-31, berstatus rekomendasi: alternatif yang setara (mis. Annex 1 IS Code 2008) boleh diterima BKI. Checklist lengkap dan pencatatan per proyek ada di tab Inclining pada modul Bangunan Baru.</Note>
    </Block>
  );
}

type Sub = 'gm' | 'ls' | 'cek';
const SUBS: { key: Sub; label: string }[] = [
  { key: 'gm', label: 'GM dan KG' },
  { key: 'ls', label: 'Lightship' },
  { key: 'cek', label: 'Cek kondisi' },
];

export default function IncliningGroup() {
  const [sub, setSub] = useState<Sub>('gm');
  return (
    <div className="space-y-3">
      <SubChips items={SUBS} value={sub} onChange={setSub} />
      <Panel show={sub === 'gm'}><GmPanel /></Panel>
      <Panel show={sub === 'ls'}><LightshipPanel /></Panel>
      <Panel show={sub === 'cek'}><CheckPanel /></Panel>
    </div>
  );
}
