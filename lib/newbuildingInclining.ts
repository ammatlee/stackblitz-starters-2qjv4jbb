/* Daftar Inclining test Bangunan Baru: pengingat langkah yang perlu dipenuhi dan acuan angkanya.
   Sumber: BKI R-31 "Recommended procedure for inclining test" (Inclining test unified procedure), 6 halaman.
   Prosedur ini berstatus rekomendasi: alternatif yang setara boleh diterima (butir 1), dan prosedur
   DETAILED GUIDANCE FOR THE CONDUCT OF AN INCLINING TEST di Annex 1 IS Code 2008 dianggap setara.
   Hanya pencatatan dan pengingat: tidak mengubah status tahapan dan tidak masuk hitungan progress Tahapan.
   Angka yang dimuat hanyalah angka yang tertulis di R-31. */

import type { CriteriaGroup, CriteriaRow, CriteriaSet } from './newbuildingCriteria';
import { parseMeasure } from './newbuildingSeaTrial';
import type { Measure, SeaRow, SeaStatus } from './newbuildingSeaTrial';

/** Baris tabel nb_inclining_status: bentuknya sama dengan nb_seatrial_status. */
export type InclRow = SeaRow;
export type InclStatus = SeaStatus;
export { parseMeasure };

export type InclGroupKey = 'prep' | 'cond' | 'tank' | 'moor' | 'weights' | 'instr' | 'trim' | 'test' | 'report';

export const INCL_GROUPS: { key: InclGroupKey; title: string }[] = [
  { key: 'prep', title: '1 dan 2.1 Persiapan dan dokumen' },
  { key: 'cond', title: '2.2 Kondisi kapal' },
  { key: 'tank', title: '2.3 Isi tangki' },
  { key: 'moor', title: '2.4 Tambatan dan lingkungan' },
  { key: 'weights', title: '2.5 Beban inclining' },
  { key: 'instr', title: '2.6 Pendulum dan instrumen' },
  { key: 'trim', title: '2.7 Trim dan stabilitas' },
  { key: 'test', title: '3 Pelaksanaan uji dan pencatatan data' },
  { key: 'report', title: '4 dan 5 Penundaan, laporan, dan analisis' },
];

export type InclItem = {
  key: string;
  /** Nomor butir di R-31. */
  no: string;
  label: string;
  group: InclGroupKey;
  /** Hanya berlaku bila kondisinya ada ("may be", "if applicable"). Tandai N/A bila tidak ada. */
  ifAny?: boolean;
  /** Halaman R-31 (dari 6). */
  ref: string;
  hint?: string;
  measure?: Measure;
  criteria?: { param: string; value: string; note?: string }[];
  notes?: string[];
};

const P1 = 'R-31 hlm. 1';
const P2 = 'R-31 hlm. 2';
const P3 = 'R-31 hlm. 3';
const P4 = 'R-31 hlm. 4';
const P5 = 'R-31 hlm. 5';
const P6 = 'R-31 hlm. 6';

export const INCLINING_ITEMS: InclItem[] = [
  /* ---------- 1 dan 2.1 Persiapan dan dokumen ---------- */
  {
    key: 'instruction',
    no: '2.1',
    label: 'Instruksi uji (tanggal dan lokasi, penanggung jawab, stabilitas, beban inclining, skema posisi beban) diserahkan ke BKI sebelum uji',
    group: 'prep',
    ref: `${P1}, butir 2.1`,
  },
  {
    key: 'docs',
    no: '2.1',
    label: 'Dokumen tersedia saat uji: general arrangement, tank capacity plan, hydrostatic curves, lokasi draft marks',
    group: 'prep',
    ref: `${P1}, butir 2.1`,
  },
  {
    key: 'surveyor',
    no: '1',
    label: 'Surveyor hadir dan memastikan uji sesuai prosedur, semua pengukuran dasar dan data tercatat benar',
    group: 'prep',
    ifAny: true,
    ref: `${P1}, butir 1`,
    hint: 'Bila Surveyor BKI diminta hadir pada uji.',
  },
  {
    key: 'equiv',
    no: '1',
    label: 'Prosedur alternatif yang setara (mis. Annex 1 IS Code 2008) disetujui BKI / Flag',
    group: 'prep',
    ifAny: true,
    ref: `${P1}, butir 1 dan catatan kaki 1`,
    hint: 'Hanya bila uji tidak memakai prosedur R-31. Bila uji untuk memenuhi syarat statutori, kesetaraan juga bisa perlu persetujuan Flag.',
  },

  /* ---------- 2.2 Kondisi kapal ---------- */
  {
    key: 'complete',
    no: '2.2.1',
    label: 'Kapal sedekat mungkin dengan selesai; daftar bobot yang akan ditambah, dibongkar, atau dipindah sudah dibuat dengan lokasinya',
    group: 'cond',
    ref: `${P1}, butir 2.2.1`,
  },
  {
    key: 'missing',
    no: '2.2.1',
    label: 'Bobot kurang (missing weights)',
    group: 'cond',
    ref: `${P1}, butir 2.2.1`,
    measure: { label: 'Bobot kurang terhadap lightship', unit: '%', op: '<=', limit: 2 },
    hint: 'Persen dari displacement lightship. Kapal kecil boleh lebih tinggi.',
  },
  {
    key: 'surplus',
    no: '2.2.1',
    label: 'Bobot lebih (surplus weights), tidak termasuk ballast cair',
    group: 'cond',
    ref: `${P1}, butir 2.2.1`,
    measure: { label: 'Bobot lebih terhadap lightship', unit: '%', op: '<=', limit: 4 },
    hint: 'Persen dari displacement lightship. Kapal kecil boleh lebih tinggi.',
  },
  {
    key: 'secured',
    no: '2.2.2',
    label: 'Semua benda diikat di posisi biasa; bobot yang bisa berayun atau bergeser diikat; posisi stowage yang dipakai dicatat',
    group: 'cond',
    ref: `${P1}, butir 2.2.2`,
  },
  {
    key: 'cleared',
    no: '2.2.3',
    label: 'Kapal bersih dari sisa muatan, perkakas, puing, scaffolding, dan salju; tidak ada es di bagian dalam maupun luar, termasuk lambung bawah air',
    group: 'cond',
    ref: `${P2}, butir 2.2.3`,
  },
  {
    key: 'bilge',
    no: '2.2.4',
    label: 'Air bilge dan cairan lepas lain dikeluarkan; bila pengeringan tangki tidak praktis, toleransi sesuai kebijakan BKI',
    group: 'cond',
    ref: `${P2}, butir 2.2.4`,
  },
  {
    key: 'service',
    no: '2.2.5',
    label: 'Service tank dan pipa instalasi mesin diisi seperti kondisi operasi',
    group: 'cond',
    ref: `${P2}, butir 2.2.5`,
  },
  {
    key: 'people',
    no: '2.2.6',
    label: 'Hanya orang yang ikut uji yang berada di kapal',
    group: 'cond',
    ref: `${P2}, butir 2.2.6`,
  },
  {
    key: 'safe',
    no: '2.2.7',
    label: 'Semua ruang aman untuk diperiksa',
    group: 'cond',
    ref: `${P2}, butir 2.2.7`,
  },

  /* ---------- 2.3 Isi tangki ---------- */
  {
    key: 'tank_full',
    no: '2.3.1',
    label: 'Tangki sebaiknya penuh atau kosong; jumlah tangki berisi cairan dibuat sesedikit mungkin',
    group: 'tank',
    ref: `${P2}, butir 2.3.1`,
  },
  {
    key: 'tank_sound',
    no: '2.3.2',
    label: 'Sounding dan densitas cairan tangki diambil; bentuk tangki yang terisi sebagian diketahui untuk menghitung free surface effect',
    group: 'tank',
    ref: `${P2}, butir 2.3.2`,
  },
  {
    key: 'tank_air',
    no: '2.3.3',
    label: 'Kantong udara di tangki penuh dicegah; sambungan antar tangki ditutup; tangki kosong dikeringkan',
    group: 'tank',
    ref: `${P2}, butir 2.3.3`,
  },

  /* ---------- 2.4 Tambatan dan lingkungan ---------- */
  {
    key: 'moor_slack',
    no: '2.4.1',
    label: 'Tali tambat bebas tegangan arah melintang setiap pembacaan setelah pemindahan beban; tidak ada momen luar; lokasi tenang dan terlindung',
    group: 'moor',
    ref: `${P2}, butir 2.4.1`,
  },
  {
    key: 'depth',
    no: '2.4.2',
    label: 'Kedalaman air di bawah lambung cukup agar lambung bebas dari dasar; diukur di sebanyak lokasi yang perlu, dengan memperhitungkan beda pasang surut',
    group: 'moor',
    ref: `${P2}, butir 2.4.2`,
  },
  {
    key: 'moor_arr',
    no: '2.4.3',
    label: 'Susunan tambat: tali haluan dan buritan di kedua sisi dekat centre-line (ideal), atau satu sisi dengan spring lines; kebebasan gerak kapal tidak mengganggu uji',
    group: 'moor',
    ref: `${P2}, butir 2.4.3`,
    hint: 'Tali memanjang sepanjang yang praktis. Bila memakai satu tali haluan atau buritan, Surveyor memastikan kebebasan gerak tidak mengganggu percobaan.',
  },
  {
    key: 'moor_special',
    no: '2.4.4',
    label: 'Susunan tambat khusus lain disetujui BKI',
    group: 'moor',
    ifAny: true,
    ref: `${P2}, butir 2.4.4`,
  },
  {
    key: 'tide',
    no: '2.4.5',
    label: 'Bila ada arus pasang surut, uji dilakukan pada atau sekitar slack tide',
    group: 'moor',
    ifAny: true,
    ref: `${P2}, butir 2.4.5`,
  },
  {
    key: 'gangway',
    no: '2.4.6',
    label: 'Gangway kapal dalam posisi disimpan dan gangway darat dilepas; kabel dan selang ke darat sesedikit mungkin dan dibuat kendur',
    group: 'moor',
    ref: `${P2}, butir 2.4.6`,
  },
  {
    key: 'weather',
    no: '2.4.7',
    label: 'Uji tidak dilakukan pada kondisi angin, gelombang, dan arus buruk yang membuat ketelitian tidak terjamin',
    group: 'moor',
    ref: `${P3}, butir 2.4.7`,
  },

  /* ---------- 2.5 Beban inclining ---------- */
  {
    key: 'solid',
    no: '2.5.1',
    label: 'Beban inclining padat (solid) dipakai',
    group: 'weights',
    ref: `${P3}, butir 2.5.1`,
  },
  {
    key: 'ballast',
    no: '2.5.2',
    label: 'Transfer air ballast sebagai pengganti beban: hanya bila beban padat tidak praktis; prosedur rinci dan cara hitung disetujui BKI sebelum uji',
    group: 'weights',
    ifAny: true,
    ref: `${P3}, butir 2.5.2`,
  },
  {
    key: 'heel_min',
    no: '2.5.3',
    label: 'Sudut inklinasi minimum dari posisi awal',
    group: 'weights',
    ref: `${P3}, butir 2.5.3`,
    measure: { label: 'Sudut inklinasi tercapai', unit: '°', op: '>=', limit: 1 },
    hint: 'Bila benar-benar tidak praktis mencapai 1°, sudut lebih kecil boleh diterima asal syarat defleksi pendulum atau selisih tinggi U-tube di 2.6.1 terpenuhi.',
  },
  {
    key: 'heel_max',
    no: '2.5.3',
    label: 'Sudut inklinasi maksimum ke tiap sisi dari posisi awal',
    group: 'weights',
    ref: `${P3}, butir 2.5.3`,
    measure: { label: 'Sudut inklinasi terbesar tiap sisi', unit: '°', op: '<=', limit: 4 },
  },
  {
    key: 'w_count',
    no: '2.5.4',
    label: 'Jumlah beban (atau set beban), tiap beban kira-kira sama massanya, diletakkan simetris dan sejajar centre line',
    group: 'weights',
    ref: `${P3}, butir 2.5.4`,
    measure: { label: 'Jumlah beban atau set beban', unit: 'buah', op: '>=', limit: 4 },
    hint: 'Tiap beban kompak, kedap air, bentuknya memungkinkan titik berat ditentukan teliti. Posisi dipilih agar mudah dipindah dan lengan diukur.',
  },
  {
    key: 'w_mark',
    no: '2.5.5',
    label: 'Tiap beban diberi nomor identifikasi dan sudah ditimbang dengan alat terkalibrasi, sesuai kepuasan Surveyor',
    group: 'weights',
    ref: `${P3}, butir 2.5.5`,
  },

  /* ---------- 2.6 Pendulum dan instrumen ---------- */
  {
    key: 'devices',
    no: '2.6.1',
    label: 'Perangkat ukur sudut inklinasi setelah tiap pemindahan beban; minimal satu pendulum atau U-tube',
    group: 'instr',
    ref: `${P3}, butir 2.6.1`,
    measure: { label: 'Jumlah perangkat ukur', unit: 'buah', op: '>=', limit: 2 },
    hint: 'Direkomendasikan tiga perangkat; minimal dua, salah satunya pendulum atau U-tube. Panjang dan susunannya menjamin ketelitian pembacaan.',
  },
  {
    key: 'deflect',
    no: '2.6.1',
    label: 'Defleksi atau selisih minimum pendulum / U-tube ke tiap sisi posisi awal, sesuai total pemindahan beban',
    group: 'instr',
    ref: `${P3}, butir 2.6.1`,
    measure: { label: 'Defleksi / selisih tiap sisi', unit: 'cm', op: '>=', limit: 15 },
  },
  {
    key: 'stabilo',
    no: '2.6.2',
    label: 'Stabilograph, bila dipakai: kalibrasi diverifikasi Surveyor sebelum uji; rekaman pola heel dilampirkan di laporan uji',
    group: 'instr',
    ifAny: true,
    ref: `${P3}, butir 2.6.2`,
  },

  /* ---------- 2.7 Trim dan stabilitas ---------- */
  {
    key: 'upright',
    no: '2.7.1',
    label: 'Kapal tegak sebelum uji; list awal yang diizinkan',
    group: 'trim',
    ref: `${P3}, butir 2.7.1`,
    measure: { label: 'List awal', unit: '°', op: '<=', limit: 0.5 },
  },
  {
    key: 'trim',
    no: '2.7.2',
    label: 'Trim berlebih dihindari untuk bentuk lambung yang bidang air berubah di sekitar garis air saat oleng; sarat dan trim dipilih dengan memperhitungkannya',
    group: 'trim',
    ref: `${P3}, butir 2.7.2`,
  },
  {
    key: 'gm',
    no: '2.7.3',
    label: 'Kapal punya stabilitas positif memadai dan tegangan struktur yang dapat diterima selama uji; GM awal perkiraan',
    group: 'trim',
    ref: `${P3}, butir 2.7.3`,
    measure: { label: 'GM awal perkiraan', unit: 'm', op: '>=', limit: 0.2 },
  },

  /* ---------- 3 Pelaksanaan uji dan pencatatan data ---------- */
  {
    key: 'incharge',
    no: '3.1',
    label: 'Orang yang kompeten ditunjuk memimpin persiapan dan pelaksanaan uji',
    group: 'test',
    ref: `${P4}, butir 3.1`,
  },
  {
    key: 'accuracy',
    no: '3.2',
    label: 'Data uji diukur seteliti mungkin dan memuaskan Surveyor',
    group: 'test',
    ref: `${P4}, butir 3.2`,
  },
  {
    key: 'draught',
    no: '3.3.1 sampai 3.3.2',
    label: 'Sarat atau freeboard diukur sesaat sebelum uji dan diverifikasi setelahnya, di haluan, buritan, dan midship kedua sisi',
    group: 'test',
    ref: `${P4}, butir 3.3.1 dan 3.3.2`,
    hint: 'Bila freeboard tidak diukur dari tepi atas deck line atau pada frame yang sama dengan draught marks, lokasi dan datum vertikal dinyatakan.',
  },
  {
    key: 'boat',
    no: '3.3.3',
    label: 'Perahu kecil berfreeboard rendah tersedia untuk pembacaan sarat',
    group: 'test',
    ref: `${P4}, butir 3.3.3`,
  },
  {
    key: 'waterline',
    no: '3.3.4',
    label: 'Dua garis air diplot (dari pembacaan sarat dan dari freeboard) dan berimpit; bila tidak berimpit, pengukuran tambahan dilakukan',
    group: 'test',
    ref: `${P4}, butir 3.3.4`,
    hint: 'Direkomendasikan; freeboard diplot bila tersedia.',
  },
  {
    key: 'density',
    no: '3.3.5',
    label: 'Sampel air cukup diambil di lokasi dan kedalaman yang sesuai untuk menilai densitas air',
    group: 'test',
    ref: `${P4}, butir 3.3.5`,
  },
  {
    key: 'shift',
    no: '3.4.1',
    label: 'Urutan pemindahan beban mengikuti salah satu dari dua prosedur di Table 1 (empat atau enam beban/grup)',
    group: 'test',
    ref: `${P4}, butir 3.4.1 dan Table 1`,
    criteria: [
      { param: 'Empat beban: No. 0', value: 'PS 2, 4 · SB 1, 3' },
      { param: 'Empat beban: No. 1', value: 'PS 4 · SB 1, 2, 3' },
      { param: 'Empat beban: No. 2', value: 'PS kosong · SB 1, 2, 3, 4' },
      { param: 'Empat beban: No. 3', value: 'PS 1 · SB 2, 3, 4' },
      { param: 'Empat beban: No. 4', value: 'PS 1, 3 · SB 2, 4' },
      { param: 'Empat beban: No. 5', value: 'PS 1, 2, 3 · SB 4' },
      { param: 'Empat beban: No. 6', value: 'PS 1, 2, 3, 4 · SB kosong' },
      { param: 'Empat beban: No. 7', value: 'PS 2, 3, 4 · SB 1' },
      { param: 'Empat beban: No. 8', value: 'PS 2, 4 · SB 1, 3' },
      { param: 'Enam beban: No. 0', value: 'PS 2, 4, 6 · SB 1, 3, 5' },
      { param: 'Enam beban: No. 1', value: 'PS 4, 6 · SB 1, 2, 3, 5' },
      { param: 'Enam beban: No. 2', value: 'PS kosong · SB 1 sampai 6', note: 'Di dokumen baris ini terpotong di "1, 2, 3, 4, 5,"; semua enam beban di SB. Periksa ke dokumen asli.' },
      { param: 'Enam beban: No. 3', value: 'PS 6 · SB 1, 2, 3, 4, 5' },
      { param: 'Enam beban: No. 4', value: 'PS 2, 4, 6 · SB 1, 3, 5' },
      { param: 'Enam beban: No. 5', value: 'PS 1, 2, 3, 4, 6 · SB 5' },
      { param: 'Enam beban: No. 6', value: 'PS 1 sampai 6 · SB kosong', note: 'Di dokumen baris ini terpotong di "1, 2, 3, 4, 5,"; semua enam beban di PS. Periksa ke dokumen asli.' },
      { param: 'Enam beban: No. 7', value: 'PS 1, 2, 4, 6 · SB 3, 5' },
      { param: 'Enam beban: No. 8', value: 'PS 2, 4, 6 · SB 1, 3, 5' },
    ],
    notes: ['PS = sisi kiri (port), SB = sisi kanan (starboard). Angka yang digarisbawahi di tabel asli menandai beban atau grup yang terakhir dipindah; garis bawah tidak terbaca di salinan ini, periksa ke dokumen asli.'],
  },
  {
    key: 'positions',
    no: '3.4.2',
    label: 'Posisi beban ditandai di geladak agar penempatan konsisten; jarak pindah melintang sebesar mungkin; perubahan posisi memanjang atau vertikal dihindari',
    group: 'test',
    ref: `${P5}, butir 3.4.2`,
  },
  {
    key: 'pendlen',
    no: '3.4.3',
    label: 'Panjang pendulum diukur dari titik gantung ke batten pencatat tempat defleksi dibaca',
    group: 'test',
    ref: `${P5}, butir 3.4.3`,
  },
  {
    key: 'reading',
    no: '3.4.4',
    label: 'Pembacaan pendulum atau U-tube: posisi stabil akhir setelah gerak kapal berhenti, atau nilai rata-rata dalam rentang osilasi sisa',
    group: 'test',
    ref: `${P5}, butir 3.4.4 a dan b`,
  },
  {
    key: 'otherdev',
    no: '3.4.5',
    label: 'Perangkat lain: sudut inklinasi dicatat sesuai petunjuk perangkatnya',
    group: 'test',
    ifAny: true,
    ref: `${P5}, butir 3.4.5`,
  },
  {
    key: 'plot',
    no: '3.4.6',
    label: 'Cek progresif tiap perangkat: plot sudut heel terhadap momen heeling berupa titik di sekitar garis lurus melalui (atau dekat) titik asal; simpangan diperiksa dan dikoreksi sebelum pemindahan berikutnya',
    group: 'test',
    ref: `${P5}, butir 3.4.6`,
  },
  {
    key: 'personnel',
    no: '3.4.7',
    label: 'Personel tetap di posisi masing-masing saat pembacaan; tali tambat dicek tetap kendur sampai semua defleksi tercatat',
    group: 'test',
    ref: `${P5}, butir 3.4.7`,
  },
  {
    key: 'transfer',
    no: '3.5.1',
    label: 'Bila inklinasi lewat transfer air: berat dan titik berat cairan yang dipindah dapat dievaluasi teliti terhadap heel dan trim kapal',
    group: 'test',
    ifAny: true,
    ref: `${P5}, butir 3.5.1`,
  },
  {
    key: 'wx',
    no: '3.5.2',
    label: 'Kondisi cuaca dicatat: kecepatan dan arah angin terhadap kapal, sea state, suhu udara dan air',
    group: 'test',
    ref: `${P5}, butir 3.5.2`,
  },

  /* ---------- 4 dan 5 Penundaan, laporan, dan analisis ---------- */
  {
    key: 'postpone',
    no: '4',
    label: 'Bila rekomendasi tidak terpenuhi saat uji, Surveyor memberi tahu penanggung jawab bahwa hasil mungkin tidak diterima (uji ditunda atau diulang)',
    group: 'report',
    ifAny: true,
    ref: `${P5}, butir 4`,
  },
  {
    key: 'report',
    no: '5.1',
    label: 'Laporan uji lengkap oleh Builder/Owner, boleh digabung dengan analisis data lightship; pembacaan yang tidak dipakai di analisis akhir tetap dicatat',
    group: 'report',
    ref: `${P5}, butir 5.1`,
  },
  {
    key: 'sign',
    no: '5.2',
    label: 'Surveyor memastikan data di laporan konsisten dengan data saat uji, lalu menandatangani laporan',
    group: 'report',
    ref: `${P6}, butir 5.2`,
  },
  {
    key: 'submit',
    no: '5.3',
    label: 'Laporan uji dan analisis diserahkan ke BKI untuk ditinjau; hasilnya menjadi dasar persetujuan informasi stabilitas kapal',
    group: 'report',
    ref: `${P6}, butir 5.3`,
  },
];

/** Item di Tahapan (3D) yang membuka checklist inclining. */
export const INCLINING_STAGE_ITEM = 'commissioning.inclining';

/* ---------- logika ---------- */

export type InclResolved = { item: InclItem; status: InclStatus; row: InclRow | undefined };
export type InclProg = { total: number; done: number; pct: number };

export type InclSummary = {
  items: InclResolved[];
  /** Semua item; N/A tidak dihitung ke total. */
  progress: InclProg & { missing: InclItem[] };
  /** Item yang ditandai N/A tanpa alasan di catatan (kecuali yang bertanda "jika ada"). */
  naNoReason: InclItem[];
  /** Item dengan angka ukur di luar acuan. */
  outOfRange: InclItem[];
};

const prog = (total: number, done: number): InclProg => ({ total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 });

/** Hasil angka ukur terhadap acuan. null bila tidak ada angka atau tidak ada acuan. */
export function evalInclMeasure(it: InclItem, value: number | null): 'ok' | 'luar' | null {
  const m = it.measure;
  if (!m || m.limit == null || !m.op || value == null) return null;
  const ok = m.op === '<=' ? value <= m.limit : value >= m.limit;
  return ok ? 'ok' : 'luar';
}

export function summarizeInclining(rows: Map<string, InclRow>): InclSummary {
  const items: InclResolved[] = INCLINING_ITEMS.map((item) => {
    const row = rows.get(item.key);
    return { item, status: row?.status ?? 'belum', row };
  });
  const live = items.filter((r) => r.status !== 'tidak_ada');
  const done = live.filter((r) => r.status === 'selesai');
  return {
    items,
    progress: { ...prog(live.length, done.length), missing: live.filter((r) => r.status !== 'selesai').map((r) => r.item) },
    naNoReason: items.filter((r) => r.status === 'tidak_ada' && !r.item.ifAny && !(r.row?.note ?? '').trim()).map((r) => r.item),
    outOfRange: items.filter((r) => r.status !== 'tidak_ada' && evalInclMeasure(r.item, r.row?.value ?? null) === 'luar').map((r) => r.item),
  };
}

/** Bentuk CriteriaSet supaya bisa ditampilkan oleh CriteriaFold. null bila item tidak punya isi. */
export function inclCriteriaOf(it: InclItem): CriteriaSet | null {
  if (!it.criteria?.length && !it.notes?.length) return null;
  const rows: CriteriaRow[] = (it.criteria ?? []).map((c) => ({ param: c.param, value: c.value, ref: it.ref, ...(c.note ? { note: c.note } : {}) }));
  const groups: CriteriaGroup[] = rows.length > 0 ? [{ title: it.key === 'shift' ? 'Table 1: urutan pemindahan beban' : 'Acuan', columns: 'value', rows }] : [];
  return { source: 'bkiInclining', groups, notes: [...(it.notes ?? [])] };
}
