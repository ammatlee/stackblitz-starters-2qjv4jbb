'use client';

import React, { useState } from 'react';
import { cx, num } from '../../../lib/classValidity/dateUtils';
import { IMPERFECTIONS, LEVELS, LEVEL_GRADE, DIM_LABEL, findImperfection, imperfectionLimits, judge, limitText } from '../../../lib/weldImperfections';
import type { Dim } from '../../../lib/weldImperfections';
import { Block, NumField, SelectField, Note } from '../parts';

/** Batas cacat las ISO 5817 (Annex F) untuk level D, C, B, dengan vonis bila nilai terukur diisi. */
export default function WeldImperfections() {
  const [key, setKey] = useState('undercut');
  const [dims, setDims] = useState<Record<Dim, string>>({ t: '', a: '', b: '', s: '' });
  const [h, setH] = useState('');
  const item = findImperfection(key) ?? IMPERFECTIONS[0];
  const lim = imperfectionLimits(item, { t: num(dims.t), a: num(dims.a), b: num(dims.b), s: num(dims.s) });
  const measured = num(h);
  const unit = item.measure === 'angle' ? '°' : 'mm';
  const setDim = (k: Dim) => (v: string) => setDims((d) => ({ ...d, [k]: v }));

  return (
    <Block title={<>Batas cacat las (<i>weld imperfections</i>) — ISO 5817</>} formula="Annex F, hlm. F-1 sampai F-8 · level D = grade 3, C = grade 2, B = grade 1 (Tabel 12.10)">
      <SelectField label="Jenis cacat" value={item.key} onChange={setKey}>
        {IMPERFECTIONS.map((i) => (
          <option key={i.key} value={i.key}>
            {i.no} · {i.name}
          </option>
        ))}
      </SelectField>
      <p className="mt-1 text-xs text-slate-600">{item.hint}</p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <NumField label={DIM_LABEL.t} unit="mm" value={dims.t} onChange={setDim('t')} />
        {item.needs.map((k) => (
          <NumField key={k} label={DIM_LABEL[k]} unit="mm" value={dims[k]} onChange={setDim(k)} />
        ))}
        {item.measure !== 'none' && <NumField label={item.measure === 'angle' ? 'Sudut terukur α' : 'Nilai terukur h'} unit={unit} value={h} onChange={setH} />}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {LEVELS.map((lv) => {
          const l = lim?.[lv] ?? null;
          const v = l && item.measure !== 'none' ? judge(l, measured) : null;
          return (
            <div key={lv} className={cx('rounded-xl border px-2 py-2', v === true ? 'border-emerald-200 bg-emerald-50' : v === false ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-slate-50')}>
              <p className="text-[11px] font-semibold text-slate-500">
                Level {lv} · {LEVEL_GRADE[lv]}
              </p>
              <p className="text-sm font-extrabold tabular-nums text-slate-900">{l ? limitText(l, unit) : '—'}</p>
              {v !== null && <p className={cx('text-[11px] font-semibold', v ? 'text-emerald-700' : 'text-red-700')}>{v ? 'Memenuhi' : 'Tidak memenuhi'}</p>}
            </div>
          );
        })}
      </div>
      {lim === null && <p className="mt-2 text-xs text-slate-600">Isi tebal t (min. 0,5 mm){item.needs.length ? ' dan ukuran lain di atas' : ''} untuk melihat batas.</p>}
      <Note>Uji welder dan uji prosedur dinilai level B, kecuali excess weld metal, excess penetration, convexity, dan throat berlebih: level C. Cacat dalam (<i>internal imperfections</i>: pori, inklusi, <i>lack of fusion</i> pada RT/UT) dan cacat ganda ada di Annex F, belum dihitung di sini.</Note>
    </Block>
  );
}
