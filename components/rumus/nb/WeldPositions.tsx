'use client';

import React, { useState } from 'react';
import { Chip } from '../../Controls';
import { cx } from '../../../lib/classValidity/dateUtils';
import { WELD_POSITIONS, QUALIFIED_COLS, positionRange, testPositionsFor } from '../../../lib/weldingRules';
import type { PosCode, PosTest } from '../../../lib/weldingRules';
import { Block, SelectField, Note } from '../parts';

/* Piktogram posisi (gambar sendiri, bukan salinan Annex I): pelat abu-abu, las kuning, panah = arah obor. */
const PLATE = 'fill-slate-300';
const WELD = 'fill-amber-400';
const ARROW = 'stroke-slate-700';

function Pict({ code }: { code: PosCode }) {
  const arrow = (x1: number, y1: number, x2: number, y2: number) => (
    <g className={ARROW} strokeWidth="2.5" strokeLinecap="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <circle cx={x2} cy={y2} r="2.5" className="fill-slate-700" stroke="none" />
    </g>
  );
  let body: React.ReactNode;
  switch (code) {
    case 'PA':
      body = <><rect x="6" y="36" width="44" height="7" className={PLATE} /><rect x="25" y="32" width="6" height="5" className={WELD} />{arrow(28, 6, 28, 26)}</>;
      break;
    case 'PB':
      body = <><rect x="8" y="42" width="42" height="6" className={PLATE} /><rect x="30" y="10" width="6" height="32" className={PLATE} /><path d="M30 42 l-7 0 l7 -7 z" className={WELD} />{arrow(8, 16, 22, 33)}</>;
      break;
    case 'PC':
      body = <><rect x="32" y="4" width="7" height="22" className={PLATE} /><rect x="32" y="30" width="7" height="22" className={PLATE} /><rect x="30" y="25" width="5" height="6" className={WELD} />{arrow(6, 28, 24, 28)}</>;
      break;
    case 'PD':
      body = <><rect x="8" y="8" width="42" height="6" className={PLATE} /><rect x="30" y="14" width="6" height="32" className={PLATE} /><path d="M30 14 l-7 0 l7 7 z" className={WELD} />{arrow(8, 44, 22, 24)}</>;
      break;
    case 'PE':
      body = <><rect x="6" y="12" width="44" height="7" className={PLATE} /><rect x="25" y="18" width="6" height="5" className={WELD} />{arrow(28, 52, 28, 30)}</>;
      break;
    case 'PF':
    case 'PG':
      body = (
        <>
          <rect x="12" y="4" width="32" height="48" className={PLATE} />
          <rect x="26" y="4" width="4" height="48" className={WELD} />
          {code === 'PF' ? arrow(20, 46, 20, 12) : arrow(20, 10, 20, 44)}
        </>
      );
      break;
    default:
      body = (
        <>
          <circle cx="28" cy="28" r="18" className="fill-none stroke-slate-400" strokeWidth="7" />
          <circle cx="28" cy="28" r="18" className="fill-none stroke-amber-400" strokeWidth="2" />
          {code === 'PJ' || code === 'J-L045' ? arrow(28, 6, 44, 18) : arrow(28, 50, 44, 38)}
        </>
      );
  }
  return (
    <svg viewBox="0 0 56 56" className="h-12 w-12" aria-hidden="true">
      {body}
    </svg>
  );
}

/** Rentang posisi welder baja dari posisi uji (Tabel 3.13 dan 3.14), dengan piktogram Annex I. */
export default function WeldPositions() {
  const [kind, setKind] = useState<PosTest>('butt');
  const [test, setTest] = useState<PosCode>('PF');
  const options = testPositionsFor(kind);
  const t = options.includes(test) ? test : options[0];
  const range = positionRange(kind, t) ?? [];

  return (
    <Block title={<>Posisi las (<i>welding position</i>) yang terkualifikasi — juru las baja</>} formula="Tabel 3.13 (butt) dan 3.14 (fillet), hlm. 3-18 · uraian posisi Annex I">
      <div className="flex flex-wrap gap-2">
        <Chip selected={kind === 'butt'} onClick={() => setKind('butt')}>Uji butt</Chip>
        <Chip selected={kind === 'fillet'} onClick={() => setKind('fillet')}>Uji fillet</Chip>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <SelectField label="Posisi saat uji" value={t} onChange={(v) => setTest(v as PosCode)}>
          {options.map((c) => (
            <option key={c} value={c}>
              {c} · {WELD_POSITIONS[c].name}
            </option>
          ))}
        </SelectField>
      </div>
      <p className="mt-2 text-xs text-slate-600">{WELD_POSITIONS[t].desc} Padanan ASME/AWS: {WELD_POSITIONS[t].asme}.</p>
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {QUALIFIED_COLS[kind].map((c) => {
          const ok = range.includes(c);
          return (
            <li key={c} className={cx('flex flex-col items-center rounded-xl border px-1 py-2 text-center', ok ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50 opacity-50', c === t && 'ring-2 ring-slate-700')}>
              <Pict code={c} />
              <span className="mt-1 text-xs font-bold text-slate-900">{c}</span>
              <span className="text-[10px] leading-tight text-slate-500">{WELD_POSITIONS[c].asme}</span>
              <span className={cx('mt-0.5 text-[10px] font-semibold', ok ? 'text-emerald-700' : 'text-slate-400')}>{ok ? 'Terkualifikasi' : 'Tidak'}</span>
            </li>
          );
        })}
      </ul>
      <Note>Hijau = terkualifikasi, abu-abu = tidak. Panah menunjukkan arah obor. Las tumpul pipa (<i>pipe butt weld</i>) mencakup sambungan cabang (<i>branch joint</i>) bersudut 60° ke atas. Ketentuan tambahan di Sec. 3 D.7 tetap berlaku. Aluminium memakai Tabel 3.15 dan 3.16.</Note>
    </Block>
  );
}
