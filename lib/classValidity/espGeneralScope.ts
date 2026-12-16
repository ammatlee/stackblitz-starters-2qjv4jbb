/** Ketentuan umum kapal ESP (BKI Rules Pt.1 Vol.I Sec. 4-I.A): oil tanker, chemical tanker dan bulk carrier.
 *  Planning meeting umum sudah ada di daftar umum, jadi tidak diulang di sini. */
import type { Item } from './surveyRules';

export function espItems(list: 'AN' | 'IN' | 'RN' | 'DK', age: number | null, rn: number | null): Item[] {
  const out: Item[] = [];
  const a = age ?? 0;
  const add = (s: string, t: string) => out.push({ s, t, a: 'ESP', n: 'BKI Sec. 4-I.A' });
  if (list === 'DK') return out;

  add('ESP: Dokumen di Kapal', 'Survey Report File (laporan survey struktur, Executive Hull Summary, laporan thickness) dan dokumen pendukung (rencana struktur tangki, riwayat kerusakan/perbaikan, riwayat cargo/ballast, inspeksi pemilik, survey programme, SCF bila berlaku) tersedia. Surveyor memeriksa kelengkapannya sebelum survey.');
  if (list === 'IN' && a > 10)
    add('ESP: Dua Surveyor', 'Kapal ESP ≥ 20.000 DWT: Intermediate setelah Renewal III wajib dihadiri minimal 2 surveyor eksklusif, saling berkonsultasi, overall dan close-up bersama, dan keduanya menandatangani laporan. Bulk carrier single side ≥ 100.000 DWT: juga Intermediate umur 10–15 tahun.');
  if (list === 'RN' && rn !== null && rn >= 3)
    add('ESP: Dua Surveyor', 'Kapal ESP ≥ 20.000 DWT: Renewal III dan seterusnya wajib dihadiri minimal 2 surveyor eksklusif, saling berkonsultasi, overall dan close-up bersama, dan keduanya menandatangani laporan. Thickness measurement, tank testing dan perbaikan yang disepakati boleh disaksikan 1 surveyor.');
  if (list === 'IN' || list === 'RN') {
    add('ESP: Thickness Measurement Firm', 'Firm bersertifikat BKI, ikut planning meeting, mengukur bersamaan dengan close-up. Laporan memuat lokasi, tebal terukur dan tebal asli, tanggal, alat, personel dan kualifikasi, ditandatangani operator; surveyor menandatangani halaman sampul.');
    add('ESP: Akses Struktur', 'Sarana akses yang diterima surveyor untuk overall dan close-up (staging, tangga, cherry picker, perahu/rakit, atau remote: robot, ROV, drone). Teknik remote hanya sarana akses; sebagai pengganti close-up tidak diizinkan untuk Bulk Carrier (ESP) dan Oil Tanker (ESP) (Sec. 3.D 1.4.2). Bulk carrier < 100.000 DWT: tangga portabel maks. 5 m untuk bagian bawah frame. ≥ 100.000 DWT: tangga portabel tidak diterima; cherry picker diterima sampai tinggi kerja 17 m.');
    add('ESP: Perahu/Rakit & Survey di Laut', 'Survey di laut atau lego jangkar boleh bila ada bantuan awak dan komunikasi tangki–dek. Perahu/rakit: kenaikan air maks. 0,25 m, ballast bersih tanpa lapisan minyak, air tidak lebih dekat dari 1 m ke web face terdalam, tali ke tangga akses, pelampung untuk semua, tangki diisolasi dari sistem vent/IG.');
  }
  return out;
}
