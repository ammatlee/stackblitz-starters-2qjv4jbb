/**
 * BKI ITS Part C (Instructions for Surveyors, Material & Components), kelompok H (hull).
 * Cara sertifikasi per produk: uji apa, acuan Rules mana, form laporan, dokumen ke OGS.
 *
 * Sumber: ITS C-H01E … C-H12E (Issue 2, berlaku 1 Jan 2022).
 * Setiap acuan Rules sudah dicocokkan ke Rules for Materials (Pt.1, Vol.V) edisi Juli 2026.
 * Status acuan:
 *  - ok         : cocok dengan Vol.V Juli 2026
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

const ok = (text: string, note?: string): RuleRef => ({ text, status: 'ok', note });
const upd = (text: string, note: string, effectiveFrom?: string): RuleRef => ({ text, status: 'diperbarui', note, effectiveFrom });
const wait = (text: string, note?: string): RuleRef => ({ text, status: 'menunggu', note });
const ext = (text: string, note?: string): RuleRef => ({ text, status: 'eksternal', note });
const v = (text: string, note?: string, effectiveFrom?: string): RuleRef => ({ text: `Vol.V ${text}`, status: 'ok', note, effectiveFrom });

const RETEST_V = v('Sec. 2 H (retest)');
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
      { name: 'NDT (MT/PT dan UT)', refs: [wait('Rules for Welding (Pt.1, Vol.VI) Sec. 12 I.6.5', 'Belum dicocokkan: perlu Vol.VI.')] },
      { name: 'Uji kebocoran (selain rudder pelat tunggal)', refs: [wait('Rules for Welding (Pt.1, Vol.VI) Sec. 12 I.5', 'Belum dicocokkan: perlu Vol.VI.')] },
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
        refs: [wait('Rules for Hull (Pt.1, Vol.II) Sec. 17 B.6.4.1', 'Belum dicocokkan: perlu Vol.II.'), ext('IACS UI SC 156 butir 5.4')],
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
      { name: 'Uji kekedapan', refs: [wait('Rules for Hull (Pt.1, Vol.II) Sec. 17 B.6.4.1', 'Belum dicocokkan: perlu Vol.II.')] },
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
