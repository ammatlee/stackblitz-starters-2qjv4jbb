'use client';

import React, { useState } from 'react';
import { Chip } from '../../Controls';
import { num } from '../../../lib/classValidity/dateUtils';
import { checkFilletSize, checkReinforcement, checkToeAngle, checkUndercut } from '../../../lib/fabricationRules';
import { NumField } from '../parts';
import { ActionNote, Result } from './FabricationCalcs';
import { Sketch } from './FitUpCards';
import type { Sk } from './FitUpCards';

/* Visual las: profil las Rec. 47 Tabel 8.5 (batas) dan 9.9 (perbaikan), pola kartu seperti Fit-up. */

export function Card({ sk, more, title, sum, fix, refText, children }: { sk: Sk; more?: Sk[]; title: React.ReactNode; sum: string; fix: string; refText: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">
        <div className="flex min-w-0 justify-center rounded-lg bg-slate-50 p-2 sm:justify-start"><Sketch k={sk} /></div>
        <div className="min-w-0 break-words text-xs [overflow-wrap:anywhere]">
          <p className="text-sm font-bold leading-snug text-slate-900">{title}</p>
          <p className="mt-1 tabular-nums leading-relaxed text-slate-800">{sum}</p>
          <p className="mt-1 leading-relaxed text-slate-600">{fix}</p>
          <p className="mt-1 text-[11px] text-slate-400">{refText}</p>
        </div>
      </div>
      {more && (
        <div className="mt-2 flex min-w-0 flex-wrap items-start gap-2 border-t border-slate-100 pt-2">
          {more.map((m) => <Sketch key={m} k={m} small />)}
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="mt-2 text-xs font-semibold text-teal-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600">
        {open ? 'Tutup cek angka' : 'Cek angka'}
      </button>
      {open && <div className="mt-2 border-t border-slate-100 pt-2">{children}</div>}
    </li>
  );
}

function ButtProfile() {
  const [th, setTh] = useState('');
  const [h, setH] = useState('');
  const r = checkToeAngle('butt', num(th));
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <NumField label="Toe angle θ" unit="°" value={th} onChange={setTh} />
        <NumField label="Reinforcement h" unit="mm" value={h} onChange={setH} />
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Result check={r} unit="°" label="Toe angle" action={r.action} />
        <Result check={checkReinforcement(num(h))} label="Reinforcement" />
      </div>
      <ActionNote text={r.action} band={r.band} />
    </>
  );
}

function FilletToe() {
  const [th, setTh] = useState('');
  const r = checkToeAngle('fillet', num(th));
  return (
    <>
      <NumField label="Toe angle θ" unit="°" value={th} onChange={setTh} />
      <div className="mt-2"><Result check={r} unit="°" action={r.action} /></div>
      <ActionNote text={r.action} band={r.band} />
    </>
  );
}

function FilletSize() {
  const [d, setD] = useState('');
  const [m, setM] = useState('');
  const r = checkFilletSize(num(d), num(m));
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <NumField label="Desain (sd atau ad)" unit="mm" value={d} onChange={setD} />
        <NumField label="Terukur (s atau a)" unit="mm" value={m} onChange={setM} />
      </div>
      <div className="mt-2"><Result min check={r} action={r.action} /></div>
      <ActionNote text={r.action} band={r.band} />
    </>
  );
}

function Undercut() {
  const [kind, setKind] = useState<'butt' | 'fillet'>('butt');
  const [strength, setStrength] = useState(true);
  const [d, setD] = useState('');
  const r = checkUndercut(kind, strength, num(d));
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Chip selected={kind === 'butt'} onClick={() => setKind('butt')}>Butt</Chip>
        <Chip selected={kind === 'fillet'} onClick={() => setKind('fillet')}>Fillet</Chip>
        {kind === 'butt' && <Chip selected={strength} onClick={() => setStrength(!strength)}>{strength ? 'Strength member' : 'Lainnya'}</Chip>}
      </div>
      <div className="mt-2"><NumField label="Kedalaman D" unit="mm" value={d} onChange={setD} /></div>
      <div className="mt-2"><Result check={r} action={r.action} /></div>
      <ActionNote text={r.action} band={r.band} />
    </>
  );
}

export default function VisualCards() {
  return (
    <section className="space-y-2">
      <ul className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-2">
        <Card sk="btoe" title={<>Las tumpul (<i>butt weld</i>): sudut kaki las (<i>toe angle</i>) dan <i>reinforcement</i></>} sum="Standard θ ≤ 60°, h ≤ 6 mm · Limit θ ≤ 90°" fix="θ > 90°: gerinda, dan las bila perlu, hingga θ ≤ 90°." refText="Rec. 47 Tabel 8.5 (hlm. 31) dan 9.9 (hlm. 42)"><ButtProfile /></Card>
        <Card sk="ftoe" title={<>Las sudut (<i>fillet weld</i>): sudut kaki las (<i>toe angle</i>)</>} sum="Limit θ ≤ 90°" fix="Di area tegangan tinggi atau rawan lelah (fatigue), Kelas dapat meminta sudut lebih kecil. θ > 90°: gerinda dan las." refText="Rec. 47 Tabel 8.5 dan 9.9"><FilletToe /></Card>
        <Card sk="fleg" title={<>Las sudut (<i>fillet weld</i>): panjang kaki s (<i>leg</i>) dan tebal leher a (<i>throat</i>)</>} sum="Limit s ≥ 0,9 sd, a ≥ 0,9 ad (las pendek)" fix="Jika kurang: tambahkan lapisan las; panjang short bead minimum menurut Tabel 9.14." refText="Rec. 47 Tabel 8.5 dan 9.9"><FilletSize /></Card>
        <Card sk="bund" more={['fund']} title={<>Takik las (<i>undercut</i>)</>} sum="Limit butt D ≤ 0,5 (strength) / 0,8 · fillet D ≤ 0,8 mm" fix="Sampai 1 mm: gerinda halus lokal atau isi las. > 1 mm: isi las." refText="Rec. 47 Tabel 8.5 dan 9.9"><Undercut /></Card>
      </ul>
      <p className="text-[11px] text-slate-500">Batas cacat ISO 5817 untuk uji welder dan WPS ada di grup Welding.</p>
    </section>
  );
}
