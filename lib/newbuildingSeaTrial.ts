/* Daftar sea trial Bangunan Baru: pengingat item yang wajib dilakukan dan acuan kriterianya.
   Sumber: BKI Guidance for Sea Trials of Motor Vessels (Pt.1 Vol.B), edisi 2019. Tabel 1 (hlm. 1-3 dan 1-4),
   Annex A (formulir contoh) dan Annex B (catatan penjelasan manuver).
   Hanya pencatatan dan pengingat: tidak mengubah status item "Sea trial" di Tahapan dan tidak masuk hitungan progress.
   Angka yang dimuat hanyalah angka yang tertulis di Guidance itu. Item tanpa angka diberi catatan eksplisit. */

   import type { CriteriaGroup, CriteriaRow, CriteriaSet } from './newbuildingCriteria';

   /** Kolom Tabel 1. "proc" = syarat prosedur dari Section 1 (program, dock trial, laporan), bukan baris Tabel 1. */
   export type Req = 'statutory' | 'class' | 'recommended' | 'proc';
   export type AppKind = 'NB' | 'ES' | 'MM';
   
   export const REQ_LABEL: Record<Req, string> = { statutory: 'Statutory', class: 'Class', recommended: 'Recommended', proc: 'Prosedur' };
   
   export type SeaStatus = 'belum' | 'selesai' | 'tidak_ada';
   export const SEA_STATUSES: SeaStatus[] = ['belum', 'selesai', 'tidak_ada'];
   export const SEA_STATUS_LABEL: Record<SeaStatus, string> = { belum: 'Belum', selesai: 'Selesai', tidak_ada: 'N/A' };
   
   /** Baris tabel nb_seatrial_status (kolom yang dipakai). */
   export type SeaRow = {
     item_key: string;
     status: SeaStatus;
     done_date: string | null;
     /** Nilai ukur (satu angka), hanya untuk item yang punya measure. */
     value: number | null;
     note: string | null;
     /** Penanda edit bersamaan (kolom version); kosong bila kolomnya belum ada di database. */
     version?: number;
   };
   
   export type SeaGroupKey = 'proc' | 'hull' | 'nav' | 'nautical' | 'mach' | 'endur' | 'after';
   
   export const SEA_GROUPS: { key: SeaGroupKey; title: string }[] = [
     { key: 'proc', title: 'Persiapan' },
     { key: 'hull', title: '1. Hull equipment' },
     { key: 'nav', title: '2. Navigasi dan komunikasi radio' },
     { key: 'nautical', title: '3. Nautical trials' },
     { key: 'mach', title: '4. Mesin dan kelistrikan' },
     { key: 'endur', title: '4.5 sampai 4.8 Endurance dan sistem pendukung' },
     { key: 'after', title: '5. Setelah sea trial' },
   ];
   
   /** Satu angka ukur yang bisa dicatat. Bila op dan limit ada, hasilnya dibandingkan dengan acuan (hanya tampilan). */
   export type Measure = { label: string; unit: string; op?: '<=' | '>='; limit?: number };
   
   export type SeaCrit = {
     /** accept = angka atau syarat penerimaan; method = isi uji dan cara pencatatan. */
     kind: 'accept' | 'method';
     param: string;
     value: string;
     note?: string;
     ref: string;
   };
   
   export type SeaItem = {
     key: string;
     /** Nomor di Tabel 1 (kosong untuk item prosedur). */
     no: string;
     label: string;
     group: SeaGroupKey;
     req: Req[];
     app: AppKind[];
     /** Hanya berlaku bila perlengkapannya ada di kapal ("if any" / "if applicable"). Tandai N/A bila tidak ada. */
     ifAny?: boolean;
     /** Dasar persyaratan (kolom Required By). */
     ref: string;
     hint?: string;
     measure?: Measure;
     criteria?: SeaCrit[];
     notes?: string[];
   };
   
   const ALL: AppKind[] = ['NB', 'ES', 'MM'];
   const NB: AppKind[] = ['NB'];
   const NB_MM: AppKind[] = ['NB', 'MM'];
   const NB_ES: AppKind[] = ['NB', 'ES'];
   
   const acc = (param: string, value: string, ref: string, note?: string): SeaCrit => ({ kind: 'accept', param, value, ref, ...(note ? { note } : {}) });
   const met = (param: string, value: string, ref: string, note?: string): SeaCrit => ({ kind: 'method', param, value, ref, ...(note ? { note } : {}) });
   
   const NO_ANGLE_NOTE = 'Guidance BKI tidak memuat angka batas manuver. Angka di atas dari IMO MSC.137(76) butir 5.3; berlaku untuk kapal panjang 100 m ke atas serta tanker kimia dan gas, tidak untuk high-speed craft. Kondisi uji: full load (summer draught), even keel, approach stabil. Periksa ke dokumen aslinya, sea trial program yang disetujui, dan Flag.';
   const MSC = 'IMO MSC.137(76) butir 5.3';
   
   export const SEATRIAL_ITEMS: SeaItem[] = [
     /* ---------- Persiapan ---------- */
     {
       key: 'program',
       no: '',
       label: 'Sea trial program tertulis dari galangan diserahkan ke BKI Head Office dan Surveyor',
       group: 'proc',
       req: ['proc'],
       app: ALL,
       ref: 'Section 1 A.1, hlm. 1-1',
       hint: 'Ruang lingkup akhir mengikuti kontrak bangunan dan syarat Flag.',
     },
     {
       key: 'dock',
       no: '',
       label: 'Dock trial oleh owner atau wakilnya selesai, semua item sea trial sudah diperiksa',
       group: 'proc',
       req: ['proc'],
       app: ALL,
       ref: 'Section 1 A.3.1, hlm. 1-1',
     },
     {
       key: 'cond',
       no: '',
       label: 'Kondisi uji terpenuhi: full load, laut dan cuaca tenang, perairan dalam',
       group: 'proc',
       req: ['proc'],
       app: ALL,
       ref: 'Section 1 A.3.2, hlm. 1-2',
       criteria: [
         acc('Kondisi uji', 'Full load, laut dan cuaca setenang mungkin, perairan dalam tanpa batasan', 'Section 1 A.3.2, hlm. 1-2', 'Bila full load tidak bisa dicapai, boleh pada kondisi muatan yang sesuai.'),
         acc('Uji steering gear', 'Bila tidak bisa pada sarat terdalam: displacement sedekat mungkin dengan full load', 'Section 1 A.3.2, hlm. 1-2', 'Mengacu Rules Machinery Installation (Pt.1 Vol.III) Sect. 14 A.6.'),
       ],
       notes: ['Hasil uji diserahkan ke BKI sebagai sea trial record (A.3.3). Untuk kapal yang tidak dibangun di bawah pengawasan BKI, uji boleh dibebaskan bila data uji sebelumnya cukup dan tidak ada perubahan (A.3.4).'],
     },
     {
       key: 'fmea',
       no: '',
       label: 'Program uji FMEA untuk redundant propulsion (RP) atau DP 2/3 disetujui sebelum sea trial',
       group: 'proc',
       req: ['proc'],
       app: NB,
       ifAny: true,
       ref: 'Annex A, hlm. A-49 dan A-50 (catatan)',
       hint: 'Hanya untuk kapal bernotasi RP atau DP 2/DP 3.',
     },
   
     /* ---------- 1. Hull equipment ---------- */
     {
       key: 'anchor',
       no: '1.1',
       label: 'Anchor / anchor windlass',
       group: 'hull',
       req: ['class'],
       app: ALL,
       ref: 'Pt.1 Vol.III Sect.14 D.6',
       measure: { label: 'Hoisting speed', unit: 'm/min', op: '>=', limit: 9 },
       criteria: [
         acc('Rantai ke air', '3 shackle (82,5 m) terendam saat mulai hoisting', 'Annex A F.1, hlm. A-4'),
         acc('Hoisting speed', 'Rata-rata minimal 9 m/min, diukur pada 2 shackle (55 m), yaitu dari 82,5 m ke 27,5 m', 'Annex A F.1, hlm. A-4', 'Bila perairan uji terlalu dangkal, perlu uji pengganti yang disetujui Surveyor. Teks pengukuran 55 m dan uji pengganti saya baca dari formulir GL dan aturan DNV/LR yang sepadan, belum dari teks BKI Sect.14.'),
         met('Uji fungsi', 'Anchor drop remote dari SOC/bridge, rem, chain stopper. Dicatat per sisi (port, starboard, port+stbd stern): arus listrik, tekanan hidrolik, waktu per shackle', 'Annex A F.1, hlm. A-4'),
       ],
     },
     {
       key: 'steering',
       no: '1.2',
       label: 'Steering gear: main steering gear',
       group: 'hull',
       req: ['statutory', 'class'],
       app: ALL,
       ref: 'Pt.1 Vol.III Sect.14 A.3.2, A.3.3 dan A.6; SOLAS Ch.II Reg.29',
       measure: { label: 'Waktu rudder 35° ke 30°', unit: 's', op: '<=', limit: 28 },
       criteria: [
         acc('Main steering gear', 'Maksimal 28 s dari 35° satu sisi ke 30° sisi lain', 'SOLAS II-1/29.3.2; Annex A F.1.2, hlm. A-5'),
         acc('Main: sudut penuh', 'Mampu 35° satu sisi ke 35° sisi lain', 'SOLAS II-1/29.3.2'),
         acc('Main: kondisi uji', 'Kecepatan servis ahead maksimum (rpm kontinu maksimum dan pitch desain maksimum), rudder tercelup penuh, even keel. Bila tidak bisa, pakai metode hitung IACS UR M42', 'IACS UR M42 (UI SC246); SOLAS II-1/29.3', 'Formulir Annex A menulis "kecepatan kontrak"; acuan SOLAS dan IACS adalah kecepatan servis ahead maksimum. Tidak perlu dibuktikan pada kecepatan astern maksimum dan sudut rudder maksimum.'),
         met('Pencatatan', 'Per pompa/unit (I, II, I+II): waktu, tekanan hidrolik maksimum, arus listrik, kecepatan kapal, rpm propeller, pitch', 'Annex A F.1.2, hlm. A-5'),
       ],
       notes: ['Kapal penumpang: formulir mencantumkan 28 s pada kecepatan kontrak. Periksa ke Rules bila kapal ini kapal penumpang.'],
     },
     {
       key: 'steering_aux',
       no: '1.2',
       label: 'Steering gear: emergency/auxiliary dan change-over dari main',
       group: 'hull',
       req: ['statutory', 'class'],
       app: ALL,
       ref: 'Pt.1 Vol.III Sect.14 A.3.2, A.3.3 dan A.6; SOLAS Ch.II Reg.29',
       measure: { label: 'Waktu rudder 15° ke 15°', unit: 's', op: '<=', limit: 60 },
       criteria: [
         acc('Auxiliary / emergency rudder', 'Maksimal 60 s dari 15° satu sisi ke 15° sisi lain, pada setengah kecepatan servis ahead maksimum atau 7 knot, mana yang lebih besar', 'SOLAS II-1/29.4.2; IACS UR M42; Annex A F.1.2, hlm. A-5'),
         met('Change-over', 'Uji perpindahan dari main ke auxiliary steering gear', 'Section 1 A.3.2, hlm. 1-2'),
       ],
     },
    {
      key: 'steering_altpower',
      no: '',
      label: 'Steering gear: sumber daya alternatif',
      group: 'hull',
      req: ['class'],
      app: NB,
      ifAny: true,
      ref: 'Pt.1 Vol.IV Sect.7 A.2.3',
      hint: 'Berlaku bila diameter rudder stock hitungan lebih dari 230 mm (tanpa penguatan es).',
      measure: { label: 'Tersambung otomatis setelah daya hilang', unit: 's', op: '<=', limit: 45 },
      criteria: [
        acc('Penyambungan', 'Otomatis, maksimal 45 detik setelah kegagalan daya', 'Pt.1 Vol.IV Sect.7 A.2.3'),
        acc('Kemampuan', 'Minimal setara tugas auxiliary steering gear; juga memasok sistem kontrol, remote control power unit, dan rudder angle indicator', 'Pt.1 Vol.IV Sect.7 A.2.3'),
        acc('Lama operasi', '10 menit untuk kapal di bawah 10.000 GT; 30 menit untuk 10.000 GT ke atas', 'Pt.1 Vol.IV Sect.7 A.2.3'),
      ],
    },
    {
      key: 'steering_alarm',
      no: '',
      label: 'Steering gear: alarm, indikator, dan respons saat gagal',
      group: 'hull',
      req: ['class'],
      app: NB,
      ifAny: true,
      ref: 'Pt.1 Vol.IV Sect.7 A.6.12, A.6.13 dan A.7',
      hint: 'Untuk steering gear elektrik atau elektro-hidrolik.',
      criteria: [
        acc('Alarm anjungan (audible dan visual)', 'Operasi power unit; gagal daya power unit/kontrol; overload atau gagal fase; level oli hidrolik rendah; gagal daya sistem kontrol; hydraulic lock; gagal steering mode; earth fault; loop failure; error komunikasi data; kegagalan programmable system; deviasi order dan feedback', 'Pt.1 Vol.IV Sect.7 Tabel 7.1'),
        acc('Deteksi kegagalan', 'Semua kegagalan yang terdeteksi memberi alarm audible dan visual tersendiri di anjungan', 'Pt.1 Vol.IV Sect.7 A.6.12.2'),
        acc('Respons saat gagal (kontrak mulai 1 Januari 2027)', 'Bila terdeteksi kegagalan yang bisa menggerakkan rudder tanpa kendali, rudder berhenti di posisi saat itu tanpa campur tangan manual; posisi midship boleh bila itu kondisi paling tidak kritis', 'Pt.1 Vol.IV Sect.7 A.6.13.1'),
        acc('Alarm hydraulic lock (kontrak mulai 1 Januari 2027)', 'Bila satu kegagalan hydraulic locking bisa menghilangkan kemudi: alarm audible dan visual di anjungan yang menunjukkan sistem yang gagal', 'Pt.1 Vol.IV Sect.7 A.7.6'),
      ],
    },
     {
       key: 'thruster',
       no: '1.3',
       label: 'Bow / stern thruster',
       group: 'hull',
       req: ['statutory', 'class'],
       app: ALL,
       ifAny: true,
       ref: 'Pt.1 Vol.III Sect.14 C.5',
       criteria: [met('Pencatatan', 'Thrust maksimum tercapai setelah berapa menit, pembalikan arah, back-thrust, arus listrik per step, tekanan hidrolik, kecepatan dan simpangan haluan kapal', 'Annex A F.1.3, hlm. A-6')],
     },
     {
       key: 'waterjet',
       no: '1.4',
       label: 'Waterjet',
       group: 'hull',
       req: ['statutory', 'class'],
       app: ALL,
       ifAny: true,
       ref: 'Pt.1 Vol.III Sect.14 A',
       notes: ['Guidance ini tidak punya formulir atau angka untuk waterjet. Ikuti Rules dan program uji dari pembuat.'],
     },
   
     /* ---------- 2. Navigasi ---------- */
     {
       key: 'nav',
       no: '2',
       label: 'Peralatan navigasi dan komunikasi radio',
       group: 'nav',
       req: ['statutory', 'recommended'],
       app: ALL,
       ref: 'SOLAS Ch.IV dan Ch.V',
       hint: 'Item Class tidak ditandai di Tabel 1; ini persyaratan statutory.',
       criteria: [met('Daftar periksa', 'Gyro dan magnetic compass, radar, echo sounder, speed log, rudder indicator, indikator mesin dan thruster, auto pilot, GPS, ECDIS, VHF, dan lainnya. Dicatat: terpasang, diuji oleh siapa, catatan', 'Annex A F.2, hlm. A-7 dan A-8')],
     },
   
     /* ---------- 3. Nautical trials ---------- */
     {
       key: 'speed',
       no: '3.2',
       label: 'Speed trial',
       group: 'nautical',
       req: ['recommended'],
       app: ALL,
       ref: 'IMO Res. 601(15), MSC.137(76), dan peraturan otoritas keselamatan kapal nasional',
       measure: { label: 'Kecepatan', unit: 'knot' },
       criteria: [
         met('Cara uji', 'Dua pasang run berlawanan arah (approach run lalu test run), dirata-rata per pasangan. Dicatat: daya, rpm, pitch, angin, laut', 'Annex A F.3.2, hlm. A-10'),
         acc('Kecepatan kontrak', 'Mengikuti kontrak bangunan', 'Section 1 A.1, hlm. 1-1', 'Guidance ini tidak menyebut angkanya.'),
       ],
     },
     {
       key: 'turning',
       no: '3.3',
       label: 'Turning circle (kiri dan kanan)',
       group: 'nautical',
       req: ['statutory'],
       app: ALL,
       ref: 'IMO Res. 601(15), MSC.137(76), dan peraturan otoritas keselamatan kapal nasional',
       criteria: [
         met('Metode', 'Pada kecepatan uji, rudder ke sudut maksimum (tidak lebih dari 35°) dan ditahan sampai 360°. Bila angin, gelombang atau arus berpengaruh, lanjut sampai 720°', 'Annex B A.2, hlm. B-1'),
         met('Diukur', 'Kecepatan awal dan akhir, advance, tactical diameter, transfer, waktu 360°, rpm awal dan akhir. Jarak dalam panjang kapal (Lpp)', 'Annex B A.4, hlm. B-1 dan B-2'),
         met('Pengecualian', 'Boleh ditiadakan bila data turning test sister ship cukup, dengan persetujuan khusus BKI', 'Section 1 A.3.2, hlm. 1-2'),
         acc('Advance', 'Maksimal 4,5 L', MSC),
         acc('Tactical diameter', 'Maksimal 5 L', MSC),
       ],
       notes: [NO_ANGLE_NOTE],
     },
     {
       key: 'zigzag',
       no: '3.4',
       label: 'Z-manoeuvre (zigzag 10/10 dan 20/20)',
       group: 'nautical',
       req: ['statutory'],
       app: ALL,
       ref: 'IMO Res. 601(15), MSC.137(76), dan peraturan otoritas keselamatan kapal nasional',
       criteria: [
         met('Metode', '10/10: rudder 10° ke satu sisi, saat heading 10° dibalik 10° ke sisi lain, lalu dibalik lagi, kapal dikembalikan ke haluan awal. 20/20 sama dengan 20°', 'Annex B D.2, hlm. B-4 dan B-5'),
         met('Diukur', 'Kecepatan dan rpm awal dan akhir, waktu t_a1 dan t_a2, jarak, overshoot pertama dan kedua. Dilaporkan dengan grafik rudder dan heading terhadap waktu', 'Annex B D.4, hlm. B-5'),
         met('Modified zigzag', 'Versi 10/20 derajat; metode dan item ukur sama dengan zigzag', 'Annex B G, hlm. B-7'),
         acc('Initial turning (rudder 10°)', 'Jarak tempuh maksimal 2,5 L saat heading berubah 10°', MSC),
         acc('Overshoot pertama 10/10', 'Maksimal 10° bila L/V < 10 s; (5 + ½·L/V)° bila 10 s sampai < 30 s; 20° bila L/V ≥ 30 s', MSC, 'L dalam m, V dalam m/s.'),
         acc('Overshoot kedua 10/10', 'Maksimal 25° bila L/V < 10 s; (17,5 + 0,75·L/V)° bila 10 s sampai < 30 s; 40° bila L/V ≥ 30 s', MSC),
         acc('Overshoot pertama 20/20', 'Maksimal 25°', MSC),
       ],
       notes: [NO_ANGLE_NOTE],
     },
     {
       key: 'spiral',
       no: '3.5',
       label: 'Spiral manoeuvre',
       group: 'nautical',
       req: ['recommended'],
       app: ALL,
       ref: 'IMO Res. 601(15), MSC.137(76), dan peraturan otoritas keselamatan kapal nasional',
       criteria: [
         met('Metode', 'Direct spiral: rudder 15° ke satu sisi sampai yaw rate konstan sekitar 1 menit, lalu diturunkan bertahap dan ditahan di tiap langkah. Ada juga reversed dan simplified spiral', 'Annex B E, hlm. B-5 dan B-6', 'Formulir F.3.5 memakai urutan 15, 10, 5, 3, 1, 0 derajat.'),
         met('Diukur', 'Sudut rudder, kecepatan kapal, yaw rate di tiap sudut. Dilaporkan sebagai kurva yaw rate terhadap sudut rudder', 'Annex B E.2, hlm. B-6'),
       ],
     },
     {
       key: 'pullout',
       no: '3.6',
       label: 'Pull-out manoeuvre',
       group: 'nautical',
       req: ['recommended'],
       app: ALL,
       ref: 'IMO Res. 601(15), MSC.137(76), dan peraturan otoritas keselamatan kapal nasional',
       criteria: [
         met('Metode', 'Setelah turning test, rudder dikembalikan ke nol dan ditahan sampai yaw rate stabil', 'Annex B F.1, hlm. B-7'),
         met('Diukur', 'Yaw rate pada selang konstan, kecepatan, sudut rudder, residual rate of turn', 'Annex B F.3, hlm. B-7'),
       ],
     },
     {
       key: 'williamson',
       no: '3.7',
       label: 'Williamson turn',
       group: 'nautical',
       req: ['statutory'],
       app: ALL,
       ref: 'IMO Res. 601(15), MSC.137(76), dan peraturan otoritas keselamatan kapal nasional',
       criteria: [met('Pencatatan', 'Simpangan haluan 60° (run 1), waktu rudder hard over, kapal pada haluan berlawanan dengan mesin berhenti, way ahead (A), traverse drift (B), pass-by distance (C)', 'Annex A F.3.7, hlm. A-15')],
       notes: ['Annex B tidak menjelaskan metode Williamson turn. Hanya formulir F.3.7 yang memuatnya.'],
     },
     {
       key: 'stopping',
       no: '3.8',
       label: 'Stopping manoeuvre (crash stop)',
       group: 'nautical',
       req: ['statutory', 'class'],
       app: ALL,
       ref: 'Pt.1 Vol.III Sect.2 E.6.4.3; SOLAS Ch.II Reg.28',
       criteria: [
         met('Metode', 'Dari kecepatan uji, perintah full astern dan pembalikan secepat mungkin sampai kecepatan terhadap air nol. Rudder di midship', 'Annex B B.2, hlm. B-2'),
         met('Diukur', 'Kecepatan awal, rpm (awal, saat full astern diperintahkan, akhir), track reach, stopping distance, lateral deviation, waktu sejak perintah. Jarak dalam Lpp', 'Annex B B.4, hlm. B-2 dan B-3'),
         met('Run', 'Run 1 dan 2: full ahead ke full astern. Run down trial: full ahead ke stop', 'Annex A F.3.8, hlm. A-16'),
         acc('Track reach', 'Maksimal 15 L. Administrasi boleh menaikkan untuk kapal berdisplasemen besar, tetapi tidak lebih dari 20 L', MSC),
         acc('Kemampuan balik arah', 'Waktu henti, haluan dan jarak harus didemonstrasikan dan dicatat, tersedia di kapal', 'SOLAS II-1/28'),
       ],
       notes: [NO_ANGLE_NOTE],
     },
   
     /* ---------- 4. Mesin dan kelistrikan ---------- */
     {
       key: 'combinator',
       no: '4.1',
       label: 'Combinator curve (CPP)',
       group: 'mach',
       req: ['class', 'recommended'],
       app: ALL,
       ifAny: true,
       ref: 'Pt.1 Vol.III Sect.2 E.6.4.4',
       criteria: [met('Pencatatan', 'Posisi tuas, langkah manuver, rpm, pitch dan daya pada dua run, digambar sebagai kurva pitch terhadap rpm', 'Annex A, hlm. A-17')],
     },
     {
       key: 'start_rev',
       no: '4.2.1',
       label: 'Starting / reversing manoeuvre',
       group: 'mach',
       req: ['class'],
       app: NB,
       ref: 'Pt.1 Vol.III Sect.2 H.2; IACS UR M51',
       criteria: [met('Pencatatan', 'Uji start dan uji balik arah plus start. Tekanan receiver dicatat per manuver sampai batas aman start', 'Annex A, hlm. A-18')],
     },
     {
       key: 'start_air',
       no: '4.2.2',
       label: 'Kapasitas udara start (starting air capacity)',
       group: 'mach',
       req: ['class'],
       app: NB,
       ref: 'Pt.1 Vol.III Sect.2 H.2',
       criteria: [
         acc('Fixed propeller, mesin reversible', 'Minimal 12 manuver balik arah dan start', 'Annex A, hlm. A-19 dan A-20'),
         acc('CPP atau fixed propeller dengan reversing gear', 'Minimal 6 manuver start', 'Annex A, hlm. A-19 dan A-20'),
         acc('Dua mesin atau lebih', 'Angka di atas berlaku untuk tiap mesin', 'Annex A, hlm. A-19 dan A-20', 'Cocokkan dengan konsep instalasi (1 sampai 12) di formulir.'),
         acc('Mesin bantu start udara', 'Kapasitas udara untuk 3 kali start berturut-turut per mesin bantu', 'BKI Vol.III Sec.2 H.2.8 (edisi 2018)'),
       ],
     },
     {
       key: 'torsional',
       no: '4.3',
       label: 'Getaran torsional dan aksial poros',
       group: 'mach',
       req: ['class', 'recommended'],
       app: NB_MM,
       ref: 'Pt.1 Vol.III Sect.16',
       criteria: [met('Isi uji', 'Perhitungan torsional dan aksial yang sudah disetujui (nomor referensi), program ukur normal dan ignition failure, rentang kecepatan kritis. Rentang kritis ditandai permanen', 'Annex A, hlm. A-21')],
     },
     {
       key: 'standby',
       no: '4.4.1',
       label: 'Standby operations dan sequential start pada full ahead',
       group: 'mach',
       req: ['class'],
       app: NB,
       ref: 'SOLAS II-1 Reg.53.3',
       criteria: [met('Isi uji', 'Pompa standby dan start berurutan untuk sistem air laut, air tawar, minyak lumas, bahan bakar, thermal oil dan steam', 'Annex A, hlm. A-22')],
     },
     {
       key: 'slowdown',
       no: '4.4.2',
       label: 'Kriteria automatic slow down dan shut down',
       group: 'mach',
       req: ['class'],
       app: NB,
       ref: 'SOLAS II-1 Reg.31 dan Reg.52',
       criteria: [met('Isi uji', 'Overspeed, oil mist, tekanan dan temperatur minyak lumas dan pendingin, thrust bearing, dan lainnya, di ME, main gear, CPP, EG boiler dan diesel generator. Status ke automatic control dan alarm printer', 'Annex A, hlm. A-23')],
     },
     {
       key: 'blackout',
       no: '4.4.3',
       label: 'Black-out test',
       group: 'mach',
       req: ['statutory', 'class'],
       app: ALL,
       ref: 'Pt.1 Vol.IV Sect.3 B.5.2.4; SOLAS Ch.II Reg.42',
       measure: { label: 'Daya pulih setelah black-out', unit: 's', op: '<=', limit: 45 },
       criteria: [
         acc('Daya standby / darurat', 'Generator start dan tersambung otomatis, sebaiknya dalam 30 detik, maksimal 45 detik setelah black-out, lalu alat esensial start ulang berurutan', 'Pt.1 Vol.IV Sect.3 B.5.2.4; IACS UR M31.2; SOLAS II-1/42.3 dan 43.3', 'Dua hal berbeda dengan angka sama: standby generator ke main switchboard (UR M31) dan sumber darurat ke emergency switchboard (SOLAS). Diesel dengan waktu start lebih lama boleh melebihi batas dengan persetujuan BKI (Vol.IV Sect.3 B.5.2.4).'),
         met('Urutan dicatat', 'Kondisi sebelum black-out, trip, standby DG start, DG tersambung, daya pulih (waktu dalam detik), lalu start ulang berurutan: steering gear, pompa, kompresor, fan ruang mesin', 'Annex A, hlm. A-24'),
       ],
     },
    {
      key: 'emergency_source',
      no: '',
      label: 'Sumber listrik darurat: start dan ambil alih otomatis',
      group: 'mach',
      req: ['class'],
      app: NB,
      ifAny: true,
      ref: 'Pt.1 Vol.IV Sect.3 C.1.5 dan C.3.4',
      hint: 'Kapal kargo 500 GT ke atas. Kapal penumpang mengikuti Vol.IV Sect.14 C.',
      measure: { label: 'Suplai darurat masuk setelah daya utama hilang', unit: 's', op: '<=', limit: 45 },
      criteria: [
        acc('Generator darurat', 'Start otomatis dan mengambil alih beban, maksimal 45 detik (kecuali ada sumber transisi)', 'Pt.1 Vol.IV Sect.3 C.3.4.1'),
        acc('Baterai transisi (bila ada)', 'Langsung memasok; kapasitas minimal 30 menit, tegangan tetap dalam ± 12 % dari rating', 'Pt.1 Vol.IV Sect.3 C.3.4.2'),
        met('Uji berkala', 'Switching dan start otomatis bisa diuji tanpa mengganggu operasi lain', 'Pt.1 Vol.IV Sect.3 C.1.5'),
      ],
    },
    {
      key: 'generator_parallel',
      no: '',
      label: 'Generator paralel: pembagian beban dan load shedding',
      group: 'mach',
      req: ['class'],
      app: NB,
      ifAny: true,
      ref: 'Pt.1 Vol.IV Sect.3 B.2.5, B.3.5 dan B.3.6',
      hint: 'Tandai N/A bila generator tidak dirancang bekerja paralel.',
      criteria: [
        acc('Beban aktif, rating sama', 'Pada 20 sampai 100 % beban total, tiap mesin menyimpang maksimal 15 % daya aktif rating dari bagian proporsionalnya', 'Pt.1 Vol.IV Sect.3 B.3.6.1'),
        acc('Beban aktif, rating berbeda', 'Penyimpangan maksimal yang lebih kecil dari 15 % rating mesin terbesar atau 25 % rating mesin terkecil', 'Pt.1 Vol.IV Sect.3 B.3.6.2'),
        acc('Beban reaktif, rating sama', 'Penyimpangan maksimal 10 % daya reaktif rating', 'Pt.1 Vol.IV Sect.3 B.2.5'),
        acc('Beban reaktif, rating berbeda', 'Penyimpangan maksimal yang lebih kecil dari 10 % rating reaktif mesin terbesar atau 25 % mesin terkecil', 'Pt.1 Vol.IV Sect.3 B.2.5'),
        acc('Load shedding', 'Pelepasan 100 % daya rating generator dibuktikan dengan perubahan putaran dalam batas yang diizinkan', 'Pt.1 Vol.IV Sect.3 B.3.5.3'),
      ],
    },
     {
       key: 'deadship',
       no: '4.4.4',
       label: 'Dead ship recovery test',
       group: 'mach',
       req: ['statutory', 'class'],
       app: NB_ES,
       ref: 'Pt.1 Vol.III Sect.1 D.6; Pt.1 Vol.IV Sect.3 B.1.9 sampai B.1.11; SOLAS Ch.II Reg.42',
       measure: { label: 'Propulsi dan permesinan pendukung start kembali dari dead ship', unit: 'menit', op: '<=', limit: 30 },
       notes: [
         'Annex A tidak punya formulir untuk item ini. Ikuti Rules dan sea trial program.',
         'Vol.IV Sect.3 B.1.9: instalasi mesin harus bisa dioperasikan dari kondisi dead ship (B.1.10: generator darurat boleh dipakai bila suplai darurat tetap terjamin). Pasal B.1.9 tidak menyebut batas waktu.',
         'Batas waktu: Vol.III Sec.1 D.6.2 mensyaratkan propulsi dan permesinan yang diperlukan bisa di-start kembali dalam 30 menit pada kondisi dead ship.',
         'Untuk kapal yang butuh listrik untuk memulihkan propulsi, lihat juga Vol.IV Sect.3 C.1.4 dan Sect.21 D.3.2.2.',
       ],
     },
     {
       key: 'function',
       no: '4.4.5',
       label: 'Uji fungsi stasiun kontrol dan manuver otomatis',
       group: 'mach',
       req: ['class'],
       app: NB_ES,
       ref: 'Pt.1 Vol.III Sect.2',
       criteria: [met('Isi uji', 'Manuver otomatis dan remote dari bridge, bridge wing dan ECR, change-over antar stasiun, emergency control console, batas start, speed-up program dan transfer SG ke DG', 'Annex A, hlm. A-25 sampai A-28')],
     },
   
     /* ---------- 4.5 sampai 4.8 ---------- */
     {
       key: 'endurance',
       no: '4.5',
       label: 'Endurance trial',
       group: 'endur',
       req: ['class'],
       app: ALL,
       ref: 'Pt.1 Vol.III Sect.2 E.5.3',
       criteria: [
         acc('Fixed pitch', 'Rated speed n0 minimal 4 jam; 1,032 n0 selama 30 menit bila setelan mesin mengizinkan; balik arah putar didemonstrasikan', 'BKI Vol.III Sec.2 E.6.4.3 (edisi 2018); IACS UR M51'),
         acc('CPP', 'Rated speed n0 dengan pitch yang menghasilkan daya rated (atau maksimum yang bisa dicapai), minimal 4 jam; pitch balik untuk manuver', 'BKI Vol.III Sec.2 E.6.4.4 (edisi 2018); IACS UR M51'),
         acc('Barred speed range', 'Dilewati naik dan turun; waktu lewat tidak melebihi dokumen yang disetujui; fuel index stabil di kedua tepi', 'BKI Vol.III Sec.2 E.6.5.1 (edisi 2018)'),
       ],
       notes: ['Nomor pasal dari edisi 2018. Guidance mengutip E.5.3, yang di edisi 2018 adalah test load work trial di pabrik; uji di kapal ada di E.6.4. Cek ke edisi BKI Vol.III yang berlaku.'],
     },
     {
       key: 'opdata',
       no: '4.5.1',
       label: 'Pencatatan data operasi',
       group: 'endur',
       req: ['class'],
       app: ALL,
       ref: '(tidak ditulis di Tabel 1)',
       criteria: [met('Isi', 'ME (rack, rpm, tekanan udara bilas), air pendingin, minyak lumas, bahan bakar, udara pembakaran, gas buang per silinder, gearing, shafting dan stern tube, power turbine, steam dan thermal oil', 'Annex A, hlm. A-29 sampai A-36')],
     },
     {
       key: 'fuelcons',
       no: '4.5.2',
       label: 'Pengukuran konsumsi bahan bakar propulsi',
       group: 'endur',
       req: ['recommended'],
       app: NB_MM,
       ref: 'Pt.1 Vol.III Sect.1 D.8',
       criteria: [met('Isi', 'Flow meter dan kalibrasinya, konsumsi spesifik aktual (g/kWh) dibandingkan nilai kontrak', 'Annex A, hlm. A-37')],
     },
     {
       key: 'egb',
       no: '4.5.3',
       label: 'Performa exhaust gas boiler (steam)',
       group: 'endur',
       req: ['class'],
       app: NB_ES,
       ifAny: true,
       ref: 'Pt.1 Vol.III Sect.7I A.6',
       criteria: [met('Isi', 'Kapasitas aktual dibandingkan nominal (m³/h), suhu gas buang masuk dan keluar, tekanan uap', 'Annex A, hlm. A-38')],
     },
     {
       key: 'thermaloil',
       no: '4.5.4',
       label: 'Performa exhaust gas heater (thermal oil)',
       group: 'endur',
       req: ['class'],
       app: NB_ES,
       ifAny: true,
       ref: 'Pt.1 Vol.III Sect.7I A.5',
       criteria: [met('Isi', 'Daya heater (kW) dari aliran dan selisih suhu oli masuk dan keluar', 'Annex A, hlm. A-39')],
     },
     {
       key: 'evaporator',
       no: '4.5.5',
       label: 'Performa evaporator',
       group: 'endur',
       req: ['recommended'],
       app: NB,
       ref: '(tidak ditulis di Tabel 1)',
       criteria: [met('Isi', 'Kapasitas terukur dibandingkan nominal (m³/h dan m³/24 jam), kadar chloride distilat (ppm)', 'Annex A, hlm. A-40')],
     },
     {
       key: 'alarm',
       no: '4.5.6',
       label: 'Uji alarm di ruang mesin',
       group: 'endur',
       req: ['class'],
       app: NB_ES,
       ref: 'Pt.1 Vol.III Sect.2 J dan Sect.12 G.7',
       criteria: [met('Isi', 'Pada kondisi laut, full ahead: general alarm, fire alarm, general machinery alarm, CO2 alarm, telepon dan telegraph terdengar dan terlihat di tiap area', 'Annex A, hlm. A-41')],
     },
     {
       key: 'firepump',
       no: '4.5.7',
       label: 'Uji fungsi fire pump pada full ahead',
       group: 'endur',
       req: ['class'],
       app: NB_ES,
       ref: 'Pt.1 Vol.III Sect.12 dan Sect.E.1.2',
       criteria: [met('Isi', 'Fire pump 1 dan 2 serta emergency fire pump: start dari SOC/bridge, safety station, ECR dan lokal; ukur pressure head (bar)', 'Annex A, hlm. A-42')],
     },
     {
       key: 'noise',
       no: '4.5.8',
       label: 'Pengukuran tingkat kebisingan',
       group: 'endur',
       req: ['statutory'],
       app: NB,
       ref: 'Pt.1 Vol.II Sect.1 F; IMO MSC.337(91) Ch.4 (perhatikan peraturan Flag)',
       criteria: [met('Kondisi', 'Pada kecepatan kontrak, pintu dan jendela tertutup, tanpa kebisingan yang bisa dihindari. Bacaan dB(A) dibandingkan batas', 'Annex A, hlm. A-43')],
       notes: ['Angka batas tidak dimuat di Guidance ini; ikuti peraturan administrasi Flag.'],
     },
     {
       key: 'vibration',
       no: '4.5.9',
       label: 'Pengukuran getaran ME dan AE',
       group: 'endur',
       req: ['class'],
       app: NB_MM,
       ref: 'Pt.1 Vol.II Sect.1 F dan Pt.1 Vol.III Sect.1 C.2',
       criteria: [met('Isi', 'Perpindahan, kecepatan, kecepatan efektif dan percepatan pada titik ukur ME dan AE, ditambah turbocharger, governor dan tacho', 'Annex A, hlm. A-44 dan A-45')],
     },
     {
       key: 'airflow',
       no: '4.5.10',
       label: 'Pengukuran kapasitas aliran udara (ventilasi)',
       group: 'endur',
       req: ['recommended'],
       app: NB_MM,
       ref: 'Pt.1 Vol.III Sect.1 E.6 dan Tabel 1.3',
       criteria: [met('Isi', 'Kapasitas terukur dibandingkan nominal per ruangan, pada kondisi harbour, manoeuvring dan sea', 'Annex A, hlm. A-46')],
     },
     {
       key: 'shaftpot',
       no: '4.5.11',
       label: 'Potensial listrik poros baling-baling terhadap lambung',
       group: 'endur',
       req: ['class'],
       app: ALL,
       ifAny: true,
       ref: 'Pt.1 Vol.III Sect.2 E.6.6',
       criteria: [met('Isi', 'Earthing device terpasang dan dilepas (mV), dibandingkan batas dari data pabrik', 'Annex A, hlm. A-47')],
     },
     {
       key: 'astern',
       no: '4.6',
       label: 'Astern speed trial',
       group: 'endur',
       req: ['class'],
       app: NB_MM,
       ref: 'Pt.1 Vol.III Sect.2 E.5.3; IACS UR M25 dan M51',
       measure: { label: 'Durasi uji astern', unit: 'menit', op: '>=', limit: 10 },
       criteria: [
         acc('Rpm dan durasi', 'Minimal 0,7 × n nominal selama minimal 10 menit', 'Tabel 1, hlm. 1-4; Annex A, hlm. A-48'),
         met('Dicatat', 'Daya, rpm, pitch, kecepatan, suhu gas buang, thrust bearing, stern tube, dan penilaian getaran secara visual', 'Annex A, hlm. A-48'),
       ],
     },
     {
       key: 'redundant',
       no: '4.7',
       label: 'Redundant propulsion systems (notasi RP)',
       group: 'endur',
       req: ['class'],
       app: NB,
       ifAny: true,
       ref: 'Pt.1 Vol.XIII',
       measure: { label: 'Kecepatan dengan satu mesin/sistem', unit: 'knot' },
       criteria: [
         acc('Kecepatan', 'Dengan satu unit berjalan: minimal 7 knot atau setengah kecepatan desain, nilai yang lebih rendah', 'Annex A, hlm. A-49'),
         acc('Beban', 'Sesuai indeks x% pada notasi (unit berdaya lebih kecil yang diuji)', 'Annex A, hlm. A-49'),
         acc('Start unit cadangan', 'Unit cadangan standby start dalam 3 menit setelah kegagalan disimulasikan', 'Annex A, hlm. A-49'),
         acc('Black-out', 'Unit cadangan mampu start ulang mandiri', 'Annex A, hlm. A-49'),
         acc('Operasi darurat', 'Operasi dari panel lokal ruang mesin (remote control diputus)', 'Annex A, hlm. A-49'),
         acc('Steering redundan', 'Satu sistem diblok di defleksi maksimum, kapal tetap bisa dikemudikan', 'Annex A, hlm. A-49'),
       ],
       notes: ['Program uji berbasis FMEA diajukan untuk persetujuan sebelum sea trial.'],
     },
     {
       key: 'dp',
       no: '4.8',
       label: 'Dynamic positioning (notasi DP)',
       group: 'endur',
       req: ['class'],
       app: NB_ES,
       ifAny: true,
       ref: 'Part 4 Vol.II Sect.3',
       criteria: [
         acc('Uji sesuai maker', 'Sesuai program sistem DP dari pembuat', 'Annex A, hlm. A-50'),
         acc('DP 2 dan DP 3', 'Sistem tidak terputus saat kegagalan disimulasikan (propulsi, generator, switchboard)', 'Annex A, hlm. A-50'),
       ],
       notes: ['DP 2 dan DP 3: program uji berbasis FMEA diajukan untuk persetujuan sebelum sea trial.'],
     },
   
     /* ---------- 5. Setelah sea trial ---------- */
     {
       key: 'insp_prop',
       no: '5.1',
       label: 'Inspeksi instalasi propulsi setelah trial',
       group: 'after',
       req: ['class'],
       app: ALL,
       ref: 'Sesuai kepuasan Surveyor',
       criteria: [met('Isi', 'ME: crank web deflection (mesin panas), crankcase, cams dan roller, piston dan batang, exhaust valve, filter minyak lumas, bearing crank pin, main dan crosshead. Main gear: tooth contact dan filter. Poros: bearing reaction force dan sampel minyak stern tube', 'Annex A F.5.1, hlm. A-51')],
     },
     {
       key: 'insp_aux',
       no: '5.2',
       label: 'Inspeksi auxiliaries setelah trial',
       group: 'after',
       req: ['class'],
       app: ALL,
       ref: 'Sesuai kepuasan Surveyor',
       criteria: [met('Isi', 'Diesel generator: crank web deflection, crankcase, filter minyak lumas. Auxiliary boiler: sampel feedwater dan thermal oil. Unit lain bila perlu', 'Annex A F.5.2, hlm. A-52')],
     },
     {
       key: 'report',
       no: '',
       label: 'Sea trial report ditandatangani Surveyor dan wakil owner, diserahkan ke BKI Head Office',
       group: 'after',
       req: ['proc'],
       app: ALL,
       ref: 'Section 1 A.1, hlm. 1-1',
       hint: 'Laporan dari galangan; menjadi lampiran laporan Surveyor.',
     },
   ];
   
   /* ---------- logika ---------- */
   
   /** Item yang berlaku untuk jenis permohonan ini (bawaan: bangunan baru). */
   export const seaItems = (app: AppKind = 'NB'): SeaItem[] => SEATRIAL_ITEMS.filter((it) => it.app.includes(app));
   
   /** Item wajib menurut BKI: persyaratan Class atau prosedur. Statutory dan Recommended ditampilkan terpisah. */
   export const isMandatory = (it: SeaItem): boolean => it.req.includes('class') || it.req.includes('proc');
   
   export type SeaResolved = { item: SeaItem; status: SeaStatus; row: SeaRow | undefined };
   
   export type SeaProg = { total: number; done: number; pct: number };
   
   export type SeaSummary = {
     items: SeaResolved[];
     /** Item Class dan prosedur. N/A tidak dihitung ke total. */
     mandatory: SeaProg & { missing: SeaItem[] };
     /** Item Statutory (tidak termasuk yang juga Class). */
     statutory: SeaProg;
     /** Item wajib yang ditandai N/A tanpa alasan di catatan (kecuali yang bertanda "jika ada"). */
     naNoReason: SeaItem[];
     /** Item dengan angka ukur di luar acuan. */
     outOfRange: SeaItem[];
   };
   
   const prog = (total: number, done: number): SeaProg => ({ total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 });
   
   export function summarizeSeaTrial(rows: Map<string, SeaRow>, app: AppKind = 'NB'): SeaSummary {
     const items: SeaResolved[] = seaItems(app).map((item) => {
       const row = rows.get(item.key);
       return { item, status: row?.status ?? 'belum', row };
     });
     const live = items.filter((r) => r.status !== 'tidak_ada');
     const mand = live.filter((r) => isMandatory(r.item));
     const stat = live.filter((r) => r.item.req.includes('statutory') && !isMandatory(r.item));
     return {
       items,
       mandatory: { ...prog(mand.length, mand.filter((r) => r.status === 'selesai').length), missing: mand.filter((r) => r.status !== 'selesai').map((r) => r.item) },
       statutory: prog(stat.length, stat.filter((r) => r.status === 'selesai').length),
       naNoReason: items.filter((r) => r.status === 'tidak_ada' && isMandatory(r.item) && !r.item.ifAny && !(r.row?.note ?? '').trim()).map((r) => r.item),
       outOfRange: items.filter((r) => r.status !== 'tidak_ada' && evalMeasure(r.item, r.row?.value ?? null) === 'luar').map((r) => r.item),
     };
   }
   
   /** Item di Tahapan yang diingatkan oleh pelacak sea trial. */
   export const SEATRIAL_STAGE_ITEM = 'commissioning.seatrial';
   
   /** Pesan pengingat bila item Sea trial di Tahapan ditandai Selesai padahal item wajib belum selesai; null bila tidak ada masalah.
    *  sum = null berarti data pelacak belum bisa dibaca. Dipakai sebagai pengingat, bukan penghalang. */
   export function seaTrialGate(itemKey: string, sum: SeaSummary | null): string | null {
     if (itemKey !== SEATRIAL_STAGE_ITEM) return null;
     if (sum === null) return 'Data pelacak sea trial belum bisa dibaca, jadi kelengkapan item Class belum bisa diperiksa.';
     const n = sum.mandatory.missing.length;
     if (n > 0) return `Masih ada ${n} item Class atau prosedur sea trial yang belum selesai.`;
     return null;
   }
   
   /** Hasil angka ukur terhadap acuan. null bila tidak ada angka atau tidak ada acuan. */
   export function evalMeasure(it: SeaItem, value: number | null): 'ok' | 'luar' | null {
     const m = it.measure;
     if (!m || m.limit == null || !m.op || value == null) return null;
     const ok = m.op === '<=' ? value <= m.limit : value >= m.limit;
     return ok ? 'ok' : 'luar';
   }
   
   export const measureRule = (m: Measure): string | null => (m.limit != null && m.op ? `${m.op === '<=' ? '≤' : '≥'} ${String(m.limit).replace('.', ',')} ${m.unit}` : null);
   
   /** Angka dari ketikan, boleh memakai koma. null bila bukan angka atau negatif. */
   export function parseMeasure(v: string): number | null {
     const t = v.trim().replace(',', '.');
     if (!/^\d+(\.\d+)?$/.test(t)) return null;
     const n = parseFloat(t);
     return Number.isFinite(n) && n < 100000 ? Math.round(n * 100) / 100 : null;
   }
   
   const ACCEPT_ABSENT = 'Guidance BKI 2019 tidak memuat angka penerimaan untuk item ini. Ikuti Rules, sea trial program yang disetujui, dan Flag.';
   
   /** Bentuk CriteriaSet supaya bisa ditampilkan oleh CriteriaFold (lipatan yang sama dengan tahap Fabrication). null bila item tidak punya isi. */
   export function criteriaOf(it: SeaItem): CriteriaSet | null {
     const toRows = (list: SeaCrit[]): CriteriaRow[] => list.map((c) => ({ param: c.param, value: c.value, ref: c.ref, ...(c.note ? { note: c.note } : {}) }));
     const accept = (it.criteria ?? []).filter((c) => c.kind === 'accept');
     const method = (it.criteria ?? []).filter((c) => c.kind === 'method');
     const groups: CriteriaGroup[] = [];
     if (accept.length > 0) groups.push({ title: 'Kriteria penerimaan', columns: 'value', rows: toRows(accept) });
     if (method.length > 0) groups.push({ title: 'Isi uji dan pencatatan', columns: 'value', rows: toRows(method) });
     const notes = [...(it.notes ?? [])];
     if (groups.length > 0 && accept.length === 0 && !notes.includes(ACCEPT_ABSENT) && !notes.some((n) => /angka|formulir|Rules/i.test(n))) notes.push(ACCEPT_ABSENT);
     if (groups.length === 0 && notes.length === 0) return null;
     return { source: 'bkiSeaTrial', groups, notes };
   }

/** Vol.IV edisi Juli 2026: berlaku untuk kontrak pembangunan mulai 1 Juli 2026; amandemen Sect.7 mulai 1 Januari 2027. */
export function contractRuleNote(contractDate: string | null): { level: 'kosong' | 'lama' | 'juli2026' | '2027'; text: string } {
  if (!contractDate) return { level: 'kosong', text: 'Isi tanggal kontrak pembangunan untuk menentukan aturan Vol.IV yang berlaku.' };
  if (contractDate < '2026-07-01') return { level: 'lama', text: 'Kontrak sebelum 1 Juli 2026: edisi Juli 2026 tidak berlaku kecuali disebut lain. Periksa edisi Vol.IV yang berlaku saat kontrak.' };
  if (contractDate < '2027-01-01') return { level: 'juli2026', text: 'Vol.IV edisi Juli 2026 berlaku. Amandemen Sect.7 (respons saat gagal dan alarm hydraulic lock) belum berlaku.' };
  return { level: '2027', text: 'Vol.IV edisi Juli 2026 berlaku, termasuk amandemen Sect.7 mulai 1 Januari 2027.' };
}
