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
const DEPTH = 'angka ini = kedalaman air maksimum untuk berlabuh sementara (*temporary mooring*)';

export const CHARACTER: CharGroup[] = [
  { cat: 'konstruksi', key: 'konstruksi', label: 'Konstruksi', options: [
    C('✠', '1-3', 'Dibangun di bawah pengawasan (*supervision*) BKI sesuai Rules: lambung, mesin, listrik, dan jangkar.', '✠|\\+'),
    C('✠_', '1-3', 'Dibangun sesuai Rules dan di bawah pengawasan badan klasifikasi anggota IACS lain.', '✠_|\\+_'),
    C('⊗', '1-3', 'Diterima ke dalam kelas lewat prosedur lain yang dapat diterima, di luar dua cara di atas.', '⊗'),
    C('□', '1-3', 'Kotak yang mengelilingi simbol konstruksi: bukti sekat dan stabilitas bocor (*subdivision and damage stability*) sudah disampaikan.', '□|⊠'),
  ] },
  { cat: 'kelas', key: 'lambung', label: 'Kelas lambung', options: [
    C('A100', '1-3', 'Lambung (*hull*) memenuhi sepenuhnya Rules BKI atau standar yang setara.', 'A ?100'),
    C('A90', '1-4', 'Lambung belum memenuhi sepenuhnya; kelas tetap dapat dipertahankan dengan periode kelas dan/atau interval survei (*survey interval*) yang diperpendek.', 'A ?90'),
    C('N100', '1-4', 'Kapal perang (*naval ship*) yang memenuhi sepenuhnya. Angka dalam kurung = periode kelas nominal (*nominal class period*), umumnya 5 tahun.', 'N ?100(\\(\\d+\\))?', true),
  ] },
  { cat: 'jangkar', key: 'jangkar', label: 'Jangkar', none: { label: 'Tanpa simbol', text: 'Tanpa perlengkapan jangkar (*anchoring equipment*), misalnya tongkang tak berawak atas permintaan pemilik.', page: '1-5' }, options: [
    C('(I)', '1-5', 'Jangkar, rantai, dan mesin jangkar (*windlass*) memenuhi sepenuhnya Rules (kapal laut).', '①|Ⓘ|\\(I\\)'),
    C('(II)', '1-5', 'Perlengkapan jangkar tongkang tak berawak (*unmanned barge*) memenuhi Pt.1 Vol.II Sec.31.', '⑪|\\(II\\)'),
    C('(IL)', '1-5', 'Kapal ikan (*fishing vessel*), sesuai Pt.1 Vol.XII Sec.18 A.3.', '\\(I ?L\\)', true),
    C('(IF)', '1-5', 'Kapal ikan (*fishing vessel*), sesuai Pt.1 Vol.XII Sec.18 A.3.', '\\(I ?F\\)', true),
    C('(ISP)', '1-5', 'Kapal cepat (*high speed craft*), sesuai Pt.3 Vol.III Tabel 13.1.', '\\(I ?SP\\)', true),
    ...[18, 28, 38].map((n) => C(`(IDN-${n})`, '1-5', `Kapal domestik (Bag.8 Vol.I Bab 2.D.3); ${DEPTH} ${n}.`, `\\(I ?DN ?- ?${n}\\)`, true)),
    ...[18, 28, 38].map((n) => C(`(IIDN-${n})`, '1-5', `Tongkang tak berawak domestik (Bag.8 Vol.I Bab 2.D.4); ${DEPTH} ${n}.`, `\\(II ?DN ?- ?${n}\\)`, true)),
    C('(ISD)', '1-5', 'Kapal sungai dan danau (*rivers and lakes*), Bag.8 Vol.A Bab 4.H.', '\\(I ?SD\\)', true),
  ] },
  { cat: 'daerah', key: 'daerah', label: 'Daerah pelayaran', none: { label: 'Tanpa simbol', text: 'Pelayaran samudera tak terbatas (*unrestricted ocean service*).', page: '1-6' }, options: [
    C('P', '1-6', 'Pelayaran samudera terbatas (*restricted ocean service*): umumnya maks. 200 mil dari pelabuhan perlindungan (*port of refuge*) dan pantai, di perairan Asia Tenggara atau laut tertutup.', 'P'),
    C('L', '1-6', 'Pelayaran pantai (*coasting service*): umumnya maks. 50 mil, atau laut tertutup seperti Kepulauan Riau. L(20) = dibatasi 20 mil.', 'L ?(\\(\\d+\\))?'),
    C('T', '1-7', 'Perairan tenang (*sheltered water*): teluk, pelabuhan, dan sejenisnya.', 'T'),
    C('P(ID)', '1-6', 'Sama seperti P, khusus pelayaran domestik Indonesia.', 'P ?\\(ID\\)'),
    C('L(ID)', '1-6', 'Pelayaran pantai domestik, maks. 50 mil. L20(ID) = dibatasi 20 mil.', 'L ?\\d* ?\\(ID\\)'),
    C('T(ID)', '1-7', 'Perairan tenang domestik Indonesia.', 'T ?\\(ID\\)'),
    C('D(0)', '1-7', 'Perairan pedalaman (*inland waterway*) berair tenang.', 'D ?\\(0\\)', true),
    C('D(0,6)', '1-7', 'Perairan pedalaman, tinggi gelombang signifikan (*significant wave height*) maks. 0,6 m.', 'D ?\\(0[,.]6\\)', true),
    C('D(1,2)', '1-7', 'Perairan pedalaman semi-maritim atau danau, gelombang maks. 1,2 m.', 'D ?\\(1[,.]2\\)', true),
    C('D(2)', '1-7', 'Perairan pedalaman semi-maritim atau danau, gelombang maks. 2 m.', 'D ?\\(2\\)', true),
    C('SD', '1-7', 'Sungai, danau, rawa, dan kanal, dengan pembatasan dari pemerintah daerah.', 'SD', true),
    C('I', '1-7', 'Pelayaran tak terbatas jauh dari pantai; kapal harus mandiri (kapal kecil dan *yacht*).', 'I', true),
    C('I(ID)', '1-7', 'Seperti I, di laut Indonesia.', 'I ?\\(ID\\)', true),
    C('II', '1-8', 'Maks. 200 mil dari daratan (*nearest land*).', 'II', true),
    C('II(ID)', '1-8', 'Seperti II, di laut Indonesia.', 'II ?\\(ID\\)', true),
    C('III', '1-8', 'Maks. 20 mil dari daratan.', 'III', true),
    C('III(ID)', '1-8', 'Seperti III, di laut Indonesia.', 'III ?\\(ID\\)', true),
    C('IV', '1-8', 'Trip harian terlindung, maks. 3 mil dari daratan.', 'IV', true),
    C('IV(ID)', '1-8', 'Seperti IV, di laut Indonesia.', 'IV ?\\(ID\\)', true),
    C('V', '1-8', 'Perairan pedalaman, danau, dan perjalanan harian (*day trip*) maks. 0,75 mil dari pantai.', 'V', true),
  ] },
  { cat: 'kelas', key: 'mesin', label: 'Mesin', options: [
    C('SM', '1-4', 'Mesin dan instalasi listrik (*machinery and electrical installation*) memenuhi sepenuhnya Rules.', 'SM'),
    C('A-SM', '1-4', 'Sama seperti SM, untuk kapal tanpa penggerak sendiri (*non-self-propelled*) dan unit terapung.', 'A[-·•.]SM'),
    C('SM_', '1-4', 'Mesin belum memenuhi sepenuhnya, tetapi keselamatan fungsi dan kelaikan operasinya tetap terjamin.', 'SM_|_SM'),
    C('A-SM_', '1-4', 'Sama seperti SM bergaris atas, untuk kapal tanpa penggerak sendiri.', 'A[-·•.]SM_|_A[-·•.]SM'),
  ] },
];

function characterEntries(): Entry[] {
  return [
    ...CHARACTER.flatMap((g) => g.options.map((o) => E(g.cat, o.v, o.page, o.text, o.re))),
    E('kelas', 'Sea-NH / NM / NE / NQ', '1-5', 'Kapal perang yang memakai Rules non-militer (*non-naval*) untuk lambung, mesin, listrik, atau perlengkapan.', 'Sea-N[HMEQ]'),
    E('daerah', '(tanpa simbol)', '1-6', 'Pelayaran tak terbatas (*unrestricted service*).'),
  ];
}

export const ENTRIES: Entry[] = [
  // ---- Sec.1: karakter kelas (sumber: CHARACTER di bawah) ----
  ...characterEntries(),

  // ---- Sec.3.A: lambung ----
  E('lambung', 'HTS', '3-1', 'Seluruh lambung dari baja kekuatan tinggi (*higher tensile steel*).', 'HTS'),
  E('lambung', 'AL', '3-1', 'Seluruh lambung dari aluminium.', 'AL'),
  E('lambung', 'FRP', '3-1', 'Seluruh lambung dari plastik berpenguat serat (*fibre reinforced plastic*).', 'FRP'),
  E('lambung', 'WOOD', '3-1', 'Seluruh lambung dari kayu.', 'WOOD'),
  E('lambung', 'RSD(F25 / F30 / ACM / gFE)', '3-2', 'Desain struktur dengan analisis khusus (*rational structural design*): kelelahan (*fatigue*) F25/F30, tambahan margin korosi, atau analisis FE global. Tanpa keterangan = analisis ruang muat.', 'RSD( ?\\([^)]*\\))?'),
  E('lambung', 'COLL(1–6)', '3-2', 'Sisi lambung diperkuat terhadap tubrukan (*collision*).', 'COLL ?(\\(?[1-6]\\)?)?'),
  E('lambung', 'G', '3-2', 'Alas dalam (*inner bottom*), ambang palka (*coaming*), atau sekat memanjang diperkuat untuk bongkar muat dengan *grab*.', 'G'),
  E('lambung', 'CTC', '3-2', 'Tangki muat *oil tanker* memenuhi ketentuan perlindungan korosi (*corrosion protection*).', 'CTC'),
  E('lambung', 'CPS', '3-3', 'Lapisan pelindung memenuhi standar kinerja cat (*Coating Performance Standard*).', 'CPS'),
  E('lambung', 'DL / SL / WHL / AXL / Md =…', '3-3', 'Batas maksimum: beban geladak (*deck load*, t/m²), tumpukan, roda, gandar (ton), atau massa jenis muatan (t/m³).', '(DL|SL|WHL|AXL|Md) ?=.*|Max\\.? Deck Load(ing)?\\b.*'),
  E('lambung', 'STL', '3-3', '*Shuttle tanker* dengan sistem muat *submerged turret loading*.', 'STL'),
  E('lambung', 'LCS', '3-3', 'Komputer pemuatan (*loading computer*) untuk memeriksa stabilitas dan kekuatan memanjang.', 'LCS'),
  E('lambung', 'ECC', '3-4', 'Dilengkapi untuk membawa kontainer secara sesekali atau sebagai sebagian muatan.', 'ECC'),
  E('lambung', 'SLC', '3-4', 'Kapal kontainer laut dengan program perhitungan pengikatan muatan (*lashing*) yang disetujui.', 'SLC'),
  E('lambung', 'ECIC', '3-4', 'Dilengkapi untuk membawa tangki peti kemas (*ISO tank container*).', 'ECIC'),
  E('lambung', 'HBT / HBT(+)', '3-4', 'Kenyamanan awak (*habitability*): getaran, kebisingan, dan iklim ruangan. Tanda + = kriteria lebih ketat.', 'HBT( ?\\(?\\+\\)?)?'),
  E('lain', 'EP / EP+', '3-5', 'Perlindungan lingkungan (*environmental protection*) sesuai MARPOL dan SOLAS; EP+ ditambah BWM, IHM, dan EEDI.', 'EP\\+?'),
  E('lain', 'EP-OS / EP-OS+', '3-6', 'Perlindungan lingkungan untuk unit lepas pantai (*offshore unit*) dan *liftboat*.', 'EP-OS\\+?'),
  E('lain', 'IHM', '3-6', 'Daftar bahan berbahaya (*Inventory of Hazardous Materials*) sudah diverifikasi.', 'IHM'),
  E('lambung', 'ES(1–4)', '3-7', 'Penguatan untuk perairan es (*ice strengthening*), setara IC (1), IB (2), IA (3), IA Super (4).', 'ES ?\\(?[1-4]\\)?'),
  E('lambung', 'PC(1–7)', '3-8', 'Kelas kutub (*Polar Class*); angka 1 tertinggi, sepanjang tahun di semua perairan kutub.', 'PC ?\\(?[1-7]\\)?'),
  E('lambung', 'Icebreaker', '3-8', 'Kapal pemecah es, untuk pengawalan atau pengelolaan es (*escort and ice management*).', 'Icebreaker'),
  E('lambung', 'IW', '3-9', 'Lambung disiapkan untuk survei dalam air (*in-water survey*) sebagai pengganti pengedokan (*dry docking*).', 'IW'),
  E('lambung', 'ERS', '3-9', 'Layanan tanggap darurat (*Emergency Response Service*): data lambung tersimpan di basis data.', 'ERS'),
  E('lambung', 'HIMP', '3-9', 'Terdaftar dalam program inspeksi dan perawatan lambung (*Hull Inspection and Maintenance Program*).', 'HIMP'),
  E('lambung', 'SPM / SPM(1–3)', '3-10', 'Tambat satu titik (*single point mooring*): 1 = dasar dengan manifold, 2 = lanjutan dengan kendali haluan (*bow control*), 3 = lanjutan dengan DP.', 'SPM ?(\\(?[1-3]\\)?)?'),
  E('lambung', 'Only in Berthing Operations', '3-10', 'Hanya untuk operasi sandar: satu jangkar cukup bila jangkar cadangan (*spare anchor*) tersedia di darat.', 'Only in Berthing Operations'),
  E('lambung', 'LA-A1…C3 (SWL…t)', '3-10', 'Pesawat angkat (*lifting appliance*) berkelas. A = bukan untuk bongkar muat; B = bongkar muat dengan *spreader* atau kait; C = dengan *grab*. 1 = di kapal, 2 = lepas pantai, 3 = derek apung (*floating crane*).', 'LA-[ABC][123]( ?\\([^)]*\\))?'),
  E('lambung', 'HELIW', '3-11', '*Crew boat* dengan operasi pengangkatan orang oleh helikopter (*winching*).', 'HELIW'),
  E('lambung', 'HELIL', '3-11', 'Geladak helikopter (*helideck*) untuk mendarat, tanpa penyimpanan atau pengisian bahan bakar.', 'HELIL'),
  E('lambung', 'HELILSRF', '3-11', 'Geladak helikopter dengan fasilitas penyimpanan dan/atau pengisian bahan bakar (*refuelling*).', 'HELILSRF'),
  E('lambung', 'TOW', '3-12', 'Dilengkapi peralatan tunda (*towing equipment*).', 'TOW'),
  E('lambung', 'CFG', '3-12', 'Kapal ikan yang dilengkapi alat tangkap (*fishing gear*) beserta alat angkatnya.', 'CFG'),
  E('lambung', 'With freeboard … m', '3-12', 'Dirancang untuk sarat (*draught*) lebih kecil daripada yang diizinkan *Load Line*.', 'With freeboard.*'),
  E('lambung', 'HSDE', '3-13', 'Desain dievaluasi untuk kecepatan tinggi (*high speed design evaluation*); dapat disertai batas Hs dan rute.', 'HSDE( ?\\([^)]*\\))?'),
  E('lambung', 'DYLA', '3-14', 'Lambung instalasi terapung dievaluasi dengan beban dinamis (*dynamic loading*).', 'DYLA( ?\\([^)]*\\))?'),
  E('lambung', 'HL / FL / RFL / SFA (tahun)', '3-14', 'Umur desain lambung (HL), umur kelelahan (*fatigue life*, FL), sisa umur kelelahan (RFL), analisis kelelahan spektral (SFA).', '(HL|FL|RFL|SFA) ?\\([^)]*\\)'),
  E('lambung', 'ACM (komponen+tebal)', '3-16', 'Tambahan margin korosi (*additional corrosion margin*) pada komponen lambung instalasi, misalnya ACM(DK+0,5).', 'ACM ?\\([^)]*\\)'),
  E('lambung', 'OHCM', '3-17', 'Pemantauan konstruksi lambung lepas pantai (*Offshore Hull Construction Monitoring*).', 'OHCM'),
  E('lambung', 'Disconnectable(-R)', '3-17', 'Instalasi terapung yang dapat melepas tambatan (*disconnectable*) dan berlayar menghindari cuaca buruk.', 'Disconnectable(-R)?( ?\\([^)]*\\))?'),
  E('lambung', 'POSMOSYS(…)', '3-18', 'Sistem tambat penahan posisi (*position mooring system*): EW, SPM, MU, MU-PL, Jetty, TPM, TAM, dan variannya.', 'POSMOSYS( ?\\([^)]*\\))?'),
  E('lambung', 'FLM / RFLM (tahun)', '3-19', 'Umur kelelahan (*fatigue life*) struktur dan sistem tambat yang berbeda.', 'R?FLM ?\\([^)]*\\)'),
  E('lambung', 'LE (tahun)', '3-20', 'Perpanjangan umur (*life extension*) instalasi produksi terapung; perpanjangan pertama maks. 5 tahun.', 'LE ?\\([^)]*\\)'),
  E('lambung', 'CI, lokasi', '3-20', 'Kapal yang diubah fungsi (*conversion*) menjadi instalasi produksi terapung (FPI) untuk lokasi tertentu.', 'CI'),
  E('lambung', 'CAT / TRI / SWATH', '3-21', 'Bentuk lambung katamaran, trimaran, atau lambung ganda berbidang air kecil (*small waterplane area twin hull*).', 'CAT|TRI|SWATH'),
  E('lambung', 'RSM / SFP / LA / LA(CRANE) / RAS / TOW-Nav', '3-22', 'Kapal perang: kekuatan sisa (*residual strength*), perlindungan api, alat angkat, pembekalan di laut (*replenishment at sea*), dan tunda.', 'RSM|SFP|LA ?(\\(CRANE\\))?|RAS|TOW-Nav'),
  E('lambung', 'SHOCK / NOISE / VIBR / VA / OPSIM / ERG / AC1 / ACS', '3-23', 'Kapal perang: beban kejut, kebisingan, getaran, analisis, dan kondisi lingkungan.', 'SHOCK|NOISE|VIBR|VA|OPSIM|ERG|AC1|ACS'),
  E('lain', 'MDL x …', '3-24', '*Shiplift*: beban terdistribusi maksimum (*maximum distributed load*) x panjang efektif landasan.', 'MDL.*'),
  E('lain', 'in (lokasi)', '3-25', 'Daerah operasi (*operating area*): sungai atau danau tertentu, atau satu lokasi tetap (*Oil Storage Service*).', '[Ii]n [^(].*'),

  // ---- Sec.3.B: mesin ----
  E('mesin', 'OT', '3-26', 'Kamar mesin tanpa penjagaan (*unattended machinery space*) selama minimal 24 jam.', 'OT'),
  E('mesin', 'OT-nh', '3-26', 'Kamar mesin tanpa penjagaan selama n jam (kurang dari 24 jam).', 'OT[- ]?\\(?\\d+ ?h?\\)?|OT-nh'),
  E('mesin', 'OT-S', '3-26', 'Ruang kendali mesin (*engine control room*) selalu dijaga, dengan kendali propulsi jarak jauh.', 'OT[- ]?\\(?S\\)?'),
  E('mesin', 'OT-F', '3-26', 'Kapal ikan: propulsi dapat dikendalikan jarak jauh (*remote control*) dari anjungan.', 'OT[- ]?\\(?F\\)?'),
  E('mesin', 'LFF(DF-LNG / SF-LNG / DF-CNG / SF-CNG)', '3-26', 'Bahan bakar bertitik nyala rendah (*low flashpoint fuel*): dua bahan bakar (*dual fuel*, DF) atau gas saja (*single fuel*, SF). Contoh di Sec.1 B menuliskannya GF(DF).', 'LFF( ?\\([^)]*\\))?|GF ?\\([^)]*\\)'),
  E('mesin', 'RP(1x%)', '3-27', 'Redundansi propulsi (*redundant propulsion*): minimal dua mesin penggerak yang independen. x% = daya yang tersisa.', 'RP ?\\(? ?1.*'),
  E('mesin', 'RP(2x%)', '3-27', 'Minimal dua sistem propulsi dan dua sistem kemudi (*steering system*) yang independen.', 'RP ?\\(? ?2.*'),
  E('mesin', 'RP(3x%)', '3-27', 'Sama seperti RP(2x%), ditempatkan di kompartemen terpisah.', 'RP ?\\(? ?3.*'),
  E('mesin', 'RC', '3-27', '*Crew boat* atau kapal ikan L ≤ 48 m dengan kendali jarak jauh (*remote control*) propulsi dari anjungan.', 'RC'),
  E('mesin', 'DC', '3-28', 'Sistem distribusi daya arus searah (*DC distribution*).', 'DC'),
  E('mesin', 'Power Plant', '3-28', 'Unit pembangkit listrik (*power plant*) pada unit lepas pantai bergerak (*mobile offshore unit*).', 'Power Plant'),
  E('mesin', 'SP(LV / Ready)', '3-28', 'Sambungan listrik darat (*shore power*) tegangan rendah.', 'SP ?\\((LV|Ready)[^)]*\\)'),
  E('mesin', 'SEP(Power / Propulsion)', '3-28', 'Penyimpanan energi listrik (baterai) untuk pasokan daya atau propulsi.', 'SEP( ?\\([^)]*\\))?'),
  E('mesin', 'CM-PS', '3-28', 'Pemantauan kondisi poros baling-baling (*propeller shaft condition monitoring*); interval pencabutan poros dapat diperpanjang.', 'CM-PS'),
  E('mesin', 'E-Prop', '3-29', 'Propulsi utama dengan motor listrik (*electric propulsion*).', 'E-Prop'),
  E('mesin', 'DP(0–3)', '3-29', 'Pengendali posisi otomatis (*dynamic positioning*): 0 = fungsi dasar, 1 = tanpa redundansi, 2 = redundan, 3 = redundan di kompartemen terpisah.', 'DP[- ]?\\(?[0-3]\\)?'),
  E('mesin', 'NAV(O / OC)', '3-29', 'Desain anjungan (*navigation bridge*) untuk pelayaran samudera (O) atau samudera dan pantai (OC).', 'NAV[- ]?\\(?(O|OC)\\)?'),
  E('mesin', 'CRS', '3-30', 'Instalasi pendingin muatan (*cargo refrigeration*) memenuhi Rules.', 'CRS'),
  E('mesin', 'RIC', '3-30', 'Instalasi pendingin muatan memenuhi Rules untuk kapal ikan.', 'RIC'),
  E('mesin', 'CA / CA mob', '3-30', 'Muatan dingin dengan atmosfer terkendali (*controlled atmosphere*); mob = pembangkit gas portabel.', 'CA( mob)?'),
  E('mesin', 'RCP x/y', '3-30', 'Kontainer berpendingin (*reefer container*): x = jumlah posisi (FEU), y = persentase muatan buah atau dingin.', 'RCP.*'),
  E('mesin', 'RI', '3-31', 'Instalasi pendingin untuk mencairkan kembali (*reliquefaction*) uap muatan gas cair.', 'RI'),
  E('mesin', 'CHS', '3-31', 'Pemanas muatan (*cargo heating*) menggunakan uap dari ketel.', 'CHS'),
  E('mesin', 'VEC', '3-31', 'Sistem pengembalian uap muatan (*vapour emission control*, VOC) ke darat.', 'VEC'),
  E('mesin', 'ICEOPS', '3-32', 'Mesin dan sistem yang disiapkan untuk operasi pada suhu sangat rendah.', 'ICEOPS'),
  E('mesin', 'INERT', '3-32', 'Sistem gas lembam (*inert gas system*) untuk tangki dan ruang di area muatan.', 'INERT'),
  E('mesin', 'RCM(PS / FF / CARGO / MACH / CDS)', '3-32', 'Perawatan berbasis keandalan (*Reliability Centered Maintenance*): propulsi, pemadam, muatan, permesinan, dan sistem pengeboran.', 'RCM( ?\\([^)]*\\))?'),
  E('mesin', 'DG / DG (HSC Code 7.17)', '3-32', 'Dilengkapi untuk membawa barang berbahaya (*dangerous goods*).', 'DG( ?\\(HSC Code 7\\.17\\))?'),
  E('mesin', 'DBC', '3-33', 'Dilengkapi untuk membawa muatan curah padat (*solid bulk cargo*).', 'DBC'),
  E('mesin', 'Re-Gas', '3-33', 'Kapal pengangkut LNG (*LNG carrier*) dengan fasilitas regasifikasi.', 'Re-?Gas'),
  E('mesin', 'CS(1–3)', '3-34', 'Keamanan siber (*cyber security*): 1 = dasar, 2 = lanjutan, 3 = adaptif.', 'CS[- ]?\\(?[1-3]\\)?'),
  E('mesin', 'FF(1 / 2 / 3 / 1/2 / 1/3)', '3-34', 'Kapal pemadam kebakaran (*fire fighting*): 1 = kebakaran tahap awal dan penyelamatan, 2 = kebakaran besar, 3 = kapasitas lebih besar lagi.', 'FF ?\\(?(1/2|1/3|[1-3])\\)?'),
  E('mesin', 'FFCEV(DE / DEP / FE)', '3-34', 'Pengangkut kendaraan listrik (*electric vehicle*): deteksi (DE), deteksi dan pencegahan (DEP), atau pemadaman (FE).', 'FFCEV( ?\\([^)]*\\))?'),
  E('mesin', 'FFC', '3-35', 'Memiliki sebagian kemampuan pemadaman, tidak selengkap kapal pemadam (*fire fighting ship*).', 'FFC'),
  E('mesin', 'IMPT / EXPT', '3-35', 'Sistem pemasukan dan penyaluran (*import / export system*) instalasi terapung dibangun sepenuhnya sesuai Rules.', 'IMPT( ?- ?EXPT)?|EXPT'),
  E('mesin', 'FO(HELIW / HELIL / HELILF / DRONE)', '3-36', 'Kapal perang: operasi penerbangan (*flight operations*).', 'FO( ?\\([^)]*\\))?'),
  E('mesin', 'NBC / DEG / DI / EMC / SAM', '3-37', 'Kapal perang: perlindungan nuklir-biologi-kimia (NBC), *degaussing*, instalasi selam, EMC, dan gudang amunisi.', 'NBC|DEG|DI|EMC|SAM'),
  E('lain', 'AS(Global / System, Ax Dy Rz)', '3-38', 'Kapal otonom (*autonomous ship*): A = tingkat otomasi (0–4), D = kendali langsung (0–3), R = kendali jarak jauh (0–3).', 'AS( ?\\(.*\\))?'),
  E('lain', 'BWM(D1 / D2)', '3-38', 'Pengelolaan air balas (*ballast water management*): D1 = pertukaran, D2 = pengolahan.', 'BWM( ?\\(?D[12]\\)?)?'),
  E('lain', 'EXP', '3-39', 'Instalasi mesin dengan prinsip baru atau belum cukup teruji (*experimental*); survei dilakukan lebih intensif.', 'EXP'),
  E('lain', 'PR(lokasi)', '3-39', 'Desain diterima berdasarkan penilaian risiko (*risk assessment*).', 'PR( ?\\([^)]*\\))?'),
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

const ESP: [string, string] = ['ESP', 'Program survei diperketat (*Enhanced Survey Programme*) untuk area muatan dan pipa terkait.'];
const FP: [string, string][] = [['FP ≤60°C', 'Muatan cair dengan titik nyala (*flashpoint*) 60°C atau kurang.'], ['FP >60°C', 'Muatan cair dengan titik nyala di atas 60°C.']];
const OIL_ESP: [string, string][] = [...FP, ['ESP', 'Wajib untuk Oil, Product, dan Chemical Tanker 500 GT ke atas.']];
const HC: [string, string][] = [['Hatch coverless', 'Tanpa tutup palka (*hatch cover*); untuk pelayaran internasional perlu persetujuan BKI.'], ['Hatch coverless, max Hs …m', 'Tanpa tutup palka, pelayaran domestik dengan batas tinggi gelombang.']];
const HEAVY: [string, string] = ['Strengthened for Heavy Cargo', 'Alas ganda (*double bottom*) diperkuat untuk muatan berat; tidak wajib.'];
const GRAB: [string, string] = ['GRAB(X)', 'Palka disiapkan untuk bongkar muat dengan *grab* hingga X ton. Wajib untuk BC-A dan BC-B.'];
const STORAGE: [string, string] = ['Storage Service', 'Tanker sebagai penyimpan minyak (*storage*) di satu lokasi.'];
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
  S('General Dry Cargo Ship', '2-3', 'Mengangkut muatan satuan dan curah kering (*dry cargo*).', [['BC CH.XII', 'Kapal domestik yang memenuhi SOLAS Ch.XII, tanpa ESP.'], ...HC], [HEAVY]),
  S('Multi-Purpose Dry Cargo Ship', '2-5', 'Muatan umum dan curah.', [], [HEAVY, ['Equipped for Carriage of RO-RO Cargo', 'Dilengkapi pintu rampa (*ramp*) untuk trailer dan kendaraan.']]),
  S('Bulk Carrier', '2-7', 'Geladak tunggal, alas ganda, tangki topside dan hopper; muatan curah kering.',
    [ESP, ['Double Skin', 'Sisi ganda (*double side skin*) dengan lebar minimum menurut tahun pembangunan.'], ['CSR', 'Common Structural Rules.'], ['BC CH.XII', 'Kapal domestik yang memenuhi SOLAS Ch.XII, tanpa ESP.']],
    [HEAVY, GRAB, ['BC-A', 'Curah ≥1,0 t/m³ dengan palka tertentu kosong; termasuk kondisi BC-B.'], ['BC-B', 'Curah ≥1,0 t/m³ semua palka terisi; termasuk BC-C.'], ['BC-C', 'Curah di bawah 1,0 t/m³.'], ['max cargo density', 'Bila densitas maksimum di bawah 3,0 t/m³ (BC-A/B).'], ['no MP', 'Tidak dirancang bongkar muat di banyak pelabuhan.'], ['holds … may be empty', 'Palka yang boleh kosong (BC-A).'], ['Block loading', 'Pemuatan blok selang-seling (BC-A).']]),
  S('Ore Carrier', '2-10', 'Muatan bijih.', [ESP], [GRAB]),
  S('"X" Carrier', '2-11', 'Satu jenis curah: Woodchips, Cement, Fly ash, atau Sugar.'),
  S('Deck Cargo Ship', '2-12', 'Muatan hanya di atas geladak.'),
  S('Container Ship', '2-14', 'Cell guide dan fondasi kontainer tetap.', HC),
  S('RO-RO Ship', '2-16', 'Kendaraan keluar-masuk lewat pintu rampa (*ramp*).', [], [['Car carrier', 'Utamanya kendaraan (bukan car ferry).'], ['Cargo carrier', 'Kendaraan dan muatan non RO-RO.']]),
  S('Passenger Ship', '2-17', 'Membawa lebih dari 12 penumpang.', [], names('Cargo carrier=Juga muatan umum.|Car carrier=Kendaraan di geladak.|Ferry=Layanan pendek reguler dengan kendaraan.|Recreational=Rekreasi, dikecualikan dari SOLAS oleh administrasi.')),
  S('RO-RO Passenger Ship', '2-19', 'Penumpang dengan ramp kendaraan.', [['Open space', 'Ruang kendaraan terbuka (*open space*) menurut perbandingan luas bukaan.'], ['Enclosed space', 'Ruang kendaraan tertutup kedap cuaca (*weathertight*).']], [['Ferry', 'Layanan pendek reguler.']]),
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
  S('Tug', '2-37', 'Kapal tunda: menarik, mendorong, atau membantu olah gerak (*manoeuvring*).', [], names('Active Escort=Pengawalan aktif (*active escort*) dengan tali tunda di buritan kapal yang dikawal.|Escort=Pengawalan, tanpa syarat active escort.|Pusher (Type A)=Sambungan permanen (*rigid connection*).|Pusher (Type B)=Sambungan yang dapat dilepas (*flexible connection*).|Fire Fighter=Disertai notasi FF pada notasi mesin.|FFC=Kemampuan pemadam sebagian.')),
  S('Special Service Ship', '2-39', 'Layanan khusus.', [['SPS', 'Membawa personel khusus (*special personnel*).']], names(`Deck Cargo=Muatan di atas geladak.|Research=Riset.|Seismic Survey=Survei seismik.|Fish Carrier=Pengangkut ikan.|Pilot=Pandu.|Mooring=Tambat.|Hospital=Rumah sakit.|Diving Support=Dukungan selam.|Fire Fighter=Disertai notasi FF.|FFC=Kemampuan pemadam sebagian.|Skimmer=Skimmer.|Well Stimulation=Intervensi sumur.|Cable Layer=Gelar kabel.|Pipe Layer=Gelar pipa.|Rescue=Penyelamatan.|Lifeboat=Evakuasi darurat.|Offshore Crane=${CRANE_LA}|Power Service=Pembangkit listrik.|Aquaculture=Budidaya perairan.`)),
  S('Work Ship', '2-42', 'Pekerjaan tertentu.', [], names(`Cable Layer=Gelar kabel.|Crane=${CRANE_LA}|Salvage=Salvage.|Warehouse=Gudang.`)),
  S('Dredger Ship', '2-43', 'Pengerukan dasar sungai, pelabuhan, alur.', [], names('Bucket=Tipe bucket.|Suction=Tipe hisap.|Grab=Tipe grab.|Hopper=Dengan hopper.')),
  S('Offshore Service Vessel', '2-44', 'Pendukung instalasi offshore.', [['SPS', 'Membawa personel khusus (*special personnel*).']], names('SUPPLY=Suplai.|AH=Anchor handling.|TOW=Tunda.|Standby=Siaga dan penyelamatan.|OR=Oil recovery.|CR=Chemical recovery.|HNLS=Membawa zat cair berbahaya.|Fire Fighter=Disertai notasi FF.|FFC=Kemampuan pemadam sebagian.')),
  S('Crew Boat', '2-46', 'Mengangkut personel lepas pantai (*offshore personnel*). Lebih dari 12 penumpang diperlakukan sebagai kapal penumpang.', [['1', 'Personel offshore sampai 12 orang.'], ['2', 'Personel offshore lebih dari 12 orang.']]),
  S('Pontoon', '2-48', 'Ponton: unit terapung tanpa penggerak untuk muatan geladak (*deck cargo*) atau peralatan kerja.', [], names('Container=Muatan kontainer.|Dry Bulk Cargo=Curah kering.|General Dry Cargo=Muatan kering umum.')),
  S('Barge', '2-49', 'Tongkang, umumnya tanpa penggerak. Dapat memiliki lebih dari satu *special notation*.', [...FP, ['Hatch coverless, max Hs …m', 'Domestik, tanpa tutup palka.']], names(`Linked Pusher Barge (Type A)=Sambungan permanen (*rigid connection*).|Linked Pusher Barge (Type B)=Sambungan yang dapat dilepas (*flexible connection*).|Crane=Derek tetap. ${CRANE_LA}|Pipe Layer=Gelar pipa.|Cable Layer=Gelar kabel.|Well Stimulation=Intervensi sumur.|Offshore Crane=${CRANE_LA}|Power Service=Pembangkit listrik.|Aquaculture=Budidaya perairan.|Oil Storage Service=Wajib disertai "in (lokasi)".|${BARGE_COMMON}`)),
  S('Self Propelled Barge', '2-54', 'Tongkang berpenggerak sendiri: daerah pelayaran terbatas, maks. 9 knot, panjang maks. 120 m.', [['Hatch coverless, max Hs …m', 'Domestik, tanpa tutup palka.'], ...FP], names(`Crane=Derek tetap.|${BARGE_COMMON}`)),
  S('Fishing Vessel', '2-58', 'Penangkapan ikan dan hasil laut.', [], names('Side Trawler=Pukat dari sisi.|Stern Trawler=Pukat dari buritan.|Tuna Seiner=Pukat cincin tuna.')),
  S('Livestock Carrier', '2-59', 'Pengangkut ternak.'),
  S('Landing Craft', '2-60', 'Kapal pendarat untuk muatan geladak, dengan pintu rampa (*ramp door*).'),
  S('HSC', '2-61', 'High Speed Craft.', [['max Hs …m', 'Tinggi gelombang signifikan yang diizinkan pada kecepatan aktual.']], names('Passenger A=Sampai 450 penumpang.|Passenger B=Lebih dari 450 penumpang.|Cargo=Kapal barang.')),
  S('Yacht', '2-63', 'Pesiar / rekreasi.', [], names('Sailing=Layar.|Motor=Mesin.|Special=Bentuk atau perlengkapan tidak lazim.')),
  S('Floating Dock', '2-64', 'Dok apung.', [['max LC …t', 'Kapasitas angkat maksimum (*lifting capacity*).']]),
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
  S('Fixed Offshore Structure', '2-86', 'Struktur offshore di atas fondasi.', names('Jacket=Struktur rangka baja yang dipancang (*jacket*).|GBS=Gravity base.|Compliant Tower=Menara lentur.|Self-Elevating=Unit jack-up sebagai struktur tetap.'), names('Process=Fasilitas proses.|Production=Fasilitas produksi.')),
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
  S('Shiplift and Transfer System', '2-101', 'Sistem pengangkat dan pemindah kapal (*shiplift and transfer system*).'),
  S('Shiplift', '2-102', 'Lift kapal.'),
];
