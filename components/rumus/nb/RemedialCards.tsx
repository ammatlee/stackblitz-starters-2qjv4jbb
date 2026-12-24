'use client';

import React, { useState } from 'react';
import { Chip } from '../../Controls';
import { num } from '../../../lib/classValidity/dateUtils';
import { BEAD_STEELS, erroneousHole, insertPlate, shortBeadMin } from '../../../lib/remedialRules';
import type { BeadSteel, BeadUse } from '../../../lib/remedialRules';
import { NumField, SelectField } from '../parts';
import { Card } from './VisualCards';

/* Perbaikan umum Rec. 47 Part A (Tabel 9.11–9.14). Perbaikan besar dilaporkan ke Kelas (Sec. 9). */

const Out = ({ children, tone = 'slate' }: { children: React.ReactNode; tone?: 'slate' | 'ok' | 'bad' }) => (
  <div className={`mt-2 rounded-lg border p-2 text-xs ${tone === 'ok' ? 'border-emerald-200 bg-emerald-50' : tone === 'bad' ? 'border-rose-200 bg-rose-50' : 'border-slate-200 bg-slate-50'}`}>{children}</div>
);

function HoleCheck() {
  const [d, setD] = useState('');
  const [strength, setStrength] = useState(true);
  const r = erroneousHole(num(d), strength);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Chip selected={strength} onClick={() => setStrength(true)}>Strength member</Chip>
        <Chip selected={!strength} onClick={() => setStrength(false)}>Lainnya</Chip>
      </div>
      <div className="mt-2"><NumField label={<>Diameter lubang (<i>hole</i>) D</>} unit="mm" value={d} onChange={setD} /></div>
      {r && (
        <Out>
          <ul className="list-disc space-y-1 pl-4">{r.options.map((o) => <li key={o}>{o}</li>)}</ul>
          {r.note && <p className="mt-1 font-semibold text-amber-800">{r.note}</p>}
        </Out>
      )}
    </>
  );
}

function InsertCheck() {
  const [t, setT] = useState('');
  const [l, setL] = useState('');
  const [b, setB] = useState('');
  const r = insertPlate(num(t), num(l), num(b));
  const size = r.okL === null && r.okB === null ? null : r.okL !== false && r.okB !== false;
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <NumField label="Tebal t" unit="mm" value={t} onChange={setT} />
        <NumField label="L" unit="mm" value={l} onChange={setL} />
        <NumField label="B" unit="mm" value={b} onChange={setB} />
      </div>
      {(r.R !== null || size !== null) && (
        <Out tone={size === false ? 'bad' : size ? 'ok' : 'slate'}>
          {r.R !== null && <p>Radius sudut minimum R = {r.R} mm.</p>}
          {size !== null && <p className="font-semibold">{size ? 'Ukuran memenuhi minimum 300 × 300 mm.' : 'Ukuran di bawah minimum 300 mm.'}</p>}
        </Out>
      )}
    </>
  );
}

function BeadCheck() {
  const [steel, setSteel] = useState<BeadSteel>('ht');
  const [use, setUse] = useState<BeadUse>('scar');
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Chip selected={use === 'scar'} onClick={() => setUse('scar')}>Goresan (<i>scar</i>)</Chip>
        <Chip selected={use === 'bead'} onClick={() => setUse('bead')}>Perbaikan jalur las (<i>bead</i>)</Chip>
      </div>
      <div className="mt-2">
        <SelectField label="Jenis baja" value={steel} onChange={(v) => setSteel(v as BeadSteel)}>
          {BEAD_STEELS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </SelectField>
      </div>
      <Out>
        <p className="font-semibold">Panjang short bead minimum {shortBeadMin(steel, use)} mm.</p>
        <p>Preheat 100 ± 25 °C. Short bead yang terlanjur dibuat salah harus digerinda habis.</p>
      </Out>
    </>
  );
}

export default function RemedialCards() {
  return (
    <section className="space-y-3">
      <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        Galangan wajib melaporkan semua perbaikan besar ke Kelas untuk disetujui sesuai instruksi kerja (<i>work instruction</i>) bangunan baru (Rec. 47 Sec. 9). Ceq = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15.
      </p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-2">
        <Card sk="hSpigot" more={['hLap']} title={<>Lubang salah buat (<i>erroneous hole</i>)</>} sum="Strength, D < 200: spigot piece (Ø ≥ 75) atau insert > 300 mm · D ≥ 200: insert plate" fix="Member lain: insert > 300 mm atau lap plate (t1 = t2, overlap ≥ 50 mm)." refText="Rec. 47 Tabel 9.11 (hlm. 44)">
          <HoleCheck />
        </Card>
        <Card sk="hInsert" title={<>Pelat sisipan (<i>insert plate</i>)</>} sum="L dan B minimal 300 mm · R = 5t, minimal 100 mm" fix="Seam insert dilas dulu (1), seam asli dilepas dan dilas ulang minimal 100 mm (2). Built section: L ≥ 300, urutan (1)→(4)." refText="Rec. 47 Tabel 9.12 (hlm. 45)">
          <InsertCheck />
        </Card>
        <Card sk="hSpatter" title={<>Percikan las (<i>weld spatter</i>) dan bekas busur (<i>arc strike</i>)</>} sum="Spatter: buang dengan scraper atau chipping hammer, sebelum dan sesudah blasting" fix="Spatter yang sulit lepas: gerinda sudut tajamnya jadi tumpul. Arc strike pada HT, cast, grade E, TMCP, low temp: buang zona keras dengan gerinda atau overlapped bead." refText="Rec. 47 Tabel 9.13 (hlm. 46) dan 4.2.4.2">
          <Out>
            <p>Pada prinsipnya permukaan las tidak digerinda. Wajib bersih di shell, exposed deck, tangki muatan kimia, air tawar/minum, minyak pelumas dan hidrolik (Sec. 4.2.4.2).</p>
          </Out>
        </Card>
        <Card sk="hBead" title="Short bead" sum="HT/Ceq > 0,36%: ≥ 50 · grade E: ≥ 30 · TMCP/low temp Ceq ≤ 0,36%: ≥ 10 (goresan), ≥ 30 (bead) mm" fix="Preheat 100 ± 25 °C. Bead yang salah dibuat: gerinda habis." refText="Rec. 47 Tabel 9.14 (hlm. 47)">
          <BeadCheck />
        </Card>
      </ul>
    </section>
  );
}
