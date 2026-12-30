/**
 * Rincian terstruktur untuk baris di tab Pengujian: metode, standar, lingkup, batas terima, pelaksana, dan apa yang
 * belum tersedia. Isinya hanya yang tertulis di Rules yang sudah dibaca (Vol.III Juli 2026, Vol.W) dan di catatan
 * rujukan prosedur; yang belum ada ditulis di `missing` supaya terlihat, bukan dikarang.
 * Kunci: `${id prosedur}|${grup atau kosong}|${nama uji}` persis seperti di materialProcedures.ts.
 */
export type TestDetail = {
  /** Metode uji, mis. MT, PT, UT, RT, hidrostatik. */
  method?: string;
  /** Standar atau pasal Rules yang menjadi dasar metode atau batas terima. */
  standard?: string;
  /** Lingkup atau jumlah: zona, persentase, jumlah unit. */
  extent?: string;
  /** Batas terima (acceptance criteria). */
  acceptance?: string;
  /** Pelaksana atau saksi. */
  by?: string;
  /** Yang belum ada di dokumen yang tersedia, dan dokumen yang diperlukan. */
  missing?: string;
  /** Nama baris di tab Checklist yang berkaitan dengan uji ini. */
  checklist?: string;
};

export const testKey = (procedureId: string, group: string | undefined, name: string) => `${procedureId}|${group ?? ''}|${name}`;

const NDT_BY_MATERIAL = 'Inspection body pabrik yang independen dari bagian produksi (bersertifikat ISO 9001 atau terakreditasi ISO/IEC 17025); personel menurut ISO 9712 (atau SNT-TC-1A bila diterima BKI); laporan dan sertifikat EN 10204-3.1 diserahkan ke surveyor, yang hadir menurut kebijakannya. UT atau MT/PT oleh surveyor hanya dengan kesepakatan khusus (Vol.V Sec. 3 C, D, F.3, G)';
const NDT_BY_WELD = 'Bagian pengujian atau pengawas las bengkel (inspection schedule wajib); keputusan akhir membiarkan atau memperbaiki cacat ada pada Surveyor BKI; bila ada cacat besar, lingkup diperluas: dua bagian las sama panjang tambahan untuk tiap bagian yang diperbaiki (Vol.VI Sec. 10 D, G.3.1, H.2)';
const PRESS_HOLD = 'Waktu tahan dan kriteria lulus tidak ditulis di Vol.III Sec. 14 A.6.2; ikuti prosedur uji pabrik yang disetujui atau Vol.V.';
const A62 = 'pp = 1,5 × pc; di atas 200 bar tidak perlu melebihi pc + 100 bar.';

export const TEST_DETAILS: Record<string, TestDetail> = {
  // ───────── NDT ─────────
  'C-H03E||NDT': {
    method: 'VT, MT, PT, UT, atau RT menurut jenis komponen',
    standard: 'Vol.V Sec. 7 G dan H (Tabel 7.14); metode umum Vol.V Sec. 3',
    extent: 'Tabel 7.14: stern, propeller shaft-nut, rudder horn, rudder coupling: VT, MT (PT boleh), UT, RT; shaft bracket dan tiller: VT, MT (PT boleh), UT; valve casing kelas I DN ≥ 100: VT, MT, RT acak sesuai rencana uji',
    by: NDT_BY_MATERIAL,
    missing: 'Zona inspeksi dan batas terima ada di Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4 R-69 (belum tersedia; unggah Vol.AC).',
  },
  'C-H05E||NDT': {
    method: 'Uji otomatis seluruh panjang dan penampang: UT, arus eddy, flux leakage, atau RT',
    standard: 'Vol.V Sec. 5 B.4.6, C.4.7, D.4.7, E.4.7; ISO 10893-1',
    extent: 'Seluruh panjang pipa oleh pabrik. Ujung pipa yang tidak teruji otomatis diuji UT manual atau semi-otomatis, atau dipotong',
    acceptance: 'Pipa umum (B.4.6): tanpa las ISO 10893-10 kategori U2 subkategori C atau ISO 10893-3 F2. Las tekan KI-R 360 dan 410: ISO 10893-2 E3, ISO 10893-3 F3, ISO 10893-10 U3 C, atau ISO 10893-11 U3; KI-R 490: ISO 10893-10 U2 C. Las fusi KI-R 360 dan 410: ISO 10893-11 U3 atau ISO 10893-6 R2; KI-R 490: ISO 10893-11 U2 atau ISO 10893-6 R2. Material dasar ISO 10893-9 U2; ujung pipa ISO 10893-8, laminasi keliling > 6 mm dalam 25 mm terakhir tidak boleh; tepi pelat 15 mm dari las ISO 10893-9 atau -8 U2. Pipa suhu tinggi (C.4.7): tanpa las dan las tekan ISO 10893-10 U2 C; las fusi ISO 10893-12 U2 atau ISO 10893-6 R2',
    by: NDT_BY_MATERIAL,
  },
  'C-H06E||NDT (MT/PT dan UT)': {
    method: 'VT; MT atau PT untuk retak permukaan; UT',
    standard: 'Vol.V Sec. 6 I (daftar komponen); metode umum Vol.V Sec. 3',
    extent: 'Rudder stock dan pintle: VT; MT atau PT bila diameter minimum ≥ 100 mm; UT bila diameter minimum ≥ 200 mm',
    by: NDT_BY_MATERIAL,
    missing: 'Zona inspeksi dan tingkat penerimaan ada di Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4 R-68 (Vol.V Sec. 6 H, J, K mengarah ke sana; belum tersedia).',
  },
  'C-H07E||NDT (MT/PT dan UT)': {
    method: 'UT dan uji retak permukaan (MT atau PT)',
    standard: 'Vol.VI Sec. 12 I.6.5 dan Tabel 12.10; Sec. 10 K sampai N',
    extent: 'Sambungan coupling horizontal ke badan rudder dan ke rudder stock: UT 100 % dan uji retak permukaan 100 %',
    acceptance: 'Kelas mutu las 1, yaitu ISO 5817 level B. RT: ISO 10675-1 level 1. MT: ISO 23278 level 2X. PT: ISO 23277 level 2X. UT: batas perbaikan Tabel 10.7 (tingkat registrasi Tabel 10.6)',
    by: NDT_BY_WELD,
  },
  'C-H09E||NDT (PT/MPI, UT)': {
    method: 'VT dan MT pada daerah palm sebelum uji beban; UT pada jangkar HHP dan VHHP',
    standard: 'Vol.V Sec. 12 F.2 dan F.4 (Tabel 12.2)',
    extent: 'Sebelum uji beban: semua jangkar, daerah palm bertegangan tinggi. UT khusus HHP dan VHHP: area bekas riser, gating system, dan las perbaikan. Setelah proof load (Tabel 12.2): feeder dan riser PT atau MT dan UT; semua permukaan coran PT atau MT; area acak UT; las perbaikan dan las fabrikasi PT atau MT',
    acceptance: 'VT: quality level 2 menurut DIN EN 1370. MT: SM2, LM2, AM2 menurut EN 1369. UT jangkar HHP dan VHHP: EN 12680-1 level 2, bila tidak disepakati lain. Cacat dibuang dengan gerinda atau las, lalu diuji ulang sebelum uji beban',
    by: NDT_BY_MATERIAL,
  },
  'C-M01E||NDT (MT/PT dan UT)': {
    method: 'VT; MT atau PT untuk retak permukaan; UT',
    standard: 'Vol.V Sec. 6 I (daftar komponen); metode umum Vol.V Sec. 3',
    extent: 'Poros propeller, intermediate, dan thrust: VT; MT atau PT bila diameter minimum ≥ 100 mm; UT bila diameter minimum ≥ 200 mm',
    by: NDT_BY_MATERIAL,
    missing: 'Zona inspeksi dan tingkat penerimaan ada di Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4 R-68 (belum tersedia).',
    checklist: 'NDT (MT/PT dan UT)',
  },
  'C-M03E||Uji retak permukaan (PT)': {
    method: 'PT menurut ISO 3452-1; untuk baja cor stainless martensitik MT menurut ISO 9934-1 boleh menggantikan PT',
    standard: 'Vol.V Sec. 16 I dan J (paduan tembaga cor); Sec. 17 I dan J (baja cor stainless); zona keparahan Sec. 16 H dan Sec. 17 H',
    extent: 'Zona A, B, C seluruhnya. Zona A di hadapan surveyor; zona B dan C oleh pabrik dan boleh disaksikan bila diminta. Area yang diperbaiki (gerinda, las, pelurusan) diuji ulang; las perbaikan selalu dinilai sebagai zona A. VT 100 % oleh pabrik, VT umum oleh surveyor',
    acceptance: 'Per area acuan 100 cm² (sisi maks. 250 mm); indikasi relevan > 1,5 mm. Zona A: total maks. 7; non-linear maks. 5 (≤ 4 mm), linear maks. 2 (≤ 3 mm), aligned maks. 2 (≤ 3 mm). Zona B: total maks. 14; non-linear 10 (≤ 6 mm), linear 4 (≤ 6 mm), aligned 4 (≤ 6 mm). Zona C: total maks. 20; non-linear 14 (≤ 8 mm), linear 6 (≤ 6 mm), aligned 6 (≤ 6 mm) (Tabel 16.3 dan 17.3)',
    by: NDT_BY_MATERIAL,
    missing: 'RT dan UT hanya bila diminta BKI atau pabrik; tingkat penerimaannya disepakati menurut standar yang diakui.',
  },
  'C-M05E||NDT sambungan las (MT/PT dan UT)': {
    method: 'MT atau PT, dan UT',
    standard: 'Vol.VI Sec. 10 G.2.1 dan K sampai N; batas imperfeksi las baja ISO 5817 (Annex F)',
    acceptance: 'Level kualitas ISO 5817 B, C, atau D mengikuti gambar yang disetujui. RT: ISO 10675-1 level 1, 2, 3. MT: ISO 23278 level 2X (B dan C) atau 3X (D). PT: ISO 23277 level 2X (B dan C) atau 3X (D). UT: ISO 11666 dengan Tabel 10.6 dan 10.7',
    by: NDT_BY_WELD,
    missing: 'Lingkup per sambungan tidak disebut; ikuti gambar yang disetujui dan inspection schedule.',
    checklist: 'NDT sambungan las (MT/PT dan UT)',
  },
  'C-M07E||NDT': {
    method: 'RT pada las memanjang dan keliling; uji retak permukaan; UT atau RT acak bila v ≤ 0,85',
    standard: 'Vol.VI Sec. 14 I.4.1.2 sampai 4.1.4',
    extent: 'v > 0,85: RT 100 % las memanjang dan 25 % las keliling, uji retak permukaan min. 10 %; semua las weld-in component dan reinforcing plate di sekitar cutout diuji retak permukaan seluruh panjang; las nozzle dengan diameter dalam ≥ 120 mm dan tebal penampang > 15 mm: RT atau UT. v ≤ 0,85: manufaktur menguji acak sekitar 2 % las memanjang (10 % bila tebal > 15 mm) dengan RT atau UT, termasuk pertemuan las memanjang dan keliling',
    acceptance: 'Tidak boleh ada cacat besar: retak, lack of sidewall fusion, dan penetrasi akar kurang pada las satu sisi. Cacat lain (pori, terak) dinilai menurut kode yang diakui, mis. ASME BPVC Sec. VIII',
    by: 'Manufaktur; hasil disajikan ke surveyor saat pemeriksaan bejana. Penggantian RT dengan UT harus disetujui BKI lebih dulu',
    checklist: 'NDT las bejana',
  },
  'C-M09E|Tooth coupling|NDT': {
    method: 'MT atau PT',
    standard: 'Vol.III Sec. 5 G.1.4',
    extent: 'Zona surface-hardened bertegangan tinggi dan permukaan shrinkage',
    by: 'Manufaktur menerbitkan Manufacturer Inspection Certificate; kopling penggerak kapal, generator set, dan thruster melintang (≥ 100 kW) diserahkan ke BKI untuk inspeksi akhir',
    missing: 'Vol.III Sec. 5 G.1.4 tidak menyebut batas terima numerik; perlu standar pabrik yang disetujui BKI (Vol.V Sec. 3 B.2).',
    checklist: 'Crack detection (MT/PT) zona hardened dan shrinkage',
  },
  'C-M09E|Flange dan clamp-type|NDT': {
    missing: 'Vol.III Sec. 5 G.3 hanya mengarahkan dimensi ke Sec. 4 dan tidak memuat ketentuan NDT. Periksa kembali rujukan ITS untuk jenis kopling ini.',
  },
  'C-M09E|Clutch|NDT dan inspeksi akhir': {
    method: 'MT atau PT',
    standard: 'Vol.III Sec. 5 G.4.4',
    extent: 'Zona surface-hardened dan permukaan shrinkage',
    by: 'Clutch penggerak kapal, generator set, dan thruster melintang diserahkan ke BKI untuk inspeksi akhir dan, bila perlu, uji fungsi dan kekedapan',
    missing: 'Batas terima tidak disebut di Vol.III Sec. 5 G.4.4; perlu standar pabrik yang disetujui BKI (Vol.V Sec. 3 B.2).',
    checklist: 'Crack detection (MT/PT) zona hardened dan shrinkage',
  },
  'C-M10E||NDT': {
    method: 'VT, MT atau PT, dan UT',
    standard: 'Vol.V Sec. 6 D.7.8 dan Sec. 6 I (daftar komponen); metode umum Vol.V Sec. 3',
    extent: 'Roda gigi, poros gigi, pinion, dan rim roda: VT; MT atau PT; UT bila diameter minimum ≥ 200 mm',
    by: NDT_BY_MATERIAL,
    missing: 'Zona inspeksi dan tingkat penerimaan ada di Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4 R-68 (belum tersedia).',
    checklist: 'NDT tempa roda gigi',
  },
  'C-M13E||NDT': {
    missing: 'Perlu dokumen Guidance for Design, Construction and Testing Pump Sec. 3.A; belum tersedia.',
  },
  'C-M14E||NDT (VT, MT, UT)': {
    method: 'VT, MT (PT boleh menggantikan MT), dan UT; RT tidak disyaratkan untuk tiller',
    standard: 'Vol.V Sec. 7 G dan H Tabel 7.14; metode umum Vol.V Sec. 3',
    extent: 'Tiller dan komponen baja cor lain di Tabel 7.14 (mis. rudder bearing: VT dan MT; rudder shaft: VT, MT, UT)',
    by: NDT_BY_MATERIAL,
    missing: 'Zona inspeksi dan tingkat penerimaan ada di Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4 R-69 (belum tersedia).',
    checklist: 'NDT tiller dan komponen baja cor (VT, MT, UT)',
  },
  'C-M18E||NDT sambungan las (UT, MT/PT)': {
    method: 'UT, MT atau PT',
    standard: 'UT menurut ISO 17640, karakterisasi ISO 23279, tingkat penerimaan ISO 11666 (Vol.VI Sec. 10 L.1.1); evaluasi Sec. 10 G.2.1',
    extent: 'Per kasus menurut Vol.VI Sec. 12 I.6.13; uji retak permukaan menurut I.6.11; coran yang dilas: MT dan UT atau RT sesuai gambar atau saat persetujuan prosedur las',
    acceptance: 'Level kualitas ISO 5817 B, C, atau D yang ditetapkan di inspection schedule (Sec. 10 G.2.2). UT: batas perbaikan Tabel 10.7. MT: ISO 23278 level 2X (B dan C) atau 3X (D). PT: ISO 23277 level 2X atau 3X. RT: ISO 10675-1 level 1, 2, 3',
    by: NDT_BY_WELD,
    missing: 'Level B, C, atau D untuk stern tube tidak disebut di pasalnya; ditetapkan di inspection schedule.',
    checklist: 'NDT sambungan las, bila fabrikasi las',
  },

  // ───────── Uji tekan, kekedapan, dan uji tipe ─────────
  'C-M05E||Uji tekan dan kekedapan': {
    method: 'Uji hidrostatik komponen bertekanan dan uji kekedapan',
    standard: 'Vol.III Sec. 14 A.6.2',
    extent: 'Semua komponen bertekanan; pipa, valve, dan fitting menurut Sec. 11 B.4 dan T.5',
    acceptance: A62,
    missing: PRESS_HOLD,
    checklist: 'Uji tekan',
  },
  'C-M14E||Uji tekan dan kekedapan': {
    method: 'Uji hidrostatik komponen bertekanan dan uji kekedapan',
    standard: 'Vol.III Sec. 14 A.6.2',
    extent: 'Semua komponen bertekanan; pipa, valve, dan fitting menurut Sec. 11 B.4 dan T.5',
    acceptance: A62,
    missing: PRESS_HOLD,
    checklist: 'Uji tekan komponen',
  },
  'C-M14E||Final inspection dan uji operasional': {
    standard: 'Vol.III Sec. 14 A.6.3',
    extent: 'Tiap unit',
    acceptance: 'Overload protection disetel; bila pabrik tidak punya fasilitas, uji penuh di kapal dengan uji fungsi tanpa beban di pabrik',
    checklist: 'Final inspection, uji tekan, uji operasi',
  },
  'C-M12E||Uji tekan': {
    standard: 'Vol.W Sec. 3 L.3.3; Vol.III Sec. 14 A.6.2',
    extent: 'Tiap unit setelah tipe disetujui',
    acceptance: A62,
    by: 'Disaksikan surveyor bila daya penggerak ≥ 50 kW (Vol.III Sec. 14 A.6.1.3)',
    checklist: 'Uji tekan komponen bertekanan',
  },
  'C-M12E||Type test (sudah type approved)': {
    method: 'Pressure test, performance, continuous running, vibration, temperature rise, relief valve; lalu overhaul',
    standard: 'Vol.W Sec. 3 L.2',
    extent: 'Satu unit per tipe dari lini produksi; power unit steering gear representatif: running test minimal 100 jam (L.2.3)',
    acceptance: 'Tanpa pemanasan abnormal atau getaran berlebih; komponen utama diperiksa setelah dibongkar. 100 jam boleh dibebaskan bila terbukti andal di pelayaran',
    checklist: 'Type test (skema sertifikasi alternatif, produksi massal; tipe gear, screw, vane, piston)',
  },
  'C-M07E||Uji tekan hidrostatik': {
    method: 'Uji hidrostatik',
    standard: 'Vol.III Sec. 8 F.1.2',
    extent: 'Tiap bejana',
    acceptance: 'Tekanan uji 1,5 × MAWP, minimum MAWP + 1 bar; bila tekanan desain lebih tinggi dari MAWP, 1,5 × tekanan desain; tidak ada deformasi permanen',
    checklist: 'Uji hidrostatik',
  },
  'C-M15E||Uji tekan di hadapan surveyor': {
    method: 'Uji hidrolik body; shut-off device juga diuji kekedapannya pada tekanan nominal',
    standard: 'Vol.III Sec. 11 B.4.4',
    extent: 'Valve pipa kelas I dan II',
    acceptance: '1,5 × PR; valve di sisi kapal minimum 5,0 bar',
    checklist: 'Uji hidrolik body',
  },
  'C-M18E||Uji kekedapan hidrolik': {
    method: 'Uji tekan hidrolik, kekedapan',
    standard: 'Vol.III Sec. 4 E.2; Vol.V Sec. 7 B.5.4 (IACS UR W8 8.4)',
    extent: 'Stern tube cor: pada kondisi finished-machined sebelum dipasang, dan setelah dipasang. Stern tube pelat baja las: cukup saat uji tekan ruang lambung yang dilewatinya',
    acceptance: '2,0 bar, ditahan minimal 10 menit; tidak bocor',
    by: 'Di hadapan surveyor',
  },
};

/** Baris yang membahas NDT atau uji retak permukaan. */
export const isNdtTestName = (name: string) => /NDT|retak permukaan/i.test(name);
