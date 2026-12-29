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

const PRESS_HOLD = 'Waktu tahan dan kriteria lulus tidak ditulis di Vol.III Sec. 14 A.6.2; ikuti prosedur uji pabrik yang disetujui atau Vol.V.';
const A62 = 'pp = 1,5 × pc; di atas 200 bar tidak perlu melebihi pc + 100 bar.';

export const TEST_DETAILS: Record<string, TestDetail> = {
  // ───────── NDT ─────────
  'C-H03E||NDT': {
    missing: 'Metode, lingkup tiap komponen, dan batas terima ada di Vol.V Sec. 7 B.5.3, I, dan J (belum tersedia di sini; unggah Vol.V Sec. 7).',
  },
  'C-H05E||NDT': {
    missing: 'Metode, lingkup, dan batas terima ada di Vol.V Sec. 5 B.4.6 dan C.4.7 (belum tersedia di sini; unggah Vol.V Sec. 5).',
  },
  'C-H06E||NDT (MT/PT dan UT)': {
    method: 'MT atau PT untuk retak permukaan; UT untuk cacat dalam',
    extent: 'Daftar komponen dan zona inspeksi di Vol.V Sec. 6 I, J, dan K',
    missing: 'Tingkat penerimaan (acceptance level) ada di Vol.V Sec. 6 I, J, K (unggah Vol.V Sec. 6).',
  },
  'C-H07E||NDT (MT/PT dan UT)': {
    method: 'UT dan uji retak permukaan (MT atau PT)',
    standard: 'Vol.VI Sec. 12 I.6.5',
    extent: 'Sambungan coupling horizontal ke badan rudder dan ke rudder stock: UT 100 % dan uji retak permukaan 100 %',
    acceptance: 'Quality grade 1',
    missing: 'Kriteria quality grade 1 ada di Vol.VI Sec. 10 dan 12 (unggah Vol.VI).',
  },
  'C-H09E||NDT (PT/MPI, UT)': {
    method: 'PT atau MPI untuk retak permukaan; UT',
    standard: 'Vol.V Sec. 12 F.2 dan F.4',
    extent: 'UT khusus jangkar HHP dan VHHP cor: area bekas riser, gating, dan hasil perbaikan las',
    missing: 'Batas terima ada di Vol.V Sec. 12 F (unggah Vol.V Sec. 12).',
  },
  'C-M01E||NDT (MT/PT dan UT)': {
    method: 'MT atau PT untuk retak permukaan; UT volumetrik',
    standard: 'Vol.V Sec. 6 B.5.2, I, J, K',
    extent: 'Daftar komponen dan zona inspeksi di Vol.V Sec. 6 I, J, K',
    missing: 'Batas terima di Vol.V Sec. 6 (unggah Vol.V Sec. 6).',
    checklist: 'NDT (MT/PT dan UT)',
  },
  'C-M03E||Uji retak permukaan (PT)': {
    method: 'PT',
    standard: 'Vol.V Sec. 16 I dan Sec. 17 I (Non-Destructive Tests)',
    missing: 'Lingkup dan batas terima ada di Vol.V Sec. 16 I dan Sec. 17 I (unggah Vol.V Sec. 16 dan 17).',
  },
  'C-M05E||NDT sambungan las (MT/PT dan UT)': {
    method: 'MT atau PT, dan UT',
    standard: 'Vol.VI Annex F; batas imperfeksi las baja menurut ISO 5817',
    acceptance: 'ISO 5817 level B, C, atau D, mengikuti gambar yang disetujui',
    missing: 'Lingkup per sambungan tidak disebut; ikuti gambar yang disetujui dan Vol.VI Sec. 10.',
    checklist: 'NDT sambungan las (MT/PT dan UT)',
  },
  'C-M07E||NDT': {
    method: 'RT pada las memanjang dan keliling; uji retak permukaan; UT atau RT acak bila v ≤ 0,85',
    standard: 'Vol.VI Sec. 14 I.4.1.2 atau 4.1.3',
    extent: 'v > 0,85: RT 100 % las memanjang dan 25 % las keliling, uji retak permukaan min. 10 %. v ≤ 0,85: manufaktur menguji acak sekitar 2 % las memanjang (10 % bila tebal > 15 mm)',
    by: 'Manufaktur; las nozzle dan reinforcing plate lihat pasalnya',
    missing: 'Tingkat penerimaan RT dan UT ada di Vol.VI Sec. 10 (unggah Vol.VI Sec. 10).',
    checklist: 'NDT las bejana',
  },
  'C-M09E|Tooth coupling|NDT': {
    method: 'MT atau PT',
    standard: 'Vol.III Sec. 5 G.1.4',
    extent: 'Zona surface-hardened bertegangan tinggi dan permukaan shrinkage',
    by: 'Manufaktur menerbitkan Manufacturer Inspection Certificate; kopling penggerak kapal, generator set, dan thruster melintang (≥ 100 kW) diserahkan ke BKI untuk inspeksi akhir',
    missing: 'Vol.III Sec. 5 G.1.4 tidak menyebut batas terima numerik; perlu Vol.V atau standar pabrik yang disetujui.',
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
    missing: 'Batas terima tidak disebut di Vol.III Sec. 5 G.4.4.',
    checklist: 'Crack detection (MT/PT) zona hardened dan shrinkage',
  },
  'C-M10E||NDT': {
    standard: 'Vol.V Sec. 6 D.7.8 dan Sec. 6 I',
    extent: 'NDT tempa gigi menurut D.7.8',
    missing: 'Metode, zona, dan batas terima ada di Vol.V Sec. 6 D.7.8 dan I (unggah Vol.V Sec. 6).',
    checklist: 'NDT tempa roda gigi',
  },
  'C-M13E||NDT': {
    missing: 'Perlu dokumen Guidance for Design, Construction and Testing Pump Sec. 3.A; belum tersedia.',
  },
  'C-M14E||NDT (VT, MT, UT)': {
    method: 'VT, MT (PT boleh menggantikan MT), dan UT; RT tidak disyaratkan',
    standard: 'Vol.V Sec. 7 H Tabel 7.14',
    extent: 'Tiller dan komponen baja cor yang tercantum di Tabel 7.14',
    missing: 'Batas terima di Vol.V Sec. 7 I dan Vol.AC Sec. 4 R-69 (belum tersedia).',
    checklist: 'NDT tiller dan komponen baja cor (VT, MT, UT)',
  },
  'C-M18E||NDT sambungan las (UT, MT/PT)': {
    method: 'UT, MT atau PT',
    standard: 'UT menurut ISO 17640; tingkat penerimaan menurut ISO 11666 (Vol.VI Sec. 10 L)',
    extent: 'Per kasus menurut Vol.VI Sec. 12 I.6.13; uji retak permukaan menurut I.6.11; coran yang dilas: MT dan UT atau RT sesuai gambar atau saat persetujuan prosedur las',
    missing: 'Level penerimaan ISO 11666 yang dipakai tidak disebut di sumber yang tersedia.',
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
