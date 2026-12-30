/** Tambahan checklist Gas Carrier (Rules Sec. 4-II.A, ITS II-A), Ro-Ro (Rules 4-II.C pintu, ITS II-C) dan
 *  Livestock Carrier (Rules 4-II.D; ITS: tidak ada instruksi khusus). Hanya butir khusus tipe; ballast, suspect area dan UT umum ada di daftar umum. */
import type { Item } from './surveyRules';

type L = 'AN' | 'IN' | 'RN' | 'DK';
const mk = (a: string, n: string) => (out: Item[]) => (s: string, t: string) => void out.push({ s, t, a, n });

// Tabel 4-II.2 (close-up, gas carrier); urutan = Renewal I, II, III+.
const GAS_CLOSE_UP = [
  '1 web frame di 1 ballast tank representatif (topside/hopper/double hull side); bagian bawah 1 transverse bulkhead di 1 ballast tank',
  'Semua web frame di 1 ballast tank (double hull side atau topside); 1 web frame di tiap ballast tank lain; 1 transverse bulkhead di tiap ballast tank',
  'Semua web frame dan semua transverse bulkhead di semua ballast tank',
];

export function gasCarrierItems(list: L, age: number | null, rn: number | null): Item[] {
  const out: Item[] = [];
  const add = mk('GAS CARRIER', 'BKI & ITS Sec. 4-II.A')(out);
  if (list === 'AN') {
    add('Pump & Compressor Room', 'Bulkhead ruang pompa/kompresor (kebocoran, retak, seal penetrasi) dan kondisi sistem pipa; pipe tunnel bila ada.');
    add('Weather Deck Vent & Bunker', 'Flame screen vent tangki bunker; pipa bunker dan vent.');
    add('Cargo Installation: Umum', 'Log book fungsi containment dan handling (jam reliquefaction/boil-off); penetrasi dan shaft seal gas-tight; gas tightness pintu dan jendela wheelhouse serta penutup air intake menghadap area cargo.');
    add('Cargo Installation: Piping & Venting', 'Piping, mesin, hose cargo diperiksa visual saat operasi; sistem venting tank, interbarrier dan hold: relief valve bersegel dan sertifikat tekanan buka/tutup ada di kapal.');
    add('Instrumentation & ESD', 'Instrumen tekanan, suhu dan level berfungsi; log book menunjukkan ESD sudah diuji; inert gas/dry air dan backflow prevention; bonding pipa cargo ke lambung; prosedur dan informasi cargo ada; ventilation fan di zona berbahaya.');
    add('Memorandum Survey (ITS)', 'Memorandum dari Intermediate/Renewal sebelumnya wajib tuntas; bila belum, sertifikat tidak dapat di-endorse.');
    add('Form Laporan (ITS)', 'F21.3.01, 03 (bila ada recommendation), 04 dan F21.3.30.');
  }
  if (list === 'IN') {
    add('Cargo Installation: Uji (IS)', 'Cakupan Annual ditambah: instrumentasi diuji dengan mengubah tekanan/suhu/level dan alarm; kalibrasi gas detector; ESD diuji tanpa aliran; peralatan listrik di zona berbahaya (earthing, enclosure, kabel, pressurized, insulation resistance saat gas-free).');
    if ((age ?? 0) > 10) add('Lingkup Intermediate > 10 th', 'Semua ballast tank diperiksa overall (Sec. 4-II.A.3.2).');
    if ((age ?? 0) > 10) add('Close-up (Tabel 4-II.1)', (age ?? 0) > 15
      ? 'Semua web frame dan kedua transverse bulkhead di 2 ballast tank representatif.'
      : 'Semua web frame dan kedua transverse bulkhead di 1 ballast tank representatif; bagian atas 1 web frame di ballast tank representatif lain; 1 transverse bulkhead di ballast tank representatif lain.');
    add('Form Laporan (ITS)', `F11.1.05, F21.3.01, 03, 04, F21.3.30${age !== null && age > 15 ? ', F21.3.36' : age !== null && age >= 10 ? ', F21.3.35' : ' (10–15 th: F21.3.35; > 15 th: F21.3.36)'}.`);
  }
  if (list === 'RN') {
    add('Overall Survey (4.4.1)', 'Semua tangki dan ruang, kecuali tangki FO, LO dan FW (mengikuti Tabel 3.3).');
    if (rn !== null && rn >= 1) add('Close-up (Tabel 4-II.2)', `${GAS_CLOSE_UP[Math.min(rn, 3) - 1]}.`);
    add('Tank Test (4.6)', 'Semua batas tangki ballast dan deep tank ballast di cargo length diuji tekan; tangki FO representatif (head sampai titik tertinggi, dapat dipertimbangkan khusus bila eksternal memuaskan dan ada konfirmasi Master).');
    add('Cargo Containment', 'Semua cargo tank diperiksa internal; perhatian pada tank dan insulasi di chock/support/key; NDT pada bagian bertegangan tinggi; uji kebocoran semua cargo tank; tes hidraulik bila ada keraguan.');
    add('Tank Type C & Secondary Barrier', 'Tipe C: setiap Renewal ke-2, 4, 6 dst. uji hidraulik 1,25 × MARVS plus NDT atau NDT terencana (min. 10% panjang las); hold space, insulasi dan secondary barrier diperiksa serta diuji efektivitasnya.');
    add('Relief Valve', 'Relief valve cargo tank dibuka, diperiksa, di-adjust, diuji fungsi dan disegel; relief interbarrier dan hold space juga diuji.');
    add('Provisional Certificate & Form (ITS)', 'Provisional Class Certificate maksimum 6 bulan. Form: F11.1.05, F21.3.01, 03, 04, 05 dan F21.3.32.');
  }
  return out;
}

export function roroItems(list: L): Item[] {
  const out: Item[] = [];
  const add = mk('RO-RO', 'BKI Sec. 4-II.C; ITS II-C')(out);
  if (list === 'AN' || list === 'RN') {
    add('Pintu: Dokumen & OMM', 'Copy OMM yang disetujui ada di kapal; prosedur menutup dan mengunci pintu terpasang; register inspeksi diperiksa; tidak ada perubahan tanpa persetujuan.');
    add('Pintu: Struktur', 'Pelat, stiffener, hinging arm dan las pintu bow/inner/side shell/stern; struktur sekitar bukaan; hinge, bearing, thrust bearing; dukungan securing/locking. Bila ada retak: NDT area sekitar.');
    add('Pintu: Clearance', list === 'RN' ? 'Ukur clearance hinge, bearing dan thrust bearing; Ro-Ro cargo boleh representatif. Bila dibongkar: visual dan NDT hinge pin.' : 'Clearance hinge, bearing, thrust bearing dan securing device bila tanpa pembongkaran, sesuai OMM.');
    add('Pintu: Seal & Drainage', 'Packing/gasket dan retaining bar; drainage, bilge well, pipa drain; uji bilge antara pintu luar dan dalam.');
    add('Pintu: Uji Fungsi', 'Buka-tutup penuh: hinging arm, thrust bearing, penahan posisi terbuka, securing/locking, interlock, kunci mekanis, hydraulic lock saat kehilangan fluida, indikator di bridge, isolasi hidraulik, panel operasi tidak dapat diakses orang tak berwenang, notice plate, peralatan listrik.');
    add('Pintu: Sistem Indikator', 'Indikasi visual dan alarm di bridge sesuai mode harbour/sea voyage; uji lampu; lampu tidak dapat dimatikan; failsafe; sumber daya dari emergency source; kondisi sensor.');
    add('Pintu: Deteksi Bocor & CCTV', 'Uji water leakage detection (alarm di bridge dan ECR) dan televisi pengawas bila terpasang.');
    add('Pintu: Tightness', list === 'RN' ? 'Hose test atau setara wajib.' : 'Hose test atau setara. Ro-Ro cargo dapat ditiadakan bila visual dan uji fungsi memuaskan, kecuali surveyor menganggap perlu.');
  }
  if (list === 'RN') {
    add('Pintu: Close-up (Tabel 4-II.7)', 'Close-up securing, supporting dan locking device beserta las: cylinder securing pin, hinge pin, bracket, locking hook.');
    add('Pintu: NDT & Thickness', 'NDT dan thickness measurement pada securing/supporting/locking device sesuai kebutuhan; pengurangan tebal hinging arm dan device tidak lebih dari 15% tebal as-built atau corrosion allowance BKI, mana yang lebih kecil; non-return valve drainage dibongkar dan diperiksa.');
  }
  if (list === 'AN' || list === 'RN') add('Form Laporan (ITS)', 'F21.3.34 (Annual dan Renewal Ro-Ro) selain form survey umum.');
  return out;
}

export function livestockItems(list: L): Item[] {
  const out: Item[] = [];
  const add = mk('LIVESTOCK CARRIER', 'BKI Sec. 4-II.D')(out);
  if (list === 'AN') {
    add('Ruang Ternak & Hatch Cover', 'Pemeriksaan umum ruang ternak dan hatch cover (Sec. 3.B.1.1).');
    add('Ventilasi', 'Sarana ventilasi termasuk prime mover.');
    add('Lampu', 'Lampu utama, darurat dan portabel di ruang ternak, passageway dan jalur akses.');
    add('Drainase, Pakan & Air Tawar', 'Sistem drainase, pakan dan air tawar.');
  }
  if (list === 'RN') {
    add('Ventilasi, Lampu & Daya', 'Setara peralatan serupa pada Renewal (Sec. 3.B.1.3).');
    add('Drainase, Pakan & Air Tawar', 'Termasuk pipa dan pompa; tangki air tawar diperiksa internal sesuai periodisitas Tabel 3.3.');
  }
  return out;
}

export function containerItems(list: L): Item[] {
  const out: Item[] = [];
  const add = mk('CONTAINER SHIP', 'BKI Pt.1 Vol.I Sec.3 (butir 12 & 17); Vol.XVIII Sec.5 B.5.7')(out);
  if (list === 'AN') {
    add('Securing Fitting Tetap', 'Pemeriksaan acak fixed securing fitting di geladak terbuka yang dapat diakses, container stanchion dan lashing bridge.');
    add('Securing: Dokumen', 'Buku catatan perawatan dan inspeksi fixed securing fitting dan loose lashing gear; verifikasi asal/identitas peralatan terhadap Cargo Securing Manual yang disetujui.');
    add('Lashing Software', 'Operation manual tersedia di kapal (Pt.4 Vol.I Sec.6).');
    add('Loading Guidance', 'Loading guidance information yang disetujui ada di kapal.');
  }
  if (list === 'RN') {
    add('Securing Fitting & Struktur Penumpu', 'Periksa retak, deformasi dan penipisan: cell guide beserta guide head, stanchion dan rack di geladak dan palka, fitting di inner bottom, hatch cover, lashing bridge.');
    add('Hatch Cover: Support & Stopper', 'Kondisi dan fungsi support serta stopper; guide rail, rangka penumpu dan sambungannya ke lambung (retak, deformasi).');
    add('Loose Lashing Gear', 'Pemeriksaan acak kerusakan; sertifikat produk membuktikan peralatan rusak diganti setara; peralatan tidak dipakai disimpan di bin.');
    add('Lashing Software: Verifikasi', 'Operation manual diverifikasi di hadapan Surveyor (Pt.4 Vol.I Sec.6).');
    add('Loading Instrument', 'Uji akurasi dengan test loading condition di hadapan Surveyor.');
  }
  return out;
}

/** Loading gear: berlaku untuk crane bernotasi LA / Crane. */
export function craneItems(list: L): Item[] {
  const out: Item[] = [];
  const add = mk('CRANE (notasi LA / Crane)', 'BKI Pt.4 Vol.3 Sec.13.D')(out);
  if (list === 'AN') {
    add('Crane: Dokumen', 'Register book (LA1), sertifikat, rigging plan dan catatan perawatan lengkap serta berlaku; marking SWL dan radius sesuai.');
    add('Crane: Pemeriksaan Tahunan', 'Kelengkapan dan rigging/reeving; kerusakan, keausan, deformasi, korosi, kebocoran oli; pemeriksaan acak loose gear terhadap sertifikat; bagian yang baru dipasang.');
    add('Crane: Uji Fungsi & Slew Ring', 'Uji fungsi dengan beban yang tersedia; baut slew ring, bearing dan las; catatan rocking test (tiap 6 bulan) di Register book.');
  }
  if (list === 'RN') {
    add('Crane: Pemeriksaan 5 Tahunan', 'Perluasan pemeriksaan tahunan; bongkar komponen atau crack test bila dipandang perlu Surveyor.');
    add('Crane: Load Test', 'Paling lama 5 tahun sejak load test terakhir, di hadapan Surveyor, pada SWL dan radius maksimum dengan beban terkalibrasi (Tabel 13.2).');
    add('Crane: Slew Ring', 'Sebelum load test: rocking test disaksikan dan sampel grease dianalisis; baut slew ring dilepas dan di-NDT sesuai umur crane: 5–10 th 10%, 10–15 th 15%, 15–20 th 20%, ≥ 20 th 25%.');
    add('Crane: Silinder & Winch', 'Silinder hidraulik (kelurusan, kebocoran, clearance, retak, uji pipe burst valve); winch (pengikatan, rem, alur drum, pelumasan, alat pengaman, minimal 3 lilitan aman, ujung tali).');
  }
  return out;
}
