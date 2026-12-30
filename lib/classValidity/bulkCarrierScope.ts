/** Tambahan checklist Bulk Carrier ESP (BKI Rules Pt.1 Vol.I & ITS Part A Sec. 4-I.E single skin, 4-I.F double skin). */
import type { Item } from './surveyRules';

// Tabel 4-I.11 (close-up single skin); urutan = Renewal I, II, III, IV+.
const HOLD_BHD = 'semua transverse bulkhead palka termasuk upper/lower stool; semua hatch cover dan coaming; semua deck dan under-deck di dalam garis hatch';
const CLOSE_UP = [
  '25% shell frame palka depan dan selected frame palka lain; 1 transverse web di 2 tangki ballast representatif tiap tipe; 2 transverse bulkhead palka; semua hatch cover dan coaming',
  `Semua shell frame palka depan dan 25% tiap palka lain (≥ 100.000 DWT: 50%); 1 transverse web di tiap tangki ballast; bulkhead depan dan belakang di 1 ballast tank; ${HOLD_BHD}`,
  `Semua shell frame palka depan dan 1 palka lain, 50% tiap palka sisanya; semua transverse web dan transverse bulkhead di tangki ballast; ${HOLD_BHD}`,
  `Semua shell frame di semua palka; semua transverse web dan transverse bulkhead di tangki ballast; ${HOLD_BHD}`,
];

// Tabel 4-I.14-1 (double skin, bukan ore carrier); Ore carrier: Tabel 4-I.14-2.
const DS_CLOSE_UP = [
  '1 transverse web ring di 2 tangki ballast representatif tiap tipe (termasuk tangki topside dan double side paling depan di salah satu sisi); 2 transverse bulkhead palka terpilih; semua hatch cover dan coaming',
  '1 transverse web di tiap ballast tank; bulkhead depan dan belakang di 1 ballast tank sisi; 25% web frame atau longitudinal di bagian depan, tengah, belakang pada double side tank paling depan; 1 transverse bulkhead tiap palka; semua hatch cover dan coaming; semua deck dan under-deck di dalam garis hatch',
  'Semua transverse web dan bulkhead di tiap ballast tank; 25% web frame atau longitudinal di bagian depan, tengah, belakang pada double side tank paling depan; semua transverse bulkhead palka; semua hatch cover dan coaming; semua deck dan under-deck',
  'Semua transverse web dan bulkhead di tiap ballast tank; semua web frame atau longitudinal di bagian depan, tengah, belakang pada semua double side tank; semua transverse bulkhead palka; semua hatch cover dan coaming; semua deck dan under-deck',
];

// Tabel 4-I.14-2 (double skin ore carrier), ringkas; urutan = Renewal I, II, III+.
const ORE_CLOSE_UP = [
  '1 web frame ring lengkap di 1 ballast wing tank; bagian bawah 1 transverse bulkhead di 1 ballast tank; 2 transverse bulkhead palka terpilih; semua hatch cover dan coaming',
  'Semua web frame ring di 1 ballast wing tank; 1 deck transverse di tiap ballast tank lain; bulkhead depan dan belakang di 1 ballast wing tank; bagian bawah 1 transverse bulkhead di tiap ballast tank lain; 1 transverse bulkhead tiap palka; semua hatch cover dan coaming; semua deck dan under-deck di dalam garis hatch',
  'Semua web frame ring di tiap ballast tank; 1 web frame ring di tiap wing void space (tambahan bila dianggap perlu Surveyor); semua transverse bulkhead di tiap ballast tank dan palka; semua hatch cover dan coaming; semua deck dan under-deck di dalam garis hatch',
];

export function bulkCarrierItems(list: 'AN' | 'IN' | 'RN' | 'DK', age: number | null, rn: number | null, double = false): Item[] {
  const out: Item[] = [];
  const a = age ?? 0;
  const add = (s: string, t: string) => out.push({ s, t, a: double ? 'BULK CARRIER (DOUBLE SKIN)' : 'BULK CARRIER (SINGLE SKIN)', n: double ? 'BKI & ITS Sec. 4-I.F' : 'BKI & ITS Sec. 4-I.E' });
  if (list === 'AN') {
    add('Hatch Cover Operation', 'Uji buka-tutup: semua set di 25% panjang depan dan minimal 1 set lain (semua set tercakup dalam 5 tahun); close-up panel hatch cover.');
    add('Hatch Coaming Close-up', 'Coaming, stiffener dan bracket, terutama bagian atas coaming.');
    if (double) {
      if (a >= 10) add('Cargo Holds Overall', a > 15 ? 'Overall survey semua cargo hold.' : 'Overall survey 2 cargo hold terpilih.');
      if (a >= 10) add('Cargo Hold Piping', 'Semua pipa dan penetrasi di palka, termasuk overboard piping.');
      if (a > 20) add('Double-Side Skin Void Spaces', 'Kapal ≥ 150 m dan > 20 tahun: diperiksa bila diperlukan akibat hasil Intermediate/Renewal.');
    } else if (a >= 10) {
      add('Cargo Holds Overall', 'Overall survey semua cargo hold.');
      add('Shell Frame Close-up', `Min. 25% frame bagian bawah (± 1/3 panjang) di palka depan${a > 15 ? ' dan 1 palka lain' : ''}; bila perlu perbaikan, diperluas.`);
      add('Cargo Hold Piping', 'Semua pipa dan penetrasi di palka, termasuk overboard piping.');
    }
    add('Water Ingress & Pumping', 'SOLAS XII/12 dan XII/13 (bila berlaku): uji acak water level detector, alarm, sarana drain/pompa depan dan kontrolnya.');
    if (!double) add('Foremost Hold (SOLAS XII/9.1)', 'Bulk carrier single side ≥ 150 m yang memenuhi kriteria: persyaratan tambahan Annex B.8.');
    add('Memorandum Survey (ITS)', 'Memorandum dari Intermediate/Renewal sebelumnya wajib tuntas; bila belum, sertifikat tidak dapat di-endorse.');
    add('Form Laporan (ITS)', `F21.3.01–04, ${a > 15 ? 'F21.3.21' : a >= 10 ? 'F21.3.20' : 'F21.3.19'}, F21.4.01 dan F21.4.11.`);
  }
  if (list === 'IN') {
    if (double && a >= 5 && a <= 10) {
      add('Ballast Selection', 'Tangki representatif harus mencakup fore peak dan after peak.');
      add('Cargo Holds', 'Overall survey semua palka; close-up area terpilih bila diperlukan.');
    } else if (!double && a >= 5 && a <= 10) {
      add('Ballast Selection', 'Tangki representatif harus mencakup fore peak dan after peak.');
      add('Cargo Holds & Frame', 'Overall survey semua palka; close-up min. 25% frame di palka depan dan 1 palka lain.');
    }
    if (a > 10) add('Lingkup Setara Renewal', 'Setara Renewal sebelumnya, tanpa internal fuel tank dan pressure test kecuali dianggap perlu; boleh dimulai sejak Annual 2.');
    if (a > 15) add('Docking pada Intermediate', 'Dry dock menjadi bagian Intermediate: bagian bawah palka dan tangki ballast.');
  }
  if (list === 'RN') {
    add('Ruang di Area Cargo & Piping', 'Semua palka, tangki, pipe tunnel dan ruang di area cargo; piping diuji pada working pressure.');
    if (rn !== null && rn >= 1) {
      add(double ? 'Close-up (Tabel 4-I.14-1)' : 'Close-up (Tabel 4-I.11)', `${(double ? DS_CLOSE_UP : CLOSE_UP)[Math.min(rn, 4) - 1]}.${double ? ` Ore carrier (Tabel 4-I.14-2): ${ORE_CLOSE_UP[Math.min(rn, 3) - 1]}.` : ''}`);
      if (rn >= 2) add('UT Struktur Close-up', 'Pengukuran umum dan pola korosi pada struktur yang di-close-up; side frame Annex B.7 bila berlaku (UR S31).' + (rn >= 3 ? ' Corrugated bulkhead palka No.1/2: Annex B.6 bila berlaku.' : ''));
    }
    add('Tank Test (4.7)', 'Semua batas tangki ballast, deep tank dan palka ballast (tangki: head sampai puncak air pipe; palka: dekat puncak hatch); FO tank representatif.');
    add('Provisional Certificate (ITS)', 'Terbitkan Provisional Class Certificate setelah survey selesai, berlaku maksimum 6 bulan.');
  }
  return out;
}
