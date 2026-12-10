'use client';

import React from 'react';
import { Block } from '../parts';

/* Pengingat Inclining test (BKI R-31). Hanya baca: tanpa isian dan tanpa hitungan.
   Checklist yang bisa dicentang per proyek ada di Bangunan Baru, Tahapan 3D, item Inclining test. */
const POINTS: { title: string; items: string[] }[] = [
  {
    title: 'Sebelum uji',
    items: [
      'Instruksi uji (tanggal dan lokasi, penanggung jawab, stabilitas, beban, skema posisi beban) diserahkan ke BKI sebelum uji.',
      'Siapkan: general arrangement, tank capacity plan, hydrostatic curves, lokasi draft marks.',
      'Prosedur R-31 berstatus rekomendasi. Alternatif setara (mis. Annex 1 IS Code 2008) boleh diterima BKI.',
    ],
  },
  {
    title: 'Kondisi kapal dan tangki',
    items: [
      'Kapal sedekat mungkin dengan selesai. Bobot kurang ≤ 2% dan bobot lebih ≤ 4% dari lightship (di luar ballast cair); kapal kecil boleh lebih.',
      'Bersih dari sisa muatan, bilge kering, hanya peserta uji di kapal, semua benda diikat.',
      'Tangki penuh atau kosong. Sounding dan densitas dicatat, tidak ada kantong udara, sambungan antar tangki ditutup.',
    ],
  },
  {
    title: 'Tambatan dan lingkungan',
    items: [
      'Tali tambat kendur, kedalaman air cukup, gangway dilepas, kabel dan selang ke darat seminimal mungkin dan kendur.',
      'Tenang dan terlindung. Bila ada arus pasang surut, uji saat slack tide. Tunda bila angin, gelombang, atau arus mengurangi ketelitian.',
    ],
  },
  {
    title: 'Beban dan instrumen',
    items: [
      'Beban padat, minimal 4 beban atau set, simetris, bernomor, sudah ditimbang. Heel 1° sampai 4° tiap sisi.',
      'Minimal 2 perangkat ukur (disarankan 3), satu di antaranya pendulum atau U-tube. Defleksi minimal 15 cm tiap sisi.',
      'Kapal tegak sebelum uji (list awal ≤ 0,5°). GM awal perkiraan minimal 0,20 m.',
    ],
  },
  {
    title: 'Saat dan setelah uji',
    items: [
      'Ukur sarat dan freeboard sebelum dan sesudah uji (haluan, buritan, midship kedua sisi). Plot dua garis air, harus berimpit.',
      'Ambil sampel air untuk densitas. Catat cuaca: angin, sea state, suhu udara dan air.',
      'Plot heel terhadap momen: titik di sekitar garis lurus lewat titik asal. Periksa dan koreksi sebelum pemindahan berikutnya.',
      'Laporan oleh Builder/Owner, ditandatangani Surveyor, diserahkan ke BKI sebagai dasar persetujuan informasi stabilitas.',
    ],
  },
];

export default function IncliningGroup() {
  return (
    <Block title="Pengingat Inclining test" formula="BKI R-31 Recommended procedure for inclining test">
      <div className="space-y-4">
        {POINTS.map((g) => (
          <div key={g.title}>
            <p className="text-xs font-bold text-slate-700">{g.title}</p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
              {g.items.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">Checklist per proyek: Bangunan Baru, Tahapan 3D, item Inclining test.</p>
    </Block>
  );
}
