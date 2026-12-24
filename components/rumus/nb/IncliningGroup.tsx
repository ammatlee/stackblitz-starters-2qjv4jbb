'use client';

import React from 'react';
import { Block } from '../parts';

/* Pengingat Inclining test (BKI R-31). Hanya baca: tanpa isian dan tanpa hitungan.
   Checklist yang bisa dicentang per proyek ada di Bangunan Baru, Tahapan 3D, item Inclining test. */
const POINTS: { title: React.ReactNode; items: React.ReactNode[] }[] = [
  {
    title: <>Sebelum uji (<i>before the test</i>)</>,
    items: [
      <>Instruksi uji (<i>test instruction</i>: tanggal dan lokasi, penanggung jawab, stabilitas, beban, skema posisi beban) diserahkan ke BKI sebelum uji.</>,
      'Siapkan: general arrangement, tank capacity plan, hydrostatic curves, lokasi draft marks.',
      'Prosedur R-31 berstatus rekomendasi. Alternatif setara (mis. Annex 1 IS Code 2008) boleh diterima BKI.',
    ],
  },
  {
    title: <>Kondisi kapal dan tangki (<i>ship and tank condition</i>)</>,
    items: [
      <>Kapal sedapat mungkin sudah selesai dibangun. Bobot kurang (<i>deductible weight</i>) ≤ 2% dan bobot lebih (<i>surplus weight</i>) ≤ 4% dari berat kapal kosong (<i>lightship</i>), di luar ballast cair; kapal kecil boleh lebih.</>,
      'Bersih dari sisa muatan, bilge kering, hanya peserta uji di kapal, semua benda diikat.',
      'Tangki penuh atau kosong. Sounding dan densitas dicatat, tidak ada kantong udara, sambungan antar tangki ditutup.',
    ],
  },
  {
    title: <>Tambatan dan lingkungan (<i>mooring and environment</i>)</>,
    items: [
      'Tali tambat kendur, kedalaman air cukup, gangway dilepas, kabel dan selang ke darat seminimal mungkin dan kendur.',
      <>Perairan tenang dan terlindung. Jika ada arus pasang surut, uji dilakukan saat <i>slack tide</i>. Tunda jika angin, gelombang, atau arus mengurangi ketelitian.</>,
    ],
  },
  {
    title: <>Beban dan instrumen (<i>test weights and instruments</i>)</>,
    items: [
      'Beban padat, minimal 4 beban atau set, simetris, bernomor, sudah ditimbang. Heel 1° sampai 4° tiap sisi.',
      'Minimal 2 perangkat ukur (disarankan 3), satu di antaranya pendulum atau U-tube. Defleksi minimal 15 cm tiap sisi.',
      <>Kapal tegak sebelum uji (kemiringan awal, <i>initial list</i>, ≤ 0,5°). Perkiraan GM awal minimal 0,20 m.</>,
    ],
  },
  {
    title: <>Saat dan setelah uji (<i>during and after the test</i>)</>,
    items: [
      <>Ukur sarat (<i>draught</i>) dan lambung timbul (<i>freeboard</i>) sebelum dan sesudah uji (haluan, buritan, dan midship pada kedua sisi). Plot kedua garis air; keduanya harus berimpit.</>,
      'Ambil sampel air untuk densitas. Catat cuaca: angin, sea state, suhu udara dan air.',
      'Plot heel terhadap momen: titik di sekitar garis lurus lewat titik asal. Periksa dan koreksi sebelum pemindahan berikutnya.',
      'Laporan oleh Builder/Owner, ditandatangani Surveyor, diserahkan ke BKI sebagai dasar persetujuan informasi stabilitas.',
    ],
  },
];

export default function IncliningGroup() {
  return (
    <Block title={<>Pengingat uji kemiringan (<i>inclining test</i>)</>} formula="BKI R-31 Recommended procedure for inclining test">
      <div className="space-y-4">
        {POINTS.map((g, gi) => (
          <div key={gi}>
            <p className="text-xs font-bold text-slate-700">{g.title}</p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
              {g.items.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">Checklist per proyek: Bangunan Baru, Tahapan 3D, item Inclining test.</p>
    </Block>
  );
}
