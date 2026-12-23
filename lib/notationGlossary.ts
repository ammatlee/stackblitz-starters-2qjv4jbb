// Rangkuman dari BKI Vol.I Sec.2 EDISI LAMA (salinan publik, tahun edisi tidak tertera).
// Cocokkan dengan Guidance for Class Notations (Pt.0 Vol.B) terbaru sebelum dipakai untuk keputusan.
export type Term = [code: string, meaning: string];
export const GLOSSARY: { group: string; terms: Term[] }[] = [
  { group: 'Karakter kelas: lambung', terms: [
    ['A100', 'Lambung memenuhi penuh Rules konstruksi BKI atau yang setara.'],
    ['A90', 'Lambung tidak memenuhi penuh; kelas dapat dipertahankan dengan periode atau interval survei lebih pendek (masa kelas maks. 4 tahun).'],
  ] },
  { group: 'Karakter kelas: mesin', terms: [
    ['SM', 'Mesin dan instalasi listrik memenuhi Rules. Tanda lain (simbol berbeda di sertifikat) dipakai bila tidak memenuhi penuh tetapi masih aman dan laik laut.'],
    ['A-SM', 'Sama seperti SM, untuk kapal tanpa penggerak sendiri dan unit terapung.'],
  ] },
  { group: 'Daerah pelayaran (tanpa notasi = tak terbatas)', terms: [
    ['P', 'Samudera terbatas: umumnya maks. 200 mil dari pelabuhan perlindungan dan pantai, perairan Asia Tenggara, atau laut tertutup sejenis.'],
    ['L', 'Pantai: umumnya maks. 50 mil, atau laut tertutup seperti perairan Kepulauan Riau.'],
    ['T', 'Perairan tenang: teluk, pelabuhan, dan sejenisnya.'],
    ['D', 'Perairan pedalaman saja.'],
    ['OC1 – OC4', 'Batas tinggi gelombang signifikan: OC1 < 0,5 m; OC2 < 2,5 m; OC3 < 4,0 m; OC4 > 4,0 m.'],
  ] },
  { group: 'Tipe kapal dan muatan', terms: [
    ['BC-A', 'Bulk carrier, muatan curah sampai 3,0 t/m³ dengan palka tertentu kosong pada sarat maksimum; mencakup BC-B.'],
    ['BC-B', 'Muatan curah sampai 3,0 t/m³ dengan semua palka terisi; mencakup BC-C.'],
    ['BC-C', 'Muatan curah di bawah 1,0 t/m³.'],
    ['RCP x/y', 'Posisi kontainer berpendingin: x jumlah posisi (FEU), y persentase kontainer muatan buah atau chilled.'],
    ['G', 'Inner bottom diperkuat untuk bongkar muat dengan grab.'],
    ['COLL', 'Sisi lambung diperkuat terhadap tubrukan; angka menunjukkan tingkatnya.'],
    ['SPM 1–3 / STL', 'Tanker shuttle dengan sistem tambat satu titik / submerged turret loading.'],
  ] },
  { group: 'Survei dan konstruksi', terms: [
    ['ESP', 'Program survei diperketat untuk area muatan dan pipa terkait.'],
    ['IW', 'Lambung disiapkan untuk in-water survey.'],
    ['ES, ES1 – ES4', 'Penguatan untuk navigasi es; angka 4 tertinggi.'],
    ['HTS / AL / FRP / K', 'Material lambung: baja kekuatan tinggi / aluminium / fibreglass / kayu.'],
    ['EXP', 'Desain baru yang pengalamannya belum cukup; interval survei ditentukan BKI.'],
  ] },
  { group: 'Mesin dan sistem', terms: [
    ['OT', 'Kamar mesin tanpa penjagaan minimal 24 jam.'],
    ['OT-nh', 'Kamar mesin tanpa penjagaan selama n jam (kurang dari 24).'],
    ['OT-S', 'Ruang kendali mesin selalu dijaga, dengan kendali jarak jauh propulsi dari anjungan atau olah gerak dari ruang kendali.'],
    ['INERT', 'Dilengkapi sistem gas inert.'],
    ['FF1 / FF2 / FF3', 'Kapal pemadam: api tahap awal dan penyelamatan / kebakaran besar berkelanjutan / seperti FF2 dengan kapasitas lebih besar.'],
    ['DP 1 / 2 / 3', 'Dynamic positioning: tanpa redundansi / redundan / redundan di kompartemen terpisah.'],
    ['RP1 / RP2 / RP3 x%', 'Propulsi redundan: mesin penggerak ganda / propulsi dan kemudi ganda / ganda di kompartemen terpisah; x% daya tersedia.'],
    ['NAV-O / NAV-OC', 'Desain anjungan untuk samudera / samudera dan perairan pantai.'],
  ] },
];
