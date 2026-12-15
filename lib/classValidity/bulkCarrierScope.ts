/** Tambahan checklist Bulk Carrier single skin ESP (BKI Rules Pt.1 Vol.I & ITS Part A Sec. 4-I.E).
 *  Double skin (4-I.F) belum dicocokkan. */
import type { Item } from './surveyRules';

export function bulkCarrierItems(list: 'AN' | 'IN' | 'RN' | 'DK', age: number | null): Item[] {
  const out: Item[] = [];
  const a = age ?? 0;
  const add = (s: string, t: string) => out.push({ s, t, a: 'BULK CARRIER (SINGLE SKIN)', n: 'BKI & ITS Sec. 4-I.E' });
  if (list === 'AN') {
    add('Hatch Cover Operation', 'Uji buka-tutup: semua set di 25% panjang depan dan minimal 1 set lain (semua set tercakup dalam 5 tahun); close-up panel hatch cover.');
    add('Hatch Coaming Close-up', 'Coaming, stiffener dan bracket, terutama bagian atas coaming.');
    if (a >= 10) {
      add('Cargo Holds Overall', 'Overall survey semua cargo hold.');
      add('Shell Frame Close-up', `Min. 25% frame bagian bawah (± 1/3 panjang) di palka depan${a > 15 ? ' dan 1 palka lain' : ''}; bila perlu perbaikan, diperluas.`);
      add('Cargo Hold Piping', 'Semua pipa dan penetrasi di palka, termasuk overboard piping.');
    }
    add('Water Ingress & Pumping', 'SOLAS XII/12 dan XII/13 (bila berlaku): uji acak water level detector, alarm, sarana drain/pompa depan dan kontrolnya.');
    add('Foremost Hold (SOLAS XII/9.1)', 'Bulk carrier single side ≥ 150 m yang memenuhi kriteria: persyaratan tambahan Annex B.8.');
    add('Memorandum Survey (ITS)', 'Memorandum dari Intermediate/Renewal sebelumnya wajib tuntas; bila belum, sertifikat tidak dapat di-endorse.');
    add('Form Laporan (ITS)', `F21.3.01–04, ${a > 15 ? 'F21.3.21' : a >= 10 ? 'F21.3.20' : 'F21.3.19'}, F21.4.01 dan F21.4.11.`);
  }
  if (list === 'IN') {
    if (a >= 5 && a < 10) {
      add('Ballast Selection', 'Tangki representatif harus mencakup fore peak dan after peak.');
      add('Cargo Holds & Frame', 'Overall survey semua palka; close-up min. 25% frame di palka depan dan 1 palka lain.');
    }
    if (a >= 10) add('Lingkup Setara Renewal', 'Setara Renewal sebelumnya, tanpa internal fuel tank dan pressure test kecuali dianggap perlu; boleh dimulai sejak Annual 2.');
    if (a > 15) add('Docking pada Intermediate', 'Dry dock menjadi bagian Intermediate: bagian bawah palka dan tangki ballast.');
  }
  if (list === 'RN') {
    add('Ruang di Area Cargo & Piping', 'Semua palka, tangki, pipe tunnel dan ruang di area cargo; piping diuji pada working pressure.');
    add('Tabel Close-up, UT & Tank Test', 'Gunakan tabel Sec. 4-I.E sesuai nomor Renewal (isinya belum disalin ke web).');
  }
  return out;
}
