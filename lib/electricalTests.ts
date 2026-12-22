/**
 * Uji listrik dari Rules for Electrical Installations (Pt.1, Vol.IV) edisi Juli 2026.
 *  - Mesin listrik: Sec. 20 A.4 dan Tabel 20.1 (uji tipe dan uji rutin generator AC dan motor).
 *  - Switchboard: Sec. 5 H.2 (uji pabrik), Tabel 5.4 dan 5.5 (tegangan uji tegangan tinggi).
 */

export type MachineKind = 'generator' | 'motor';
export type TestScope = 'type' | 'routine';
export type MachineOpts = { /** Mesin untuk essential services di atas 100 kW (catatan 4 Tabel 20.1). */ essentialOver100?: boolean; /** Motor sangkar tupai: tanpa uji overspeed (catatan 6). */ squirrelCage?: boolean };
export type ElecTest = { no: number; name: string; note?: string };

const ALL: { no: number; name: string; gen: [boolean, boolean]; motor: [boolean, boolean] }[] = [
  { no: 1, name: 'Pemeriksaan dokumen teknis dan visual', gen: [true, true], motor: [true, true] },
  { no: 2, name: 'Pengukuran tahanan belitan', gen: [true, true], motor: [true, true] },
  { no: 3, name: 'Uji tanpa beban (no load)', gen: [true, true], motor: [true, true] },
  { no: 4, name: 'Uji beban dan heat run', gen: [true, false], motor: [true, false] },
  { no: 5, name: 'Uji overload dan overcurrent', gen: [true, true], motor: [true, true] },
  { no: 6, name: 'Uji hubung singkat', gen: [true, false], motor: [false, false] },
  { no: 7, name: 'Uji overspeed', gen: [true, true], motor: [true, true] },
  { no: 8, name: 'Uji belitan (tegangan tinggi)', gen: [true, true], motor: [true, true] },
  { no: 9, name: 'Pengukuran tahanan isolasi', gen: [true, true], motor: [true, true] },
  { no: 10, name: 'Pemeriksaan derajat proteksi (IP)', gen: [true, false], motor: [true, false] },
  { no: 11, name: 'Pemeriksaan bearing', gen: [true, true], motor: [true, true] },
  { no: 12, name: 'Verifikasi regulator tegangan', gen: [true, true], motor: [false, false] },
];

/** Daftar uji Tabel 20.1 untuk satu mesin, dengan catatan kondisinya. */
export function electricalTests(kind: MachineKind, scope: TestScope, o: MachineOpts = {}): ElecTest[] {
  const col = scope === 'type' ? 0 : 1;
  const out: ElecTest[] = [];
  for (const t of ALL) {
    if (!(kind === 'generator' ? t.gen : t.motor)[col]) continue;
    if (t.no === 5 && scope === 'routine' && !o.essentialOver100) {
      out.push({ no: 5, name: t.name, note: 'Uji rutin hanya untuk mesin essential services di atas 100 kW (catatan 4). Isi N/A bila tidak berlaku.' });
      continue;
    }
    if (t.no === 7 && kind === 'motor' && o.squirrelCage) {
      out.push({ no: 7, name: t.name, note: 'Tidak berlaku untuk motor sangkar tupai (catatan 6): N/A.' });
      continue;
    }
    out.push({
      no: t.no,
      name: t.name,
      note:
        t.no === 6 ? 'Hanya generator sinkron (catatan 5).'
        : t.no === 12 ? (scope === 'routine' ? 'Rutin: hanya uji fungsi sistem regulator (catatan 3), lihat Sec. 3 B.2.' : 'Lihat Sec. 3 B.2.')
        : t.no === 7 && kind === 'motor' ? 'Tidak berlaku untuk motor sangkar tupai (catatan 6).'
        : undefined,
    });
  }
  return out;
}

export type Circuit = 'main' | 'aux';
export type HvTest = { volts: number; basis: string; routineTypeApproved: number };

/**
 * Tegangan uji tegangan tinggi switchboard, 1 menit (Sec. 5 H.2.3.3).
 * Sirkuit utama (Tabel 5.4): Ui ≤ 60 V: 1000; ≤ 300: 2000; ≤ 690: 2500; ≤ 800: 3000; ≤ 1000: 3500; sampai 1500 hanya DC: 3500.
 * Sirkuit bantu (Tabel 5.5): Ui ≤ 12 V: 250; ≤ 60: 500; > 60: 2·Ui + 1000, minimum 1500.
 * Switchgear type-approved: uji rutin boleh 85 % (routineTypeApproved).
 */
export function switchboardHvTest(uiV: number | null, circuit: Circuit, dc = false): HvTest | null {
  if (uiV === null || !Number.isFinite(uiV) || uiV <= 0) return null;
  let volts: number;
  let basis: string;
  if (circuit === 'main') {
    if (uiV > 1500 || (uiV > 1000 && !dc)) return null; // di luar Tabel 5.4 (di atas 1000 V hanya DC)
    const row: [number, number][] = [[60, 1000], [300, 2000], [690, 2500], [800, 3000], [1000, 3500], [1500, 3500]];
    volts = (row.find(([lim]) => uiV <= lim) as [number, number])[1];
    basis = 'Sec. 5 Tabel 5.4 (sirkuit utama)';
  } else {
    volts = uiV <= 12 ? 250 : uiV <= 60 ? 500 : Math.max(2 * uiV + 1000, 1500);
    basis = 'Sec. 5 Tabel 5.5 (sirkuit bantu)';
  }
  return { volts, basis, routineTypeApproved: Math.round(volts * 0.85) };
}

/** Penjelasan bila Tabel 5.4 tidak berlaku. Di atas 1000 V AC adalah switchgear tegangan menengah (Sec. 8). */
export function switchboardOutOfRangeText(uiV: number, dc = false): string {
  if (uiV > 1000 && !dc) return 'Tegangan menengah: routine test IEC 62271-200 di pabrik, disaksikan surveyor, termasuk uji tegangan power-frequency dan uji fungsi interlock, proteksi, sinkronisasi (Vol.IV Sec. 8 D.2.3)';
  return 'di luar Tabel 5.4';
}

/** Tahanan isolasi switchboard: ukur dengan DC minimal 500 V; tiap seksi uji minimal 1 MΩ (Sec. 5 H.2.3.4). */
export const SWITCHBOARD_INSULATION = { testVoltageDcMin: 500, minMohm: 1 } as const;

/**
 * Kriteria angka uji mesin listrik: Vol.W Sec. 3 T.3.13 (Guidance for Approval and Type Approval, edisi Januari 2027),
 * dirujuk Vol.IV Sec. 20 A.4.3.
 */

/** Tegangan uji belitan stator/armatur, 1 menit (T.3.13.8, Tabel 3.26 butir 1 sampai 3). Ulangan uji: 80 %. */
export function machineHvTest(unV: number | null, powerKw: number | null): { volts: number; repeatVolts: number; basis: string } | null {
  if (unV === null || powerKw === null || ![unV, powerKw].every(Number.isFinite) || unV <= 0 || powerKw <= 0) return null;
  let volts: number;
  let basis: string;
  if (powerKw < 1 && unV < 100) { volts = 2 * unV + 500; basis = 'Tabel 3.26 butir 1: 2U + 500 V (< 1 kW dan U < 100 V)'; }
  else if (powerKw < 10000) { volts = Math.max(2 * unV + 1000, 1500); basis = 'Tabel 3.26 butir 2: 2U + 1000 V, minimal 1500 V (< 10.000 kW)'; }
  else if (unV <= 11000) { volts = 2 * unV + 1000; basis = 'Tabel 3.26 butir 3: 2U + 1000 V (≥ 10.000 kW, sampai 11.000 V)'; }
  else return null;
  return { volts, repeatVolts: Math.round(volts * 0.8), basis };
}

/** Tegangan ukur dan tahanan isolasi minimum, di akhir urutan uji (T.3.13.9, Tabel 3.27). Un: tegangan tanpa beban maksimum atau tegangan sistem maksimum. */
export function machineInsulation(unV: number | null): { measureV: number; minMohm: number; basis: string } | null {
  if (unV === null || !Number.isFinite(unV) || unV <= 0 || unV > 15000) return null;
  if (unV <= 250) return { measureV: 2 * unV, minMohm: 1, basis: 'Un ≤ 250 V: ukur 2 × Un, minimal 1 MΩ' };
  if (unV <= 1000) return { measureV: 500, minMohm: 1, basis: '250 < Un ≤ 1000 V: ukur 500 V, minimal 1 MΩ' };
  if (unV <= 7200) return { measureV: 1000, minMohm: unV / 1000 + 1, basis: '1000 < Un ≤ 7200 V: ukur 1000 V, minimal Un/1000 + 1 MΩ' };
  return { measureV: 5000, minMohm: unV / 1000 + 1, basis: '7200 < Un ≤ 15000 V: ukur 5000 V, minimal Un/1000 + 1 MΩ' };
}

export type MotorType = 'induction' | 'dc' | 'dc_series' | 'syn_salient' | 'syn_cyl' | 'windlass';
export type GenDrive = 'own' | 'propulsion' | 'shaft';

/** Uji overload (type test) atau overcurrent (routine test), T.3.13.5. */
export function overloadCriterion(kind: MachineKind, motor: MotorType = 'induction'): string {
  if (kind === 'generator') return '1,5 × arus nominal selama 30 detik';
  const torque: Record<MotorType, string> = {
    induction: '1,6 × torsi nominal selama 15 detik, tanpa stall dan tanpa perubahan kecepatan mendadak',
    dc: '1,6 × torsi nominal selama 15 detik, tanpa stall dan tanpa perubahan kecepatan mendadak',
    dc_series: '1,6 × torsi nominal selama 15 detik, tanpa stall dan tanpa perubahan kecepatan mendadak',
    syn_salient: '1,5 × torsi nominal selama 15 detik, tanpa lepas sinkron',
    syn_cyl: '1,35 × torsi nominal selama 15 detik, tanpa lepas sinkron',
    windlass: '1,5 × torsi nominal selama 2 menit (motor windlass)',
  };
  const current = motor === 'induction' || motor === 'syn_salient' || motor === 'syn_cyl' ? '; arus: 1,5 × nominal minimal 2 menit (motor AC)' : motor === 'dc' || motor === 'dc_series' ? '; arus: 1,5 × nominal selama 60 detik pada kecepatan full-field tertinggi (mesin komutator)' : '';
  return `${torque[motor]}${current}. Arus pada torsi 2 × nominal diukur dan dicantumkan di rating plate`;
}

/** Uji overspeed 2 menit (T.3.13.7). */
export function overspeedCriterion(kind: MachineKind, o: { drive?: GenDrive; motor?: MotorType; variableSpeed?: boolean }): string {
  if (kind === 'generator') {
    if (o.drive === 'propulsion') return '1,25 × kecepatan nominal selama 2 menit (generator dari penggerak utama, tidak di main shafting)';
    if (o.drive === 'shaft') return 'Shaft generator di main shafting yang tidak praktis diuji: bukti perhitungan kekuatan mekanik';
    return '1,2 × kecepatan nominal selama 2 menit (generator dengan penggerak sendiri)';
  }
  if (o.motor === 'dc_series') return '1,2 × kecepatan maksimum di rating plate, minimal 1,5 × kecepatan nominal, selama 2 menit';
  if (o.variableSpeed) return '1,2 × kecepatan tanpa beban maksimum selama 2 menit (motor kecepatan variabel)';
  return '1,2 × kecepatan tanpa beban selama 2 menit (motor satu kecepatan nominal)';
}

/** Uji hubung singkat generator, T.3.13.6. */
export const SHORT_CIRCUIT_CRITERION = 'Arus ≥ 3 × nominal selama ≥ 2 detik (atau selama waktu tunda trip yang dipasang) tanpa kerusakan, bersama sistem regulator tegangan';

/** Vol.W Sec. 3 Tabel 3.25 (edisi Januari 2027): kenaikan suhu yang diizinkan mesin berpendingin udara pada ambient 45 °C, dalam K. */
export type InsulationClass = 'A' | 'E' | 'B' | 'F' | 'H';
export const INSULATION_CLASSES: InsulationClass[] = ['A', 'E', 'B', 'F', 'H'];
/** Urutan nilai: kelas A, E, B, F1, H1; null = tidak ada di tabel. Metode: R = resistansi, Th = termometer. */
export const TEMP_RISE: { key: string; name: string; method: string; k: (number | null)[] }[] = [
  { key: 'ac', name: 'Belitan AC (no. 1)', method: 'R', k: [55, 70, 75, 100, 120] },
  { key: 'comm', name: 'Belitan komutator (no. 2)', method: 'R', k: [55, 70, 75, 100, 120] },
  { key: 'field', name: 'Belitan medan AC/DC eksitasi DC, selain no. 4 (no. 3)', method: 'R', k: [55, 70, 75, 100, 120] },
  { key: 'cyl', name: 'Belitan medan sinkron rotor silinder (no. 4a)', method: 'R', k: [null, null, 85, 105, 125] },
  { key: 'dcml', name: 'Belitan medan diam mesin DC berlapis banyak (no. 4b)', method: 'R', k: [55, 70, 75, 100, 120] },
  { key: 'lowr', name: 'Belitan medan tahanan rendah / kompensasi berlapis banyak (no. 4c)', method: 'R / Th', k: [55, 70, 75, 95, 115] },
  { key: 'single', name: 'Belitan medan lapis tunggal, permukaan logam terbuka (no. 4d)', method: 'R / Th', k: [60, 75, 85, 105, 125] },
  { key: 'short', name: 'Belitan terisolasi hubung singkat permanen (no. 5)', method: 'Th', k: [55, 70, 75, 95, 115] },
  { key: 'core', name: 'Inti besi dan bagian yang menyentuh belitan (no. 8)', method: 'Th', k: [55, 70, 75, 95, 115] },
  { key: 'slip', name: 'Komutator dan slip ring (no. 9)', method: 'Th', k: [55, 65, 75, 85, 105] },
];
export const BEARING_RISE_K = 45; // no. 10 (plain bearing, diukur di shell bawah atau sump setelah berhenti); no. 11: 45 / 75 (rolling bearing / gemuk khusus)
export const SURFACE_RISE_REF_K = 35; // no. 12 (referensi)
export const TEMP_RISE_AMBIENT_C = 45;
export const HEAT_RUN_REFERENCE_FACTOR = 0.9; // catatan 9 Tabel 3.24: kenaikan suhu acuan minimal 10 % lebih rendah dari Tabel 3.25

/** Batas kenaikan suhu (K) dan nilai acuan (maks. 90 %) untuk satu komponen dan kelas isolasi; null bila tidak ada di tabel. */
export function temperatureRise(key: string, cls: InsulationClass): { limitK: number; referenceK: number; method: string; name: string } | null {
  const row = TEMP_RISE.find((r) => r.key === key);
  const v = row?.k[INSULATION_CLASSES.indexOf(cls)];
  if (!row || v === null || v === undefined) return null;
  return { limitK: v, referenceK: Math.floor(v * HEAT_RUN_REFERENCE_FACTOR * 10) / 10, method: row.method, name: row.name };
}
