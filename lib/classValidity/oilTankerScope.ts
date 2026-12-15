/** Tambahan checklist Oil Tanker (BKI Rules Pt.1 Vol.I Sec. 4: B = selain double hull, C = double hull; > 500 GT, ESP).
 *  Hanya butir khusus tanker; tangki ballast, suspect area dan UT umum sudah ada di daftar umum. */
import type { Item } from './surveyRules';

// Tabel 4-I.4 (close-up double hull); angka = nomor Renewal I, II, III, IV+.
const CLOSE_UP = [
  '1 web frame di 1 ballast tank; 1 deck transverse di 1 cargo oil tank; bagian bawah 1 transverse bulkhead di 1 ballast, 1 COT centre dan 1 COT wing',
  'Semua web frame di 1 ballast tank; knuckle area dan ± 5 m bagian atas 1 web frame di tiap ballast tank lain; 1 deck transverse di 2 COT; 1 transverse bulkhead di 1 ballast; bagian bawah 1 bulkhead di 1 COT centre dan 1 wing',
  'Semua web frame di semua ballast tank; 1 web frame (dengan deck transverse dan cross tie) di 1 COT dan 1 deck transverse serta cross tie di tiap COT lain; semua transverse bulkhead di semua ballast tank; bagian bawah 1 bulkhead di 2 COT centre dan 1 wing',
  'Seperti Renewal III, ditambah area transverse yang dianggap perlu oleh BKI',
];

export function oilTankerItems(list: 'AN' | 'IN' | 'RN' | 'DK', age: number | null, rn: number | null, chem = false): Item[] {
  const out: Item[] = [];
  const a = age ?? 0;
  const add = (s: string, t: string) => out.push({ s, t, a: chem ? 'CHEMICAL TANKER' : 'OIL TANKER', n: chem ? 'BKI & ITS Sec. 4-I.D' : 'BKI Sec. 4 B/C' });
  if (list === 'AN') {
    add('Cargo Tank Openings', 'Gasket, tutup, coaming dan flame screen bukaan tangki muatan; P/V valve; flame screen vent tangki bunker.');
    add('Deck Cargo Piping', 'Pipa cargo, COW, bunker dan vent termasuk vent mast dan header.');
    add('Pump Room & Pipe Tunnel', 'Bulkhead pump room (kebocoran, retak, seal penetrasi) dan kondisi semua sistem pipa.');
    add('Memorandum Survey (ITS)', 'Memorandum dari Intermediate/Renewal sebelumnya wajib tuntas; bila belum, sertifikat tidak dapat di-endorse.');
    if (!chem) add('Emergency Towing (ITS)', 'Tanker 20.000 DWT ke atas: periksa emergency towing arrangement (Annex D-I.1, IACS Rec. 40).');
    add('Form Laporan (ITS)', chem ? 'F21.3.01, 02, 03 (bila ada recommendation), 04, F21.3.29, F21.4.06 dan 11.' : 'F21.3.01, 02, 03 (bila ada recommendation), 04 dan F21.4.11.');
  }
  if (list === 'IN') {
    add('Memorandum Survey (ITS)', 'Memorandum dari Renewal sebelumnya bagian dari Intermediate. Coating less than GOOD berarti FAIR atau POOR.');
    add('Form Laporan (ITS)', chem ? 'F11.1.05, F21.3.01–04, 05 (> 15 th), F21.3.29, F21.4.06, 11, 13; planning document sesuai nomor SS.' : 'F11.1.05, F21.3.01–05 (05 untuk > 15 th), F21.4.06, 11, 12, 13; planning document sesuai nomor SS.');
    if (chem) add('Temuan Cargo Tank (ITS)', 'Bila substantial corrosion rata-rata meluas: cargo tank diperiksa internal pada Intermediate, thickness measurement pada suspect area.');
    add('Weather Deck Piping', 'Pipa cargo, COW, bunker, ballast, steam dan vent; bila diragukan: pressure test dan/atau UT.');
    if (!chem && a >= 5 && a < 10) add('Ballast Tanks (selain double hull)', 'Semua tangki ballast diperiksa. Untuk double hull cukup tangki representatif.');
    if (a >= 10) add('Lingkup Setara Renewal', 'Setara Renewal sebelumnya, tanpa pressure test tangki cargo/ballast dan evaluasi hull girder kecuali dianggap perlu; boleh dimulai sejak Annual 2.');
    if (a > 15) add('Docking pada Intermediate', 'Dry dock menjadi bagian Intermediate: bagian bawah tangki cargo dan ballast (di bawah light ballast waterline).');
  }
  if (list === 'RN') {
    add('Tangki & Ruang di Area Cargo', 'Semua tangki cargo dan ballast, pump room, pipe tunnel, cofferdam, void, deck dan outer hull.');
    add('Piping Operational Test', 'Pipa cargo (termasuk COW) dan ballast diperiksa dan diuji pada working pressure.');
    if (rn !== null && rn >= 1) {
      const i = Math.min(rn, 4) - 1;
      add(chem ? 'Close-up (Chemical)' : 'Close-up (double hull)', chem ? 'Gunakan Tabel 4-I.7-1 / 4-I.7-2 sesuai nomor Renewal.' : `${CLOSE_UP[i]}. Single hull: lihat Tabel 4-I.1.`);
      add(chem ? 'Tank Test' : 'Tank Test (double hull)', `Semua batas ballast tank; ${i === 0 ? 'batas cargo tank yang menghadap ballast tank, void, pipe tunnel, pump room atau cofferdam' : 'semua bulkhead cargo tank'}.${chem ? '' : ' Single hull: lihat Tabel 4-I.3.'}`);
    }
    add('Provisional Certificate (ITS)', 'Terbitkan Provisional Class Certificate setelah survey selesai, berlaku maksimum 6 bulan.');
  }
  return out;
}
