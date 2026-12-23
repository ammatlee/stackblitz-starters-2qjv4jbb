// Rangkuman Guidance for Class Notations BKI Pt.0 Vol.B, edisi Juli 2026.
// Teks Indonesia adalah ringkasan; bila ragu, buka halaman yang dirujuk.

export type Cat = 'konstruksi' | 'kelas' | 'jangkar' | 'daerah' | 'lambung' | 'mesin' | 'lain';

export const CATS: { key: Cat | 'tipe'; label: string }[] = [
  { key: 'konstruksi', label: 'Simbol konstruksi' },
  { key: 'kelas', label: 'Simbol kelas' },
  { key: 'jangkar', label: 'Jangkar' },
  { key: 'daerah', label: 'Daerah pelayaran' },
  { key: 'tipe', label: 'Tipe kapal' },
  { key: 'lambung', label: 'Tambahan: lambung' },
  { key: 'mesin', label: 'Tambahan: mesin' },
  { key: 'lain', label: 'Tambahan: lain' },
];

export type Entry = {
  cat: Cat;
  code: string; // yang ditampilkan
  text: string;
  page: string; // halaman cetak Vol.B
  /** Pola untuk satu token utuh (tanpa spasi tepi), tanpa flag. Kosong = tidak dibaca otomatis. */
  re?: string;
};

const E = (cat: Cat, code: string, page: string, text: string, re?: string): Entry => ({ cat, code, page, text, re });

/** Karakter kelas: satu sumber untuk pilihan, pembaca, dan kamus. `v` = kode baku (digambar oleh NotasiSymbol). */
export type CharOption = { v: string; text: string; page: string; re: string; more?: boolean };
export type CharGroup = { cat: 'konstruksi' | 'kelas' | 'jangkar' | 'daerah'; key: string; label: string; none?: { label: string; text: string; page: string }; options: CharOption[] };

const C = (v: string, page: string, text: string, re: string, more?: boolean): CharOption => ({ v, page, text, re, more });
const DEPTH = 'kedalaman maksimum tempat berlabuh sementara';

export const CHARACTER: CharGroup[] = [
  { cat: 'konstruksi', key: 'konstruksi', label: 'Konstruksi', options: [
    C('✠', '1-3', 'Dibangun di bawah pengawasan BKI sesuai Rules (lambung, mesin, listrik, jangkar).', '✠|\\+'),
    C('✠_', '1-3', 'Dibangun di bawah pengawasan dan Rules klas anggota IACS lain.', '✠_|\\+_'),
    C('⊗', '1-3', 'Prosedur penerimaan klas selain dua di atas, tetapi masih dapat diterima.', '⊗'),
    C('□', '1-3', 'Kotak mengelilingi simbol konstruksi: bukti subdivisi dan stabilitas bocor lambung sudah disampaikan.', '□|⊠'),
  ] },
  { cat: 'kelas', key: 'lambung', label: 'Kelas lambung', options: [
    C('A100', '1-3', 'Lambung memenuhi penuh Rules BKI atau yang setara.', 'A ?100'),
    C('A90', '1-4', 'Lambung tidak memenuhi penuh; kelas dapat dipertahankan dengan periode dan/atau interval survei lebih pendek.', 'A ?90'),
    C('N100', '1-4', 'Kapal perang memenuhi penuh. Angka dalam kurung = periode kelas nominal (umumnya 5 tahun).', 'N ?100(\\(\\d+\\))?', true),
  ] },
  { cat: 'jangkar', key: 'jangkar', label: 'Jangkar', none: { label: 'Tanpa simbol', text: 'Tanpa perlengkapan jangkar, mis. tongkang tak berawak (atas permintaan pemilik).', page: '1-5' }, options: [
    C('(I)', '1-5', 'Jangkar, rantai, dan windlass memenuhi penuh Rules (kapal laut).', '①|Ⓘ|\\(I\\)'),
    C('(II)', '1-5', 'Jangkar tongkang tak berawak memenuhi Pt.1 Vol.II Sec.31.', '⑪|\\(II\\)'),
    C('(IL)', '1-5', 'Kapal ikan, sesuai Pt.1 Vol.XII Sec.18 A.3.', '\\(I ?L\\)', true),
    C('(IF)', '1-5', 'Kapal ikan, sesuai Pt.1 Vol.XII Sec.18 A.3.', '\\(I ?F\\)', true),
    C('(ISP)', '1-5', 'High speed craft, sesuai Pt.3 Vol.III Tabel 13.1.', '\\(I ?SP\\)', true),
    ...[18, 28, 38].map((n) => C(`(IDN-${n})`, '1-5', `Domestik (Bag.8 Vol.I Bab 2.D.3); ${DEPTH} ${n}.`, `\\(I ?DN ?- ?${n}\\)`, true)),
    ...[18, 28, 38].map((n) => C(`(IIDN-${n})`, '1-5', `Tongkang tak berawak domestik (Bag.8 Vol.I Bab 2.D.4); ${DEPTH} ${n}.`, `\\(II ?DN ?- ?${n}\\)`, true)),
    C('(ISD)', '1-5', 'Kapal sungai dan danau (Bag.8 Vol.A Bab 4.H).', '\\(I ?SD\\)', true),
  ] },
  { cat: 'daerah', key: 'daerah', label: 'Daerah pelayaran', none: { label: 'Tanpa simbol', text: 'Pelayaran tak terbatas (unrestricted ocean service).', page: '1-6' }, options: [
    C('P', '1-6', 'Samudera terbatas: maks. 200 mil dari pelabuhan perlindungan dan pantai, perairan Asia Tenggara, atau laut tertutup.', 'P'),
    C('L', '1-6', 'Pantai: maks. 50 mil, atau laut tertutup seperti Kepulauan Riau. L(20) = dibatasi 20 mil.', 'L ?(\\(\\d+\\))?'),
    C('T', '1-7', 'Perairan tenang: teluk, pelabuhan, dan sejenisnya.', 'T'),
    C('P(ID)', '1-6', 'Seperti P, domestik Indonesia.', 'P ?\\(ID\\)'),
    C('L(ID)', '1-6', 'Pantai domestik, maks. 50 mil. L20(ID) = dibatasi 20 mil.', 'L ?\\d* ?\\(ID\\)'),
    C('T(ID)', '1-7', 'Perairan tenang domestik Indonesia.', 'T ?\\(ID\\)'),
    C('D(0)', '1-7', 'Pedalaman: air tenang.', 'D ?\\(0\\)', true),
    C('D(0,6)', '1-7', 'Pedalaman: tinggi gelombang signifikan maks. 0,6 m.', 'D ?\\(0[,.]6\\)', true),
    C('D(1,2)', '1-7', 'Pedalaman semi-maritim / danau: maks. 1,2 m.', 'D ?\\(1[,.]2\\)', true),
    C('D(2)', '1-7', 'Pedalaman semi-maritim / danau: maks. 2 m.', 'D ?\\(2\\)', true),
    C('SD', '1-7', 'Sungai, danau, rawa, kanal dengan batasan pemerintah daerah.', 'SD', true),
    C('I', '1-7', 'Tak terbatas jauh dari pantai, harus mandiri (kapal kecil / yacht).', 'I', true),
    C('I(ID)', '1-7', 'Seperti I, di laut Indonesia.', 'I ?\\(ID\\)', true),
    C('II', '1-8', 'Maks. 200 mil dari daratan.', 'II', true),
    C('II(ID)', '1-8', 'Seperti II, di laut Indonesia.', 'II ?\\(ID\\)', true),
    C('III', '1-8', 'Maks. 20 mil dari daratan.', 'III', true),
    C('III(ID)', '1-8', 'Seperti III, di laut Indonesia.', 'III ?\\(ID\\)', true),
    C('IV', '1-8', 'Trip harian terlindung, maks. 3 mil dari daratan.', 'IV', true),
    C('IV(ID)', '1-8', 'Seperti IV, di laut Indonesia.', 'IV ?\\(ID\\)', true),
    C('V', '1-8', 'Pedalaman, danau, dan trip harian maks. 0,75 mil dari pantai.', 'V', true),
  ] },
  { cat: 'kelas', key: 'mesin', label: 'Mesin', options: [
    C('SM', '1-4', 'Mesin dan instalasi listrik memenuhi penuh Rules.', 'SM'),
    C('A-SM', '1-4', 'Seperti SM, untuk kapal tanpa penggerak sendiri dan unit terapung.', 'A[-·•.]SM'),
    C('SM_', '1-4', 'Mesin tidak memenuhi penuh, tetapi keselamatan fungsi dan kelaikan pakai masih terjamin.', 'SM_|_SM'),
    C('A-SM_', '1-4', 'Sama dengan SM bergaris atas, untuk kapal tanpa penggerak sendiri.', 'A[-·•.]SM_|_A[-·•.]SM'),
  ] },
];

function characterEntries(): Entry[] {
  return [
    ...CHARACTER.flatMap((g) => g.options.map((o) => E(g.cat, o.v, o.page, o.text, o.re))),
    E('kelas', 'Sea-NH / NM / NE / NQ', '1-5', 'Kapal perang yang memakai rules non-naval untuk lambung / mesin / listrik / perlengkapan.', 'Sea-N[HMEQ]'),
    E('daerah', '(tanpa simbol)', '1-6', 'Pelayaran tak terbatas.'),
  ];
}

export const ENTRIES: Entry[] = [
  // ---- Sec.1: karakter kelas (sumber: CHARACTER di bawah) ----
  ...characterEntries(),

  // ---- Sec.3.A: lambung ----
  E('lambung', 'HTS', '3-1', 'Seluruh lambung baja kekuatan tinggi.', 'HTS'),
  E('lambung', 'AL', '3-1', 'Seluruh lambung aluminium.', 'AL'),
  E('lambung', 'FRP', '3-1', 'Seluruh lambung fibre reinforced plastic.', 'FRP'),
  E('lambung', 'WOOD', '3-1', 'Seluruh lambung kayu.', 'WOOD'),
  E('lambung', 'RSD(F25 / F30 / ACM / gFE)', '3-2', 'Analisis struktur khusus: fatigue F25/F30, tambahan margin korosi, atau FE global. RSD saja = analisis ruang muat.', 'RSD( ?\\([^)]*\\))?'),
  E('lambung', 'COLL(1–6)', '3-2', 'Sisi lambung diperkuat terhadap tubrukan.', 'COLL ?(\\(?[1-6]\\)?)?'),
  E('lambung', 'G', '3-2', 'Inner bottom / coaming / sekat memanjang diperkuat untuk grab.', 'G'),
  E('lambung', 'CTC', '3-2', 'Tangki muat oil tanker memenuhi Rules proteksi korosi.', 'CTC'),
  E('lambung', 'CPS', '3-3', 'Coating Performance Standard.', 'CPS'),
  E('lambung', 'DL / SL / WHL / AXL / Md =…', '3-3', 'Batas maksimum: beban geladak (t/m²), stack, roda, gandar (ton), densitas muatan (t/m³).', '(DL|SL|WHL|AXL|Md) ?=.*|Max\\.? Deck Load(ing)?\\b.*'),
  E('lambung', 'STL', '3-3', 'Tanker shuttle dengan submerged turret loading.', 'STL'),
  E('lambung', 'LCS', '3-3', 'Komputer pemuatan untuk cek stabilitas dan kekuatan.', 'LCS'),
  E('lambung', 'ECC', '3-4', 'Dilengkapi untuk membawa kontainer (sesekali / sebagian muatan).', 'ECC'),
  E('lambung', 'SLC', '3-4', 'Kapal kontainer laut dengan program perhitungan lashing yang disetujui.', 'SLC'),
  E('lambung', 'ECIC', '3-4', 'Dilengkapi untuk membawa ISO tank container.', 'ECIC'),
  E('lambung', 'HBT / HBT(+)', '3-4', 'Kenyamanan awak (getaran, bising, iklim). + = kriteria lebih ketat.', 'HBT( ?\\(?\\+\\)?)?'),
  E('lain', 'EP / EP+', '3-5', 'Perlindungan lingkungan sesuai MARPOL dan SOLAS; EP+ menambah BWM, IHM, EEDI.', 'EP\\+?'),
  E('lain', 'EP-OS / EP-OS+', '3-6', 'Perlindungan lingkungan untuk unit offshore dan liftboat.', 'EP-OS\\+?'),
  E('lain', 'IHM', '3-6', 'Inventory of Hazardous Materials sudah diverifikasi.', 'IHM'),
  E('lambung', 'ES(1–4)', '3-7', 'Penguatan es, setara IC (1), IB (2), IA (3), IA Super (4).', 'ES ?\\(?[1-4]\\)?'),
  E('lambung', 'PC(1–7)', '3-8', 'Polar class; 1 = sepanjang tahun di semua perairan kutub (tertinggi).', 'PC ?\\(?[1-7]\\)?'),
  E('lambung', 'Icebreaker', '3-8', 'Kapal dengan fungsi pengawalan / pengelolaan es.', 'Icebreaker'),
  E('lambung', 'IW', '3-9', 'Lambung disiapkan untuk in-water survey sebagai ganti docking.', 'IW'),
  E('lambung', 'ERS', '3-9', 'Emergency Response Service: data lambung tersedia di basis data.', 'ERS'),
  E('lambung', 'HIMP', '3-9', 'Terdaftar di Hull Inspection and Maintenance Program.', 'HIMP'),
  E('lambung', 'SPM / SPM(1–3)', '3-10', 'Tambat satu titik; 1 dasar + manifold, 2 lanjut (bow control), 3 lanjut + DP.', 'SPM ?(\\(?[1-3]\\)?)?'),
  E('lambung', 'Only in Berthing Operations', '3-10', 'Satu jangkar cukup bila jangkar cadangan tersedia di darat.', 'Only in Berthing Operations'),
  E('lambung', 'LA-A1…C3 (SWL…t)', '3-10', 'Lifting appliance berkelas. A: bukan bongkar muat; B: muatan pakai spreader/hook; C: pakai grab. 1 di kapal, 2 offshore, 3 floating crane.', 'LA-[ABC][123]( ?\\([^)]*\\))?'),
  E('lambung', 'HELIW', '3-11', 'Crew boat dengan operasi winching helikopter.', 'HELIW'),
  E('lambung', 'HELIL', '3-11', 'Helideck untuk mendarat, tanpa penyimpanan atau pengisian bahan bakar.', 'HELIL'),
  E('lambung', 'HELILSRF', '3-11', 'Helideck dengan fasilitas penyimpanan dan/atau pengisian bahan bakar.', 'HELILSRF'),
  E('lambung', 'TOW', '3-12', 'Dilengkapi peralatan tunda.', 'TOW'),
  E('lambung', 'CFG', '3-12', 'Kapal ikan dengan alat tangkap dan alat angkatnya.', 'CFG'),
  E('lambung', 'With freeboard … m', '3-12', 'Dirancang untuk sarat lebih kecil dari yang diizinkan Load Line.', 'With freeboard.*'),
  E('lambung', 'HSDE', '3-13', 'Evaluasi desain kecepatan tinggi; bisa disertai batas Hs dan rute.', 'HSDE( ?\\([^)]*\\))?'),
  E('lambung', 'DYLA', '3-14', 'Lambung instalasi terapung dievaluasi dengan beban dinamis.', 'DYLA( ?\\([^)]*\\))?'),
  E('lambung', 'HL / FL / RFL / SFA (tahun)', '3-14', 'Umur desain lambung, umur fatigue, sisa umur fatigue, analisis fatigue spektral.', '(HL|FL|RFL|SFA) ?\\([^)]*\\)'),
  E('lambung', 'ACM (komponen+tebal)', '3-16', 'Tambahan margin korosi pada komponen lambung instalasi, mis. ACM(DK+0,5).', 'ACM ?\\([^)]*\\)'),
  E('lambung', 'OHCM', '3-17', 'Offshore Hull Construction Monitoring.', 'OHCM'),
  E('lambung', 'Disconnectable(-R)', '3-17', 'Instalasi terapung yang bisa lepas tambat dan berlayar menghindari cuaca buruk.', 'Disconnectable(-R)?( ?\\([^)]*\\))?'),
  E('lambung', 'POSMOSYS(…)', '3-18', 'Sistem tambat posisi: EW, SPM, MU, MU-PL, Jetty, TPM, TAM dan variannya.', 'POSMOSYS( ?\\([^)]*\\))?'),
  E('lambung', 'FLM / RFLM (tahun)', '3-19', 'Umur fatigue berbeda untuk struktur dan sistem tambat.', 'R?FLM ?\\([^)]*\\)'),
  E('lambung', 'LE (tahun)', '3-20', 'Perpanjangan umur instalasi produksi terapung, pertama maks. 5 tahun.', 'LE ?\\([^)]*\\)'),
  E('lambung', 'CI, lokasi', '3-20', 'Kapal yang dikonversi menjadi FPI untuk lokasi tertentu.', 'CI'),
  E('lambung', 'CAT / TRI / SWATH', '3-21', 'Tipe lambung katamaran / trimaran / small waterplane twin hull.', 'CAT|TRI|SWATH'),
  E('lambung', 'RSM / SFP / LA / LA(CRANE) / RAS / TOW-Nav', '3-22', 'Kapal perang: kekuatan sisa, proteksi api, alat angkat, replenishment at sea, tunda.', 'RSM|SFP|LA ?(\\(CRANE\\))?|RAS|TOW-Nav'),
  E('lambung', 'SHOCK / NOISE / VIBR / VA / OPSIM / ERG / AC1 / ACS', '3-23', 'Kapal perang: beban dinamis, analisis, dan kondisi lingkungan.', 'SHOCK|NOISE|VIBR|VA|OPSIM|ERG|AC1|ACS'),
  E('lain', 'MDL x …', '3-24', 'Shiplift: beban terdistribusi maksimum x panjang platform efektif.', 'MDL.*'),
  E('lain', 'in (lokasi)', '3-25', 'Daerah operasi: sungai/danau tertentu, atau satu lokasi tetap (Oil Storage Service).', '[Ii]n [^(].*'),

  // ---- Sec.3.B: mesin ----
  E('mesin', 'OT', '3-26', 'Kamar mesin tanpa penjagaan minimal 24 jam.', 'OT'),
  E('mesin', 'OT-nh', '3-26', 'Kamar mesin tanpa penjagaan n jam (kurang dari 24).', 'OT[- ]?\\(?\\d+ ?h?\\)?|OT-nh'),
  E('mesin', 'OT-S', '3-26', 'Ruang kendali mesin selalu dijaga, dengan kendali propulsi jarak jauh.', 'OT[- ]?\\(?S\\)?'),
  E('mesin', 'OT-F', '3-26', 'Kapal ikan: kendali jarak jauh propulsi dari anjungan.', 'OT[- ]?\\(?F\\)?'),
  E('mesin', 'LFF(DF-LNG / SF-LNG / DF-CNG / SF-CNG)', '3-26', 'Bahan bakar flashpoint rendah: dual fuel (DF) atau gas tunggal (SF). Contoh di Sec.1 B menulisnya GF(DF).', 'LFF( ?\\([^)]*\\))?|GF ?\\([^)]*\\)'),
  E('mesin', 'RP(1x%)', '3-27', 'Minimal dua mesin penggerak independen. x% = daya tersisa.', 'RP ?\\(? ?1.*'),
  E('mesin', 'RP(2x%)', '3-27', 'Minimal dua sistem propulsi dan dua sistem kemudi independen.', 'RP ?\\(? ?2.*'),
  E('mesin', 'RP(3x%)', '3-27', 'Seperti RP(2x%), dipasang di kompartemen terpisah.', 'RP ?\\(? ?3.*'),
  E('mesin', 'RC', '3-27', 'Crew boat / kapal ikan L ≤ 48 m dengan remote control propulsi dari anjungan.', 'RC'),
  E('mesin', 'DC', '3-28', 'Sistem distribusi daya DC.', 'DC'),
  E('mesin', 'Power Plant', '3-28', 'Unit pembangkit listrik pada mobile offshore unit.', 'Power Plant'),
  E('mesin', 'SP(LV / Ready)', '3-28', 'Sambungan listrik darat tegangan rendah.', 'SP ?\\((LV|Ready)[^)]*\\)'),
  E('mesin', 'SEP(Power / Propulsion)', '3-28', 'Penyimpan energi listrik (baterai) untuk suplai daya / propulsi.', 'SEP( ?\\([^)]*\\))?'),
  E('mesin', 'CM-PS', '3-28', 'Condition monitoring propeller shaft; interval cabut poros dapat diperpanjang.', 'CM-PS'),
  E('mesin', 'E-Prop', '3-29', 'Propulsi utama listrik (motor listrik).', 'E-Prop'),
  E('mesin', 'DP(0–3)', '3-29', 'Dynamic positioning: 0 fungsi saja, 1 non-redundan, 2 redundan, 3 redundan di kompartemen terpisah.', 'DP[- ]?\\(?[0-3]\\)?'),
  E('mesin', 'NAV(O / OC)', '3-29', 'Desain anjungan untuk samudera (O) atau samudera dan pantai (OC).', 'NAV[- ]?\\(?(O|OC)\\)?'),
  E('mesin', 'CRS', '3-30', 'Instalasi pendingin muatan memenuhi Rules.', 'CRS'),
  E('mesin', 'RIC', '3-30', 'Instalasi pendingin muatan memenuhi Rules kapal ikan.', 'RIC'),
  E('mesin', 'CA / CA mob', '3-30', 'Muatan dingin dengan atmosfer terkendali; mob = generator gas portabel.', 'CA( mob)?'),
  E('mesin', 'RCP x/y', '3-30', 'Kontainer reefer: x = jumlah posisi (FEU), y = persen muatan buah/chilled.', 'RCP.*'),
  E('mesin', 'RI', '3-31', 'Instalasi pendingin untuk reliquefaction muatan gas cair.', 'RI'),
  E('mesin', 'CHS', '3-31', 'Pemanas muatan memakai ketel uap.', 'CHS'),
  E('mesin', 'VEC', '3-31', 'Sistem pengembalian uap muatan (VOC) ke darat.', 'VEC'),
  E('mesin', 'ICEOPS', '3-32', 'Mesin dan sistem untuk operasi suhu sangat rendah.', 'ICEOPS'),
  E('mesin', 'INERT', '3-32', 'Sistem gas inert untuk tangki dan ruang di area muatan.', 'INERT'),
  E('mesin', 'RCM(PS / FF / CARGO / MACH / CDS)', '3-32', 'Reliability Centered Maintenance: propulsi, pemadam, muatan, mesin, sistem bor.', 'RCM( ?\\([^)]*\\))?'),
  E('mesin', 'DG / DG (HSC Code 7.17)', '3-32', 'Dilengkapi untuk membawa barang berbahaya.', 'DG( ?\\(HSC Code 7\\.17\\))?'),
  E('mesin', 'DBC', '3-33', 'Dilengkapi untuk membawa muatan curah padat.', 'DBC'),
  E('mesin', 'Re-Gas', '3-33', 'LNG carrier dengan fasilitas regasifikasi.', 'Re-?Gas'),
  E('mesin', 'CS(1–3)', '3-34', 'Cybersecurity level 1 dasar, 2 lanjut, 3 adaptif.', 'CS[- ]?\\(?[1-3]\\)?'),
  E('mesin', 'FF(1 / 2 / 3 / 1/2 / 1/3)', '3-34', 'Kapal pemadam: 1 api awal + penyelamatan; 2 kebakaran besar; 3 kapasitas lebih besar.', 'FF ?\\(?(1/2|1/3|[1-3])\\)?'),
  E('mesin', 'FFCEV(DE / DEP / FE)', '3-34', 'Pengangkut kendaraan listrik: deteksi / deteksi + pencegahan / pemadaman.', 'FFCEV( ?\\([^)]*\\))?'),
  E('mesin', 'FFC', '3-35', 'Punya sebagian kemampuan pemadam, tidak penuh seperti fire fighting ship.', 'FFC'),
  E('mesin', 'IMPT / EXPT', '3-35', 'Sistem impor/ekspor instalasi terapung dibangun penuh sesuai Rules.', 'IMPT( ?- ?EXPT)?|EXPT'),
  E('mesin', 'FO(HELIW / HELIL / HELILF / DRONE)', '3-36', 'Kapal perang: operasi penerbangan.', 'FO( ?\\([^)]*\\))?'),
  E('mesin', 'NBC / DEG / DI / EMC / SAM', '3-37', 'Kapal perang: NBC, degaussing, instalasi selam, EMC, penyimpanan amunisi.', 'NBC|DEG|DI|EMC|SAM'),
  E('lain', 'AS(Global / System, Ax Dy Rz)', '3-38', 'Kapal otonom: A = tingkat otomasi (0–4), D = kendali langsung (0–3), R = kendali jarak jauh (0–3).', 'AS( ?\\(.*\\))?'),
  E('lain', 'BWM(D1 / D2)', '3-38', 'D1 pertukaran air balas; D2 pengolahan air balas.', 'BWM( ?\\(?D[12]\\)?)?'),
  E('lain', 'EXP', '3-39', 'Instalasi mesin prinsip baru / belum cukup teruji; survei diintensifkan.', 'EXP'),
  E('lain', 'PR(lokasi)', '3-39', 'Desain diterima berdasarkan risk assessment.', 'PR( ?\\([^)]*\\))?'),
];

/** Notasi yang dihapus di edisi ini (Guidance Amendment Notice). Sec.1 A.4.2: diganti saat Class Renewal. */
export const REMOVED = ['HLP', 'INF', 'AHCTS', 'EC', 'DSV', 'UES'];

export type ShipType = {
  name: string;
  page: string;
  text: string;
  qualifiers: [string, string][];
  specials: [string, string][];
};

const S = (name: string, page: string, text: string, qualifiers: [string, string][] = [], specials: [string, string][] = []): ShipType => ({ name, page, text, qualifiers, specials });

const ESP: [string, string] = ['ESP', 'Program survei diperketat untuk area muatan dan pipa terkait.'];
const FP: [string, string][] = [['FP ≤60°C', 'Muatan cair dengan flashpoint 60°C ke bawah.'], ['FP >60°C', 'Muatan cair dengan flashpoint di atas 60°C.']];
const OIL_ESP: [string, string][] = [...FP, ['ESP', 'Wajib untuk Oil, Product, dan Chemical Tanker 500 GT ke atas.']];
const HC: [string, string][] = [['Hatch coverless', 'Tanpa tutup palka (pelayaran internasional, perlu persetujuan BKI).'], ['Hatch coverless, max Hs …m', 'Tanpa tutup palka, domestik, dibatasi tinggi gelombang.']];
const HEAVY: [string, string] = ['Strengthened for Heavy Cargo', 'Alas ganda diperkuat untuk muatan berat (tidak wajib).'];
const GRAB: [string, string] = ['GRAB(X)', 'Palka untuk bongkar muat dengan grab sampai X ton. Wajib bila BC-A / BC-B.'];
const STORAGE: [string, string] = ['Storage Service', 'Tanker penyimpan minyak di satu lokasi.'];
const WAVE: [string, string][] = [['HSC', 'Memenuhi Rules High Speed Craft.'], ['HSDE', 'Memakai unsur Rules HSC, tidak tunduk IMO HSC Code.']];
const FPI_Q: [string, string][] = [['Ship-Type', 'Lambung tunggal bentuk kapal atau tongkang.'], ['Column-Stabilized', 'Kolom, ponton terendam, dan geladak.'], ['TLP', 'Tension leg platform.'], ['Spar', 'Struktur vertikal bersarat dalam.']];
const MANNED: [string, string][] = [['Manned', 'Berpenghuni tetap atau dijaga lebih dari 12 jam.'], ['Unmanned', 'Tidak dijaga, hanya dikunjungi berkala.']];
const CRANE_LA = 'Wajib disertai notasi tambahan LA.';

const names = (list: string): [string, string][] => list.split('|').map((x) => {
  const [n, d] = x.split('=');
  return [n, d ?? ''];
});

const BARGE_COMMON = 'Container=Muatan kontainer.|Sand=Muatan pasir.|Accommodation=Akomodasi personel industri.|Piling=Pekerjaan pancang.|Salvage=Pekerjaan salvage.|Waste=Muatan limbah.|Log=Muatan kayu gelondong.|Oil Recovery=Pengambilan tumpahan minyak.|Heavy Cargo=Muatan berat.|Water=Muatan air di tangki integral.|Dry Bulk Cargo=Muatan curah kering.|Deck Cargo=Muatan hanya di atas geladak.|General Dry Cargo=Muatan kering umum.|Work=Kapal kerja.|Floating Transfer=Unit transfer curah kering di posisi tetap.|Mud=Muatan lumpur.|Hopper=Pengerukan dengan ruang hopper.|Split Hopper=Hopper yang membuka memanjang.|Asphalt=Muatan aspal.|LPG Tank=Membawa tangki LPG.|Dredger=Dilengkapi alat keruk.|Product Oil=Minyak produk curah.|Chemical=Bahan kimia di tangki integral.';

export const SHIP_TYPES: ShipType[] = [
  S('General Dry Cargo Ship', '2-3', 'Muatan unit dan curah kering.', [['BC CH.XII', 'Domestik; memenuhi SOLAS Ch.XII, tanpa ESP.'], ...HC], [HEAVY]),
  S('Multi-Purpose Dry Cargo Ship', '2-5', 'Muatan umum dan curah.', [], [HEAVY, ['Equipped for Carriage of RO-RO Cargo', 'Dilengkapi ramp untuk trailer dan kendaraan.']]),
  S('Bulk Carrier', '2-7', 'Geladak tunggal, alas ganda, tangki topside dan hopper; muatan curah kering.',
    [ESP, ['Double Skin', 'Sisi ganda sesuai lebar minimum menurut tahun bangun.'], ['CSR', 'Common Structural Rules.'], ['BC CH.XII', 'Domestik; memenuhi SOLAS Ch.XII, tanpa ESP.']],
    [HEAVY, GRAB, ['BC-A', 'Curah ≥1,0 t/m³ dengan palka tertentu kosong; termasuk kondisi BC-B.'], ['BC-B', 'Curah ≥1,0 t/m³ semua palka terisi; termasuk BC-C.'], ['BC-C', 'Curah di bawah 1,0 t/m³.'], ['max cargo density', 'Bila densitas maksimum di bawah 3,0 t/m³ (BC-A/B).'], ['no MP', 'Tidak dirancang bongkar muat di banyak pelabuhan.'], ['holds … may be empty', 'Palka yang boleh kosong (BC-A).'], ['Block loading', 'Pemuatan blok selang-seling (BC-A).']]),
  S('Ore Carrier', '2-10', 'Muatan bijih.', [ESP], [GRAB]),
  S('"X" Carrier', '2-11', 'Satu jenis curah: Woodchips, Cement, Fly ash, atau Sugar.'),
  S('Deck Cargo Ship', '2-12', 'Muatan hanya di atas geladak.'),
  S('Container Ship', '2-14', 'Cell guide dan fondasi kontainer tetap.', HC),
  S('RO-RO Ship', '2-16', 'Kendaraan naik-turun lewat ramp.', [], [['Car carrier', 'Utamanya kendaraan (bukan car ferry).'], ['Cargo carrier', 'Kendaraan dan muatan non RO-RO.']]),
  S('Passenger Ship', '2-17', 'Membawa lebih dari 12 penumpang.', [], names('Cargo carrier=Juga muatan umum.|Car carrier=Kendaraan di geladak.|Ferry=Layanan pendek reguler dengan kendaraan.|Recreational=Rekreasi, dikecualikan dari SOLAS oleh administrasi.')),
  S('RO-RO Passenger Ship', '2-19', 'Penumpang dengan ramp kendaraan.', [['Open space', 'Ruang kendaraan terbuka menurut rasio bukaan.'], ['Enclosed space', 'Ruang kendaraan tertutup kedap cuaca.']], [['Ferry', 'Layanan pendek reguler.']]),
  S('Passenger Boat', '2-21', 'Kapal penumpang < 24 m.'),
  S('RO-RO Passenger Boat', '2-23', 'RO-RO penumpang < 24 m.', [['Open space', 'Ruang kendaraan terbuka.'], ['Enclosed space', 'Ruang kendaraan tertutup.']], [['Ferry', 'Layanan pendek reguler.']]),
  S('Oil Tanker', '2-25', 'Minyak mentah curah. Harus diikuti Crude atau Storage Service.', [...OIL_ESP, ['CSR', 'Common Structural Rules.'], ['Double hull', 'Lambung ganda.']], [['Crude', 'Mengangkut minyak mentah.'], STORAGE]),
  S('Product Tanker', '2-27', 'Minyak produk curah.', [...OIL_ESP, ['CSR', 'Common Structural Rules.'], ['Double hull', 'Lambung ganda.']], [STORAGE]),
  S('Oil Storage Service', '2-29', 'Tanker lambung tunggal / habis masa MARPOL sebagai penyimpan di satu lokasi.', FP),
  S('Chemical Tanker', '2-30', 'Bahan kimia cair daftar Pt.1 Vol.X Sec.17.', OIL_ESP, names('Type 1=Bahaya sangat berat.|Type 2=Bahaya cukup berat.|Type 3=Bahaya sedang.|1=Tangki independen.|2=Tangki integral.|G=Tangki gravitasi (≤0,07 MPa).|P=Tangki tekan (>0,07 MPa).|1G=Gravitasi independen.|2G=Gravitasi integral.|1P=Tekan independen.')),
  S('NLS Tanker', '2-32', 'Noxious Liquid Substances kategori Z. Harus diikuti Z(18).', FP, [['Z(18)', 'Bahan kimia polusi kategori Z (Pt.1 Vol.X Sec.18).']]),
  S('Tanker', '2-33', 'Cairan dengan sifat bahaya selain minyak.', FP, names('Special cargo=Zat cair kategori OS.|Asphalt=Aspal.|Edible Oil=Minyak nabati/pangan.')),
  S('Liquefied Gas Carrier', '2-34', 'Gas cair curah (LNG/LPG).', [], names('Type 1G=Pencegahan maksimum.|Type 2G=Pencegahan tinggi.|Type 2PG=≤150 m, tangki tipe C.|Type 3G=Pencegahan sedang.|1A=Tangki independen tipe A.|1B=Tangki independen tipe B.|1C=Tangki independen tipe C.|2I=Tangki integral.|3M=Tangki membran.|3SM=Semi-membran.|LPG=Hanya propana dan butana.|RI=Instalasi reliquefaction.')),
  S('CNG Carrier', '2-36', 'Gas alam terkompresi curah.'),
  S('Tug', '2-37', 'Menunda, mendorong, atau membantu olah gerak.', [], names('Active Escort=Pengawalan aktif dengan tali di buritan.|Escort=Pengawalan, tanpa syarat active escort.|Pusher (Type A)=Sambungan permanen.|Pusher (Type B)=Sambungan lepas-pasang.|Fire Fighter=Disertai notasi FF pada mesin.|FFC=Kemampuan pemadam sebagian.')),
  S('Special Service Ship', '2-39', 'Layanan khusus.', [['SPS', 'Membawa personel khusus.']], names(`Deck Cargo=Muatan di atas geladak.|Research=Riset.|Seismic Survey=Survei seismik.|Fish Carrier=Pengangkut ikan.|Pilot=Pandu.|Mooring=Tambat.|Hospital=Rumah sakit.|Diving Support=Dukungan selam.|Fire Fighter=Disertai notasi FF.|FFC=Kemampuan pemadam sebagian.|Skimmer=Skimmer.|Well Stimulation=Intervensi sumur.|Cable Layer=Gelar kabel.|Pipe Layer=Gelar pipa.|Rescue=Penyelamatan.|Lifeboat=Evakuasi darurat.|Offshore Crane=${CRANE_LA}|Power Service=Pembangkit listrik.|Aquaculture=Budidaya perairan.`)),
  S('Work Ship', '2-42', 'Pekerjaan tertentu.', [], names(`Cable Layer=Gelar kabel.|Crane=${CRANE_LA}|Salvage=Salvage.|Warehouse=Gudang.`)),
  S('Dredger Ship', '2-43', 'Pengerukan dasar sungai, pelabuhan, alur.', [], names('Bucket=Tipe bucket.|Suction=Tipe hisap.|Grab=Tipe grab.|Hopper=Dengan hopper.')),
  S('Offshore Service Vessel', '2-44', 'Pendukung instalasi offshore.', [['SPS', 'Membawa personel khusus.']], names('SUPPLY=Suplai.|AH=Anchor handling.|TOW=Tunda.|Standby=Siaga dan penyelamatan.|OR=Oil recovery.|CR=Chemical recovery.|HNLS=Membawa zat cair berbahaya.|Fire Fighter=Disertai notasi FF.|FFC=Kemampuan pemadam sebagian.')),
  S('Crew Boat', '2-46', 'Mengangkut personel offshore. Lebih dari 12 penumpang diperlakukan sebagai kapal penumpang.', [['1', 'Personel offshore sampai 12 orang.'], ['2', 'Personel offshore lebih dari 12 orang.']]),
  S('Pontoon', '2-48', 'Unit terapung tanpa penggerak, muatan geladak / alat kerja.', [], names('Container=Muatan kontainer.|Dry Bulk Cargo=Curah kering.|General Dry Cargo=Muatan kering umum.')),
  S('Barge', '2-49', 'Tongkang, umumnya tanpa penggerak. Boleh lebih dari satu special notation.', [...FP, ['Hatch coverless, max Hs …m', 'Domestik, tanpa tutup palka.']], names(`Linked Pusher Barge (Type A)=Sambungan permanen.|Linked Pusher Barge (Type B)=Sambungan lepas-pasang.|Crane=Derek tetap. ${CRANE_LA}|Pipe Layer=Gelar pipa.|Cable Layer=Gelar kabel.|Well Stimulation=Intervensi sumur.|Offshore Crane=${CRANE_LA}|Power Service=Pembangkit listrik.|Aquaculture=Budidaya perairan.|Oil Storage Service=Wajib disertai "in (lokasi)".|${BARGE_COMMON}`)),
  S('Self Propelled Barge', '2-54', 'Tongkang berpenggerak: daerah terbatas, ≤9 knot, ≤120 m.', [['Hatch coverless, max Hs …m', 'Domestik, tanpa tutup palka.'], ...FP], names(`Crane=Derek tetap.|${BARGE_COMMON}`)),
  S('Fishing Vessel', '2-58', 'Penangkapan ikan dan hasil laut.', [], names('Side Trawler=Pukat dari sisi.|Stern Trawler=Pukat dari buritan.|Tuna Seiner=Pukat cincin tuna.')),
  S('Livestock Carrier', '2-59', 'Pengangkut ternak.'),
  S('Landing Craft', '2-60', 'Muatan geladak dengan ramp door.'),
  S('HSC', '2-61', 'High Speed Craft.', [['max Hs …m', 'Tinggi gelombang signifikan yang diizinkan pada kecepatan aktual.']], names('Passenger A=Sampai 450 penumpang.|Passenger B=Lebih dari 450 penumpang.|Cargo=Kapal barang.')),
  S('Yacht', '2-63', 'Pesiar / rekreasi.', [], names('Sailing=Layar.|Motor=Mesin.|Special=Bentuk atau perlengkapan tidak lazim.')),
  S('Floating Dock', '2-64', 'Dok apung.', [['max LC …t', 'Kapasitas angkat maksimum.']]),
  S('Self-Elevating Drilling Unit', '2-65', 'Unit jack-up untuk pengeboran.'),
  S('Column Stabilized Drilling Unit', '2-66', 'Unit kolom untuk pengeboran.'),
  S('Drilling Vessel', '2-67', 'Unit bor berbentuk kapal, berpenggerak.'),
  S('Drilling Barge', '2-68', 'Unit bor tipe tongkang, tanpa penggerak.'),
  S('Self-Elevating Unit', '2-69', 'Jack-up non-pengeboran. Special notation wajib.', [], names(`Accommodation=Akomodasi.|Offshore Crane=${CRANE_LA}|Power Service=Pembangkit listrik.|Aquaculture=Budidaya perairan.`)),
  S('Column Stabilized Unit', '2-71', 'Unit kolom non-pengeboran. Special notation wajib.', [], names(`Accommodation=Akomodasi.|Offshore Crane=${CRANE_LA}|Cable Layer=Gelar kabel.|Pipe Layer=Gelar pipa.|Power Service=Pembangkit listrik.|Aquaculture=Budidaya perairan.|Oil Storage Service=Penyimpan minyak.`)),
  S('FOI', '2-73', 'Floating Offshore Installation. POSMOSYS wajib.', FPI_Q, [['Power Service', 'Pembangkit listrik.']]),
  S('FPSO', '2-75', 'Produksi, simpan, dan offloading terapung. POSMOSYS wajib.', FPI_Q),
  S('FPO', '2-77', 'Produksi dan offloading terapung. POSMOSYS wajib.', FPI_Q),
  S('FSO', '2-79', 'Simpan dan offloading terapung. POSMOSYS wajib.', FPI_Q),
  S('FOLGT', '2-81', 'Terminal gas cair terapung. POSMOSYS wajib.', [['F(LNG)', 'LNG.'], ['F(LPG)', 'LPG.'], ['F(LNG,LPG)', 'LNG dan LPG.']], names('PLSO=Proses, likuifaksi, simpan, offloading.|ORS=Offloading, regasifikasi, simpan.|SO=Simpan dan offloading.|T=Seperti PLSO, fasilitas proses di luar lingkup kelas.|RO=Regasifikasi dan offloading.')),
  S('Single Point Mooring', '2-83', 'Sistem tambat yang membuat kapal dapat berputar mengikuti cuaca.', [['Excl. PLEM', 'PLEM di luar lingkup klasifikasi.']]),
  S('Floating Aquaculture Installation', '2-84', 'Instalasi budidaya terapung. POSMOSYS wajib.', [['Spar-Type', 'Tipe spar.'], ['Column-Stabilized Type', 'Tipe kolom.'], ['Ship Type', 'Bentuk kapal / tongkang.']], MANNED),
  S('Fixed Offshore Structure', '2-86', 'Struktur offshore di atas fondasi.', names('Jacket=Tiang pancang ramping.|GBS=Gravity base.|Compliant Tower=Menara lentur.|Self-Elevating=Unit jack-up sebagai struktur tetap.'), names('Process=Fasilitas proses.|Production=Fasilitas produksi.')),
  S('Fixed Aquaculture Installation', '2-88', 'Budidaya pada struktur tetap.', [['Pile Foundation', 'Fondasi tiang.'], ['Gravity Foundation', 'Fondasi gravitasi.']], MANNED),
  S('Aircraft Carrier', '2-89', 'Kapal induk > 10.000 ton.'),
  S('Cruiser', '2-90', 'Kapal perang > 5.000 ton.'),
  S('Amphibious Warfare Ship', '2-91', 'Amfibi > 5.000 ton.', [], names('LHD=Amphibious assault.|LSD=Dock landing.|LST=Tank landing.|LCI=Infantry landing.')),
  S('Destroyer', '2-92', 'Kapal perusak.', WAVE),
  S('Frigate', '2-93', 'Fregat.', WAVE),
  S('Corvette', '2-94', 'Korvet < 1.500 ton.', WAVE),
  S('Mine Warfare Vessel', '2-95', 'Kapal peperangan ranjau.', WAVE),
  S('Naval Support Ship', '2-96', 'Pendukung kapal perang.', FP, names('Hospital=Rumah sakit terapung.|Replenishment Tanker=Suplai bahan bakar dan perbekalan di laut.')),
  S('Patrol', '2-97', 'Kapal patroli angkatan laut L > 24 m.', WAVE),
  S('Patrol Boat', '2-98', 'Kapal patroli kecil 6–24 m.', WAVE),
  S('WIG', '2-99', 'Wing in Ground craft.', [['A', 'Hanya beroperasi dalam ground-effect.'], ['WH HS0/HS1', 'Batas tinggi gelombang.']], names('Passenger=Maks. 50 penumpang.|Cargo=Barang.')),
  S('Shiplift and Transfer System', '2-101', 'Sistem angkat dan pindah kapal.'),
  S('Shiplift', '2-102', 'Lift kapal.'),
];
