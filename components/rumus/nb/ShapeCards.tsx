'use client';

import React from 'react';
import { BlockDimensions, KeelPanel, LevellingPanel, MainDimensions } from './FabricationCalcs';
import { Card } from './VisualCards';

/* Dimensional, Keel deflection, Levelling: ringkasan Rec. 47 Tabel 6.6, 6.8, 6.9 dulu, kalkulator di dalam kartu. */

const Intro = ({ text }: { text: string }) => <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{text}</p>;

export function DimensionalCards() {
  return (
    <section className="space-y-3">
      <Intro text="Tabel 6.9 hanya memuat Standard: nilai di luar itu diputuskan Kelas. Tabel 6.6 memuat Standard dan Limit per jenis block. Kedua tabel tidak bergambar; sketsa di sini hanya ilustrasi." />
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-2">
        <Card sk="sMain" title={<>Dimensi utama kapal (<i>main dimensions</i>): L, B, D</>} sum="Standard ± X/1000 mm (X dalam mm), tanpa Limit" fix="Berlaku L ≥ 100 m, B ≥ 15 m di upper deck, D ≥ 10 m sampai upper deck." refText="Rec. 47 Tabel 6.9 (hlm. 20)">
          <MainDimensions />
        </Card>
        <Card sk="sBlock" title={<>Perakitan blok (<i>block assembly</i>)</>} sum="Flat: L/B ± 4 / ± 6, distortion ± 10 / ± 20, squareness ± 5 / ± 10, interior 5 / 10 mm" fix="Curved: L/B ± 4 / ± 8, squareness ± 10 / ± 15 mm, diukur sepanjang girth." refText="Rec. 47 Tabel 6.6 (hlm. 17 dan 18)">
          <BlockDimensions />
        </Card>
      </ul>
    </section>
  );
}

export function KeelCards() {
  return (
    <section className="space-y-3">
      <Intro text="Semua baris Tabel 6.8 hanya punya Standard. Nilai di luar Standard diputuskan oleh Kelas." />
      <ul className="grid gap-2">
        <Card sk="sKeel" more={["sBhd", "sFore", "sAft", "sFloor"]} title={<>Lendutan lunas (<i>keel deflection</i>) dan bentuk lambung</>} sum="Seluruh panjang ± 50 mm per 100 m terhadap garis keel sighting" fix="Antar sekat ± 15, cocking-up fore ± 30, aft ± 20, rise of floor ± 15 mm (dari garis desain)." refText="Rec. 47 Tabel 6.8 (hlm. 19)">
          <KeelPanel />
        </Card>
      </ul>
    </section>
  );
}

export function LevellingCards() {
  return (
    <section className="space-y-3">
      <Intro text="Rec. 47 tidak menjelaskan cara mengukur twist: ikuti metode galangan di ITP dan catat metodenya. Sketsa hanya ilustrasi." />
      <ul className="grid gap-2">
        <Card sk="sTwist" title={<>Puntiran (<i>twist</i>) dan pelat atas-bawah, <i>cubic assembly</i></>} sum="Twist flat ± 10 / ± 20 · curved ± 15 / ± 25 mm" fix="Pelat atas-bawah: flat ± 5 / ± 10, curved ± 7 / ± 15 mm (Standard / Limit)." refText="Rec. 47 Tabel 6.6 (hlm. 17 dan 18)">
          <LevellingPanel />
        </Card>
      </ul>
    </section>
  );
}
