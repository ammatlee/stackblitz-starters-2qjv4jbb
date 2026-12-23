// Acuan: BKI Rules Pt.1 Vol.I (edisi Juli 2026). Hanya notasi yang punya ketentuan survei di dokumen ini.
export type Notation = { key: string; label: string; match: RegExp; points: string[]; ref: string };

export const NOTATIONS: Notation[] = [
  { key: 'A100', label: 'A100', match: /\bA\s?100\b/i, ref: 'Sec.2 B.1.2 (hal. 2-6); Sec.3 (hal. 3-49)', points: [
    'Masa berlaku kelas tidak lebih dari 5 tahun.',
    'Kapal laut: minimal 2 pemeriksaan bottom luar per periode Class Renewal 5 tahun, satu di antaranya bersama Renewal.',
    'Jarak antar pemeriksaan bottom maksimal 36 bulan, tidak dapat diperpanjang.',
  ] },
  { key: 'IW', label: 'IW', match: /\bIW\b/i, ref: 'Sec.3 B.1.7 (hal. 3-51)', points: [
    'In-Water Survey (dengan diving firm yang disetujui) dapat menggantikan setiap Docking Survey periodik pertama.',
    'IW hanya diberikan pada kapal laut berkarakter kelas A100.',
    'Usulan IW diajukan sebelum survei; perhatikan clearance bearing kemudi dan stern bush.',
    'Kapal penumpang: bottom di dry-dock minimal 2 kali per 5 tahun, jarak maksimal 36 bulan.',
  ] },
  { key: 'OT', label: 'OT / OT-nh / OT-S / OT-F', match: /\bOT(-(nh|S|F))?(?![\w-])/i, ref: 'Sec.3 B.1.5.6 (hal. 3-48)', points: [
    'Mesin diperiksa sesuai program survei BKI saat Annual, Intermediate, atau Renewal.',
    'Uji operasi peralatan monitoring dan fungsi otomatis instalasi mesin.',
    'Bridge remote control propulsi diperiksa sesuai kebutuhan.',
  ] },
  { key: 'INERT', label: 'INERT', match: /\bINERT\b/i, ref: 'Sec.3 B.1.5.7 (hal. 3-48)', points: [
    'Sistem gas inert disurvei nominal tiap 2,5 tahun, sebaiknya bersama Intermediate dan Renewal.',
  ] },
  { key: 'ESP', label: 'ESP', match: /\bESP\b/i, ref: 'Sec.4 I; Sec.3 (hal. 3-61); Annex A (hal. A-57)', points: [
    'Berlaku persyaratan survei lambung tambahan (Sec.4 I) di samping Sec.3, sesuai jenis kapal.',
    'Umur 15 tahun ke atas: pemeriksaan bottom terkait dilakukan di dry-dock.',
    'RIT sebagai pengganti close-up survey tidak diizinkan untuk notasi ESP yang disebut pada catatan hal. 3-61.',
  ] },
  { key: 'ICE', label: 'ES(1) – ES(4)', match: /\bES\s?\(?[1-4](?!\d)/i, ref: 'Sec.5 I (hal. 5-12)', points: [
    'Periksa marka segitiga peringatan dan marka sarat ice class di kedua sisi midship.',
    'Periksa dokumen/sertifikasi sarat ice class.',
  ] },
];

export function detectNotations(text: string): string[] {
  return NOTATIONS.filter((n) => n.match.test(text)).map((n) => n.key);
}

export function notationWarnings(keys: string[]): string[] {
  return keys.includes('IW') && !keys.includes('A100')
    ? ['IW terbaca tanpa A100. IW hanya untuk kapal berkarakter A100: cek kembali sertifikat kelas.']
    : [];
}
