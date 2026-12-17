/** Penerimaan kelas kapal sudah jadi (BKI Rules Pt.1 Vol.I Sec. 2.D; ITS Part A Sec. 2.D). Umur dihitung dari
 *  tanggal serah terima sampai permintaan kelas diterima (2.3.2). Pemeriksaan dasar saja, bukan pengganti Rules. */
export type EntryCase = 'qscs' | 'delivery' | 'dual' | 'double';
export type EntryInput = { age: number; esp: boolean; gas?: boolean; tanker?: boolean };
export type EntryResult = { hull: string[]; notes: string[]; interim: string };

export function classEntry(c: EntryCase, i: EntryInput): EntryResult {
  const notes: string[] = [];
  if (c === 'delivery') return { hull: ['Class entry survey minimal sebesar Annual Survey (Sec. 2.D.3.2).'], notes: ['Berlaku saat serah terima: kapal belum meninggalkan galangan dan pemilik meminta tertulis.'], interim: 'Interim Certificate tidak dapat diterbitkan sebelum survey selesai dan Administrasi diberi kesempatan memberi instruksi (3.3.8).' };
  if (c === 'dual') return { hull: ['Dual class: Annual Survey minimal (Sec. 2.D.4.2).'], notes: ['Kapal harus bebas dari survey dan condition of class yang overdue (4.3.4).'], interim: 'Status survey dari society pertama diminta; bila tidak diterima dalam 3 hari kerja, status dari pemilik dapat dipakai dengan pernyataan pengingat di sertifikat (4.3.5).' };
  const a = i.age;
  const hull: string[] = [];
  if (a < 5) hull.push('Annual Survey.');
  else if (a < 10) hull.push('Annual Survey dan inspeksi sejumlah representatif ruang ballast (ITS: minimal 20%).');
  else if (a < 20 && !(i.esp && a >= 15)) {
    hull.push('Annual Survey dan inspeksi ruang ballast dan ruang cargo representatif (ITS: minimal 20%).');
    if (i.gas) notes.push('Gas carrier: sebagai pengganti inspeksi internal ruang cargo, periksa ballast dan void di sekitarnya, eksternal tangki cargo dan penyangga, serta log book cargo.');
    if (i.tanker && a < 15) notes.push('Oil/chemical tanker 10–15 tahun: tangki cargo tanpa stiffening internal dapat diganti inspeksi ballast di sekitarnya, void dan struktur deck.');
  } else if (a < 20) hull.push('Kapal ESP 15–20 tahun: lingkup Class Renewal Survey atau Intermediate Survey, mana yang jatuh tempo lebih dulu.');
  else hull.push('Kapal 20 tahun ke atas: lingkup Class Renewal Survey.');
  if (a >= 15) notes.push('Bila docking belum jatuh tempo, pemeriksaan bawah air dapat menggantikan docking. Ranging dan gauging jangkar dan rantai tidak wajib kecuali survey dikreditkan sebagai periodik.');
  notes.push('Pengukuran tebal dari society lama dapat diterima bila masih dalam window periodik, atau ≤ 15 bulan (Renewal) / ≤ 18 bulan (Intermediate) sebelum selesai, dengan confirmatory gauging.');
  notes.push('Mesin: pemeriksaan umum semua mesin esensial (Sec. 2.D.2.2.3.B), termasuk steering gear dan uji start.');
  if (c === 'double') notes.push('Double class: lingkup mengikuti 2.2 dengan memperhatikan condition of class dari society pertama (4.2.1).');
  const interim = a < 15
    ? 'Kapal < 15 tahun: Interim Certificate baru dapat diterbitkan setelah BKI menyelesaikan semua survey dan condition of class yang overdue.'
    : 'Kapal ≥ 15 tahun: Interim Certificate baru dapat diterbitkan setelah society lama menyelesaikan semua survey dan condition of class yang overdue.';
  return { hull, notes, interim };
}

export const ENTRY_DOCS = [
  'Main plans: General Arrangement, Capacity Plan, Hydrostatic, Loading Manual, Damage Stability (bila perlu)',
  'Steel plans: Midship Section, Scantling, Decks, Shell Expansion, Transverse Bulkheads, Rudder dan Stock, Hatch Covers',
  'Machinery plans: Machinery Arrangement, Shafts, Propeller, Main Engine dan Gearing, Bilge dan Ballast Piping, Wiring Diagram, Steering Gear',
  'Tambahan sesuai jenis: ice class, oil tanker (pumping arrangement), Ro-Ro (OMM), kapal penumpang (fire control, HVAC, ramp)',
];
export const ENTRY_ITS = [
  'Cocokkan daftar gambar dengan COpS (ITS 2.1.2); minta salinan dokumen statutori (freeboard, stabilitas, sertifikat).',
  'Hubungi Survey Division selama survey; kirim konfirmasi penerbitan interim certificate lewat COpS.',
  'Isi Prior Information Survey (daftar CMS, recommendation, memoranda) di COpS.',
  'Pelaksanaan survey berdasarkan Form Q.050; Interim Certificate memakai form F31.1.01 setelah konfirmasi Head Office.',
];
