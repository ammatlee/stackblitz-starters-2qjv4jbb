/** Tambahan checklist General Dry Cargo (BKI Rules Pt.1 Vol.I Sec. 4-II.B). Hanya butir yang belum ada di daftar umum:
 *  tangki ballast, suspect area, hatch cover dan UT sudah tercakup di daftar umum dan renewalTables. */
import type { Item } from './surveyRules';

const CLOSE_UP: string[][] = [
  ['Selected frame di 1 palka depan dan 1 palka belakang', 'Satu transverse bulkhead palka', 'Semua hatch cover dan coaming'],
  ['Selected frame di semua palka', 'Satu transverse bulkhead tiap palka', 'Bulkhead depan dan belakang di 1 side ballast tank', '1 transverse web di 2 tangki ballast representatif tiap tipe', 'Semua hatch cover dan coaming', 'Selected deck dan under-deck di antara hatch', 'Selected inner bottom'],
  ['Semua frame palka depan bawah dan 25% frame tiap palka lain, termasuk ujung sambungan dan pelat kulit', 'Semua transverse bulkhead palka', 'Semua transverse bulkhead di tangki ballast', 'Semua transverse web di tiap tangki ballast', 'Semua hatch cover dan coaming', 'Semua deck dan under-deck di antara hatch', 'Semua inner bottom'],
  ['Semua frame di semua palka dan tween deck, termasuk ujung sambungan dan pelat kulit', 'Semua transverse bulkhead palka', 'Semua transverse bulkhead di tangki ballast', 'Semua transverse web di tiap tangki ballast', 'Semua hatch cover dan coaming', 'Semua deck dan under-deck di antara hatch', 'Semua inner bottom'],
];

export type ScopeList = 'AN' | 'IN' | 'RN' | 'DK';

export function dryCargoItems(list: ScopeList, age: number | null, rn: number | null): Item[] {
  const out: Item[] = [];
  const a = age ?? 0; // umur belum diketahui: hanya butir tanpa batas umur
  const add = (s: string, t: string) => out.push({ s, t, a: 'GENERAL CARGO', n: 'BKI Sec. 4-II.B' });
  if (list === 'AN') {
    add('Hatch Cover & Coaming Close-up', 'Close-up pelat hatch cover dan coaming beserta stiffener; uji operasi acak.');
    if (a >= 10 && a <= 15) add('Cargo Holds (10–15 th)', 'Overall survey 1 palka depan dan 1 palka belakang beserta tween deck.');
    if (a > 15) {
      add('Cargo Holds (> 15 th)', 'Overall survey semua palka dan tween deck.');
      add('Shell Frame Close-up', 'Min. 25% frame bagian bawah (± 1/3 panjang) di palka depan bawah dan 1 palka bawah lain, termasuk ujung sambungan dan pelat kulit.');
      add('Cargo Hold Piping', 'Semua pipa dan penetrasi di palka, termasuk overboard piping.');
    }
    add('Water Ingress Detection', 'Kapal single hold: periksa dan uji acak detektor serta alarmnya.');
  }
  if (list === 'IN') {
    if (a >= 5 && a <= 10) add('Cargo Holds Overall', 'Overall survey 1 palka depan dan 1 palka belakang beserta tween deck.');
    if (a > 10 && a <= 15) add('Cargo Holds Overall', 'Overall survey semua palka dan tween deck; UT bila perlu.');
    if (a > 15) add('Lingkup Setara Renewal', 'Setara Renewal sebelumnya, kecuali UT setiap bottom plate. Tank testing, air pipe head otomatis dan internal tangki FO/LO/FW hanya bila surveyor menganggap perlu.');
  }
  if (list === 'RN' && rn !== null && rn >= 1)
    add('Close-up Tabel 4-II.4', CLOSE_UP[Math.min(rn, 4) - 1].join('; ') + '.');
  return out;
}
