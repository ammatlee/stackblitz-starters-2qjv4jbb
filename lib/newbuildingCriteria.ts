/* Kriteria penerimaan (acuan) per item tahap Fabrication.
   Hanya baca: tidak mempengaruhi status Belum/Selesai/N/A maupun perhitungan progress.
   Sumber: IACS UR S14 Rev.7 (Dec 2022) dan IACS Rec. 47 Rev.10 Corr.1 (Oct 2025).
   Angka disalin dari PDF; periksa ulang tanda ≤ dan < ke dokumen asli bila menambah baris. */

   import { BLOCK_PARAMS, BLOCK_TABLE, BLOCK_TYPES, FAIR_BETWEEN, FAIR_WITH } from './fabricationRules';

   export const CRITERIA_SOURCES = {
    s14: 'IACS UR S14 Rev.7 (Dec 2022), berlaku untuk kontrak mulai 1 Jan 2024',
    rec47: 'IACS Rec. 47 Rev.10 Corr.1 (Oct 2025)',
    bkiSeaTrial: 'BKI Guidance for Sea Trials of Motor Vessels, Pt.1 Vol.B (edisi 2019)',
    bkiInclining: 'BKI R-31 Recommended procedure for inclining test (Inclining test unified procedure)',
    bkiWelding: 'BKI Rules for Welding, Pt.1 Seagoing Ships Vol.VI (edisi Juli 2026), Sec. 3, 4, dan 12',
    bkiDomestic: 'BKI Peraturan Kapal Domestik, Pt.8 Vol.I (edisi Konsolidasi 2022), Bab 5 Material dan Pengelasan',
  } as const;
  
  export const CRITERIA_DISCLAIMER = 'Acuan IACS. Keputusan akhir mengikuti Rules BKI, ITP, dan standar yang disetujui.';
  export const CRITERIA_DISCLAIMER_WELDING = 'Acuan Rules BKI (Welding atau Kapal Domestik). Keputusan akhir mengikuti persetujuan BKI untuk welding shop, WPS, dan welder yang bersangkutan, serta ITP yang disetujui.';
  export const CRITERIA_DISCLAIMER_SEATRIAL = 'Acuan Guidance BKI 2019. Keputusan akhir mengikuti Rules BKI, sea trial program yang disetujui, dan persyaratan Flag.';
  
  export const CRITERIA_DISCLAIMER_INCLINING = 'Acuan BKI R-31 (rekomendasi). Prosedur alternatif yang setara boleh diterima BKI; keputusan akhir mengikuti BKI dan persyaratan Flag.';

  export type CriteriaRow = {
    param: string;
    /** Nilai tunggal (S14 tidak membedakan Standard dan Limit). */
    value?: string;
    /** Rec. 47: bisa kosong bila dokumen hanya memuat salah satunya. */
    standard?: string | null;
    limit?: string | null;
    note?: string;
    /** Rujukan pasal/tabel dan halaman PDF. */
    ref: string;
  };
  
  export type CriteriaGroup = {
    title?: string;
    columns: 'value' | 'stdlimit';
    /** Ditampilkan di lipatan "Selengkapnya" supaya daftar utama tetap pendek. */
    collapsed?: boolean;
    rows: CriteriaRow[];
  };
  
  export type CriteriaSet = {
    source: keyof typeof CRITERIA_SOURCES;
    groups: CriteriaGroup[];
    notes: string[];
    /** Kalkulator kecil yang ditampilkan di bawah tabel. */
    calc?: 'partC';
  };
  
  const LEAK: CriteriaSet = {
    source: 's14',
    groups: [
      {
        title: 'Metode dan nilai uji',
        columns: 'value',
        rows: [
          { param: 'Hose test', value: 'Tekanan di nozzle ≥ 2 bar; diameter dalam nozzle ≥ 12 mm; jarak tegak lurus ke sambungan ≤ 1,5 m; semprotan langsung ke las', note: 'Sambungan harus terlihat dari sisi seberangnya.', ref: 'S14 Part A 4.4.3, hlm. 6' },
          { param: 'Tank air test', value: 'Beda tekanan stabil ≥ 0,15 bar di atas atmosfer, dengan larutan pendeteksi bocor', note: 'U-tube atau dua manometer terkalibrasi. Periksa dua kali: segera setelah larutan diberikan, dan sekitar 4–5 menit kemudian.', ref: 'S14 Part A 4.4.4, hlm. 7' },
          { param: 'Compressed air fillet weld test', value: 'Tekanan udara ≥ 0,15 bar terverifikasi di tiap ujung semua lintasan yang diuji', note: 'Berlaku juga untuk partial penetration dengan root face besar (6–8 mm).', ref: 'S14 Part A 4.4.5, hlm. 7' },
          { param: 'Vacuum box test', value: 'Vakum 0,20–0,26 bar di dalam box', note: 'Larutan pendeteksi bocor di sekitar weld cap.', ref: 'S14 Part A 4.4.6, hlm. 7' },
          { param: 'Hydrostatic / hydropneumatic sebagai leak test', value: 'Boleh, asal permukaan yang diperiksa bebas embun', ref: 'S14 Part A 4.3 dan 4.7, hlm. 6 dan 8' },
          { param: 'Hose test tidak praktis (risiko merusak mesin, isolasi listrik, outfitting)', value: 'Diganti pemeriksaan visual teliti pada sambungan las, didukung dye penetrant atau uji ultrasonik bila perlu', ref: 'S14 Part A 4.4.3, hlm. 6' },
        ],
      },
      {
        title: 'Waktu uji, coating, dan akses (Tabel 3)',
        columns: 'value',
        rows: [
          { param: 'Saksi dan tahap', value: 'Dihadiri Surveyor, mendekati akhir pekerjaan, setelah pintu, jendela, dan penetrasi (termasuk sambungan pipa) terpasang, sebelum ceiling atau semen menutup sambungan', ref: 'S14 Part A 4.1, hlm. 5' },
          { param: 'Butt las otomatis', value: 'Leak test tidak wajib. Coating boleh sebelum leak test bila las sudah diperiksa visual dan memuaskan Surveyor', note: 'Surveyor berhak meminta leak test sebelum final coating pada erection butt otomatis.', ref: 'S14 Part A 4.5.1 dan Tabel 3, hlm. 8 dan 13' },
          { param: 'Butt las manual / semi-otomatis', value: 'Leak test wajib. Coating baru boleh setelah leak test. Akses aman wajib', note: 'Butt FCAW semi-otomatis tidak perlu diuji bila visual menunjukkan profil kontinu dan seragam, bebas repair, dan NDE tidak menunjukkan cacat berarti.', ref: 'S14 Part A Tabel 3 dan catatan 4, hlm. 13' },
          { param: 'Fillet batas tangki/kompartemen (termasuk penetrasi)', value: 'Leak test wajib. Coating baru boleh setelah leak test. Akses aman wajib', ref: 'S14 Part A Tabel 3, hlm. 13' },
          { param: 'Coating sementara yang bisa menutupi cacat', value: 'Mengikuti waktu yang sama dengan final coating. Shop primer dikecualikan', ref: 'S14 Part A 4.5.2, hlm. 8' },
        ],
      },
    ],
    notes: [
      'Leak test dilakukan per tangki atau kompartemen. Pencatatan per kompartemen tersedia di tahap berikutnya.',
      'Metode lain boleh bila Kelas menyetujuinya sebelum pengujian dimulai (4.4.9).',
    ],
  };
  
  const STRUCT: CriteriaSet = {
    source: 's14',
    calc: 'partC',
    groups: [
      {
        title: 'Tinggi uji (di atas top of tank)',
        columns: 'value',
        rows: [
          { param: 'Part A/B (kapal SOLAS): tangki dasar ganda, double side, deep tank, peak tank', value: 'Nilai terbesar dari: top of overflow, atau 2,4 m di atas top of tank. Dasar ganda dan double side juga sampai bulkhead deck', ref: 'S14 Part A Tabel 1 butir 1, 3, 5, 8, hlm. 9' },
          { param: 'Part A/B: tangki bahan bakar', value: 'Nilai terbesar dari: top of overflow, 2,4 m di atas top of tank, top of tank + tekanan uap desain, atau bulkhead deck', ref: 'S14 Part A Tabel 1 butir 21, hlm. 10' },
          { param: 'Part A/B: cargo oil tank', value: 'Nilai terbesar dari: top of overflow, 2,4 m di atas top of tank, atau top of tank + tekanan uap desain', ref: 'S14 Part A Tabel 1 butir 6, hlm. 9' },
          { param: 'Part C (non-SOLAS)', value: '0,3D + 0,76 m di atas top of tank, tidak perlu lebih dari 2,4 m (D = depth kapal)', note: 'Hanya menggantikan syarat 2,4 m. Syarat lain di Tabel 1 Part A (top of overflow, dll.) tetap berlaku.', ref: 'S14 Part C 2.3, hlm. 16' },
          { param: 'Chain locker', value: 'Sampai top of chain pipe', ref: 'S14 Part A Tabel 1 butir 18, hlm. 10' },
          { param: 'Ballast duct', value: 'Nilai terbesar dari tekanan maksimum pompa ballast atau setelan relief valve', ref: 'S14 Part A Tabel 1 butir 20, hlm. 10' },
        ],
      },
      {
        title: 'Metode, jumlah tangki, dan pengecualian',
        columns: 'value',
        rows: [
          { param: 'Metode', value: 'Hydrostatic. Hydropneumatic diterima bila ada keterbatasan praktis (kekuatan landasan, massa jenis cairan)', note: 'Seluruh permukaan luar diperiksa terhadap distorsi, bulging, buckling, kerusakan lain, dan bocor.', ref: 'S14 Part A 4.2.1, 4.4.1, 4.4.2, hlm. 5 dan 6' },
          { param: 'Kapan boleh dilakukan', value: 'Boleh saat kapal afloat, asal hasil leak test sudah memuaskan sebelum afloat', ref: 'S14 Part A 4.2.1, hlm. 5' },
          { param: 'Jumlah tangki (Part C)', value: 'Minimal satu tangki dari satu grup tangki yang mirip struktur, per kapal. Tangki lain diuji bocor dengan air test', note: 'Tidak berlaku untuk batas ruang kargo yang berdekatan dengan kompartemen lain pada tanker, atau tangki kargo terpisah/polutan: semuanya wajib uji struktural.', ref: 'S14 Part C 2.4, hlm. 16' },
          { param: 'Pemilihan tangki', value: 'Dipilih agar semua anggota struktur representatif teruji terhadap tarik dan tekan. Batas diuji dari minimal satu sisi', ref: 'S14 Part C 2.2, hlm. 16' },
          { param: 'Tangki < 2 m³', value: 'Uji struktural boleh diganti leak test', ref: 'S14 Part C 2.6, hlm. 16' },
          { param: 'Tambahan tangki', value: 'Dapat diminta bila perlu setelah uji tangki pertama', ref: 'S14 Part C 2.5, hlm. 16' },
          { param: 'Kapal kembar (sister ship)', value: 'Dapat dikecualikan bila semua tangki lolos leak test dan inspeksi, serta minimal satu tangki atau ruang per kapal diuji struktural', note: 'Sister ship dengan lunas diletakkan ≥ 2 tahun setelah serah terima kapal terakhir hanya atas kebijakan Kelas, dengan syarat tertentu.', ref: 'S14 Part C 2.7 dan 2.8, hlm. 17' },
          { param: 'Ruang non-tangki dan tangki di luar subdivisi kedap air', value: 'Uji struktural boleh dikecualikan bila kekedapan terbukti lewat leak test dan inspeksi. Tidak boleh dikecualikan untuk ballast hold, chain locker, dan satu cargo hold representatif bila dipakai ballast di pelabuhan', ref: 'S14 Part A 4.2.2.3 dan 4.2.2.4, hlm. 5' },
          { param: 'Tangki untuk kargo lebih berat dari air laut', value: 'Tinggi uji mensimulasikan muatan sebenarnya sejauh praktis, tidak melebihi tekanan desain internal maksimum di top of tank', ref: 'S14 Part A 4.4.1, hlm. 6' },
        ],
      },
    ],
    notes: [
      'Tug dan tongkang umumnya non-SOLAS (Part C). Konfirmasi rezim yang dipakai kapal ini bersama Surveyor/BKI.',
      'Top of tank adalah geladak yang membentuk bagian atas tangki, tanpa menghitung hatchway.',
    ],
  };
  
  
  const R = (param: string, standard: string | null, limit: string | null, ref: string, note?: string): CriteriaRow => ({ param, standard, limit, ref, ...(note ? { note } : {}) });
  
  const REC47_NOTES = [
    'Tanda "-" berarti dokumen tidak mencantumkan nilai itu. Bila Limit kosong, nilai di luar Standard diputuskan oleh Kelas (Rec. 47 Sec. 1.1–1.2).',
    'Rec. 47 berlaku sebagai pedoman bila tidak ada standar galangan atau nasional yang diterima Kelas. Untuk area kritis atau tegangan tinggi, Kelas dapat meminta toleransi lebih ketat (Sec. 1.3 dan 7).',
    'Kriteria penerimaan NDT ada di UR W33 dan tidak dimuat di sini.',
  ];
  
  const comma = (n: number): string => String(n).replace('.', ',');
  const pm = (n: number): string => `± ${comma(n)}`;

  const FITUP: CriteriaSet = {
    source: 'rec47',
    groups: [
      {
        title: 'Alignment dan gap komponen (mm)',
        columns: 'stdlimit',
        rows: [
          R('Butt weld: a, t = tebal pelat yang lebih tipis', null, 'a ≤ 0,15t (strength member); a ≤ 0,2t (lainnya), maks 4,0', 'Rec. 47 Tabel 7.1, hlm. 24'),
          R('Fillet weld: a, t1 = tebal member yang lebih tipis', null, 'a ≤ t1/3 (strength dan higher stress member); a ≤ t1/2 (lainnya)', 'Rec. 47 Tabel 7.1, hlm. 24', 'Boleh dicek dengan heel line. Bila t3 < t1, pakai t3 sebagai pengganti t1.'),
          R('Flange T-longitudinal: a, b = lebar flange', 'a ≤ 0,04b (strength member)', 'a = 8,0', 'Rec. 47 Tabel 7.2, hlm. 25'),
          R('Tinggi T-bar, L-angle bar, atau bulb: a, t = tebal web', 'a ≤ 0,15t (strength member); a ≤ 0,20t (lainnya)', 'a = 3,0', 'Rec. 47 Tabel 7.2, hlm. 25'),
          R('Panel stiffener: d, L = panjang acuan', 'd ≤ L/50', null, 'Rec. 47 Tabel 7.2, hlm. 25'),
          R('Gap bracket/intercostal dengan stiffener', 'a ≤ 2,0', 'a = 3,0', 'Rec. 47 Tabel 7.2, hlm. 25'),
          R('Gap lap weld', 'a ≤ 2,0', 'a = 3,0', 'Rec. 47 Tabel 7.2, hlm. 25'),
          R('Gap beam dengan frame', 'a ≤ 2,0', 'a = 5,0', 'Rec. 47 Tabel 7.3, hlm. 26'),
          R('Gap di sekitar cut-out stiffener (s)', 's ≤ 2,0', 's = 3,0', 'Rec. 47 Tabel 7.3, hlm. 26'),
        ],
      },
      {
        title: 'Gap persiapan tepi, las manual dan semi-otomatis (mm)',
        columns: 'stdlimit',
        rows: [
          R('Butt: square (t ≤ 5), single bevel (t > 5), double bevel (t > 19), double vee (tanpa backing strip)', 'G ≤ 3', 'G = 5', 'Rec. 47 Tabel 8.1 dan 8.2, hlm. 27 dan 28'),
          R('Single vee butt, satu sisi dengan backing strip', 'G = 3 sampai 9', 'G = 16', 'Rec. 47 Tabel 8.2, hlm. 28'),
          R('Tee fillet dan inclined fillet', 'G ≤ 2', 'G = 3', 'Rec. 47 Tabel 8.3, hlm. 29'),
          R('Single bevel tee dengan permanent backing', 'G ≤ 4 sampai 6; θ = 30° sampai 45°', 'G = 16', 'Rec. 47 Tabel 8.3, hlm. 29', 'Biasanya tidak untuk strength member.'),
          R('Single bevel tee', 'G ≤ 3', null, 'Rec. 47 Tabel 8.3, hlm. 29'),
          R('Single J bevel tee dan double J bevel tee simetris', 'G = 2,5 sampai 4', null, 'Rec. 47 Tabel 8.4, hlm. 30'),
          R('Double bevel tee, simetris dan asimetris (t > 19)', 'G ≤ 3', null, 'Rec. 47 Tabel 8.4, hlm. 30'),
          R('Las otomatis SAW', '0 ≤ G ≤ 0,8', 'G = 2', 'Rec. 47 Tabel 8.6, hlm. 32'),
        ],
      },
      {
        title: 'Jarak antar las, d minimum (mm)',
        columns: 'stdlimit',
        rows: [
          R('Scallop di atas weld seam: d dari kaki fillet ke kaki butt', null, 'd ≥ 5 (strength member); d ≥ 0 (lainnya)', 'Rec. 47 Tabel 8.7, hlm. 33'),
          R('Dua butt weld', null, 'd ≥ 0', 'Rec. 47 Tabel 8.7, hlm. 33'),
          R('Butt weld ke fillet weld: d dari kaki ke kaki', null, 'd ≥ 10 (strength member); d ≥ 0 (lainnya)', 'Rec. 47 Tabel 8.7, hlm. 33'),
          R('Butt weld ke cut-out', 'd ≥ 30', null, 'Rec. 47 Tabel 8.7, hlm. 33'),
          R('Butt weld pada margin plate', 'd ≥ 300', 'd = 150', 'Rec. 47 Tabel 8.7, hlm. 33'),
        ],
      },
      {
        title: 'Tindakan bila di luar Limit (Tabel 9.1 sampai 9.12)',
        columns: 'value',
        collapsed: true,
        rows: [
          { param: 'Alignment butt: a > 0,15t1 (strength) atau a > 0,2t1 (lainnya), atau a > 4 mm', value: 'Lepas dan sesuaikan ulang (release and adjust).', ref: 'Rec. 47 Tabel 9.1, hlm. 34' },
          { param: 'Alignment fillet, strength dan higher stress member', value: 't1/3 < a ≤ t1/2: umumnya naikkan throat las 10%. a > t1/2: lepas dan sesuaikan ulang pada jarak minimal 50a.', ref: 'Rec. 47 Tabel 9.1, hlm. 34' },
          { param: 'Alignment fillet, lainnya', value: 'a > t1/2: lepas dan sesuaikan ulang pada jarak minimal 30a.', ref: 'Rec. 47 Tabel 9.1, hlm. 34' },
          { param: 'Alignment flange T-longitudinal', value: '0,04b < a ≤ 0,08b (maks 8 mm): gerinda sudut hingga taper halus, panjang minimal 3a. a > 0,08b atau 8 mm: lepas dan sesuaikan ulang pada jarak minimal 50a.', ref: 'Rec. 47 Tabel 9.1, hlm. 34' },
          { param: 'Alignment tinggi T-bar, L-angle bar, bulb', value: '3 < a ≤ 6 mm: bangun dengan pengelasan. a > 6 mm: lepas dan sesuaikan ulang, minimal 50a (strength member) atau 30a (lainnya).', ref: 'Rec. 47 Tabel 9.1, hlm. 34' },
          { param: 'Gap lap weld', value: '3 < a ≤ 5 mm: kaki las ditambah sebesar kelebihan gap di atas 3 mm. a > 5 mm: member disejajarkan ulang.', ref: 'Rec. 47 Tabel 9.1, hlm. 34' },
          { param: 'Gap bracket/intercostal dengan stiffener', value: '3 < a ≤ 5 mm: kaki las ditambah sebesar kelebihan di atas 3 mm. 5 < a ≤ 10 mm: chamfer 30° sampai 40°, bangun dengan pengelasan memakai backing. a > 10 mm: perbesar gap sekitar 50 mm dan pasang collar plate, b = 2t + 25 mm (min. 50 mm).', ref: 'Rec. 47 Tabel 9.2, hlm. 35' },
          { param: 'Gap beam dengan frame', value: '3 < a ≤ 5 mm: kaki las ditambah sebesar kelebihan di atas 3 mm. a > 5 mm: lepas dan sesuaikan ulang.', ref: 'Rec. 47 Tabel 9.2, hlm. 35' },
          { param: 'Posisi scallop, d < 75 mm', value: 'Potong web di antara scallop dan slot lalu pasang collar plate (b min. 50 mm), atau pasang collar kecil atau collar plate di atas scallop.', ref: 'Rec. 47 Tabel 9.3, hlm. 36' },
          { param: 'Gap di sekitar cut-out stiffener (s)', value: '3 < s ≤ 5 mm: kaki las ditambah sebesar kelebihan gap di atas 2 mm. 5 < s ≤ 10 mm: nib di-chamfer dan dibangun dengan pengelasan. s > 10 mm: potong nib dan pasang collar plate setinggi nib (b = 20 sampai 50 mm).', ref: 'Rec. 47 Tabel 9.3, hlm. 36' },
          { param: 'Gap butt square', value: 'G ≤ 10 mm: chamfer 45° dan bangun dengan pengelasan. G > 10 mm: bangun dengan backing strip (dilepas, di-back gouge, seal weld), atau insert plate lebar minimal 300 mm.', ref: 'Rec. 47 Tabel 9.4, hlm. 37' },
          { param: 'Gap butt bevel dan vee', value: '5 mm < G ≤ 1,5t (maks 25 mm): bangun gap dengan pengelasan di satu atau kedua tepi sampai maksimum 0,5t, pakai backing strip bila perlu (dilepas, di-back gouge, seal weld). G > 25 mm atau 1,5t, mana yang lebih kecil: insert plate lebar minimal 300 mm.', ref: 'Rec. 47 Tabel 9.4 dan 9.5, hlm. 37 dan 38' },
          { param: 'Gap tee fillet', value: '3 < G ≤ 5 mm: kaki las menjadi kaki Rule + (G − 2) mm. 5 < G ≤ 16 mm atau G ≤ 1,5t: chamfer 30° sampai 45°, bangun satu sisi (backing strip bila perlu), gerinda, las. G > 16 mm atau G > 1,5t: insert plate lebar minimal 300 mm.', ref: 'Rec. 47 Tabel 9.6, hlm. 39' },
          { param: 'Liner treatment (gap tee fillet)', value: 't2 ≤ t ≤ t1, G ≤ 2 mm, a = 5 mm + panjang kaki fillet.', note: 'Tidak dipakai di cargo area atau area tegangan tarik menembus tebal liner.', ref: 'Rec. 47 Tabel 9.6, hlm. 39' },
          { param: 'Single bevel tee', value: '3 < G ≤ 5 mm: bangun las. 5 < G ≤ 16 mm: bangun dengan pengelasan (backing strip bila perlu), lepas backing, back gouge, back weld. G > 16 mm: sisipkan pelat baru lebar minimal 300 mm.', ref: 'Rec. 47 Tabel 9.7, hlm. 40' },
          { param: 'Double bevel tee dan J bevel tee', value: '5 < G ≤ 16 mm: bangun dengan backing bar keramik atau yang disetujui, lepas, back gouge, back weld. G > 16 mm: insert plate tinggi minimal 300 mm.', ref: 'Rec. 47 Tabel 9.8, hlm. 41' },
          { param: 'Jarak scallop ke weld seam kurang', value: 'Potong lubang dan gerinda halus sampai jarak tercapai.', ref: 'Rec. 47 Tabel 9.10, hlm. 43' },
          { param: 'Lubang keliru D < 200 mm', value: 'Strength member: buka lubang minimal diameter 75 mm lalu pasang dan las spigot piece (tidak di area tegangan tinggi/fatigue tanpa persetujuan Kelas), atau buka lebih dari 300 mm dan pasang insert plate. Lainnya: buka lebih dari 300 mm dan pasang insert plate, atau pasang lap plate (L min. 50 mm).', ref: 'Rec. 47 Tabel 9.11, hlm. 44' },
          { param: 'Lubang keliru D ≥ 200 mm', value: 'Strength member: buka lubang dan pasang insert plate. Lainnya: buka lebih dari 300 mm dan pasang insert plate, atau pasang lap plate (L min. 50 mm).', ref: 'Rec. 47 Tabel 9.11, hlm. 44' },
          { param: 'Insert plate', value: 'L dan B minimal 300 mm; radius sudut R = 5t (min. 100 mm). Seam insert dilas dulu, seam lama dilepas dan dilas minimal 100 mm.', ref: 'Rec. 47 Tabel 9.12, hlm. 45' },
        ],
      },
    ],
    notes: [
      ...REC47_NOTES,
      'Tabel 8.1 dan 8.2: bentuk persiapan tepi lain boleh diterima Kelas menurut UR W28 (catatan 1 pada tabel).',
      'Perbaikan besar wajib dilaporkan galangan ke Kelas untuk persetujuan (Rec. 47 Sec. 9, hlm. 9).',
    ],
  };

  const WELD_PROFILE_ACTIONS: CriteriaGroup = {
    title: 'Tindakan bila profil las di luar batas (Tabel 9.9)',
    columns: 'value',
    collapsed: true,
    rows: [
      { param: 'Panjang kaki atau throat fillet kurang', value: 'Tambah kaki atau throat dengan las tumpang (overlay). Short bead minimum: lihat Tabel 9.14.', ref: 'Rec. 47 Tabel 9.9, hlm. 42' },
      { param: 'Toe angle fillet atau butt, θ > 90°', value: 'Gerinda, dan las bila perlu, sampai θ ≤ 90°.', ref: 'Rec. 47 Tabel 9.9, hlm. 42' },
      { param: 'Undercut butt', value: 'Strength member 0,5 < D ≤ 1 mm, dan lainnya 0,8 < D ≤ 1 mm: gerinda halus (lokal saja) atau isi las. D > 1 mm: isi las.', ref: 'Rec. 47 Tabel 9.9, hlm. 42' },
      { param: 'Undercut fillet', value: '0,8 < D ≤ 1 mm: gerinda halus (lokal saja) atau isi las. D > 1 mm: isi las.', ref: 'Rec. 47 Tabel 9.9, hlm. 42' },
      { param: 'Weld spatter', value: 'Sebelum blasting: lepas dengan scraper atau palu. Setelah blasting: palu atau scraper; bila sulit, gerinda sudut tajamnya hingga tumpul. Pada prinsipnya permukaan las tidak digerinda.', ref: 'Rec. 47 Tabel 9.13, hlm. 46' },
      { param: 'Arc strike (HT steel, cast steel, grade E, TMCP HT, baja suhu rendah)', value: 'Hilangkan zona yang mengeras dengan gerinda atau overlapped weld bead. Panjang short bead minimum: lihat Tabel 9.14.', note: 'Preheat 100 ± 25 °C untuk short bead.', ref: 'Rec. 47 Tabel 9.13 dan 9.14, hlm. 46 dan 47' },
    ],
  };

  const VISUAL: CriteriaSet = {
    source: 'rec47',
    groups: [
      {
        title: 'Profil las (Tabel 8.5)',
        columns: 'stdlimit',
        rows: [
          R('Butt weld toe angle θ dan tinggi reinforcement h', 'θ ≤ 60°; h ≤ 6 mm', 'θ ≤ 90°', 'Rec. 47 Tabel 8.5, hlm. 31'),
          R('Butt weld undercut D', null, 'D ≤ 0,5 mm (strength member); D ≤ 0,8 mm (lainnya)', 'Rec. 47 Tabel 8.5, hlm. 31'),
          R('Fillet weld leg length s dan throat a, atas ukuran desain sd dan ad', null, 's ≥ 0,9 sd; a ≥ 0,9 ad (pada las pendek)', 'Rec. 47 Tabel 8.5, hlm. 31'),
          R('Fillet weld toe angle θ', null, 'θ ≤ 90°', 'Rec. 47 Tabel 8.5, hlm. 31', 'Di area konsentrasi tegangan dan fatigue, Kelas dapat meminta sudut yang lebih kecil.'),
          R('Fillet weld undercut D', null, 'D ≤ 0,8 mm', 'Rec. 47 Tabel 8.5, hlm. 31'),
        ],
      },
      {
        title: 'Fairness pelat antar frame, lenturan maksimum (mm, Tabel 6.10)',
        columns: 'stdlimit',
        rows: FAIR_BETWEEN.map((f) => R(f.label, String(f.std), String(f.lim), 'Rec. 47 Tabel 6.10, hlm. 21')),
      },
      {
        title: 'Fairness pelat dengan frame (Tabel 6.11)',
        columns: 'stdlimit',
        rows: FAIR_WITH.map((f) =>
          R(f.label, f.kStd === null ? null : `± ${f.kStd} l/1000 mm`, `± ${f.kLim} l/1000 mm`, 'Rec. 47 Tabel 6.11, hlm. 22', 'l = span frame (mm), minimum 3000 mm, diukur dalam satu transverse space.')
        ),
      },
      {
        title: 'Deformasi komponen (Tabel 6.1, 6.2, 6.4)',
        columns: 'stdlimit',
        rows: [
          R('Flanged longitudinal/bracket: lebar flange terhadap ukuran benar', '± 3 mm', '± 5 mm', 'Rec. 47 Tabel 6.1, hlm. 11'),
          R('Flanged longitudinal/bracket: sudut flange-web terhadap template', '± 3 mm per 100 mm a', '± 5 mm per 100 mm a', 'Rec. 47 Tabel 6.1, hlm. 11'),
          R('Flanged longitudinal/bracket: kelurusan dalam bidang flange dan web', '± 10 mm per 10 m', '± 25 mm per 10 m', 'Rec. 47 Tabel 6.1, hlm. 11'),
          R('Built-up frame/longitudinal: kemiringan flange terhadap web', '± 1,5 mm per 100 mm a', '± 3 mm per 100 mm a', 'Rec. 47 Tabel 6.2, hlm. 12'),
          R('Built-up: distorsi face plate d', 'd ≤ 3 + a/100 mm', 'd ≤ 5 + a/100 mm', 'Rec. 47 Tabel 6.2, hlm. 12'),
          R('Built-up longitudinal, frame, girder, web: distorsi dalam bidang web dan flange', '± 10 mm per 10 m', '± 25 mm per 10 m', 'Rec. 47 Tabel 6.2, hlm. 12'),
          R('Pillar antar geladak: lengkung', '4 mm', '6 mm', 'Rec. 47 Tabel 6.4, hlm. 15'),
          R('Struktur silinder (pillar, mast, post): selisih diameter D', '± D/200 mm, maks + 5 mm', '± D/150 mm, maks 7,5 mm', 'Rec. 47 Tabel 6.4, hlm. 15'),
          R('Tripping bracket dan small stiffener: distorsi tepi bebas a', 'a ≤ t/2 mm', 'a = t', 'Rec. 47 Tabel 6.4, hlm. 15'),
          R('Ovality struktur silinder', null, 'dmax − dmin ≤ 0,02 dmax', 'Rec. 47 Tabel 6.4, hlm. 15'),
        ],
      },
      {
        title: 'Suhu maksimum permukaan saat line heating (Tabel 6.5)',
        columns: 'value',
        collapsed: true,
        rows: [
          { param: 'Proses konvensional AH32 sampai EH32 dan AH36 sampai EH36, dan TMCP AH36 sampai EH36 (Ceq > 0,38%): pendinginan air langsung setelah pemanasan', value: 'Di bawah 650 °C', ref: 'Rec. 47 Tabel 6.5, hlm. 16' },
          { param: 'Kelompok yang sama: pendinginan udara setelah pemanasan', value: 'Di bawah 900 °C', ref: 'Rec. 47 Tabel 6.5, hlm. 16' },
          { param: 'Kelompok yang sama: pendinginan udara lalu air', value: 'Di bawah 900 °C; suhu awal pendinginan air harus di bawah 500 °C', ref: 'Rec. 47 Tabel 6.5, hlm. 16' },
          { param: 'TMCP AH32 sampai DH32 dan AH36 sampai DH36 (Ceq ≤ 0,38%): pendinginan air langsung atau udara', value: 'Di bawah 1000 °C', ref: 'Rec. 47 Tabel 6.5, hlm. 16' },
          { param: 'TMCP EH32 dan EH36 (Ceq ≤ 0,38%): pendinginan air langsung atau udara', value: 'Di bawah 900 °C', ref: 'Rec. 47 Tabel 6.5, hlm. 16', note: 'Ceq = C + Mn/6 + (Cr + Mo + V)/5 + (Ni + Cu)/15 (%). Tabel tidak memuat kolom Limit.' },
        ],
      },
      {
        title: 'Preheating pada suhu rendah (Tabel 6.12)',
        columns: 'value',
        collapsed: true,
        rows: [
          { param: 'Baja normal strength A, B, D, E', value: 'Preheat bila suhu base metal di bawah −5 °C. Suhu preheat minimum 20 °C.', ref: 'Rec. 47 Tabel 6.12, hlm. 23' },
          { param: 'Baja higher strength AH32 sampai EH32 dan AH36 sampai EH36 (TMCP maupun konvensional)', value: 'Preheat bila suhu base metal di bawah 0 °C. Suhu preheat minimum 20 °C.', ref: 'Rec. 47 Tabel 6.12, hlm. 23', note: 'Berlaku kecuali prosedur las yang disetujui menetapkan suhu lebih tinggi.' },
        ],
      },
      {
        title: 'Panjang short bead untuk perbaikan scar dan weld bead (Tabel 9.14)',
        columns: 'value',
        collapsed: true,
        rows: [
          { param: 'Perbaikan scar: HT steel, cast steel, TMCP HT (Ceq > 0,36%), baja suhu rendah (Ceq > 0,36%)', value: 'Short bead minimum 50 mm', ref: 'Rec. 47 Tabel 9.14, hlm. 47' },
          { param: 'Perbaikan scar: mild steel grade E', value: 'Short bead minimum 30 mm', ref: 'Rec. 47 Tabel 9.14, hlm. 47' },
          { param: 'Perbaikan scar: TMCP HT dan baja suhu rendah (Ceq ≤ 0,36%)', value: 'Short bead minimum 10 mm', ref: 'Rec. 47 Tabel 9.14, hlm. 47', note: 'Preheat 100 ± 25 °C untuk perbaikan scar.' },
          { param: 'Perbaikan weld bead: HT steel, cast steel, TMCP HT (Ceq > 0,36%), baja suhu rendah (Ceq > 0,36%)', value: 'Short bead minimum 50 mm', ref: 'Rec. 47 Tabel 9.14, hlm. 47' },
          { param: 'Perbaikan weld bead: mild steel grade E', value: 'Short bead minimum 30 mm', ref: 'Rec. 47 Tabel 9.14, hlm. 47' },
          { param: 'Perbaikan weld bead: TMCP HT dan baja suhu rendah (Ceq ≤ 0,36%)', value: 'Short bead minimum 30 mm', ref: 'Rec. 47 Tabel 9.14, hlm. 47', note: 'Bila short bead dibuat keliru, hilangkan dengan gerinda. Ceq = C + Mn/6 + (Cr + Mo + V)/5 + (Ni + Cu)/15 (%).' },
        ],
      },
      {
        title: 'Kekasaran potongan gas (Sec. 5)',
        columns: 'stdlimit',
        collapsed: true,
        rows: [
          R('Tepi bebas: strength member', '150 µm', '300 µm', 'Rec. 47 Sec. 5, hlm. 8'),
          R('Tepi bebas: lainnya', '500 µm', '1000 µm', 'Rec. 47 Sec. 5, hlm. 8'),
          R('Tepi las: strength member', '400 µm', '800 µm', 'Rec. 47 Sec. 5, hlm. 8'),
          R('Tepi las: lainnya', '800 µm', '1500 µm', 'Rec. 47 Sec. 5, hlm. 8'),
        ],
      },
      {
        title: 'Minor imperfection permukaan pelat: kedalaman maksimum tanpa perbaikan (Tabel 1)',
        columns: 'value',
        collapsed: true,
        rows: [
          { param: 'Tebal t < 20 mm', value: 'Luas terpengaruh 0 sampai 5%: 0,5 mm; 5 sampai 15%: 0,4 mm; 15 sampai 20%: 0,2 mm', ref: 'Rec. 47 Tabel 1, hlm. 6', note: 'Rasio luas = area terpengaruh / luas pelat. Area terpengaruh digambar 20 mm di sekeliling cacat (Gambar 1 dan 2, hlm. 7).' },
          { param: 'Tebal 20 ≤ t < 50 mm', value: 'Luas terpengaruh 0 sampai 5%: 0,7 mm; 5 sampai 15%: 0,6 mm; 15 sampai 20%: 0,2 mm', ref: 'Rec. 47 Tabel 1, hlm. 6' },
          { param: 'Tebal t ≥ 50 mm', value: 'Luas terpengaruh 0 sampai 5%: 0,9 mm; 5 sampai 15%: 0,7 mm; 15 sampai 20%: 0,2 mm', ref: 'Rec. 47 Tabel 1, hlm. 6' },
        ],
      },
      WELD_PROFILE_ACTIONS,
    ],
    notes: [
      ...REC47_NOTES,
      'Tidak dimuat di sini, buka Rec. 47: distorsi block assembly (Tabel 6.6, hlm. 17 dan 18; ada di tab Levelling dan Dimensional), serta remedial cacat permukaan pelat (4.2.3 dan 4.2.4, hlm. 8).',
      'Pengukuran fairness: lenturan maksimum pelat di antara dua frame (Tabel 6.10) atau terhadap garis lurus sepanjang satu transverse space (Tabel 6.11). Kalkulator ada di halaman Rumus, tab Fabrication, Deformasi & fairness.',
    ],
  };

  const DIMENSIONAL: CriteriaSet = {
    source: 'rec47',
    groups: [
      {
        title: 'Dimensi utama kapal (Tabel 6.9)',
        columns: 'stdlimit',
        rows: [
          R('Length between perpendiculars', '± L/1000 mm, L dalam mm', null, 'Rec. 47 Tabel 6.9, hlm. 20', 'Berlaku untuk kapal panjang 100 m ke atas. Titik keel bertemu lengkung steven boleh menggantikan fore perpendicular.'),
          R('Moulded breadth di midship', '± B/1000 mm, B dalam mm', null, 'Rec. 47 Tabel 6.9, hlm. 20', 'Berlaku untuk lebar 15 m ke atas, diukur di upper deck.'),
          R('Moulded depth di midship', '± D/1000 mm, D dalam mm', null, 'Rec. 47 Tabel 6.9, hlm. 20', 'Berlaku untuk depth 10 m ke atas, diukur sampai upper deck.'),
        ],
      },
      {
        title: 'Dimensi block assembly, length and breadth (Tabel 6.6)',
        columns: 'stdlimit',
        rows: BLOCK_TYPES.map((b) => {
          const l = BLOCK_TABLE[b.key].lb!;
          return R(b.label, pm(l.std) + ' mm', pm(l.lim) + ' mm', 'Rec. 47 Tabel 6.6, hlm. 17', b.note);
        }),
      },
      {
        title: 'Special sub-assembly (Tabel 6.7)',
        columns: 'stdlimit',
        collapsed: true,
        rows: [
          R('Jarak gudgeon atas dan bawah', '± 5 mm', '± 10 mm', 'Rec. 47 Tabel 6.7, hlm. 18'),
          R('Jarak tepi belakang boss ke aft peak bulkhead', '± 5 mm', '± 10 mm', 'Rec. 47 Tabel 6.7, hlm. 18'),
          R('Twist sub-assembly stern frame', '5 mm', '10 mm', 'Rec. 47 Tabel 6.7, hlm. 18'),
          R('Deviasi rudder dari garis sumbu poros', '4 mm', '8 mm', 'Rec. 47 Tabel 6.7, hlm. 18'),
          R('Twist pelat rudder', '6 mm', '10 mm', 'Rec. 47 Tabel 6.7, hlm. 18'),
          R('Kerataan top plate main engine bed', '5 mm', '10 mm', 'Rec. 47 Tabel 6.7, hlm. 18'),
          R('Lebar dan panjang top plate main engine bed', '± 4 mm', '± 6 mm', 'Rec. 47 Tabel 6.7, hlm. 18'),
        ],
      },
    ],
    notes: [
      ...REC47_NOTES,
      'Tabel 6.9 hanya memuat Standard (tanpa Limit). Nilai di luar ± L/1000, B/1000, atau D/1000 diputuskan Kelas.',
      'Dimensi dan toleransi Tabel 6.7 harus memenuhi persyaratan pabrikan mesin dan peralatan bila ada.',
    ],
  };

  const KEEL: CriteriaSet = {
    source: 'rec47',
    groups: [
      {
        title: 'Bentuk lambung dan keel (Tabel 6.8)',
        columns: 'stdlimit',
        rows: [
          R('Deformasi seluruh panjang terhadap garis keel sighting', '± 50 mm per 100 m', null, 'Rec. 47 Tabel 6.8, hlm. 19'),
          R('Deformasi antara dua sekat berdekatan', '± 15 mm', null, 'Rec. 47 Tabel 6.8, hlm. 19'),
          R('Cocking-up fore body', '± 30 mm', null, 'Rec. 47 Tabel 6.8, hlm. 19', 'Diukur dari garis desain.'),
          R('Cocking-up aft body', '± 20 mm', null, 'Rec. 47 Tabel 6.8, hlm. 19', 'Diukur dari garis desain.'),
          R('Rise of floor di midship', '± 15 mm', null, 'Rec. 47 Tabel 6.8, hlm. 19', 'Diukur dari garis desain.'),
        ],
      },
    ],
    notes: [
      ...REC47_NOTES,
      'Tabel 6.8 hanya memuat Standard (tanpa Limit). Nilai di luar Standard diputuskan Kelas.',
      'Kalkulator memakai ± 50 mm per 100 m diskalakan lurus terhadap panjang kapal (panjang 60 m menjadi ± 30 mm). Dokumen hanya menulis "per 100 m"; bila ITP atau Kelas memakai tafsiran lain, ikuti ITP atau Kelas.',
    ],
  };

  const LEVELLING: CriteriaSet = {
    source: 'rec47',
    groups: [
      {
        title: 'Twist cubic assembly (Tabel 6.6)',
        columns: 'stdlimit',
        rows: [
          R('Flat cubic assembly: twist', pm(BLOCK_TABLE.flatCubic.twist!.std) + ' mm', pm(BLOCK_TABLE.flatCubic.twist!.lim) + ' mm', 'Rec. 47 Tabel 6.6, hlm. 17'),
          R('Curved cubic assembly: twist', pm(BLOCK_TABLE.curvedCubic.twist!.std) + ' mm', pm(BLOCK_TABLE.curvedCubic.twist!.lim) + ' mm', 'Rec. 47 Tabel 6.6, hlm. 18', 'Diukur sepanjang girth.'),
        ],
      },
      {
        title: 'Parameter cubic assembly lainnya (Tabel 6.6)',
        columns: 'stdlimit',
        collapsed: true,
        rows: BLOCK_TYPES.filter((b) => b.cubic).flatMap((b) =>
          BLOCK_PARAMS.filter((p) => p.key !== 'twist' && p.key !== 'lb').map((p) => {
            const l = BLOCK_TABLE[b.key][p.key]!;
            return R(`${b.label}: ${p.label}`, (p.key === 'interior' ? '' : '± ') + comma(l.std) + ' mm', (p.key === 'interior' ? '' : '± ') + comma(l.lim) + ' mm', b.key === 'flatCubic' ? 'Rec. 47 Tabel 6.6, hlm. 17' : 'Rec. 47 Tabel 6.6, hlm. 17 dan 18');
          })
        ),
      },
    ],
    notes: [
      ...REC47_NOTES,
      'Rec. 47 tidak menjelaskan cara mengukur twist. Pakai metode pengukuran galangan yang tercantum di ITP, dan catat metodenya di kolom catatan item.',
    ],
  };

  /** Kunci sama dengan stageItemKey: "<tahap>.<item>". */
  export const CRITERIA: Record<string, CriteriaSet> = {
    'fabrication.dimensional': DIMENSIONAL,
    'fabrication.fitup': FITUP,
    'fabrication.visual': VISUAL,
    'fabrication.keeldeflection': KEEL,
    'fabrication.levelling': LEVELLING,
    'fabrication.leaktest': LEAK,
    'fabrication.structtest': STRUCT,
  };
  
  export const criteriaFor = (itemKey: string): CriteriaSet | null => CRITERIA[itemKey] ?? null;
  
  /** Tinggi uji struktural minimum Part C (m di atas top of tank): 0,3D + 0,76, maksimal 2,4. */
  export const partCMinHead = (depthD: number): number => Math.min(0.3 * depthD + 0.76, 2.4);
  
  /** Tinggi yang menentukan: nilai terbesar antara Part C dan top of overflow (m di atas top of tank). */
  export const governingHead = (depthD: number, overflowAbove: number | null): { head: number; by: 'partC' | 'overflow' } => {
    const c = partCMinHead(depthD);
    if (overflowAbove != null && overflowAbove > c) return { head: overflowAbove, by: 'overflow' };
    return { head: c, by: 'partC' };
  };
  
  export type Regime = 'A' | 'C';
  
  /** Tinggi uji minimum Part A/B (SOLAS): 2,4 m di atas top of tank. */
  export const PART_A_MIN_HEAD = 2.4;
  
  /** Tinggi yang menentukan untuk Part A/B: nilai terbesar antara 2,4 m dan top of overflow. */
  export const governingHeadA = (overflowAbove: number | null): { head: number; by: 'partA' | 'overflow' } =>
    overflowAbove != null && overflowAbove > PART_A_MIN_HEAD ? { head: overflowAbove, by: 'overflow' } : { head: PART_A_MIN_HEAD, by: 'partA' };
  
  /**
   * Saran rezim S14 dari data proyek. Hanya saran: status SOLAS ditentukan dokumen Kelas/Flag dan ITP.
   * Part B (pembebasan/kesetaraan resmi dari Flag) tidak bisa disimpulkan dari data ini.
   */
  export function suggestRegime(i: { propelled: boolean; international: boolean; gt: number | null }): { regime: Regime | null; reason: string } {
    if (!i.propelled) return { regime: 'C', reason: 'Kapal tanpa penggerak: umumnya non-SOLAS.' };
    if (!i.international) return { regime: 'C', reason: 'Bukan pelayaran internasional: umumnya non-SOLAS.' };
    if (i.gt == null) return { regime: null, reason: 'GT belum diisi, rezim belum bisa disarankan.' };
    if (i.gt >= 500) return { regime: 'A', reason: 'Internasional dan GT 500 ke atas: umumnya SOLAS.' };
    return { regime: 'C', reason: 'GT di bawah 500: umumnya non-SOLAS.' };
  }
  