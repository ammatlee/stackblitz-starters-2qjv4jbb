'use client';

import React, { useState } from 'react';
import { Button, Chip } from '../../Controls';
import { inputCls } from '../../classValidity/ui';
import { cx, num } from '../../../lib/classValidity/dateUtils';
import {
  ALIGN_CHECKS,
  BAND_LABEL,
  BLOCK_PARAMS,
  BLOCK_TYPES,
  DISTANCE_CHECKS,
  FAIR_BETWEEN,
  FAIR_WITH,
  FAIR_WITH_MIN_SPAN,
  GAP_CHECKS,
  MAIN_DIMS,
  MEMBER_CHECKS,
  SHAPE_CHECKS,
  checkAlign,
  checkBlock,
  checkDistance,
  checkFairBetween,
  checkFairWith,
  checkGap,
  checkMember,
  checkShape,
  checkTwist,
  checkUndercut,
  isMajorRemedy,
  fmtMm,
  keelDeflection,
  limitText,
  mainDimension,
  outsideNote,
  sizeDeviation,
} from '../../../lib/fabricationRules';
import type { Band, BlockType, Check, GapKey, MainDim } from '../../../lib/fabricationRules';
import { Block, NumField, Note, SelectField } from '../parts';

const toneOfBand = (b: Band): string =>
  b === 'standard' || b === 'limit' ? 'border-emerald-200 bg-emerald-50' : b === 'bersyarat' || b === 'kelas' ? 'border-amber-200 bg-amber-50' : b === 'remedial' ? 'border-orange-200 bg-orange-50' : b === 'luar' ? 'border-red-200 bg-red-50' : b === 'tidak_berlaku' ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-slate-50';

/** Hasil satu pemeriksaan: batas Standard/Limit, nilai terukur, dan vonis. */
export function Result({ check, label, unit = 'mm', min = false, signed = false, extra, action = null }: { check: Check; label?: string; unit?: string; min?: boolean; signed?: boolean; extra?: React.ReactNode; action?: string | null }) {
  const { band } = check;
  return (
    <div className={cx('rounded-xl border px-3 py-2', toneOfBand(band))}>
      {label && <p className="text-[11px] font-semibold text-slate-500">{label}</p>}
      <p className="text-sm font-extrabold text-slate-900">{BAND_LABEL[band]}</p>
      <p className="mt-0.5 text-xs tabular-nums text-slate-600">
        {min ? 'Minimum ' : signed ? '± ' : 'Maks. '}
        {limitText(check.std, check.lim, unit)}
        {check.value !== null && band !== 'belum' && band !== 'tidak_berlaku' ? ` · terukur ${fmtMm(check.value)} ${unit}` : ''}
      </p>
      {band === 'bersyarat' && <p className="mt-1 text-[11px] font-semibold text-amber-800">Masih dalam Limit Tabel 7/8, tetapi Tabel 9.x tetap meminta tindakan di bawah.</p>}
      {band === 'kelas' && <p className="mt-1 text-[11px] font-semibold text-amber-800">Tabel tidak memberi batas untuk nilai ini: ajukan ke Kelas (Rec. 47 Sec. 1.2).</p>}
      {band === 'remedial' && <p className="mt-1 text-[11px] font-semibold text-orange-800">Di luar Limit, tetapi Rec. 47 punya perbaikan lokal. Ikuti tindakan di bawah, lalu ukur ulang.</p>}
      {band === 'luar' && isMajorRemedy(action) && <p className="mt-1 text-[11px] font-semibold text-red-700">Perlu perbaikan besar. Laporkan ke Kelas untuk persetujuan (Rec. 47 Sec. 9, hlm. 9).</p>}
      {band === 'luar' && !isMajorRemedy(action) && <p className="mt-1 text-[11px] font-semibold text-red-700">{outsideNote(check.lim)}</p>}
      {extra}
    </div>
  );
}

export const ActionNote = ({ text, band }: { text: string | null; band?: Band }) =>
  text ? (
    <p className={cx('mt-2 rounded-lg border p-2 text-xs', band === 'luar' ? 'border-red-200 bg-red-50 text-red-900' : band === 'remedial' ? 'border-orange-200 bg-orange-50 text-orange-900' : 'border-amber-200 bg-amber-50 text-amber-900')}>
      <b>{band === 'luar' ? 'Perbaikan besar menurut Rec. 47:' : band === 'remedial' ? 'Perbaikan menurut Rec. 47:' : 'Tindakan menurut Rec. 47:'}</b> {text}
    </p>
  ) : null;

/* ================================================================== Dimensional */

function MainDimensions() {
  const [v, setV] = useState<Record<MainDim, { d: string; m: string }>>({ L: { d: '', m: '' }, B: { d: '', m: '' }, D: { d: '', m: '' } });
  const set = (k: MainDim, f: 'd' | 'm') => (s: string) => setV((p) => ({ ...p, [k]: { ...p[k], [f]: s } }));
  return (
    <Block title="Dimensi utama kapal (Rec. 47 Tabel 6.9)" formula="Toleransi ± X/1000, X dalam mm · L ≥ 100 m, B ≥ 15 m, D ≥ 10 m">
      <div className="space-y-4">
        {MAIN_DIMS.map((m) => {
          const r = mainDimension(m.key, num(v[m.key].d), num(v[m.key].m));
          return (
            <div key={m.key}>
              <p className="text-xs font-bold text-slate-700">{m.label}</p>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <NumField label="Ukuran desain" unit="m" value={v[m.key].d} onChange={set(m.key, 'd')} />
                <NumField label="Ukuran terukur" unit="m" value={v[m.key].m} onChange={set(m.key, 'm')} />
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <p className="text-[11px] font-semibold text-slate-500">Selisih terhadap desain</p>
                  <p className="text-lg font-extrabold tabular-nums text-slate-900">{r.deviationMm === null ? '—' : `${r.deviationMm > 0 ? '+' : ''}${fmtMm(r.deviationMm, 1)} mm`}</p>
                  {r.tolMm !== null && <p className="text-xs text-slate-500">Toleransi ± {fmtMm(r.tolMm, 1)} mm</p>}
                </div>
                <Result signed check={r.check} />
              </div>
              {!r.applicable && <p className="mt-1 text-xs text-amber-800">Di bawah batas berlaku Tabel 6.9. Rec. 47 tidak memberi toleransi untuk ukuran ini: pakai standar galangan yang disetujui Kelas.</p>}
              <p className="mt-1 text-[11px] text-slate-500">{m.where}</p>
            </div>
          );
        })}
      </div>
      <Note>Tabel 6.9 hanya memuat Standard. Nilai di luar ± X/1000 diputuskan Kelas (Rec. 47 Sec. 1.2).</Note>
    </Block>
  );
}

function BlockDimensions() {
  const [type, setType] = useState<BlockType>('flatPlate');
  const [f, setF] = useState({ ld: '', lm: '', bd: '', bm: '', distortion: '', squareness: '', interior: '' });
  const set = (k: keyof typeof f) => (s: string) => setF((p) => ({ ...p, [k]: s }));
  const def = BLOCK_TYPES.find((b) => b.key === type) ?? BLOCK_TYPES[0];
  const dl = sizeDeviation(num(f.ld), num(f.lm));
  const db = sizeDeviation(num(f.bd), num(f.bm));
  return (
    <Block title="Dimensi block assembly (Rec. 47 Tabel 6.6)" formula="Length and breadth, distortion, squareness, deviation of interior members">
      <SelectField label="Jenis assembly" value={type} onChange={(v) => setType(v as BlockType)}>
        {BLOCK_TYPES.map((b) => (
          <option key={b.key} value={b.key}>
            {b.label}
          </option>
        ))}
      </SelectField>
      {def.note && <p className="mt-1 text-xs text-slate-500">{def.note}</p>}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Panjang desain" unit="mm" value={f.ld} onChange={set('ld')} />
        <NumField label="Panjang terukur" unit="mm" value={f.lm} onChange={set('lm')} />
        <NumField label="Lebar desain" unit="mm" value={f.bd} onChange={set('bd')} />
        <NumField label="Lebar terukur" unit="mm" value={f.bm} onChange={set('bm')} />
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Result signed label={`Panjang: selisih ${dl === null ? '—' : fmtMm(dl, 1)} mm`} check={checkBlock(type, 'lb', dl)} />
        <Result signed label={`Lebar: selisih ${db === null ? '—' : fmtMm(db, 1)} mm`} check={checkBlock(type, 'lb', db)} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <NumField label="Distortion" unit="mm" value={f.distortion} onChange={set('distortion')} />
        <NumField label="Squareness" unit="mm" value={f.squareness} onChange={set('squareness')} />
        <NumField label="Interior members" unit="mm" value={f.interior} onChange={set('interior')} />
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        <Result signed label="Distortion" check={checkBlock(type, 'distortion', num(f.distortion))} />
        <Result signed label="Squareness" check={checkBlock(type, 'squareness', num(f.squareness))} />
        <Result signed label="Interior members" check={checkBlock(type, 'interior', num(f.interior))} />
      </div>
      <Note>Twist dan selisih pelat atas-bawah untuk assembly cubic ada di tab Levelling.</Note>
    </Block>
  );
}

export function DimensionalPanel() {
  return (
    <>
      <MainDimensions />
      <BlockDimensions />
    </>
  );
}

/* ================================================================== Keel deflection */

export function KeelPanel() {
  const [len, setLen] = useState('');
  const [rows, setRows] = useState<string[]>(['', '', '']);
  const [shape, setShape] = useState('fore');
  const [shapeV, setShapeV] = useState('');
  const length = num(len);
  const readings = rows.map((r) => num(r));
  const r = keelDeflection(readings, length);
  const sh = SHAPE_CHECKS.find((x) => x.key === shape) ?? SHAPE_CHECKS[0];
  return (
    <>
      <Block title="Keel deflection, seluruh panjang (Rec. 47 Tabel 6.8)" formula="± 50 mm per 100 m terhadap garis keel sighting · toleransi = 50 × L / 100">
        <NumField label="Panjang kapal L" unit="m" value={len} onChange={setLen} hint="Panjang yang disighting." />
        <p className="mt-3 text-xs font-semibold text-slate-600">Simpangan per titik (mm)</p>
        <p className="text-[11px] text-slate-500">Tanda + di atas garis sighting, tanda − di bawah. Titik kosong diabaikan.</p>
        <ul className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {rows.map((v, i) => (
            <li key={i} className="flex items-center gap-1">
              <span className="w-5 text-right text-[11px] text-slate-400">{i + 1}</span>
              <input
                inputMode="text"
                aria-label={`Simpangan titik ${i + 1}`}
                className={cx(inputCls, 'bg-yellow-50')}
                value={v}
                onChange={(e) => setRows((p) => p.map((x, j) => (j === i ? e.target.value : x)))}
              />
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setRows((p) => [...p, ''])}>
            Tambah titik
          </Button>
          <Button size="sm" disabled={rows.length <= 1} onClick={() => setRows((p) => p.slice(0, -1))}>
            Kurangi titik
          </Button>
          <Button size="sm" onClick={() => setRows(['', '', ''])}>
            Kosongkan
          </Button>
        </div>
        {rows.some((x) => x.trim() !== '' && num(x) === null) && <p className="mt-2 text-xs text-red-700">Ada isian yang bukan angka. Titik itu belum dihitung.</p>}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold text-slate-500">Titik terisi</p>
            <p className="text-lg font-extrabold tabular-nums text-slate-900">{r.count}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold text-slate-500">Maks. di atas garis</p>
            <p className="text-lg font-extrabold tabular-nums text-slate-900">{r.maxPos === null ? '—' : `+${fmtMm(r.maxPos, 1)}`}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold text-slate-500">Maks. di bawah garis</p>
            <p className="text-lg font-extrabold tabular-nums text-slate-900">{r.maxNeg === null ? '—' : fmtMm(r.maxNeg, 1)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-semibold text-slate-500">Toleransi</p>
            <p className="text-lg font-extrabold tabular-nums text-slate-900">{r.allowed === null ? '—' : `± ${fmtMm(r.allowed, 1)}`}</p>
          </div>
        </div>
        <div className="mt-2">
          <Result signed check={r.check} label="Simpangan terbesar" />
        </div>
        <Note>
          Tabel 6.8 menulis &quot;per 100 m&quot; tanpa Limit. Kalkulator menskalakan ± 50 mm lurus terhadap panjang (60 m menjadi ± 30 mm). Bila ITP atau Kelas memakai tafsiran lain, ikuti ITP atau Kelas. Nilai di luar Standard diputuskan Kelas.
        </Note>
      </Block>

      <Block title="Bentuk lambung lainnya (Rec. 47 Tabel 6.8)" formula="Hanya Standard, tanpa Limit">
        <SelectField label="Parameter" value={shape} onChange={setShape} hint={sh.hint}>
          {SHAPE_CHECKS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label} (± {s.std} mm)
            </option>
          ))}
        </SelectField>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <NumField label="Nilai terukur" unit="mm" value={shapeV} onChange={setShapeV} />
          <Result signed check={checkShape(shape, num(shapeV))} />
        </div>
      </Block>
    </>
  );
}

/* ================================================================== Levelling */

export function LevellingPanel() {
  const [curved, setCurved] = useState(false);
  const [twist, setTwist] = useState('');
  const [ul, setUl] = useState('');
  const type: BlockType = curved ? 'curvedCubic' : 'flatCubic';
  const meta = BLOCK_PARAMS.find((p) => p.key === 'upperLower');
  return (
    <Block title="Levelling: twist cubic assembly (Rec. 47 Tabel 6.6)" formula="Flat cubic: ± 10 mm (Limit ± 20) · Curved cubic: ± 15 mm (Limit ± 25)">
      <div className="flex flex-wrap gap-2">
        <Chip selected={!curved} onClick={() => setCurved(false)}>
          Flat cubic assembly
        </Chip>
        <Chip selected={curved} onClick={() => setCurved(true)}>
          Curved cubic assembly
        </Chip>
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <NumField label="Twist terukur" unit="mm" value={twist} onChange={setTwist} hint="Nilai mutlak selisih; tanda diabaikan." />
        <Result signed check={checkTwist(curved, num(twist))} label="Twist" />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <NumField label={meta ? meta.label : 'Selisih pelat atas dan bawah'} unit="mm" value={ul} onChange={setUl} hint="Opsional, parameter cubic yang sama di Tabel 6.6." />
        <Result signed check={checkBlock(type, 'upperLower', num(ul))} label="Pelat atas-bawah" />
      </div>
      <Note>Rec. 47 tidak menjelaskan cara mengukur twist. Pakai metode galangan yang tercantum di ITP dan catat metodenya di catatan item Levelling. Parameter cubic lain (distortion, squareness, interior members) ada di tab Dimensional.</Note>
    </Block>
  );
}

/* ================================================================== Fit-up */

function AlignmentCalc() {
  const [key, setKey] = useState('butt');
  const [strength, setStrength] = useState(true);
  const [p, setP] = useState('');
  const [a, setA] = useState('');
  const def = ALIGN_CHECKS.find((x) => x.key === key) ?? ALIGN_CHECKS[0];
  const pv = num(p);
  const ctx = { strength, t: def.needs === 't' ? pv : null, b: def.needs === 'b' ? pv : null, L: def.needs === 'L' ? pv : null };
  const res = checkAlign(def.key, ctx, num(a));
  return (
    <Block title="Alignment (Rec. 47 Tabel 7.1 dan 7.2)" formula="Butt: a ≤ 0,15t / 0,2t, maks 4 · Fillet: a ≤ t1/3 / t1/2 · Flange T: 0,04b · T-bar: 0,15t / 0,2t">
      <SelectField label="Jenis sambungan" value={key} onChange={setKey}>
        {ALIGN_CHECKS.map((x) => (
          <option key={x.key} value={x.key}>
            {x.label}
          </option>
        ))}
      </SelectField>
      {def.usesStrength && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip selected={strength} onClick={() => setStrength(true)}>
            Strength / higher stress member
          </Chip>
          <Chip selected={!strength} onClick={() => setStrength(false)}>
            Lainnya
          </Chip>
        </div>
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label={def.needLabel} value={p} onChange={setP} />
        <NumField label="Misalignment terukur a" unit="mm" value={a} onChange={setA} />
      </div>
      <div className="mt-2">{res && <Result check={res} action={res.action} />}</div>
      <ActionNote text={res ? res.action : null} band={res?.band} />
      <p className="mt-2 text-[11px] text-slate-500">
        {def.ref}. {def.note ?? ''}
      </p>
    </Block>
  );
}

function GapCalc() {
  const [key, setKey] = useState<GapKey>('bracket');
  const [t, setT] = useState('');
  const [g, setG] = useState('');
  const def = GAP_CHECKS.find((x) => x.key === key) ?? GAP_CHECKS[0];
  const res = checkGap(def.key, num(g), num(t));
  return (
    <Block title="Gap sambungan (Rec. 47 Tabel 7.2, 7.3, 8.1 sampai 8.6)" formula="Standard dan Limit menurut jenis sambungan, tindakan menurut Tabel 9.1 sampai 9.8">
      <SelectField label="Jenis gap" value={key} onChange={(v) => setKey(v as GapKey)} hint={def.stdMin !== undefined ? `Standard ${def.stdMin} sampai ${def.std} mm, ${def.lim === null ? "tanpa Limit" : `Limit ${def.lim} mm`}.` : `Standard ${def.std} mm, ${def.lim === null ? "tanpa Limit" : `Limit ${def.lim} mm`}.`}>
        {GAP_CHECKS.map((x) => (
          <option key={x.key} value={x.key}>
            {x.label}
          </option>
        ))}
      </SelectField>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Gap terukur" unit="mm" value={g} onChange={setG} />
        {def.needsT && <NumField label="Tebal pelat t" unit="mm" value={t} onChange={setT} hint="Opsional, menentukan tindakan 1,5t." />}
      </div>
      <div className="mt-2">
        <Result check={res} action={res.action} />
      </div>
      <ActionNote text={res.action} band={res.band} />
      <p className="mt-2 text-[11px] text-slate-500">{def.ref}</p>
    </Block>
  );
}

function DistanceCalc() {
  const [key, setKey] = useState(DISTANCE_CHECKS[0].key);
  const [d, setD] = useState('');
  const def = DISTANCE_CHECKS.find((x) => x.key === key) ?? DISTANCE_CHECKS[0];
  const r = checkDistance(def.key, num(d));
  const asCheck: Check = { band: r.band, std: r.min, lim: r.limitMin, value: num(d) };
  return (
    <Block title="Jarak antar las (Rec. 47 Tabel 8.7)" formula="d minimum, diukur dari kaki las ke kaki las">
      <SelectField label="Jarak yang diperiksa" value={key} onChange={setKey}>
        {DISTANCE_CHECKS.map((x) => (
          <option key={x.key} value={x.key}>
            {x.label}
          </option>
        ))}
      </SelectField>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <NumField label="Jarak terukur d" unit="mm" value={d} onChange={setD} />
        <Result check={asCheck} min action={r.action} />
      </div>
      <ActionNote text={r.action} band={r.band} />
      <p className="mt-2 text-[11px] text-slate-500">{def.ref}</p>
    </Block>
  );
}

function UndercutCalc() {
  const [kind, setKind] = useState<'butt' | 'fillet'>('butt');
  const [strength, setStrength] = useState(true);
  const [d, setD] = useState('');
  const res = checkUndercut(kind, strength, num(d));
  return (
    <Block title="Undercut las (Rec. 47 Tabel 8.5 dan 9.9)" formula="Limit butt: D ≤ 0,5 (strength member) atau 0,8 · Limit fillet: D ≤ 0,8 · perbaikan sampai 1 mm gerinda atau isi las, di atas 1 mm isi las">
      <div className="flex flex-wrap gap-2">
        <Chip selected={kind === 'butt'} onClick={() => setKind('butt')}>
          Butt weld
        </Chip>
        <Chip selected={kind === 'fillet'} onClick={() => setKind('fillet')}>
          Fillet weld
        </Chip>
      </div>
      {kind === 'butt' && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip selected={strength} onClick={() => setStrength(true)}>
            Strength member
          </Chip>
          <Chip selected={!strength} onClick={() => setStrength(false)}>
            Lainnya
          </Chip>
        </div>
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Kedalaman undercut D" unit="mm" value={d} onChange={setD} />
        <Result check={res} action={res.action} />
      </div>
      <ActionNote text={res.action} band={res.band} />
      <p className="mt-2 text-[11px] text-slate-500">Tabel 8.5 (hlm. 31) dan 9.9 (hlm. 42). Tabel tidak memuat Standard untuk undercut.</p>
    </Block>
  );
}

export function WeldProfilePanel() {
  return <UndercutCalc />;
}

export function FitUpPanel() {
  return (
    <>
      <AlignmentCalc />
      <GapCalc />
      <DistanceCalc />
    </>
  );
}

/* ================================================================== Visual: deformasi dan fairness */

function FairBetweenCalc() {
  const [key, setKey] = useState('shellPar');
  const [v, setV] = useState('');
  const def = FAIR_BETWEEN.find((x) => x.key === key) ?? FAIR_BETWEEN[0];
  return (
    <Block title="Fairness pelat antar frame (Rec. 47 Tabel 6.10)" formula="Lenturan maksimum pelat di antara dua frame (s), mm">
      <SelectField label="Bagian struktur" value={key} onChange={setKey} hint={`Standard ${def.std} mm, ${def.lim === null ? "tanpa Limit" : `Limit ${def.lim} mm`}.`}>
        {FAIR_BETWEEN.map((x) => (
          <option key={x.key} value={x.key}>
            {x.label}
          </option>
        ))}
      </SelectField>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <NumField label="Lenturan terukur" unit="mm" value={v} onChange={setV} />
        <Result check={checkFairBetween(key, num(v))} />
      </div>
    </Block>
  );
}

function FairWithCalc() {
  const [key, setKey] = useState('shellPar');
  const [span, setSpan] = useState('');
  const [v, setV] = useState('');
  const res = checkFairWith(key, num(span), num(v));
  return (
    <Block title="Fairness pelat dengan frame (Rec. 47 Tabel 6.11)" formula={`± k × l / 1000 mm · l = span frame, minimum ${FAIR_WITH_MIN_SPAN} mm, satu transverse space`}>
      <SelectField label="Bagian struktur" value={key} onChange={setKey}>
        {FAIR_WITH.map((x) => (
          <option key={x.key} value={x.key}>
            {x.label}
          </option>
        ))}
      </SelectField>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Span frame l" unit="mm" value={span} onChange={setSpan} hint={res.span !== null && num(span) !== null && (num(span) as number) < FAIR_WITH_MIN_SPAN ? `Dipakai ${FAIR_WITH_MIN_SPAN} mm (minimum).` : undefined} />
        <NumField label="Lenturan terukur" unit="mm" value={v} onChange={setV} />
      </div>
      <div className="mt-2">
        <Result check={res} />
      </div>
    </Block>
  );
}

function MemberCalc() {
  const [key, setKey] = useState(MEMBER_CHECKS[0].key);
  const [p, setP] = useState('');
  const [v, setV] = useState('');
  const def = MEMBER_CHECKS.find((x) => x.key === key) ?? MEMBER_CHECKS[0];
  const pv = def.needs === null ? null : num(p);
  return (
    <Block title="Deformasi komponen (Rec. 47 Tabel 6.1, 6.2, 6.4)" formula="Flange, built-up section, pillar, tripping bracket, struktur silinder">
      <SelectField label="Komponen" value={key} onChange={setKey} hint={def.basis ? `Nilai terukur: ${def.basis}.` : undefined}>
        {MEMBER_CHECKS.map((x) => (
          <option key={x.key} value={x.key}>
            {x.label}
          </option>
        ))}
      </SelectField>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {def.needs !== null && <NumField label={def.needs === 'a' ? 'Lebar face plate a' : def.needs === 't' ? 'Tebal t' : def.needs === 'D' ? 'Diameter D' : 'Diameter dmax'} unit="mm" value={p} onChange={setP} />}
        <NumField label="Nilai terukur" unit={def.unit} value={v} onChange={setV} />
      </div>
      <div className="mt-2">
        <Result check={checkMember(key, pv, num(v))} />
      </div>
      <p className="mt-2 text-[11px] text-slate-500">{def.ref}</p>
    </Block>
  );
}

export function DeformationPanel() {
  return (
    <>
      <FairBetweenCalc />
      <FairWithCalc />
      <MemberCalc />
    </>
  );
}
