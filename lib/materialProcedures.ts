/**
 * BKI ITS Part C (Instructions for Surveyors, Material & Components), kelompok H (hull).
 * Cara sertifikasi per produk: uji apa, acuan Rules mana, form laporan, dokumen ke OGS.
 *
 * Sumber: ITS C-H01E … C-H12E (Issue 2, berlaku 1 Jan 2022).
 * Setiap acuan Rules sudah dicocokkan ke Rules for Materials (Pt.1, Vol.V) dan Rules for Machinery Installations (Pt.1, Vol.III), keduanya edisi Juli 2026.
 * Status acuan:
 *  - ok         : cocok dengan Rules edisi Juli 2026 (Vol.V atau Vol.III)
 *  - diperbarui : ITS menyebut nomor lama; yang tampil sudah disesuaikan ke Vol.V Juli 2026
 *  - menunggu   : merujuk Rules lain yang belum dicocokkan (Vol.II, Vol.VI, Vol.AC)
 *  - eksternal  : standar di luar Rules BKI (ISO, ASTM, IACS), dikutip dari ITS apa adanya
 */

export type RefStatus = 'ok' | 'diperbarui' | 'menunggu' | 'eksternal';

export type RuleRef = {
  text: string;
  status: RefStatus;
  note?: string;
  /** Isi acuan berubah pada tanggal ini (YYYY-MM-DD). Sebelumnya berlaku edisi Rules yang lama. */
  effectiveFrom?: string;
};

export type TestRow = {
  /** Sub-kelompok (mis. jenis pipa atau kekuatan baja); kosong bila prosedur hanya punya satu kelompok. */
  group?: string;
  name: string;
  refs: RuleRef[];
};

export type ItemLink = { no: number; kind?: string };

export type Procedure = {
  id: string;
  title: string;
  /** Item Circular 22-SV-185 yang memakai prosedur ini. Kosong bila ITS tidak mengaitkannya ke satu item. */
  items: ItemLink[];
  scope: string;
  /** Jalur non-ACS: syarat sebelum uji. */
  prerequisites: string[];
  tests: TestRow[];
  /** Prosedur ITS lain yang dipakai untuk uji material. */
  materialFrom?: string[];
  retest: RuleRef;
  marking?: string[];
  report: string;
  certificate: string;
  certificateNote?: string;
  ogsDocs: string[];
  /** Langkah ACS khusus bila berbeda dari ACS_STEPS (mis. mesin diesel memakai Type Approval ber-ACS). */
  acsSteps?: string[];
  notes?: string[];
};

/** Rules for Materials (Pt.1, Vol.V) edisi Juli 2026: berlaku untuk kapal yang kontraknya sejak tanggal ini. */
export const VOL_V_EDITION = { label: 'Juli 2026', effective: '2026-07-01' } as const;
/** Perubahan Vol.V Sec. 4 berlaku untuk kontrak atau permohonan sertifikasi produk baja sejak tanggal ini. */
export const SEC4_AMENDMENT_EFFECTIVE = '2027-01-01';

export const SCHEME_LABEL = { 'non-acs': 'Non-ACS', acs: 'ACS' } as const;
export type Scheme = keyof typeof SCHEME_LABEL;

/** Jalur ACS sama untuk seluruh kelompok H: manufaktur punya MPA ber-ACS, surveyor memvalidasi laporan uji pabrik. */
export const ACS_STEPS = [
  'Manufaktur punya Manufacturing Process Approval dengan Alternative Certification Scheme (ACS) dari BKI: cek di OGS atau situs BKI, masih berlaku, surveilans berkala dilakukan sesuai jadwal.',
  'Belum punya persetujuan: lakukan proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
  'Gambar produk sudah disetujui Kantor Pusat bila prosedurnya mensyaratkan gambar.',
  'Evaluasi laporan uji dari manufaktur terhadap acuan Rules yang sama dengan jalur non-ACS. Surveyor memvalidasi laporan, tidak menyaksikan ujinya.',
  'Buat laporan sertifikasi F22.1.01, lalu validasi sertifikat atau MTC yang ditandatangani personel manufaktur.',
  'Unggah ke OGS: F12.1.01, SPS, F22.1.01, sertifikat, dan laporan uji manufaktur.',
] as const;

/** Jalur ACS untuk produk yang memakai Type Approval ber-ACS (kopling, gearbox, valve). */
const ACS_TYPE_APPROVAL: string[] = [
  'Manufaktur punya Type Approval BKI dengan Alternative Certification Scheme (ACS): cek di OGS atau situs BKI, masih berlaku, surveilans berkala dilakukan sesuai jadwal.',
  'Belum punya persetujuan: lakukan proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
  'Evaluasi laporan uji yang ditandatangani manufaktur terhadap acuan di bawah. Surveyor memvalidasi laporan, tidak menyaksikan ujinya.',
  'Buat laporan F22.1.01, lalu validasi sertifikat dan unggah dokumen ke OGS seperti jalur lain.',
];

const ok = (text: string, note?: string): RuleRef => ({ text, status: 'ok', note });
const upd = (text: string, note: string, effectiveFrom?: string): RuleRef => ({ text, status: 'diperbarui', note, effectiveFrom });
const wait = (text: string, note?: string): RuleRef => ({ text, status: 'menunggu', note });
const ext = (text: string, note?: string): RuleRef => ({ text, status: 'eksternal', note });
const v3 = (text: string, note?: string, effectiveFrom?: string): RuleRef => ({ text: `Vol.III ${text}`, status: 'ok', note, effectiveFrom });
const v = (text: string, note?: string, effectiveFrom?: string): RuleRef => ({ text: `Vol.V ${text}`, status: 'ok', note, effectiveFrom });

const RETEST_V = v('Sec. 2 H (retest)');
/** Acuan dari ITS yang merujuk Rules di luar Vol.III dan Vol.V yang sudah dicocokkan (Vol.IV, Vol.W, Pt.6, Pt.7, Vol.II). */
const rw = (text: string, need: string): RuleRef => wait(text, `ITS apa adanya; belum dicocokkan: perlu ${need}.`);
const v4 = (text: string, note?: string): RuleRef => ({ text: `Vol.IV ${text}`, status: 'ok', note });
const wv = (text: string, note?: string): RuleRef => ({ text: `Vol.W ${text}`, status: 'ok', note });
const v2 = (text: string, note?: string): RuleRef => ({ text: `Vol.II ${text}`, status: 'ok', note });
const v6 = (text: string, note?: string): RuleRef => ({ text: `Vol.VI ${text}`, status: 'ok', note });
const DRIVE_MOTOR_NOTE = 'Penggerak (motor listrik > 100 kW) disertifikasi menurut C-E02E; mesin diesel menurut C-M04E.';

const MPA = 'Manufaktur punya Manufacturing Process Approval (MPA) BKI: cek di OGS atau situs BKI, masih berlaku, surveilans berkala sudah dilakukan.';
const MPA_NONE = 'Belum punya MPA: lakukan proses persetujuan dulu (PRO-B-08 dan WI-B-15).';
const DRAWING = 'Gambar produk sudah disetujui Kantor Pusat (Divisi Material dan Komponen). Bila belum, kirim lewat OGS atau BKI Armada.';
const NDT_NOTE = 'NDT oleh personel kompeten; bila pihak ketiga, harus punya Service Supplier Approval BKI yang masih berlaku.';
const WPS = 'WPS dan welder yang dipakai mencakup pengelasan yang dilakukan dan sudah disetujui BKI.';
const BASE_DOCS = ['Application Form (F12.1.01)', 'Survey assignment letter (SPS)', 'Laporan sertifikasi material/produk (F22.1.01)'];
const MAT_BKI = 'Material sudah bersertifikat BKI: uji material tidak diperlukan. Sertifikat klas IACS: boleh dipakai bila kesesuaian sertifikat dan marking material terbukti.';

export const PROCEDURES: Procedure[] = [
  {
    id: 'C-H01E',
    title: 'Steel Plate',
    items: [{ no: 1 }],
    scope: 'Pelat baja kapal: normal strength, higher strength, dan high strength.',
    prerequisites: [MPA, MPA_NONE, 'Perlakuan panas sesuai Tabel 4.5 dan 4.6 (kondisi suplai).', 'Jumlah dan lokasi specimen mengikuti Sec. 4 B.13 dan A.8.2.2; pengujian dengan mesin uji terkalibrasi.'],
    tests: [
      { group: 'Normal strength', name: 'Komposisi kimia', refs: [v('Sec. 4 Tabel 4.2'), ok('Circular No. 12-LM-118 (batas toleransi)')] },
      { group: 'Normal strength', name: 'Uji mekanik', refs: [v('Sec. 4 Tabel 4.7')] },
      { group: 'Higher strength', name: 'Komposisi kimia', refs: [v('Sec. 4 Tabel 4.3'), ok('Circular No. 12-LM-118 (batas toleransi)')] },
      { group: 'Higher strength', name: 'Uji mekanik', refs: [v('Sec. 4 Tabel 4.8')] },
      {
        group: 'High strength',
        name: 'Komposisi kimia',
        refs: [
          upd('Vol.V Sec. 4 Tabel 4.11', 'ITS menyebut Tabel 4.11.1. Isi tabel direvisi (batas Mn untuk baja QT) mulai 1 Jan 2027.', SEC4_AMENDMENT_EFFECTIVE),
          ok('Circular No. 12-LM-118 (batas toleransi)'),
        ],
      },
      {
        group: 'High strength',
        name: 'Uji mekanik',
        refs: [upd('Vol.V Sec. 4 Tabel 4.14', 'ITS menyebut Tabel 4.12 dan 4.13. Di Vol.V Juli 2026, 4.12 adalah nilai Ceq/CET/Pcm dan 4.13 tebal maksimum persetujuan; sifat mekanik ada di 4.14 (direvisi mulai 1 Jan 2027).', SEC4_AMENDMENT_EFFECTIVE)],
      },
      {
        name: 'Permukaan dan dimensi',
        refs: [
          v('Sec. 4 B.7.1', 'Kriteria cacat permukaan diganti mengikuti IACS UR W11 Rev.10 mulai 1 Jan 2027.', SEC4_AMENDMENT_EFFECTIVE),
          v('Sec. 4 Tabel 4.1 (toleransi minus tebal pelat)'),
        ],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'Surveyor menandatangani Mill Test Certificate (MTC) pabrik',
    ogsDocs: [...BASE_DOCS, 'MTC pelat dari pabrik yang sudah divalidasi surveyor', 'Laporan uji tarik dan kimia', 'Laporan inspeksi visual dan dimensi'],
  },
  {
    id: 'C-H02E',
    title: 'Aluminium Product',
    items: [{ no: 1 }, { no: 2 }],
    scope: 'Produk paduan aluminium: pelat, profil, batang pejal, dan pipa.',
    prerequisites: [MPA, MPA_NONE, 'Pengambilan specimen disaksikan surveyor: jumlah, lokasi, dan bentuk mengikuti Sec. 10 A.9.2.1 sampai 9.2.5.', NDT_NOTE],
    tests: [
      { name: 'Komposisi kimia', refs: [v('Sec. 10 Tabel 10.3')] },
      { name: 'Uji tarik', refs: [v('Sec. 10 Tabel 10.4 dan 10.5')] },
      { name: 'Permukaan dan dimensi', refs: [v('Sec. 10 Tabel 10.6, 10.7, dan 10.8 (toleransi tebal bawah)')] },
      { name: 'Uji makro (khusus pipa las)', refs: [ok('Tidak boleh ada cacat lack of fusion')] },
      {
        name: 'Uji korosi (paduan 5xxx temper H116, H32, H321)',
        refs: [v('Sec. 10 A.9.5'), ext('ASTM G66 (ASSET): tanpa exfoliating corrosion, pitting rating PB atau lebih baik'), ext('ASTM G67 (NAMLT): kehilangan berat maksimum 15 mg/cm²')],
      },
    ],
    retest: v('Sec. 10 A.9.6 (retest)'),
    marking: ['Simbol/logo manufaktur', 'Grade dan kode temper', 'Huruf "M" setelah kode temper untuk produk giling yang diuji korosi (contoh: KI AW-5083-H321 M)', 'Nomor heat'],
    report: 'F22.1.01',
    certificate: 'Surveyor menandatangani MTC pabrik',
    ogsDocs: [...BASE_DOCS, 'MTC pelat pabrik yang sudah divalidasi surveyor', 'Laporan uji tarik dan kimia', 'Laporan inspeksi visual dan dimensi', 'Laporan uji makro (bila dilakukan)', 'Laporan uji korosi (bila dilakukan)'],
  },
  {
    id: 'C-H03E',
    title: 'Cast Steel Product',
    items: [],
    scope: 'Baja cor untuk permesinan dan konstruksi lambung, mis. bush stern tube, shaft strut, rudder bearing, coupling.',
    prerequisites: [
      'Foundry punya MPA BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      DRAWING,
      'Surveyor menyaksikan pengecoran dan pengambilan sampel uji. Bila baja dari 2 tungku atau lebih tanpa dicampur di ladle, sampel diambil dari tiap tungku.',
      'Perlakuan panas: full annealed, atau normalizing, atau normalizing + tempering > 550 °C, atau quenching + tempering > 550 °C. Minta bukti rekaman perlakuan panas.',
      NDT_NOTE,
    ],
    tests: [
      { name: 'Komposisi kimia', refs: [v('Sec. 7 B.4.1 dan Tabel 7.1')] },
      { name: 'Uji tarik', refs: [v('Sec. 7 B.5.1 dan Tabel 7.2 sampai 7.4')] },
      { name: 'Uji impak', refs: [v('Sec. 7 B.5.2 dan Tabel 7.2 sampai 7.4')] },
      { name: 'Permukaan dan dimensi', refs: [v('Sec. 7 A.10.3', 'Toleransi dimensi dan geometri terpenuhi; permukaan bersih dari bahan cetakan.')] },
      { name: 'NDT', refs: [v('Sec. 7 B.5.3, Sec. 7 I dan J')] },
      { name: 'Uji kekedapan (produk bertekanan dalam)', refs: [v('Sec. 7 B.5.4', 'Tidak ada kebocoran.')] },
    ],
    retest: RETEST_V,
    marking: ['Grade baja cor', 'Simbol/logo manufaktur', 'Nomor heat atau nomor cor, tanggal cor', 'Nomor specimen', 'Tanggal uji', 'Tekanan uji kekedapan (bila dilakukan)'],
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    certificateNote: 'ITS butir 2.12 menulis F32.1.01 untuk sertifikat non-ACS, sedangkan butir 2.13 menulis F32.1.02. Cek formulir edisi terbaru sebelum mengisi.',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji mekanik dan kimia', 'Laporan uji kekedapan (bila dilakukan)', 'Laporan NDT dan cek dimensi', 'Bukti rekaman perlakuan panas'],
    notes: ['Jumlah specimen menurut berat (Sec. 7 A.10.2): ITS merangkum dalam tabel batch (heat < 4500 kg, > 4500 kg dengan tambahan 1 per 1250 kg, unit > 1000 kg, produk jadi > 10.000 kg). Angka ini belum dicocokkan baris per baris ke Vol.V, jadi belum dijadikan kalkulator.'],
  },
  {
    id: 'C-H04E',
    title: 'Round Bar',
    items: [],
    scope: 'Batang bulat baja karbon, low alloy, dan stainless (bahan poros, tie rod, baut, rudder stock).',
    prerequisites: [MPA, MPA_NONE, 'Perlakuan panas: full annealed, normalized, normalized + tempered ≥ 550 °C, atau quenched + tempered ≥ 550 °C. Minta rekaman perlakuan panas.', 'Surveyor menyaksikan pengambilan specimen: jumlah mengikuti Sec. 6 A.10.2, lokasi mengikuti Fig. 6.1, 6.2, dan 6.3.'],
    tests: [
      { group: 'Baja karbon dan low alloy', name: 'Komposisi kimia', refs: [v('Sec. 6 B.4.1 dan Tabel 6.2')] },
      { group: 'Baja karbon dan low alloy', name: 'Uji tarik', refs: [v('Sec. 6 B.4.2 dan Tabel 6.5 atau 6.6')] },
      { group: 'Baja karbon dan low alloy', name: 'Uji impak', refs: [v('Sec. 6 B.4.3 dan Tabel 6.5 atau 6.6')] },
      { group: 'Baja karbon dan low alloy', name: 'Permukaan dan dimensi', refs: [v('Sec. 6 B.5.3'), ext('Kriteria sesuai standar yang diakui, mis. EN 10060')] },
      { group: 'Stainless', name: 'Komposisi kimia', refs: [v('Sec. 6 G.4.1 dan Tabel 6.11')] },
      {
        group: 'Stainless',
        name: 'Uji tarik, kekerasan, impak',
        refs: [upd('Vol.V Sec. 6 G.5 (uji kekerasan G.5.3)', 'ITS menyebut Tabel 6.12, tetapi Tabel 6.12 tidak ada di Vol.V Juli 2026 (Sec. 6 berhenti di Tabel 6.11). Impak boleh diabaikan untuk suhu desain < -105 °C. Cek ke acuan aslinya.')],
      },
      { group: 'Stainless', name: 'Permukaan dan dimensi', refs: [v('Sec. 6 G.5.4'), ext('Kriteria sesuai standar yang diakui')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.01 (Material Test Certificate)',
    ogsDocs: [...BASE_DOCS, 'Material test certificate (F32.1.01)', 'Laporan uji mekanik dan kimia', 'Mill certificate material', 'Rekaman perlakuan panas'],
  },
  {
    id: 'C-H05E',
    title: 'Steel Pipe',
    items: [{ no: 59 }],
    scope: 'Pipa baja: umum, suhu tinggi, suhu rendah (sub-zero), dan stainless.',
    prerequisites: [
      'Untuk pipa kelas I dan II: manufaktur punya MPA BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Perlakuan panas sesuai Sec. 5 B.2, C.2, D.2, dan E.2.',
      'Surveyor menyaksikan pengambilan specimen sesuai Sec. 5 A.8.',
    ],
    tests: [
      { group: 'Pipa umum', name: 'Komposisi kimia', refs: [v('Sec. 5 B.4 dan Tabel 5.4 atau standar terkait')] },
      { group: 'Pipa umum', name: 'Uji tarik dan impak (impak untuk tebal dinding > 10 mm)', refs: [v('Tabel 5.5 atau standar terkait')] },
      { group: 'Pipa umum', name: 'Uji teknologi (ring test)', refs: [v('Sec. 5 A.8.5')] },
      { group: 'Pipa suhu tinggi', name: 'Komposisi kimia', refs: [v('Sec. 5 C.4 dan Tabel 5.7')] },
      { group: 'Pipa suhu tinggi', name: 'Uji tarik dan impak', refs: [v('Tabel 5.8')] },
      { group: 'Pipa suhu tinggi', name: 'Uji tarik suhu tinggi', refs: [v('Tabel 5.9')] },
      { group: 'Pipa suhu tinggi', name: 'Uji teknologi', refs: [v('Sec. 5 A.8.5')] },
      { group: 'Pipa suhu rendah', name: 'Komposisi kimia', refs: [v('Sec. 5 D.4 dan Tabel 5.13')] },
      { group: 'Pipa suhu rendah', name: 'Uji tarik dan impak', refs: [v('Tabel 5.14')] },
      { group: 'Pipa suhu rendah', name: 'Uji teknologi dan uji korosi', refs: [v('Sec. 5 A.8.5 dan D.3.2')] },
      { group: 'Pipa stainless', name: 'Komposisi kimia', refs: [v('Sec. 5 E dan Tabel 5.17')] },
      { group: 'Pipa stainless', name: 'Uji tarik', refs: [v('Tabel 5.18')] },
      { group: 'Pipa stainless', name: 'Uji impak', refs: [ext('Standar atau spesifikasi terkait yang diakui')] },
      { name: 'Permukaan dan dimensi', refs: [v('Sec. 5 A.8.6')] },
      { name: 'NDT', refs: [v('Sec. 5 B.4.6 (umum), C.4.7 (suhu tinggi)')] },
      {
        name: 'Uji kekedapan',
        refs: [v('Sec. 5 A.8.8', 'Tekanan uji hidrolik standar 80 bar; boleh 50 bar untuk tekanan kerja ≤ 25 bar. Pipa berdinding tipis berdiameter luar besar: tekanan dibatasi agar yield atau 0,2 % proof stress tidak terlampaui.')],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'Surveyor menandatangani MTC pabrik',
    ogsDocs: [...BASE_DOCS, 'MTC pabrik yang sudah divalidasi surveyor', 'Laporan komposisi kimia dan mekanik', 'Laporan uji teknologi', 'Laporan uji kekedapan'],
    notes: ['Baris pipa suhu rendah untuk permukaan, NDT, dan kekedapan kosong di tabel ITS. Vol.V punya ketentuannya sendiri di Sec. 5 D.4.6 sampai D.4.8; jalur yang dipakai perlu dipastikan.'],
  },
  {
    id: 'C-H06E',
    title: 'Rudder Stock',
    items: [{ no: 6 }],
    scope: 'Rudder stock, termasuk yang memakai flange las atau sistem kunci horizontal.',
    prerequisites: [DRAWING, MAT_BKI, WPS + ' (untuk sambungan stock dan flange)', 'Flange tebal ≥ 40 mm: PWHT mengikuti WPS yang dipakai.', NDT_NOTE],
    materialFrom: ['C-H04E (round bar)', 'C-H01E (pelat, untuk tipe kunci horizontal)'],
    tests: [
      {
        name: 'Inspeksi visual dan dimensi',
        refs: [
          upd('Vol.V Sec. 6 H', 'ITS menyebut Sec. 6 H.3. Di Vol.V Juli 2026, Sec. 6 H hanya menunjuk Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4, R-68 untuk NDT komponen tempa. Perlu Vol.AC untuk acuan lengkapnya.'),
          ok('Gambar rudder stock yang disetujui'),
        ],
      },
      { name: 'NDT (MT/PT dan UT)', refs: [v('Sec. 6 I, J, dan K (daftar komponen dan zona inspeksi)')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Gambar rudder stock yang disetujui BKI (bila belum ada di OGS)', 'Sertifikat uji (F32.1.02)', 'Laporan uji material', 'Laporan NDT', 'Laporan inspeksi dimensi', 'Laporan perlakuan panas (bila dilakukan)', 'Mill certificate pelat (tipe kunci horizontal)', 'Mill certificate round bar'],
  },
  {
    id: 'C-H07E',
    title: 'Rudder (termasuk flange dan pintle)',
    items: [{ no: 7 }],
    scope: 'Rudder, termasuk flange dan pintle.',
    prerequisites: [DRAWING, MAT_BKI, WPS, 'Rudder pelat tunggal dengan flange ≥ 40 mm: PWHT mengikuti WPS yang dipakai.', NDT_NOTE],
    materialFrom: ['C-H04E (round bar)', 'C-H01E (pelat)'],
    tests: [
      {
        name: 'Inspeksi visual dan dimensi',
        refs: [
          upd('Vol.V Sec. 6 H', 'ITS menyebut Sec. 6 H.3 (lihat C-H06E): Sec. 6 H sekarang menunjuk Vol.AC Sec. 4, R-68.'),
          ok('Gambar rudder yang disetujui'),
        ],
      },
      { name: 'NDT (MT/PT dan UT)', refs: [v6('Sec. 12 I.6.5', 'Sambungan coupling horizontal ke badan rudder dan ke rudder stock: quality grade 1, UT 100 % dan uji retak permukaan 100 %.')] },
      { name: 'Uji kebocoran (selain rudder pelat tunggal)', refs: [v6('Sec. 12 I.5', 'Uji kebocoran mengikuti Vol.II, sebelum dicat atau disemen. Dengan persetujuan BKI boleh diganti metode lain, mis. udara bertekanan atau vakum.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS)',
    ogsDocs: [...BASE_DOCS, 'Gambar rudder yang disetujui BKI (bila belum ada di OGS)', 'Sertifikat uji (F32.1.02)', 'Laporan uji material (kimia dan mekanik)', 'Laporan NDT (MT/PT dan UT)', 'Laporan inspeksi visual dan dimensi', 'Laporan uji kebocoran', 'Laporan perlakuan panas (bila dilakukan)'],
  },
  {
    id: 'C-H08E',
    title: 'Anchor Chain',
    items: [{ no: 12 }],
    scope: 'Rantai jangkar dan aksesorisnya (grade KI-K1, K2, K3).',
    prerequisites: [
      MPA,
      MPA_NONE,
      'Material rantai berasal dari manufaktur yang juga punya persetujuan BKI.',
      'Perlakuan panas material: rolled steel bar (as rolled); forged steel dan cast steel (normalized, atau normalized + tempered, atau quenched + tempered).',
      'Uji material dilakukan sebelum pembuatan rantai dimulai; tidak perlu bila material sudah bersertifikat BKI.',
      'Sebelum proof load dan breaking load: KI-K1 (KI-K2) tanpa perlakuan panas atau normalized pasca-las; KI-K3 normalized, normalized + tempered, atau quenched + tempered.',
    ],
    tests: [
      { group: 'Rolled steel bar', name: 'Komposisi kimia, uji tarik, uji impak', refs: [v('Sec. 13 A.2.4.5, Tabel 13.1 dan 13.2')] },
      { group: 'Forged steel', name: 'Komposisi kimia', refs: [v('Sec. 13 A.2.4.2', 'Standar atau spesifikasi yang disetujui.')] },
      { group: 'Forged steel', name: 'Uji tarik dan impak', refs: [v('Sec. 13 A.2.4.5 dan Tabel 13.2')] },
      { group: 'Cast steel', name: 'Komposisi kimia', refs: [v('Sec. 13 A.2.5.2', 'Standar atau spesifikasi yang disetujui.')] },
      { group: 'Cast steel', name: 'Uji tarik dan impak', refs: [v('Sec. 13 A.2.5.5 dan Tabel 13.2')] },
      { name: 'Proof load test', refs: [v('Sec. 13 A.4.1 dan Tabel 13.7')] },
      { name: 'Breaking load test', refs: [v('Sec. 13 A.4.1 dan Tabel 13.7')] },
      { name: 'Inspeksi dimensi (setelah proof load)', refs: [v('Sec. 13 A.3.7')] },
      { name: 'Uji tarik dan impak pada rantai (KI-K2 tanpa perlakuan panas, dan KI-K3)', refs: [v('Sec. 13 A.4.3 dan Tabel 13.5')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat rantai (F32.1.02)', 'Laporan uji material', 'Laporan proof load dan breaking load', 'Laporan cek dimensi', 'Bukti rekaman perlakuan panas'],
    notes: ['Specimen tarik dan impak diambil memanjang pada jarak 1/6 diameter dari permukaan batang.'],
  },
  {
    id: 'C-H09E',
    title: 'Anchor',
    items: [{ no: 11 }],
    scope: 'Jangkar normal, HHP, dan VHHP (cor, tempa, rol, dan las).',
    prerequisites: [
      MPA,
      'Jangkar HHP dan VHHP, termasuk swivel shackle: sudah punya Type Approval BKI.',
      MPA_NONE,
      DRAWING,
      'Bila WPS dan welder dipakai (jangkar las): disetujui BKI, kawat las bersertifikat BKI, stress relief mengikuti WPS dan tidak melebihi suhu tempering material dasar.',
      'Jangkar tempa dan cor: perlakuan panas full annealed, normalized, atau normalized + tempered sebelum uji.',
      NDT_NOTE,
    ],
    materialFrom: ['C-H03E (jangkar cor)', 'C-H04E (jangkar tempa)', 'C-H01E (jangkar rol; tidak perlu bila sudah bersertifikat BKI)'],
    tests: [
      { name: 'Specimen jangkar cor', refs: [v('Sec. 12 D.4', '2 specimen cor menyatu di shank dan palm, lebar 1/4 t (maks. 100 mm), panjang 250 mm.')] },
      { name: 'Inspeksi permukaan', refs: [v('Sec. 12 E.4')] },
      { name: 'Verifikasi berat dan dimensi', refs: [v('Sec. 12 F.6'), ok('Gambar jangkar yang disetujui')] },
      { name: 'NDT (PT/MPI, UT)', refs: [v('Sec. 12 F.2 dan F.4', 'UT khusus jangkar HHP dan VHHP cor: area bekas riser, gating, dan hasil perbaikan las.')] },
      { name: 'Load test', refs: [v('Sec. 12 F.3')] },
    ],
    retest: RETEST_V,
    marking: ['Marking sesuai WI-B-05 pada shank dan palm kanan (Vol.V Fig. 12.1)'],
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Gambar jangkar yang disetujui BKI (bila belum ada di OGS)', 'Sertifikat jangkar (F32.1.02)', 'Laporan uji material', 'Laporan load test', 'Rubbing marking jangkar', 'Bukti perlakuan panas (jangkar cor dan tempa)'],
  },
  {
    id: 'C-H10E',
    title: 'Watertight Door (tipe engsel)',
    items: [{ no: 5, kind: 'Watertight door' }],
    scope: 'Pintu kedap air tipe engsel (hinge).',
    prerequisites: [DRAWING, MAT_BKI, WPS],
    materialFrom: ['C-H01E (pelat)'],
    tests: [
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar pintu kedap air yang disetujui')] },
      {
        name: 'Uji kekedapan',
        refs: [upd('Vol.II Sec. 11 A.3.1.8', 'Sebelumnya merujuk Sec. 17 B.6.4.1, yang merupakan uji hatch cover. Sebelum dipasang: pintu dan frame diuji dengan head air setinggi bulkhead deck. Setelah dipasang: hose test atau soap test dan uji operasi.'), ext('IACS UI SC 156 butir 5.4')],
      },
      { name: 'Uji kemiringan 15°', refs: [ext('IACS UR S butir 14.2.3 dan ISO 17940:2015')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Gambar yang disetujui BKI (bila belum ada di OGS)', 'Laporan uji material (kimia dan mekanik)', 'Laporan inspeksi visual dan dimensi', 'Laporan uji kekedapan'],
  },
  {
    id: 'C-H11E',
    title: 'Hatch Cover (baja)',
    items: [{ no: 9 }],
    scope: 'Hatch cover baja.',
    prerequisites: [DRAWING, MAT_BKI, WPS],
    materialFrom: ['C-H01E (pelat)'],
    tests: [
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar hatch cover yang disetujui')] },
      { name: 'Uji kekedapan', refs: [v2('Sec. 17 B.6.4', 'Self-tightening steel hatch cover di weather deck dan superstructure terbuka: hose test tekanan ≥ 2 bar, jarak nozzle ≤ 1,5 m, diameter nozzle ≥ 12 mm. Uji fungsi sistem hatch cover disaksikan surveyor.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Gambar yang disetujui BKI (bila belum ada di OGS)', 'Laporan uji material', 'Laporan inspeksi visual dan dimensi', 'Laporan uji kekedapan'],
  },
  {
    id: 'C-H12E',
    title: 'Side Scuttle dan Window',
    items: [{ no: 13 }, { no: 14 }],
    scope: 'Side scuttle dan jendela kapal.',
    prerequisites: [DRAWING, MAT_BKI],
    materialFrom: ['C-H01E (pelat baja)', 'C-H02E (produk aluminium)'],
    tests: [
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar side scuttle dan window yang disetujui')] },
      { group: 'Side scuttle', name: 'Uji kekedapan, tekanan minimum 25 kPa', refs: [ext('ISO 1751: sekitar 10 % dari batch pengiriman, minimum 2 side scuttle')] },
      { group: 'Window', name: 'Uji kekedapan, tekanan minimum 25 kPa', refs: [ext('ISO 3903: sekitar 10 % dari batch pengiriman, minimum 1 window')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Gambar yang disetujui BKI (bila belum ada di OGS)', 'Laporan uji material', 'Laporan inspeksi visual dan dimensi', 'Laporan uji kekedapan'],
  },
  {
    id: 'C-M01E',
    title: 'Shaft',
    items: [{ no: 38 }],
    scope: 'Poros baling-baling, poros antara, poros dorong (thrust), dan poros gear.',
    prerequisites: [
      'Gambar poros yang jadi dasar pembuatan sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Dari mill certificate, pastikan material poros sudah diberi perlakuan panas: full annealed, normalized, normalized + tempered ≥ 550 °C, atau quenched + tempered ≥ 550 °C.',
      'Uji material mengikuti C-H04E sebelum poros dibuat; tidak perlu bila material sudah bersertifikat BKI.',
      NDT_NOTE,
    ],
    materialFrom: ['C-H04E (round bar)'],
    tests: [
      {
        name: 'Inspeksi visual dan dimensi',
        refs: [
          upd('Vol.V Sec. 6 B.5.3', 'ITS menyebut "Sec. 6 P.3", tetapi Sec. 6 Vol.V tidak punya huruf P. Isi yang cocok (uji permukaan dan dimensi) ada di B.5.3. Ini penafsiran saya; konfirmasi ke Divisi Material dan Komponen.'),
          ok('Gambar poros yang disetujui'),
        ],
      },
      {
        name: 'NDT (MT/PT dan UT)',
        refs: [
          upd('Vol.V Sec. 6 B.5.2, serta Sec. 6 I, J, K', 'ITS menyebut Sec. 6 H.4, 5, 6. Di Vol.V Juli 2026, Sec. 6 H hanya menunjuk Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4, R-68. Daftar komponen dan zona inspeksi ada di I, J, K.'),
        ],
      },
      { name: 'Persyaratan poros', refs: [v3('Sec. 4 (Main Shafting)', 'ITS hanya menyebut Sec. 4 secara umum.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji material (kimia dan mekanik)', 'Laporan inspeksi visual dan NDT', 'Mill certificate material'],
  },
  {
    id: 'C-M02E',
    title: 'Shaft Liner',
    items: [{ no: 40 }],
    scope: 'Shaft liner dari paduan tembaga cor, atau baja cor stainless (austenitik dan austenitik-feritik).',
    prerequisites: [
      'Manufaktur punya MPA BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Gambar shaft liner sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Surveyor menyaksikan pengecoran dan sampel uji di foundry. Bila logam dari 2 tungku atau lebih tanpa dicampur di ladle, uji sampel dari tiap tungku dengan perlakuan panas yang sama.',
      'Paduan tembaga: sampel uji dibuat seperti Fig. 11.2 Vol.V. Baja cor stainless: sampel boleh dicor terpisah atau menyatu dengan produk.',
    ],
    tests: [
      { group: 'Paduan tembaga cor', name: 'Komposisi kimia', refs: [v('Sec. 11 B.9.1 dan Tabel 11.10')] },
      { group: 'Paduan tembaga cor', name: 'Uji tarik', refs: [v('Sec. 11 B.9.2 dan Tabel 11.11')] },
      { group: 'Baja cor stainless', name: 'Komposisi kimia', refs: [v('Sec. 7 F.6.1 dan Tabel 7.12')] },
      { group: 'Baja cor stainless', name: 'Uji tarik', refs: [v('Sec. 7 F.7.1 dan Tabel 7.13')] },
      { group: 'Baja cor stainless', name: 'Uji impak', refs: [v('Sec. 7 F.7.2 dan Tabel 7.13')] },
      { name: 'Inspeksi visual dan dimensi', refs: [v('Sec. 11 B.9.3'), ok('Gambar coating poros yang disetujui')] },
      { name: 'Uji tekan hidrolik', refs: [v('Sec. 11 B.9.4 (tightness test)'), v3('Sec. 4 E.1 (Pressure Tests, shaft liners)')] },
    ],
    retest: RETEST_V,
    marking: ['Simbol/logo manufaktur', 'Nama atau kode paduan', 'Nomor heat atau nomor cor', 'Tanggal uji', 'Tekanan uji'],
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji material (kimia dan mekanik)', 'Laporan inspeksi permukaan dan dimensi', 'Laporan uji tekan hidrolik'],
  },
  {
    id: 'C-M03E',
    title: 'Propeller',
    items: [{ no: 50 }],
    scope: 'Fixed Pitch Propeller (FPP) dan Controllable Pitch Propeller (CPP) dari paduan tembaga cor atau baja cor stainless.',
    prerequisites: [
      'Foundry punya MPA BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Gambar baling-baling sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Surveyor menyaksikan pengecoran dan sampel uji di foundry. Bila logam dari 2 tungku atau lebih tanpa dicampur di ladle, buat sampel dari tiap tungku.',
      'Paduan tembaga: sampel uji dibuat seperti Fig. 16.1 Vol.V. Baja cor stainless: sampel menyatu dengan baling-baling di hub atau daun.',
      NDT_NOTE,
    ],
    tests: [
      { group: 'Paduan tembaga', name: 'Komposisi kimia', refs: [upd('Vol.V Sec. 16 F.1 dan Tabel 16.1', 'ITS menyebut "Sec. 16 P.1". Sec. 16 tidak punya huruf P; Tabel 16.1 (komposisi kimia) ada di bawah F.1. Penafsiran saya; konfirmasi.')] },
      { group: 'Paduan tembaga', name: 'Uji tarik', refs: [upd('Vol.V Sec. 16 G dan Tabel 16.2', 'ITS menyebut "Sec. 16 P.2". Sifat mekanik dan uji tarik ada di G (G.3 tarik dan specimen). Penafsiran saya; konfirmasi.')] },
      { group: 'Paduan tembaga', name: 'Uji struktur mikro', refs: [v('Sec. 16 F.2 (metallurgical properties)', 'Baris yang sama di ITS juga menyebut "P.3", butir yang tidak ada di Vol.V; F.2 adalah butir yang berlaku.')] },
      { group: 'Baja cor stainless', name: 'Komposisi kimia', refs: [upd('Vol.V Sec. 17 E.1 dan Tabel 17.1', 'ITS menyebut "Sec. 17 P.1" (huruf P tidak ada). Penafsiran saya; konfirmasi.')] },
      { group: 'Baja cor stainless', name: 'Uji tarik dan impak', refs: [upd('Vol.V Sec. 17 F dan Tabel 17.2', 'ITS menyebut "P.2, P.3" dan Tabel 17.3. Di Vol.V Juli 2026 Tabel 17.3 adalah batas jumlah dan ukuran indikasi NDT; sifat mekanik ada di Tabel 17.2.')] },
      {
        name: 'Inspeksi visual dan dimensi (diameter, pitch, rake, lebar dan tebal daun)',
        refs: [
          v3('Sec. 6 F.2.1'),
          upd('Vol.V Sec. 16 E dan Sec. 17 D (dimensi dan toleransi)', 'ITS menyebut "H.4" di Sec. 16 dan 17, tetapi H adalah definisi skew dan severity zone dan tidak punya butir 4. Penafsiran saya; konfirmasi.'),
          ok('Gambar baling-baling yang disetujui'),
        ],
      },
      { name: 'Uji retak permukaan (PT)', refs: [v('Sec. 16 I dan Sec. 17 I (Non-Destructive Tests)')] },
      { name: 'Balancing (statis; dinamis bila rpm > 500)', refs: [v3('Sec. 6 F.1'), v('Sec. 16 E.2')] },
      { name: 'Uji tekan, kekedapan, dan fungsi (khusus CPP)', refs: [v3('Sec. 6 F.2.1')] },
    ],
    retest: RETEST_V,
    marking: ['Simbol/logo manufaktur', 'Grade baling-baling', 'Nomor heat atau nomor cor', 'Tanggal inspeksi akhir', 'Simbol kelas es (bila ada)', 'Sudut kemiringan daun (khusus high skew propeller)'],
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji material (kimia dan mekanik)', 'Laporan uji retak permukaan', 'Laporan inspeksi struktur mikro (grade Cu1 dan Cu2 saja)', 'Laporan inspeksi dimensi', 'Laporan balancing statis', 'Marking'],
    notes: ['Dokumen yang diunggah ke OGS dan isian form (skew angle, jumlah daun, arah putar) mengikuti ITS 2.10 dan 2.12.'],
  },
  {
    id: 'C-M04E',
    title: 'Diesel Engine',
    items: [{ no: 32 }],
    scope: 'Mesin diesel untuk penggerak utama dan unit bantu (termasuk darurat).',
    prerequisites: [
      'Mesin punya Type Approval BKI yang masih berlaku: cek di OGS atau situs BKI, surveilans berkala sudah dilakukan. Belum punya: ajukan type approval dulu (PRO-B-08 dan WI-B-15).',
      'Pastikan komponen mesin sudah dilengkapi dokumen yang disyaratkan Rules. Komponen utama (crankshaft, connecting rod, dst.) yang belum bersertifikat BKI harus disertifikasi dulu.',
      'Mesin di bawah 500 HP untuk kapal domestik: komponen utama tidak perlu sertifikat, dan di deskripsi sertifikat ditulis: "This engine should only be installed on domestic ships."',
    ],
    tests: [
      {
        name: 'Dokumen mesin dan komponen',
        refs: [
          upd(
            'Vol.III Sec. 2 B (Tabel 2.1, 2.2, dan 2.3)',
            'ITS menyebut Tabel 2.4, yang di Vol.III Juli 2026 adalah Additional bending stress. Dokumen untuk informasi ada di Tabel 2.1, untuk persetujuan di Tabel 2.2, untuk inspeksi komponen dan sistem di Tabel 2.3.',
          ),
        ],
      },
      {
        name: 'Work Trial (Factory Acceptance Test)',
        refs: [
          upd(
            'Vol.III Sec. 2 E.2.3 (Factory Acceptance Test)',
            'ITS menyebut "Sec. 2 E.5". Di Vol.III Juli 2026 skema sertifikasi E diganti dan FAT ada di E.2.3, berlaku mulai 1 Jan 2027. Untuk kontrak sebelum tanggal itu, acuan lama (E.5) dari edisi sebelumnya berlaku; edisi itu belum ada di tangan saya.',
            '2027-01-01',
          ),
        ],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Dokumentasi komponen mesin (sertifikat crankshaft, connecting rod, dst.)', 'Work Trial Report (Factory Acceptance Test)'],
    acsSteps: [
      'Manufaktur punya Type Approval BKI dengan Alternative Certification Scheme (ACS): cek di OGS atau situs BKI, masih berlaku, surveilans berkala dilakukan sesuai jadwal.',
      'Evaluasi laporan uji yang ditandatangani manufaktur dan pastikan hasilnya memenuhi acuan Vol.III Sec. 2 E (lihat acuan di bawah). Surveyor memvalidasi laporan, tidak menyaksikan ujinya.',
      'Buat laporan F22.1.01, lalu validasi sertifikat mesin dan unggah dokumen ke OGS seperti jalur lain.',
    ],
    notes: ['Isian form: model/tipe, nomor seri, tahun, daya, RPM, jumlah silinder, diameter silinder, langkah, siklus kerja, sistem start. Di sertifikat, "pemeriksaan setelah instalasi" diisi Shipboard Trial.'],
  },
  {
    id: 'C-M05E',
    title: 'Hydraulic Cylinder',
    items: [],
    scope: 'Silinder hidrolik (silinder dan batang piston) untuk steering gear, hatch cover, closing appliance lambung dan sekat, serta hoist.',
    prerequisites: [
      'Gambar silinder hidrolik sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Uji material silinder dan batang piston mengikuti C-H04E dan C-H05E. Bila MAWP × diameter dalam silinder > 20.000, ujinya wajib disaksikan surveyor; tidak perlu bila material sudah bersertifikat BKI.',
      NDT_NOTE,
    ],
    materialFrom: ['C-H04E (round bar)', 'C-H05E (pipa)'],
    tests: [
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar silinder hidrolik yang disetujui')] },
      { name: 'NDT sambungan las (MT/PT dan UT)', refs: [v6('Annex F', 'Batas imperfeksi las baja menurut ISO 5817 (level B, C, D). Level yang berlaku mengikuti gambar yang disetujui.')] },
      {
        name: 'Uji tekan dan kekedapan',
        refs: [upd('Vol.III Sec. 14 A.6.2 (Pressure and tightness tests)', 'ITS menyebut "Sec. 14 A.5.2". Di Vol.III Juli 2026 butir A.5 adalah Power and dimensioning; uji pabrik ada di A.6.')],
      },
      { name: 'Batas uji material wajib disaksikan', refs: [v3('Sec. 14 F.2.2', 'Silinder dengan p(e,perm) × Di > 20.000 (bar × mm) diuji di bawah pengawasan BKI menurut Vol.V.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji material (kimia dan mekanik)', 'Laporan NDT (MT/PT dan UT)', 'Laporan uji tekan', 'Sertifikat pipa dan round bar (bila sudah bersertifikat BKI)'],
    notes: ['Isian form: tipe, nomor seri, tekanan kerja maksimum (MAWP), diameter piston dan langkah, material silinder dan batang piston.'],
  },
  {
    id: 'C-M06E',
    title: 'Air Compressor',
    items: [{ no: 34 }],
    scope: 'Kompresor udara.',
    prerequisites: [
      'Gambar kompresor udara sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Crankshaft dengan diameter crank pin > 50 mm: uji material disaksikan surveyor (mengikuti C-H04E); tidak perlu bila material bersertifikat BKI. Diameter ≤ 50 mm: cukup sertifikat inspeksi manufaktur.',
      'Tiap kompresor punya name plate: nama pabrik, tahun pembuatan, effective suction rate [m³/h], tekanan buang [bar], putaran [rpm], daya [kW].',
    ],
    materialFrom: ['C-H04E (crankshaft > 50 mm)'],
    tests: [
      { name: 'Uji material crankshaft', refs: [v3('Sec. 2 M.2.2', 'Uji material pada crankshaft dengan diameter crank pin hitungan > 50 mm; ≤ 50 mm cukup Manufacturer Inspection Certificate.')] },
      { name: 'Uji tekan', refs: [v3('Sec. 2 M.5.1 (Pressure test)')] },
      { name: 'Uji operasional', refs: [v3('Sec. 2 M.5.2 (Final inspections and testing)')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji material (bila crankshaft diuji)', 'Laporan uji tekan', 'Laporan uji operasional', 'Sertifikat crankshaft'],
  },
  {
    id: 'C-M07E',
    title: 'Air Receiver',
    items: [{ no: 55 }],
    scope: 'Air receiver (tabung udara bertekanan) kelas pressure vessel I, II, dan III.',
    prerequisites: [
      'Kelas I atau II: manufaktur punya Manufacturing Process Approval atau Welding Shop Approval BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Gambar air receiver sudah disetujui Kantor Pusat (Divisi Material dan Komponen).',
      WPS + ' Kawat las bersertifikat BKI.',
      NDT_NOTE,
      'Tiap air receiver punya name plate: pabrik, nomor seri, tahun, kapasitas, MAWP, suhu kerja (bila > 50 °C atau < -10 °C).',
    ],
    tests: [
      { group: 'Kelas I', name: 'Uji material (disaksikan surveyor)', refs: [v3('Sec. 8 B.4.1', 'Dengan BKI Material Certificate. Tidak perlu bila material sudah bersertifikat BKI.')] },
      { group: 'Kelas II', name: 'Uji material', refs: [v3('Sec. 8 B.4.2', 'Cukup sertifikat inspeksi manufaktur.')] },
      { group: 'Kelas III', name: 'Uji material', refs: [v3('Sec. 8 B.4.3', 'Cukup laporan uji manufaktur.')] },
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar air receiver yang diperiksa')] },
      { name: 'NDT', refs: [v6('Sec. 14 I.4.1.2 atau 4.1.3', 'v > 0,85: RT 100 % las memanjang dan 25 % las keliling, uji retak permukaan min. 10 %. v ≤ 0,85: manufaktur menguji acak sekitar 2 % las memanjang (10 % bila tebal > 15 mm) dengan RT atau UT. Las nozzle dan reinforcing plate: lihat pasalnya.')] },
      {
        name: 'Uji tekan hidrostatik',
        refs: [v3('Sec. 8 F.1.2', 'Tekanan uji = 1,5 × tekanan kerja maksimum yang diizinkan (MAWP), minimum MAWP + 1 bar; bila tekanan desain lebih tinggi dari MAWP, 1,5 × tekanan desain. Tidak boleh ada deformasi permanen.')],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji material (kimia dan mekanik)', 'Laporan uji tekan', 'Laporan NDT', 'WPS, sertifikat kawat las, dan sertifikat welder'],
  },
  {
    id: 'C-M08E',
    title: 'Capstan',
    items: [],
    scope: 'Capstan (tidak ada nomor sendiri di Circular 22-SV-185; perlakuan serupa mesin geladak).',
    prerequisites: ['Gambar capstan sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.'],
    tests: [
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar capstan yang disetujui')] },
      { name: 'Uji beban (load test)', refs: [rw('Guidelines for Certification of Lifting Appliances (Pt.7, Vol.I) Sec. 2 E.2.1 Tabel 2.12', 'Pt.7 Vol.I')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji beban', 'Gambar capstan yang disetujui BKI (bila belum ada di OGS)'],
    acsSteps: ACS_TYPE_APPROVAL,
    notes: ['Isian form: tipe/model, nomor seri, beban kerja (kN), diameter tali kawat, jenis penggerak, kecepatan. Kolom "material dan komponen diperiksa" dan "pemeriksaan setelah pemasangan" diisi Nil.'],
  },
  {
    id: 'C-M09E',
    title: 'Coupling',
    items: [{ no: 41 }, { no: 46 }, { no: 47 }, { no: 48 }, { no: 49 }],
    scope: 'Kopling poros, kopling gigi (tooth), kopling fleksibel, kopling flange dan clamp, serta clutch.',
    prerequisites: [
      'Kopling fleksibel: manufaktur punya Type Approval BKI yang masih berlaku (cek OGS atau situs BKI, surveilans berkala dilakukan). Belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Gambar kopling sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Uji material mengikuti C-H03E dan C-H04E; tidak perlu bila material sudah bersertifikat BKI. Sertifikat klas IACS: material boleh langsung dipakai bila kesesuaian sertifikat dan marking material terbukti.',
      NDT_NOTE,
    ],
    materialFrom: ['C-H03E (baja cor)', 'C-H04E (round bar)'],
    tests: [
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar kopling yang disetujui')] },
      {
        group: 'Tooth coupling',
        name: 'NDT',
        refs: [v3('Sec. 5 G.1.4', 'MT atau PT pada zona surface-hardened bertegangan tinggi dan permukaan shrinkage; manufaktur menerbitkan Manufacturer Inspection Certificate. Kopling untuk penggerak kapal, generator set, dan thruster melintang (≥ 100 kW) diserahkan ke BKI untuk inspeksi akhir.')],
      },
      {
        group: 'Flexible coupling',
        name: 'Uji',
        refs: [v3('Sec. 5 G.2.3', 'Spesifikasi dibuktikan lewat pengukuran di fasilitas uji; syarat uji mengikuti Guidance for the Approval and Type Approval of Materials and Equipment for Marine Use (Pt.1, Vol.W).')],
      },
      { group: 'Flange dan clamp-type', name: 'NDT', refs: [v3('Sec. 5 G.3')] },
      {
        group: 'Clutch',
        name: 'NDT dan inspeksi akhir',
        refs: [v3('Sec. 5 G.4.4', 'MT atau PT pada zona surface-hardened dan permukaan shrinkage. Clutch untuk penggerak kapal, generator set, dan thruster melintang diserahkan ke BKI untuk inspeksi akhir dan, bila perlu, uji fungsi dan kekedapan.')],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji komposisi kimia dan mekanik', 'Mill certificate material kopling', 'Laporan inspeksi visual dan NDT', 'Sertifikat uji material dari BKI (bila material sudah bersertifikat)', 'Gambar kopling yang disetujui BKI (bila belum ada di OGS)'],
    acsSteps: ACS_TYPE_APPROVAL,
    notes: ['ITS butir 2.4 juga menyebut "C-H13", padahal Part C hanya memuat C-H01E sampai C-H12E. Cek ke Divisi Material dan Komponen apakah ada prosedur H13.'],
  },
  {
    id: 'C-M10E',
    title: 'Gear',
    items: [{ no: 44 }],
    scope: 'Roda gigi (gear).',
    prerequisites: [
      'Gambar gear sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Uji material mengikuti C-H04E sebelum gear dibuat; tidak perlu bila material sudah bersertifikat BKI.',
      NDT_NOTE,
    ],
    materialFrom: ['C-H04E (round bar)'],
    tests: [
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar gear yang disetujui')] },
      {
        name: 'NDT',
        refs: [
          upd(
            'Vol.V Sec. 6 D.7.8 dan Sec. 6 I',
            'ITS menyebut "D.7.9" dan "H.4, 5, 6". D.7.9 tidak ada: NDT tempa gigi ada di D.7.8. H.4 sampai 6 juga sudah tidak ada; Sec. 6 H hanya menunjuk Guidance for Marine Industry (Vol.AC) Sec. 4, R-68.',
          ),
        ],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji mekanik dan komposisi kimia', 'Laporan inspeksi visual dan NDT', 'Mill certificate material gear', 'Sertifikat uji material dari BKI (bila material sudah bersertifikat)', 'Gambar gear yang disetujui BKI (bila belum ada di OGS)'],
  },
  {
    id: 'C-M11E',
    title: 'Gear Box',
    items: [{ no: 45 }],
    scope: 'Gearbox untuk penggerak utama dan penggerak bantu esensial.',
    prerequisites: [
      'Gambar gearbox sudah disetujui Kantor Pusat (atau punya Design Approval Certificate). Bila belum, kirim lewat OGS atau BKI Armada.',
      'Gearbox penggerak utama: tiap komponen utama diuji menurut C-M01E (poros), C-M09E (kopling), dan C-M10E (gear).',
      'Gearbox penggerak bantu esensial: komponen (poros, kopling, gear) cukup dilengkapi sertifikat manufaktur.',
      NDT_NOTE,
    ],
    materialFrom: ['C-M01E (poros)', 'C-M09E (kopling)', 'C-M10E (gear)'],
    tests: [
      { name: 'Balancing (roda gigi, pinion, clutch)', refs: [v3('Sec. 5 F.1')] },
      { name: 'Inspeksi akhir dan uji operasional', refs: [v3('Sec. 5 F.2.1 (Testing in the manufacturer’s works)')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Sertifikat komponen dan laporan uji poros, gear, dan kopling', 'Laporan uji balancing', 'Gambar gearbox yang disetujui BKI atau Design Approval Certificate (bila belum ada di OGS)'],
    acsSteps: ACS_TYPE_APPROVAL,
  },
  {
    id: 'C-M12E',
    title: 'Hydraulic Motor dan Hydraulic Pump',
    items: [{ no: 63 }],
    scope: 'Motor dan pompa hidrolik untuk steering gear, windlass, winch, mesin geladak lain, penutup pintu kedap air, dan thruster.',
    prerequisites: ['Tipe motor/pompa sudah punya Type Approval BKI yang masih berlaku. Belum punya: ajukan type approval dulu (PRO-B-08).', 'Circular 22-SV-185 catatan 12: berlaku untuk daya P > 50 kW.'],
    tests: [
      { name: 'Pemeriksaan konstruksi dan visual', refs: [wv('Sec. 3 L.3', 'Uji tiap unit setelah approval: construction instruction, uji tekan, dan uji fungsi perangkat pengaman. Bila ada bising atau getaran, BKI dapat meminta overhaul inspection.')] },
      { name: 'Uji tekan', refs: [wv('Sec. 3 L.3.3')] },
      { name: 'Uji perangkat pengaman (safety devices) saat beroperasi', refs: [wv('Sec. 3 L.3.3')] },
      { name: 'Type test (sudah type approved)', refs: [wv('Sec. 3 L.2', 'Satu unit per tipe dari lini produksi: pressure test, performance, continuous running, vibration, temperature rise, relief valve, lalu overhaul. Power unit steering gear representatif: running test minimal 100 jam (L.2.3), boleh dibebaskan bila terbukti andal di pelayaran.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji tekan', 'Laporan uji perangkat pengaman'],
    acsSteps: ACS_TYPE_APPROVAL,
    notes: ['Isian form: tipe/model, nomor seri, tahun pembuatan, material (casing, impeller/gear/piston, poros). Pompa: kapasitas (m³/h) pada rpm, head dan hisap (m). Motor: tekanan (MPa), torsi (Nm).'],
  },
  {
    id: 'C-M13E',
    title: 'Pump (tanpa penggerak)',
    items: [{ no: 61 }],
    scope: 'Pompa tanpa penggerak: bilge, ballast, pendingin, pemadam, bahan bakar, minyak lumas, kargo, dan lain-lain.',
    prerequisites: [
      'Pompa untuk pipa kelas I dan II: pembuat casing punya MPA BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Pompa untuk gas cair, bahan kimia berbahaya, dan bahan pangan cair: gambar pompa sudah disetujui Kantor Pusat.',
      'Material casing pompa kelas I dan II diuji menurut Vol.V Sec. 7, 8, atau 11 (sesuai bahan). Kelas III: cukup sertifikat atau laporan uji manufaktur.',
      NDT_NOTE,
    ],
    tests: [
      { name: 'Uji material casing (kelas I dan II)', refs: [v('Sec. 7 (baja cor), Sec. 8 B dan C (besi nodular dan kelabu, Tabel 8.1–8.5), atau Sec. 11 B (paduan tembaga cor, Tabel 11.10–11.11)', 'Angka batas ada di tab Checklist.')] },
      { name: 'Uji tekan', refs: [rw('Guidance for Design, Construction and Testing Pump Sec. 3.B', 'dokumen pedoman pompa; ITS menulisnya "Pt.1, Vol.V", yang kemungkinan salah ketik')] },
      { name: 'NDT', refs: [rw('Guidance for Design, Construction and Testing Pump Sec. 3.A', 'dokumen pedoman pompa; ITS menulisnya "Pt.1, Vol.V", yang kemungkinan salah ketik')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02, non-ACS)', 'Laporan uji material (kimia dan mekanik)', 'Laporan uji tekan', 'Laporan NDT', 'Gambar pompa yang disetujui BKI (bila belum ada di OGS)'],
    notes: ['Isian form: tipe/model, nomor seri, tahun pembuatan, material (casing, impeller/gear/piston, poros), kapasitas (m³/h) pada rpm, head dan hisap (m), daya, fluida. Penggerak tidak termasuk.'],
  },
  {
    id: 'C-M14E',
    title: 'Steering Gear',
    items: [{ no: 62 }],
    scope: 'Steering gear (mesin kemudi) termasuk tiller, pipa tekan, dan silinder hidrolik.',
    prerequisites: [
      'Gambar steering gear sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Material berikut diuji di bawah pengawasan surveyor menurut Vol.V: tiller; pipa tekan DN > 50 mm; silinder hidrolik bila MAWP × Di > 20.000.',
      'Tiller atau silinder hidrolik dibuat di pabrik lain: sertifikasi komponen itu mengacu ke C-H04E dan C-M05E. Tiller cor: foundry punya MPA BKI.',
      NDT_NOTE,
    ],
    materialFrom: ['C-H03E (tiller cor)', 'C-H04E (round bar)', 'C-M05E (silinder hidrolik)', 'C-H05E (pipa tekan)'],
    tests: [
      { name: 'Material tiller (kimia, tarik, impak)', refs: [v('Sec. 7 B.5 dan Tabel 7.1, serta Tabel 7.2, 7.3, atau 7.4', 'Sama dengan C-H03E.')] },
      { name: 'Inspeksi visual dan dimensi', refs: [ok('Gambar steering gear yang disetujui')] },
      { name: 'Uji power unit (tidak perlu bila penggerak sudah bersertifikat)', refs: [upd('Vol.III Sec. 14 A.6.1', 'ITS menyebut "Sec. 14 A.5.1". Di Vol.III Juli 2026 A.5 adalah Power and dimensioning; uji pabrik ada di A.6 (lihat M05). Penomoran butir .1 dan .3 adalah penafsiran saya; konfirmasi.')] },
      { name: 'Uji tekan dan kekedapan', refs: [upd('Vol.III Sec. 14 A.6.2', 'ITS menyebut "Sec. 14 A.5.2"; sama dengan penyesuaian M05.')] },
      { name: 'Final inspection dan uji operasional', refs: [upd('Vol.III Sec. 14 A.6.3', 'ITS menyebut "Sec. 14 A.5.3". Penafsiran saya; konfirmasi.')] },
      { name: 'NDT (VT, MT, UT)', refs: [upd('Vol.V Sec. 7 H Tabel 7.14', 'ITS menyebut "Sec. 7 H Tabel 7.30". Di Vol.V Juli 2026 daftar komponen baja cor yang wajib NDT ada di Tabel 7.14: tiller diuji VT, MT (PT boleh menggantikan MT), dan UT; RT tidak disyaratkan. Petunjuk pengujian bagian lambung: Vol.AC Sec. 4 R-69 (Sec. 7 I).')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji kimia, tarik, dan impak', 'Laporan uji tekan hidrolik', 'Laporan uji komponen silinder hidrolik dan tiller', 'Laporan NDT', 'Laporan uji tekan dan kekedapan', 'Gambar steering gear yang disetujui BKI (bila belum ada di OGS)'],
    acsSteps: ACS_TYPE_APPROVAL,
    notes: ['Isian form: tipe/model, nomor seri, tahun pembuatan, torsi maksimum, sudut kemudi, tekanan kerja maksimum, diameter rudder stock.'],
  },
  {
    id: 'C-M15E',
    title: 'Valve',
    items: [{ no: 59 }],
    scope: 'Valve untuk sistem pipa kelas I, II, dan III.',
    prerequisites: [
      'Valve untuk pipa kelas I dan II: pembuat casing punya MPA BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Material casing valve kelas I dan II diuji menurut Vol.V Sec. 7, 8, atau 11 (sesuai bahan). Kelas III: cukup sertifikat atau laporan uji dari manufaktur.',
    ],
    tests: [
      { name: 'Uji material casing (kelas I dan II)', refs: [v('Sec. 7 (baja cor), Sec. 8 B dan C (besi nodular dan kelabu, Tabel 8.1–8.5), atau Sec. 11 B (paduan tembaga cor, Tabel 11.10–11.11)', 'Angka batas ada di tab Checklist.')] },
      {
        name: 'Uji tekan di hadapan surveyor',
        refs: [v3('Sec. 11 B.4.4', 'Valve pipa kelas I dan II diuji hidrolik 1,5 × PR; valve di sisi kapal minimum 5,0 bar. Shut-off device diuji juga kekedapannya pada tekanan nominal.')],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji material', 'Laporan uji tekan'],
    acsSteps: ACS_TYPE_APPROVAL,
    notes: ['ITS butir 2.2 dan 2.5 menyebut "pump" (casing pompa kelas III, sertifikat pompa); ini sisa dari prosedur pompa, yang dimaksud valve.'],
  },
  {
    id: 'C-M16E',
    title: 'Winch',
    items: [{ no: 67 }, { no: 28 }],
    scope: 'Winch untuk towing, penanganan kargo, ramp door, hoisting gear, penutup palka, dan lifeboat.',
    prerequisites: ['Gambar winch sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.', 'Motor penggerak > 100 kW disertifikasi menurut C-E02E.', NDT_NOTE],
    tests: [
      { group: 'Towing winch', name: 'Uji beban', refs: [v2('Sec. 27 C.6.1.3', 'Workshop: uji operasi pada rated load, hauling speed saat endurance test, uji rem minimal sebesar bollard pull.'), v2('Sec. 27 C.6.2.4', 'Di kapal: operasi dari semua control station, quick-release, uji beban sebesar holding power saat bollard pull test.')] },
      { group: 'Cargo handling, ramp door, hoisting gear, hatch cover', name: 'Uji beban', refs: [rw('Regulation for Construction and Survey Lifting Appliances (Pt.6, Vol.IV) Sec. 13 Tabel 13-1', 'Pt.6 Vol.IV')] },
      { group: 'Lifeboat winch', name: 'Uji beban', refs: [rw('Regulations for Life Saving Launching Appliances (Pt.6, Vol.III) Sec. 8.2.5', 'Pt.6 Vol.III')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji beban', 'Gambar winch yang disetujui BKI (bila belum ada di OGS)'],
    notes: ['Isian form: tipe/model, nomor seri, diameter tali, penggerak, beban tarik (kN), proof load (kN). Pemeriksaan setelah pemasangan: Shipboard Trial. Jalur ACS: pabrik punya MPA ber-ACS.', DRIVE_MOTOR_NOTE],
  },
  {
    id: 'C-M17E',
    title: 'Windlass',
    items: [{ no: 66 }],
    scope: 'Windlass (mesin jangkar).',
    prerequisites: [
      'Gambar windlass sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      WPS + ' Kawat las bersertifikat BKI.',
      'Material komponen windlass (poros, cable lifter/gypsy, housing, frame, brake band, brake spindle, brake bolt, tension strap, stopper bar, chain pulley, axle) diuji di bawah pengawasan surveyor menurut Vol.V; boleh dihilangkan bila sudah bersertifikat klas.',
      'Penggerak windlass disertifikasi menurut prosedur masing-masing: hidrolik ke C-M12E dan C-E02E, motor listrik ke C-E02E, mesin diesel ke C-M04E, pneumatik ke C-M06E.',
      NDT_NOTE,
    ],
    tests: [
      { name: 'Uji tekan dan kekedapan', refs: [v3('Sec. 14 D.5.2', 'Mengacu ke A.6.2 secara analog.')] },
      {
        name: 'Uji operasional (tanpa beban, continuous duty pull, overload, kecepatan hoisting, kapasitas rem)',
        refs: [v3('Sec. 14 D.5.3', 'Tanpa beban: 30 menit tiap arah (tambah 5 menit tiap arah per pergantian gear). Uji beban membuktikan continuous duty pull, overload, dan kecepatan hoisting. Kapasitas rem dibuktikan lewat uji atau perhitungan. Bila pabrik tidak punya fasilitas, uji boleh di kapal; di pabrik tetap uji fungsi tanpa beban.')],
      },
    ],
    retest: RETEST_V,
    marking: ['Diameter nominal rantai jangkar / grade / holding load (% breaking load), contoh 100/K3/45', 'Kedalaman labuh maksimum (meter)'],
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan atau sertifikat material komponen windlass', 'Laporan uji tekan dan kekedapan', 'Laporan uji operasional'],
    notes: ['ITS menulis "Electric Motorcycle" untuk C-E02E; yang dimaksud motor listrik (Electric Motor).'],
  },
  {
    id: 'C-M18E',
    title: 'Stern Tube',
    items: [{ no: 43 }],
    scope: 'Stern tube dari baja cor, atau dari round bar dan pipa.',
    prerequisites: [
      'Gambar stern tube sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Baja cor: foundry punya MPA BKI yang masih berlaku; belum punya: proses persetujuan dulu (PRO-B-08 dan WI-B-15).',
      'Material baja cor diuji menurut C-H03E. Round bar dan pipa diuji menurut C-H04E dan C-H05E sebelum pembuatan; tidak perlu bila sudah bersertifikat BKI.',
      'Stern tube sealing device dan bearing poros propeller paling belakang wajib type approval (Vol.W Sec. 3 N.1, merujuk Vol.III Sec. 4 D.3.1 dan D.5.2). Cek sertifikatnya sebelum pemasangan.',
      NDT_NOTE,
    ],
    materialFrom: ['C-H03E (baja cor)', 'C-H04E (round bar)', 'C-H05E (pipa)'],
    tests: [
      {
        name: 'Inspeksi visual dan pengukuran dimensi',
        refs: [
          upd(
            'Vol.V Sec. 7 A.10.3 (baja cor) atau Sec. 6 B.5.3 (tempa dan round bar)',
            'ITS menyebut "Sec. 6 H.3 dan Sec. 7 G.5". Sec. 6 H kini hanya NDT tempa dan tidak punya H.3; Sec. 7 G tidak punya butir 5. Isi yang cocok (uji permukaan dan dimensi) ada di A.10.3 dan B.5.3. Penafsiran saya; konfirmasi.',
          ),
          ok('Gambar stern tube yang disetujui'),
        ],
      },
      {
        name: 'NDT sambungan las (UT, MT/PT)',
        refs: [
          upd(
            'Vol.VI Sec. 12 I.6.13 (lingkup per kasus) dan I.6.11 (uji retak permukaan)',
            'ITS menyebut "Sec. 12 I.6.5". Di Vol.VI Juli 2026, I.6.5 hanya mendaftar komponen lambung (deck stringer, rudder coupling, T-joint, dll.) dan tidak menyebut stern tube. Las yang tidak tercakup ditentukan kasus per kasus (I.6.13); I.6.11 mewajibkan uji retak permukaan untuk las besar pada coran dan tempa serta las tebal. Penafsiran saya; konfirmasi.',
          ),
          v('Sec. 7 B.5.3.2', 'Coran yang dilas: MT dan UT atau RT; luasnya sesuai gambar disetujui atau ditentukan saat persetujuan prosedur las.'),
          ok('Vol.VI Sec. 10 L (UT menurut ISO 17640, tingkat penerimaan ISO 11666)'),
        ],
      },
      {
        name: 'Uji kekedapan hidrolik',
        refs: [
          v3('Sec. 4 E.2', 'Stern tube cor: tekanan 2,0 bar pada kondisi finished-machined sebelum dipasang, dan uji lagi setelah dipasang. Stern tube dari pelat baja las: cukup diuji saat uji tekan ruang lambung yang dilewatinya.'),
          v('Sec. 7 B.5.4', 'Coran bertekanan dalam diuji di hadapan surveyor pada kondisi machined; stern tube seragam 2 bar, ditahan minimal 10 menit (IACS UR W8 8.4).'),
        ],
      },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02',
    ogsDocs: [...BASE_DOCS, 'Sertifikat uji (F32.1.02)', 'Laporan uji komposisi kimia dan mekanik', 'Laporan inspeksi visual dan dimensi', 'Laporan NDT', 'Laporan uji kekedapan hidrolik', 'Mill certificate material stern tube (bila ada)', 'Sertifikat uji material dari BKI (bila material sudah bersertifikat)', 'Gambar stern tube yang disetujui BKI (bila belum ada di OGS)'],
  },
  {
    id: 'C-E01E',
    title: 'Generator (≥ 100 kVA)',
    items: [{ no: 71, kind: 'Generators and motors for electric propulsion plants' }, { no: 71, kind: 'Generators and motors for essential equipment' }],
    scope: 'Generator dengan daya ≥ 100 kVA.',
    prerequisites: [
      'Gambar generator sudah disetujui Kantor Pusat (atau ada Type Approval BKI). Bila belum, kirim lewat OGS atau BKI Armada.',
      'Poros generator utama penggerak listrik, dan generator poros (shaft generator) yang porosnya bagian dari poros utama kapal, diuji menurut C-M01E; tidak perlu bila bersertifikat BKI.',
      'Sudah punya Type Approval BKI: routine test. Belum punya: seri pertama type test, seri berikutnya routine test.',
    ],
    materialFrom: ['C-M01E (poros generator tertentu)'],
    tests: [
      { group: 'Type test (seri pertama)', name: 'Daftar uji', refs: [v4('Sec. 20 A.4.3 dan Tabel 20.1', 'Type test pada mesin prototipe atau yang pertama dari satu batch.'), wv('Sec. 3 T.3.13', 'Rincian dan angka tiap uji; ada di tab Checklist.')] },
      { group: 'Routine test', name: 'Daftar uji', refs: [v4('Sec. 20 A.4.3 dan Tabel 20.1', 'Laporan uji rutin memuat nomor seri mesin yang sudah di-type test dan hasilnya (catatan 2).'), wv('Sec. 3 T.3.13')] },
      { name: 'Yang wajib disaksikan surveyor', refs: [v4('Sec. 20 A.4.1', 'Generator dan motor essential services daya 100 kW ke atas; motor instalasi ber-notasi (mis. SMP) 100 kW ke atas; uji material poros motor penggerak listrik, generator utama penggerak listrik, dan shaft generator yang porosnya bagian dari poros utama.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Gambar generator yang disetujui BKI atau Type Approval (bila belum ada di OGS)', 'Sertifikat generator (F32.1.02)', 'Laporan uji material atau sertifikat poros (khusus generator yang disebut di atas)', 'Laporan type test dan/atau routine test'],
    acsSteps: ACS_TYPE_APPROVAL,
    notes: [
      'Daftar uji per jenis (type test dan routine test) ada di tab Checklist, mengikuti Vol.IV Tabel 20.1.',
      'Ambang generator: Vol.IV Sec. 1 Tabel 1.3 menulis ≥ 100 kVA (sama dengan ITS), sedangkan Sec. 20 A.4.1 menulis 100 kW ke atas. Untuk mesin di sekitar ambang, konfirmasi ke BKI Kantor Pusat.',
      'Isian form: tipe, nomor type approval (bila ada), nomor seri, daya, arus, tegangan, rpm, frekuensi, cos phi, IP, kelas isolasi.',
    ],
  },
  {
    id: 'C-E02E',
    title: 'Electric Motor (≥ 100 kW)',
    items: [{ no: 71, kind: 'Generators and motors for electric propulsion plants' }, { no: 71, kind: 'Generators and motors for essential equipment' }],
    scope: 'Motor listrik dengan daya ≥ 100 kW.',
    prerequisites: [
      'Gambar motor sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Motor untuk instalasi penggerak listrik: poros diuji menurut C-M01E; tidak perlu bila bersertifikat BKI.',
      'Sudah punya Type Approval BKI: routine test. Belum punya: seri pertama type test, seri berikutnya routine test.',
    ],
    materialFrom: ['C-M01E (poros motor penggerak listrik)'],
    tests: [
      { group: 'Type test (seri pertama)', name: 'Daftar uji', refs: [v4('Sec. 20 A.4.3 dan Tabel 20.1', 'Type test pada mesin prototipe atau yang pertama dari satu batch.'), wv('Sec. 3 T.3.13', 'Rincian dan angka tiap uji; ada di tab Checklist.')] },
      { group: 'Routine test', name: 'Daftar uji', refs: [v4('Sec. 20 A.4.3 dan Tabel 20.1', 'Laporan uji rutin memuat nomor seri mesin yang sudah di-type test dan hasilnya (catatan 2).'), wv('Sec. 3 T.3.13')] },
      { name: 'Yang wajib disaksikan surveyor', refs: [v4('Sec. 20 A.4.1', 'Generator dan motor essential services daya 100 kW ke atas; motor instalasi ber-notasi (mis. SMP) 100 kW ke atas; uji material poros motor penggerak listrik, generator utama penggerak listrik, dan shaft generator yang porosnya bagian dari poros utama.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Gambar motor yang disetujui BKI atau Type Approval (bila belum ada di OGS)', 'Sertifikat motor (F32.1.02)', 'Laporan uji material atau sertifikat poros (motor penggerak listrik)', 'Laporan type test dan/atau routine test'],
    acsSteps: ACS_TYPE_APPROVAL,
    notes: [
      'Daftar uji per jenis (type test dan routine test) ada di tab Checklist, mengikuti Vol.IV Tabel 20.1.',
      'Ambang motor: ≥ 100 kW (Vol.IV Sec. 1 Tabel 1.3 dan Sec. 20 A.4.1). ITS menulis 100 kVA.',
      'ITS menulis "generator" di beberapa butir C-E02E (sisa salinan C-E01E); yang dimaksud motor listrik.',
    ],
  },
  {
    id: 'C-E03E',
    title: 'Switchboard',
    items: [{ no: 73 }],
    scope: 'Switchboard utama, darurat, penggerak listrik, distribusi, dan starter.',
    prerequisites: [
      'Gambar switchboard sudah disetujui Kantor Pusat. Bila belum, kirim lewat OGS atau BKI Armada.',
      'Komponen wajib type approval menurut Vol.IV Sec. 5 H.1: circuit breaker, load switch, disconnect switch, dan fuse untuk sambungan langsung ke busbar utama dan busbar multi-terminal tanpa fuse (switchboard utama, darurat, kontrol); pelindung generator; switchgear serial dengan jarak bebas dan rambat yang dikurangi (F.3.2). ITS juga menyebut kabel; Vol.IV H.1 tidak mendaftarkannya.',
      'Pengujian dilakukan di workshop di hadapan surveyor setelah perakitan selesai.',
    ],
    tests: [
      { name: 'Yang wajib disaksikan surveyor', refs: [v4('Sec. 5 H.2.2', 'Main, emergency, distribusi dengan daya terhubung ≥ 500 kW, semua switchboard sistem pendingin kargo notasi RIC, penggerak listrik, serta starter dan kontrol boiler uap dan thermal oil. Semua switchboard tetap diuji di pabrik; BKI dapat menetapkan uji pabrik untuk yang lain.')] },
      { name: 'Inspeksi visual dan dimensi', refs: [v4('Sec. 5 H.2.3.1', 'Pembuatan dicek terhadap gambar disetujui; komponen dan material sesuai Rules.'), ok('Gambar rangkaian yang disetujui')] },
      { name: 'Uji fungsi (perangkat proteksi menurut test plan)', refs: [v4('Sec. 5 H.2.3.2')] },
      { name: 'Uji tegangan tinggi', refs: [v4('Sec. 5 H.2.3.3, Tabel 5.4 dan 5.5', '1 menit, antar konduktor dan konduktor ke rangka. Switchgear type-approved: uji rutin boleh 85 % nilai tabel. Lihat kalkulator di tab Checklist.')] },
      { name: 'Uji tahanan isolasi', refs: [v4('Sec. 5 H.2.3.4', 'Setelah uji tegangan, ukur dengan DC minimal 500 V; tiap seksi uji minimal 1 MΩ.')] },
    ],
    retest: RETEST_V,
    report: 'F22.1.01',
    certificate: 'F32.1.02 (non-ACS); F32.1.03 (ACS)',
    ogsDocs: [...BASE_DOCS, 'Gambar switchboard yang disetujui BKI (bila belum ada di OGS)', 'Sertifikat uji (F32.1.02)', 'Laporan uji di workshop', 'Type Approval komponen switchboard'],
    notes: ['Vol.IV Sec. 21 C.2 juga mewajibkan saksi surveyor untuk: starter motor essential 100 kW/kVA ke atas; trafo dan autotrafo 100 kVA ke atas; power electronics essential 50 kW/kVA ke atas dan pengisi baterai 2 kW ke atas. Untuk switchboard, form F21.8.01.', 'Type approval proteksi generator (Sec. 21 E.5.1.3): hubung singkat, arus lebih, reverse power, sinkronisasi otomatis, under frequency, over/under voltage, diferensial, dan earth fault.', 'Isian form: nomor seri, tegangan, arus, frekuensi, total daya generator terhubung (kVA). Jalur ACS: pabrik punya MPA ber-ACS.', 'Circular 22-SV-185 catatan 13 dan 14 menentukan ambang daya per jenis switchboard.'],
  },
];

export const procedureById = (id: string): Procedure | undefined => PROCEDURES.find((p) => p.id === id);

/** Prosedur yang berlaku untuk satu item Circular 22-SV-185 (nomor dan, bila ada, sub-jenisnya). */
export function proceduresForItem(no: number, kind?: string): Procedure[] {
  return PROCEDURES.filter((p) => p.items.some((i) => i.no === no && (i.kind === undefined || i.kind === kind)));
}

/* ------------------------------------------------------------------ Edisi Rules dan tanggal berlaku */

export type EditionState = { level: 'ok' | 'warn' | 'unknown'; text: string };

/**
 * Tanggal acuan = tanggal kontrak pembangunan bila diisi, kalau tidak tanggal permohonan klas.
 * Edisi Rules yang berlaku mengikuti tanggal kontrak, bukan tanggal pemeriksaan.
 */
export function editionState(contractDate?: string | null, applicationDate?: string | null): EditionState {
  const d = contractDate || applicationDate || '';
  if (!d) return { level: 'unknown', text: `Tanggal kontrak belum diisi. Acuan memakai Rules for Materials (Vol.V) edisi ${VOL_V_EDITION.label}.` };
  if (d < VOL_V_EDITION.effective) {
    return {
      level: 'warn',
      text: `Tanggal acuan sebelum 1 Juli 2026: Vol.V edisi ${VOL_V_EDITION.label} belum berlaku untuk kapal ini. Nomor tabel dan isi acuan bisa berbeda; pakai Rules edisi saat kontrak.`,
    };
  }
  return { level: 'ok', text: `Vol.V edisi ${VOL_V_EDITION.label} berlaku untuk kapal ini.` };
}

/** Acuan yang isinya baru berlaku pada tanggal tertentu: 'belum' bila tanggal acuan sebelum tanggal itu (atau belum diisi). */
export function refTiming(ref: RuleRef, refDate?: string | null): 'berlaku' | 'belum' {
  if (!ref.effectiveFrom) return 'berlaku';
  return refDate && refDate >= ref.effectiveFrom ? 'berlaku' : 'belum';
}

/* ------------------------------------------------------------------ Kalkulator */

export type PipeTest = { bar: number; basis: string };

/**
 * Tekanan uji hidrolik pipa baja (Vol.V Sec. 5 A.8.8.2): standar 80 bar; boleh diturunkan ke 50 bar
 * bila tekanan kerja ≤ 25 bar. Pipa berdinding tipis berdiameter luar besar dibatasi agar yield/0,2 % proof stress
 * pada suhu ruang tidak terlampaui: Rules tidak memberi rumusnya, jadi tidak dihitung di sini.
 */
export function pipeTestPressure(workingBar: number | null): PipeTest | null {
  if (workingBar === null || !Number.isFinite(workingBar) || workingBar <= 0) return null;
  return workingBar <= 25
    ? { bar: 50, basis: 'Tekanan kerja ≤ 25 bar: boleh diturunkan ke nilai standar 50 bar (80 bar tetap diterima).' }
    : { bar: 80, basis: 'Tekanan kerja > 25 bar: nilai standar 80 bar.' };
}

export type PvClass = 'I' | 'II' | 'III';

/**
 * Kelas pressure vessel untuk udara tekan, uap, dan gas (Vol.III Sec. 8 Tabel 8.1):
 * I: pc > 16 bar atau t > 300 °C; II: pc ≤ 16 dan t ≤ 300; III: pc ≤ 7 dan t ≤ 170.
 * Syarat kelas III termasuk di dalam syarat kelas II; kelas yang dipakai adalah yang paling spesifik (bacaan saya atas tabel).
 */
export function airVesselClass(pcBar: number | null, tC: number | null): PvClass | null {
  if (pcBar === null || tC === null || !Number.isFinite(pcBar) || !Number.isFinite(tC) || pcBar <= 0) return null;
  if (pcBar <= 7 && tC <= 170) return 'III';
  if (pcBar <= 16 && tC <= 300) return 'II';
  return 'I';
}

/**
 * Tekanan uji hidrostatik pressure vessel (Vol.III Sec. 8 F.1.2): 1,5 × PB, minimum PB + 1 bar;
 * bila tekanan desain PR > PB, dasarnya PR. Vessel yang hanya menerima tekanan di bawah atmosfer tidak dicakup.
 */
export function vesselTestPressure(pbBar: number | null, prBar?: number | null): PipeTest | null {
  if (pbBar === null || !Number.isFinite(pbBar) || pbBar <= 0) return null;
  const useDesign = prBar !== null && prBar !== undefined && Number.isFinite(prBar) && prBar > pbBar;
  const base = useDesign ? (prBar as number) : pbBar;
  const bar = Math.max(1.5 * base, base + 1);
  return { bar: Math.round(bar * 100) / 100, basis: useDesign ? 'Tekanan desain lebih tinggi dari MAWP: 1,5 × tekanan desain.' : '1,5 × MAWP, minimum MAWP + 1 bar.' };
}

/** Silinder hidrolik: uji material disaksikan BKI bila p(e,perm) [bar] × Di [mm] > 20.000 (Vol.III Sec. 14 F.2.2). */
export function hydraulicCylinderWitness(pBar: number | null, diMm: number | null): { product: number; witnessed: boolean } | null {
  if (pBar === null || diMm === null || !Number.isFinite(pBar) || !Number.isFinite(diMm) || pBar <= 0 || diMm <= 0) return null;
  const product = Math.round(pBar * diMm * 100) / 100;
  return { product, witnessed: product > 20000 };
}

/** Crankshaft kompresor udara: uji material disaksikan bila diameter crank pin hitungan > 50 mm (Vol.III Sec. 2 M.2.2). */
export function compressorCrankTest(pinMm: number | null): 'disaksikan' | 'sertifikat-manufaktur' | null {
  if (pinMm === null || !Number.isFinite(pinMm) || pinMm <= 0) return null;
  return pinMm > 50 ? 'disaksikan' : 'sertifikat-manufaktur';
}

export type PipeClass = 'I' | 'II' | 'III';

/**
 * Tekanan uji hidrolik valve di hadapan surveyor (Vol.III Sec. 11 B.4.4): kelas pipa I dan II 1,5 × PR;
 * valve di sisi kapal minimum 5,0 bar. Bila dua-duanya berlaku, nilai yang lebih besar. Kelas III di luar sisi kapal:
 * B.4.4 tidak mewajibkan uji di hadapan surveyor (bar = null). Shut-off device juga diuji kekedapan pada tekanan nominal.
 */
export function valveTestPressure(prBar: number | null, pipeClass: PipeClass | null, shipSide: boolean): { bar: number | null; basis: string } | null {
  if (pipeClass === null) return null;
  const parts: { bar: number; why: string }[] = [];
  if (pipeClass !== 'III') {
    if (prBar === null || !Number.isFinite(prBar) || prBar <= 0) return null;
    parts.push({ bar: 1.5 * prBar, why: '1,5 × PR (pipa kelas I dan II)' });
  }
  if (shipSide) parts.push({ bar: 5, why: 'valve sisi kapal: minimum 5,0 bar' });
  if (parts.length === 0) return { bar: null, basis: 'Kelas III di luar sisi kapal: Sec. 11 B.4.4 tidak mewajibkan uji hidrolik di hadapan surveyor.' };
  const top = parts.reduce((a, b) => (b.bar > a.bar ? b : a));
  return { bar: Math.round(top.bar * 100) / 100, basis: parts.length > 1 ? `Nilai terbesar dari: ${parts.map((p) => p.why).join('; ')}.` : `${top.why[0].toUpperCase()}${top.why.slice(1)}.` };
}
