/** Tambahan checklist Oil Tanker (BKI Rules Pt.1 Vol.I Sec. 4: B = selain double hull, C = double hull; > 500 GT, ESP).
 *  Hanya butir khusus tanker; tangki ballast, suspect area dan UT umum sudah ada di daftar umum. */
import type { Item } from './surveyRules';

export function oilTankerItems(list: 'AN' | 'IN' | 'RN' | 'DK', age: number | null): Item[] {
  const out: Item[] = [];
  const a = age ?? 0;
  const add = (s: string, t: string) => out.push({ s, t, a: 'OIL TANKER', n: 'BKI Sec. 4 B/C' });
  if (list === 'AN') {
    add('Cargo Tank Openings', 'Gasket, tutup, coaming dan flame screen bukaan tangki muatan; P/V valve; flame screen vent tangki bunker.');
    add('Deck Cargo Piping', 'Pipa cargo, COW, bunker dan vent termasuk vent mast dan header.');
    add('Pump Room & Pipe Tunnel', 'Bulkhead pump room (kebocoran, retak, seal penetrasi) dan kondisi semua sistem pipa.');
  }
  if (list === 'IN') {
    add('Weather Deck Piping', 'Pipa cargo, COW, bunker, ballast, steam dan vent; bila diragukan: pressure test dan/atau UT.');
    if (a >= 5 && a < 10) add('Ballast Tanks (selain double hull)', 'Semua tangki ballast diperiksa. Untuk double hull cukup tangki representatif.');
    if (a >= 10) add('Lingkup Setara Renewal', 'Setara Renewal sebelumnya, tanpa pressure test tangki cargo/ballast dan evaluasi hull girder kecuali dianggap perlu; boleh dimulai sejak Annual 2.');
    if (a > 15) add('Docking pada Intermediate', 'Dry dock menjadi bagian Intermediate: bagian bawah tangki cargo dan ballast (di bawah light ballast waterline).');
  }
  if (list === 'RN') {
    add('Tangki & Ruang di Area Cargo', 'Semua tangki cargo dan ballast, pump room, pipe tunnel, cofferdam, void, deck dan outer hull.');
    add('Piping Operational Test', 'Pipa cargo (termasuk COW) dan ballast diperiksa dan diuji pada working pressure.');
    add('Tabel Close-up, UT & Tank Test', 'Gunakan tabel Sec. 4 sesuai tipe lambung dan nomor Renewal (belum disalin ke web).');
  }
  return out;
}
