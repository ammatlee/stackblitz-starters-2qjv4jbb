/**
 * Kriteria material dan komponen dari Rules for Machinery Installations (Pt.1, Vol.III) edisi Juli 2026.
 * Fungsi murni tanpa tampilan, dipakai checklist komponen di Rumus (Material komponen ITS Part C).
 *
 * Sumber, per bagian:
 *  - Sec. 2 M (kompresor udara): crankshaft, Tabel 2.10 (C1), 2.11 dan 2.12 (Cw)
 *  - Sec. 4 B (poros), Sec. 5 B (roda gigi dan kopling), Sec. 6 B dan Tabel 6.1 (propeller)
 *  - Sec. 8 B (bejana tekan): Tabel 8.1, 8.2, 8.3, butir B.4
 *  - Sec. 11 B dan C (pipa dan valve): Tabel 11.2, 11.3, 11.6, 11.7, 11.8, 11.9, 11.10
 *  - Sec. 14 A (steering gear), D (windlass), F (sistem hidrolik)
 */
import type { PipeClass, PvClass } from './materialProcedures';

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const ok = (...xs: (number | null | undefined)[]) => xs.every((x) => x !== null && x !== undefined && Number.isFinite(x));

// ───────────────────────────── Sertifikat material (Sec. 11 Tabel 11.3) ─────────────────────────────

export type CertType = 'A' | 'B' | 'C';
export const CERT_LABEL: Record<CertType, string> = {
  A: 'A: BKI Material Certificate',
  B: 'B: Manufacturer Inspection Certificate',
  C: 'C: Manufacturer Test Report',
};

export type ValveMaterial = 'steel' | 'cast_steel' | 'nodular' | 'grey' | 'copper' | 'cuni' | 'ht_bronze' | 'aluminium' | 'plastic';
export const VALVE_MATERIAL_LABEL: Record<ValveMaterial, string> = {
  steel: 'Baja (tempa, pelat, bar)',
  cast_steel: 'Baja cor',
  nodular: 'Besi nodular',
  grey: 'Besi kelabu (lamellar)',
  copper: 'Tembaga, kuningan aluminium',
  cuni: 'Paduan tembaga-nikel',
  ht_bronze: 'Perunggu suhu tinggi',
  aluminium: 'Aluminium dan paduannya',
  plastic: 'Plastik',
};

/** Casing valve dan pipa di sisi kapal dan dasar, serta body valve di sekat tubrukan, masuk pipa kelas II (catatan 1 Tabel 11.3). */
export function effectiveClass(cls: PipeClass, shipSideOrCollision: boolean): PipeClass {
  return shipSideOrCollision && cls === 'III' ? 'II' : cls;
}

export type CertResult = { cert: CertType | null; basis: string };

/** Pipa, elbow, fitting: kelas I dan II, DN > 50 sertifikat A, DN ≤ 50 sertifikat B; kelas III sertifikat C. */
export function pipeCertificate(cls: PipeClass | null, dn: number | null): CertResult | null {
  if (cls === null) return null;
  if (cls === 'III') return { cert: 'C', basis: 'Pipa kelas III, semua DN (Tabel 11.3).' };
  if (!ok(dn) || (dn as number) <= 0) return null;
  return (dn as number) > 50
    ? { cert: 'A', basis: 'Pipa kelas I dan II, DN > 50 (Tabel 11.3).' }
    : { cert: 'B', basis: 'Pipa kelas I dan II, DN ≤ 50 (Tabel 11.3).' };
}

/**
 * Valve dan flange (Tabel 11.3). Kelas I dan II menurut material, suhu desain, PB × DN dan DN.
 * Catatan: baris baja ≤ 300 °C di tabel tercetak "PB × DN > 2500 atau DN > 250" untuk A dan "PB × DN ≤ 2500 atau DN ≤ 250" untuk B.
 * Dua kondisi B itu tumpang tindih dengan A bila dibaca \"atau\"; butir Sec. 8 B.4.2 untuk flange tempa memakai \"dan\" (PB × DN ≤ 2500 dan DN ≤ 250), dan itu yang dipakai di sini.
 */
export function valveCertificate(i: { material: ValveMaterial | ''; cls: PipeClass | null; tempC: number | null; pb: number | null; dn: number | null }): CertResult | null {
  const { material, cls, tempC, pb, dn } = i;
  if (!material || cls === null) return null;
  if (cls === 'III') {
    return { cert: 'C', basis: material === 'plastic' ? 'Plastik kelas III: sesuai Type Approval Certificate (Tabel 11.3).' : 'Valve dan flange kelas III, semua DN (Tabel 11.3).' };
  }
  if (material === 'grey') return { cert: null, basis: 'Besi kelabu hanya untuk kelas III (Tabel 11.2, B.2.5).' };
  if (material === 'plastic') return { cert: null, basis: 'Plastik hanya untuk kelas III dengan persetujuan khusus (Tabel 11.2, B.2.6).' };
  if (!ok(tempC, dn) || (dn as number) <= 0) return null;
  const t = tempC as number, d = dn as number;
  const ferrous = material === 'steel' || material === 'cast_steel' || material === 'nodular';
  if (ferrous) {
    if (t > 300) return d > 100 ? { cert: 'A', basis: 'Suhu desain > 300 °C dan DN > 100.' } : { cert: 'B', basis: 'Suhu desain > 300 °C dan DN ≤ 100.' };
    if (!ok(pb)) return null;
    const prod = (pb as number) * d;
    return prod > 2500 || d > 250
      ? { cert: 'A', basis: `Suhu ≤ 300 °C: PB × DN = ${round(prod, 0)}${prod > 2500 ? ' (> 2500)' : ''}${d > 250 ? `, DN ${d} (> 250)` : ''}.` }
      : { cert: 'B', basis: `Suhu ≤ 300 °C: PB × DN = ${round(prod, 0)} (≤ 2500) dan DN ${d} (≤ 250).` };
  }
  if (material === 'copper' || material === 'cuni' || material === 'ht_bronze') {
    if (t > 225) return d > 100 ? { cert: 'A', basis: 'Tembaga dan paduannya, suhu > 225 °C dan DN > 100.' } : { cert: 'B', basis: 'Tembaga dan paduannya, suhu > 225 °C dan DN ≤ 100.' };
  }
  if (material === 'aluminium' && t > 200) return { cert: null, basis: 'Aluminium: batas suhu 200 °C (Tabel 11.2).' };
  if (!ok(pb)) return null;
  const prod = (pb as number) * d;
  return prod > 1500
    ? { cert: 'A', basis: `PB × DN = ${round(prod, 0)} (> 1500).` }
    : { cert: 'B', basis: `PB × DN = ${round(prod, 0)} (≤ 1500).` };
}

// ───────────────────────────── Kesesuaian material valve dan fitting (Tabel 11.2, B.1–B.2) ─────────────────────────────

export type MatLevel = 'ok' | 'syarat' | 'tidak';
export type MatVerdict = { level: MatLevel; notes: string[] };

export function valveMaterialCheck(i: {
  material: ValveMaterial | '';
  cls: PipeClass | null;
  tempC: number | null;
  shipSide?: boolean;
  /** Valve di sekat tubrukan, di tangki BBM atau minyak dengan tekanan statis, atau relief valve. */
  restricted?: boolean;
  a5?: number | null;
}): MatVerdict | null {
  const { material, cls, tempC } = i;
  if (!material || cls === null) return null;
  const notes: string[] = [];
  let level: MatLevel = 'ok';
  const bump = (l: MatLevel) => {
    if (l === 'tidak' || (l === 'syarat' && level === 'ok')) level = l;
  };
  const eff = effectiveClass(cls, Boolean(i.shipSide));
  if (eff !== cls) notes.push('Casing di sisi kapal atau dasar dihitung kelas II (catatan Tabel 11.3).');
  const t = tempC;

  if (material === 'steel' || material === 'cast_steel') {
    if (t !== null && t > 400 && material === 'steel') {
      bump('syarat');
      notes.push('Baja C dan C-Mn tidak dipakai di atas 400 °C kecuali sifat kekuatan setelah 100.000 jam dijamin pabrik baja; bila tidak, baja paduan (B.2.2).');
    }
    if (t !== null && t > 300) notes.push('Di atas 300 °C: material suhu tinggi (Tabel 11.2).');
    if (t !== null && t < -10) notes.push('Di bawah −10 °C: material dengan ketangguhan suhu rendah (Tabel 11.2).');
  } else if (material === 'nodular') {
    notes.push('Hanya grade ferit dengan elongasi A5 minimum 15 % (Tabel 11.2).');
    if (i.a5 !== null && i.a5 !== undefined && Number.isFinite(i.a5) && i.a5 < 15) {
      bump('tidak');
      notes.push(`A5 ${i.a5} % di bawah 15 %.`);
    }
    if (t !== null && t > 350) {
      bump('tidak');
      notes.push('Besi nodular dipakai sampai 350 °C saja (B.2.4).');
    } else if (t !== null && t > 300) {
      bump('syarat');
      notes.push('Di atas 300 °C sampai 350 °C hanya dengan persetujuan khusus BKI (B.2.4).');
    }
    if (i.shipSide) notes.push('Di sisi kapal: nodular ferit sesuai Vol.V dan Load Line Rule 22 (B.2.4).');
  } else if (material === 'grey') {
    if (eff !== 'III') {
      bump('tidak');
      notes.push('Besi kelabu hanya diterima BKI untuk kelas III (B.2.5).');
    }
    if (t !== null && t > 220) {
      bump('tidak');
      notes.push('Besi kelabu tidak untuk media di atas 220 °C (B.2.5).');
    }
    if (i.shipSide || i.restricted) {
      bump('tidak');
      notes.push('Tidak boleh untuk sea valve dan pipa di sisi kapal, valve di sekat tubrukan, valve di tangki BBM dan minyak bertekanan statis, dan relief valve (B.2.5).');
    }
    notes.push('Juga tidak untuk pipa yang kena water hammer, tegangan berat, atau getaran; tidak untuk cargo line kapal kimia (B.2.5).');
  } else if (material === 'copper' || material === 'cuni' || material === 'ht_bronze') {
    const limit = material === 'cuni' ? 300 : material === 'ht_bronze' ? 260 : 200;
    if (t !== null && t > limit) {
      bump('tidak');
      notes.push(`Batas suhu ${limit} °C untuk ${VALVE_MATERIAL_LABEL[material].toLowerCase()} (B.2.3).`);
    }
    if (cls === 'III') notes.push('Untuk air laut dan air basa hanya tembaga dan paduan tahan korosi (Tabel 11.2).');
    notes.push('Periksa titik lebur minimal 925 °C bila kebakaran dapat menyebabkan bocor cairan mudah terbakar atau hilangnya kekedapan (B.1).');
  } else if (material === 'aluminium') {
    bump('syarat');
    notes.push('Hanya dengan persetujuan BKI, sampai 200 °C, dan tidak di sistem pemadam kebakaran (Tabel 11.2).');
    notes.push('Titik lebur di bawah 925 °C: tidak diterima di sistem yang kegagalannya akibat api dapat membocorkan cairan mudah terbakar atau membanjiri kompartemen (B.1).');
    if (t !== null && t > 200) {
      bump('tidak');
      notes.push('Batas suhu 200 °C.');
    }
  } else if (material === 'plastic') {
    if (eff !== 'III') {
      bump('tidak');
      notes.push('Plastik hanya untuk kelas III (Tabel 11.2).');
    } else {
      bump('syarat');
      notes.push('Persetujuan khusus menurut B.2.6 dan Type Approval Certificate.');
    }
  }
  if (eff !== 'III' && (material === 'steel' || material === 'cast_steel' || material === 'nodular' || material === 'copper' || material === 'cuni' || material === 'ht_bronze' || material === 'aluminium')) {
    notes.push('Pabrik casing valve kelas I dan II harus pabrik yang disetujui BKI (B.2.1).');
  }
  return { level, notes };
}

// ───────────────────────────── Bejana tekan (Sec. 8) ─────────────────────────────

export type PvMedium = 'liquefied' | 'refrigerant' | 'steam_air_gas' | 'thermal_oil' | 'fuel_oil' | 'water';
export const PV_MEDIUM_LABEL: Record<PvMedium, string> = {
  liquefied: 'Gas cair (propana, butana), media beracun dan korosif',
  refrigerant: 'Refrigeran',
  steam_air_gas: 'Uap, udara tekan, gas',
  thermal_oil: 'Minyak termal',
  fuel_oil: 'BBM, minyak lumas, fluida hidrolik mudah terbakar',
  water: 'Air, fluida hidrolik tidak mudah terbakar',
};

/** Tabel 8.1. Kelas III dicek lebih dulu, lalu II, sisanya I. Refrigeran: grup 2 kelas I, grup 1 kelas II. */
export function pressureVesselClass(medium: PvMedium | '', pc: number | null, tC: number | null, refrigerantGroup?: 1 | 2 | null): PvClass | null {
  if (!medium) return null;
  if (medium === 'liquefied') return 'I';
  if (medium === 'refrigerant') return refrigerantGroup === 2 ? 'I' : refrigerantGroup === 1 ? 'II' : null;
  if (!ok(pc, tC) || (pc as number) <= 0) return null;
  const p = pc as number, t = tC as number;
  const lim: Record<Exclude<PvMedium, 'liquefied' | 'refrigerant'>, { iii: [number, number]; ii: [number, number] }> = {
    steam_air_gas: { iii: [7, 170], ii: [16, 300] },
    thermal_oil: { iii: [7, 150], ii: [16, 300] },
    fuel_oil: { iii: [7, 60], ii: [16, 150] },
    water: { iii: [16, 200], ii: [40, 300] },
  };
  const l = lim[medium];
  if (p <= l.iii[0] && t <= l.iii[1]) return 'III';
  if (p <= l.ii[0] && t <= l.ii[1]) return 'II';
  return 'I';
}

export type PvMaterialRow = { product: string; I: string; II: string; III: string };
/** Tabel 8.2. Tanda \"—\" berarti tidak disetujui untuk kelas itu. Acuan Sec. = Rules for Materials (Pt.1, Vol.V). */
export const PV_MATERIALS: PvMaterialRow[] = [
  {
    product: 'Pelat, profil, bar baja',
    I: 'Pelat boiler dan bejana tekan (Sec. 4 E); baja suhu rendah (Sec. 4 F); stainless austenitik (Sec. 4 G); baja specially killed (Sec. 4 C), tiap pelat diuji',
    II: 'Sama seperti kelas I untuk Sec. 4 E, F, G; baja struktur umum (Sec. 4 C)¹',
    III: 'Sama seperti kelas I untuk Sec. 4 E, F, G; baja struktur umum (Sec. 4 C)¹ atau baja bangunan kapal (Sec. 4 B)',
  },
  {
    product: 'Pipa',
    I: 'Pipa baja ferit seamless dan las (Sec. 5 B, C); suhu rendah di bawah −10 °C (Sec. 5 D); stainless austenitik (Sec. 5 E)',
    II: 'Sama seperti kelas I',
    III: 'Sama seperti kelas I',
  },
  {
    product: 'Tempa',
    I: 'Tempa (Sec. 6 E); tempa suhu rendah di bawah −10 °C (Sec. 6 F)',
    II: 'Sama seperti kelas I; tempa untuk plant engineering umum (Sec. 6 B)',
    III: 'Sama seperti kelas II',
  },
  {
    product: 'Baut dan mur',
    I: 'Baut plant engineering umum menurut standar yang diakui (mis. DIN 267, ISO 898); baja suhu tinggi untuk desain > 300 °C; baja suhu rendah untuk desain di bawah −10 °C',
    II: 'Sama seperti kelas I',
    III: 'Sama seperti kelas I',
  },
  {
    product: 'Baja cor',
    I: 'Baja cor boiler, bejana tekan, pipa (Sec. 7 D); baja cor suhu tinggi (> 300 °C); baja cor suhu rendah (Sec. 7 E, di bawah −10 °C)',
    II: 'Sama seperti kelas I',
    III: 'Sama seperti kelas I; baja cor untuk aplikasi umum',
  },
  {
    product: 'Besi nodular',
    I: 'Sec. 8 B; hanya grade ferit; grade standar sampai 300 °C; grade khusus sampai 350 °C',
    II: 'Sama seperti kelas I',
    III: 'Sama seperti kelas I',
  },
  { product: 'Besi kelabu', I: '—', II: '—', III: 'Minimal grade GG 20 (Sec. 8 C); tidak boleh untuk bejana di sistem minyak termal' },
  {
    product: 'Paduan tembaga (pipa dan coran)',
    I: 'Sec. 11: paduan Cu-Ni sampai 300 °C; perunggu suhu tinggi sampai 260 °C; lainnya sampai 200 °C',
    II: 'Sama seperti kelas I',
    III: 'Sama seperti kelas I',
  },
  {
    product: 'Paduan aluminium (pelat, pipa, coran)',
    I: 'Sec. 10: suhu desain sampai 200 °C dan hanya dengan persetujuan khusus BKI',
    II: 'Sama seperti kelas I',
    III: 'Sama seperti kelas I',
  },
];
export const PV_MATERIALS_NOTE = '¹ Sebagai pengganti baja struktur tanpa paduan boleh dipakai baja lambung menurut Sec. 4 B (catatan Tabel 8.2).';

export const PV_CERT: Record<PvClass, { cert: CertType; text: string }> = {
  I: { cert: 'A', text: 'BKI Material Certificate (B.4.1): semua bagian bertekanan, kecuali bagian kecil (pad las, reinforcing disc, branch, flange ≤ DN 50) dan kepala valve udara tekan tempa atau rolled' },
  II: { cert: 'B', text: 'Manufacturer Inspection Certificate (B.4.2), asalkan hasil ujinya memenuhi Vol.V' },
  III: { cert: 'C', text: 'Manufacturer Test Report (B.4.3)' },
};

/** Persyaratan menurut kelas, Tabel 8.3. */
export const PV_REQUIREMENTS: { item: string; I: string; II: string; III: string }[] = [
  { item: 'Persetujuan desain dan gambar', I: 'Wajib', II: 'Wajib', III: 'Wajib, kecuali pengecualian A.1' },
  { item: 'Persetujuan bengkel las (Vol.VI Sec. 2)', I: 'Wajib', II: 'Wajib', III: '—' },
  { item: 'Uji prosedur las (Vol.VI Sec. 4)', I: 'Wajib', II: 'Wajib', III: '—' },
  { item: 'Pabrik material disetujui BKI', I: 'Wajib', II: 'Wajib', III: '—' },
  { item: 'Pemeriksaan konstruksi (F.1.1)', I: 'Wajib', II: 'Wajib', III: 'Wajib' },
  { item: 'Uji tekan hidrolik (F.1.1)', I: 'Wajib', II: 'Wajib', III: 'Wajib' },
  { item: 'NDT las (Vol.VI Sec. 10)', I: 'Wajib; radiografi tergantung faktor las v', II: 'Wajib; radiografi tergantung faktor las v', III: 'Wajib; radiografi tergantung faktor las v' },
];

// ───────────────────────────── Pipa: tebal minimum dan tegangan izin (Sec. 11 C) ─────────────────────────────

export type SteelPipeGroup = 'N' | 'M' | 'D';
/** Tabel 11.6: [da dari (mm), s (mm)]. Kelompok D berlaku sampai da 457,2 mm. */
const T116: Record<SteelPipeGroup, [number, number][]> = {
  N: [[10.2, 1.6], [13.5, 1.8], [20, 2.0], [48.3, 2.3], [70, 2.6], [88.9, 2.9], [114.3, 3.2], [133, 3.6], [152.4, 4.0], [177.8, 4.5], [244.5, 5.0], [323.9, 5.6], [406.4, 6.3], [660, 7.1], [762, 8.0], [864, 8.8], [914, 10.0]],
  M: [[21.3, 3.2], [38, 3.6], [51, 4.0], [76.1, 4.5], [117.8, 5.0], [193.7, 5.4], [219.1, 5.9], [244.5, 6.3], [660.4, 7.1], [762, 8.0], [863.6, 8.8], [914.4, 10.0]],
  D: [[38, 6.3], [88.9, 7.1], [114.3, 8.0], [152.4, 8.8]],
};
export const D_GROUP_MAX_DA = 457.2;

/** Tebal minimum pipa baja menurut kelompok N, M, D (Tabel 11.6). Baris \"from\": berlaku untuk da sejak nilai itu. null bila di luar tabel. */
export function steelPipeMinThickness(da: number | null, group: SteelPipeGroup | ''): number | null {
  if (!group || !ok(da) || (da as number) <= 0) return null;
  const d = da as number;
  if (group === 'D' && d > D_GROUP_MAX_DA) return null;
  let s: number | null = null;
  for (const [from, t] of T116[group]) if (d >= from) s = t;
  return s;
}

/** Tabel 11.7: pipa stainless austenitik; baris \"up to\", di atas 406 mm 4,0 mm. */
const T117: [number, number][] = [[17.2, 1.0], [48.3, 1.6], [88.9, 2.0], [168.3, 2.3], [219.1, 2.6], [273.0, 2.9], [406.0, 3.6]];
export function stainlessPipeMinThickness(da: number | null): number | null {
  if (!ok(da) || (da as number) <= 0) return null;
  const hit = T117.find(([upTo]) => (da as number) <= upTo);
  return hit ? hit[1] : 4.0;
}

/** Tabel 11.8: [dari, sampai, tembaga, paduan tembaga]. Diameter di sela rentang memakai baris berikutnya (lebih tebal). */
const T118: [number, number, number, number][] = [
  [8, 10, 1.0, 0.8], [12, 20, 1.2, 1.0], [25, 44.5, 1.5, 1.2], [50, 76.1, 2.0, 1.5], [88.9, 108, 2.5, 2.0],
  [133, 159, 3.0, 2.5], [193.7, 267, 3.5, 3.0], [273, 457.2, 4.0, 3.5], [470, 470, 4.0, 3.5], [508, 508, 4.5, 4.0],
];
export function copperPipeMinThickness(da: number | null, kind: 'copper' | 'alloy'): number | null {
  if (!ok(da) || (da as number) < 8) return null;
  const row = T118.find(([, to]) => (da as number) <= to);
  return row ? (kind === 'copper' ? row[2] : row[3]) : null;
}

export type SteelPipeMaterial = 'carbon' | 'stainless' | 'highyield';
export const SIGMA_AB: Record<SteelPipeMaterial, { label: string; I: [number, number]; II: [number, number] }> = {
  carbon: { label: 'Baja karbon dan paduan', I: [2.7, 1.6], II: [2.7, 1.8] },
  stainless: { label: 'Stainless rolled dan forged', I: [2.4, 1.6], II: [2.4, 1.8] },
  highyield: { label: 'Baja dengan yield > 400 N/mm²', I: [3.0, 1.7], II: [3.0, 1.8] },
};

/** C.2.3.1 a (suhu desain ≤ 350 °C): σperm = terkecil dari Rm,20/A, ReH,t/B, Rp0,2,t/B (A, B dari Tabel 11.10). Kelas II dan III memakai kolom yang sama. */
export function steelSigmaPerm(i: { material: SteelPipeMaterial | ''; cls: PipeClass | null; rm20: number | null; yieldT: number | null; tempC?: number | null }): { sigma: number; byTensile: number; byYield: number } | null {
  if (!i.material || i.cls === null || !ok(i.rm20, i.yieldT)) return null;
  if (i.tempC !== null && i.tempC !== undefined && Number.isFinite(i.tempC) && i.tempC > 350) return null;
  const [A, B] = SIGMA_AB[i.material][i.cls === 'I' ? 'I' : 'II'];
  const byTensile = (i.rm20 as number) / A;
  const byYield = (i.yieldT as number) / B;
  return { sigma: round(Math.min(byTensile, byYield), 1), byTensile: round(byTensile, 1), byYield: round(byYield, 1) };
}

/** Tabel 11.9: σperm tembaga dan paduan (annealed) pada 50 sampai 300 °C; null = tidak ada nilai (suhu di luar batas bahan). */
export const COPPER_SIGMA: Record<string, { label: string; rm: number; v: (number | null)[] }> = {
  cu: { label: 'Tembaga', rm: 215, v: [41, 41, 40, 40, 34, 27.5, 18.5, null, null, null, null] },
  albrass: { label: 'Kuningan aluminium CuZn20Al', rm: 325, v: [78, 78, 78, 78, 78, 51, 24.5, null, null, null, null] },
  cuni5_10: { label: 'CuNi5Fe, CuNi10Fe', rm: 275, v: [68, 68, 67, 65.5, 64, 62, 59, 56, 52, 48, 44] },
  cuni30: { label: 'CuNi30Fe', rm: 365, v: [81, 79, 77, 75, 73, 71, 69, 67, 65.5, 64, 62] },
};
const T119_TEMPS = [50, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300];
/** Interpolasi linier antar suhu (catatan 1 Tabel 11.9). Di bawah 50 °C tabel tidak memberi nilai. */
export function copperSigmaPerm(key: string, tC: number | null): number | null {
  const row = COPPER_SIGMA[key];
  if (!row || !ok(tC)) return null;
  const t = tC as number;
  if (t < 50 || t > 300) return null;
  const i = Math.min(T119_TEMPS.length - 2, Math.floor((t - 50) / 25));
  const a = row.v[i], b = row.v[i + 1];
  if (a === null) return null;
  if (t === T119_TEMPS[i]) return a;
  if (b === null) return null;
  return round(a + ((b - a) * (t - T119_TEMPS[i])) / 25, 2);
}

/** Rumus (1): s = s0 + c + b; s0 = da·pc / (20·σperm·v + pc); b = 0,4 · (da/R) · s0 untuk pipa yang ditekuk (rumus 2). */
export function pipeWallThickness(i: { da: number | null; pc: number | null; sigma: number | null; v?: number | null; c?: number | null; bendRadius?: number | null }): { s0: number; b: number; s: number } | null {
  if (!ok(i.da, i.pc, i.sigma) || (i.da as number) <= 0 || (i.pc as number) <= 0 || (i.sigma as number) <= 0) return null;
  const v = i.v !== null && i.v !== undefined && Number.isFinite(i.v) && i.v > 0 ? i.v : 1;
  const c = i.c !== null && i.c !== undefined && Number.isFinite(i.c) && i.c >= 0 ? i.c : 0;
  const s0 = ((i.da as number) * (i.pc as number)) / (20 * (i.sigma as number) * v + (i.pc as number));
  const b = i.bendRadius !== null && i.bendRadius !== undefined && Number.isFinite(i.bendRadius) && i.bendRadius > 0 ? (0.4 * (i.da as number) * s0) / i.bendRadius : 0;
  return { s0: round(s0, 3), b: round(b, 3), s: round(s0 + c + b, 3) };
}

// ───────────────────────────── Roda gigi dan kopling (Sec. 5 B) ─────────────────────────────

/** Kecepatan keliling [m/s] dari diameter [mm] dan putaran [rpm]. */
export const peripheralSpeed = (dMm: number | null, rpm: number | null): number | null => (ok(dMm, rpm) && (dMm as number) > 0 && (rpm as number) > 0 ? round((Math.PI * (dMm as number) * (rpm as number)) / 60000, 2) : null);
/** Catatan kaki Sec. 5 B: roda gigi besi cor umumnya maks. 60 m/s; clamp atau mangkuk kopling besi cor maks. 40 m/s. */
export const CAST_IRON_SPEED_LIMIT = { gear: 60, coupling: 40 } as const;

export type GearMaterial = 'forged' | 'rolled' | 'welded' | 'nodular' | 'grey';
export const GEAR_MATERIAL_LABEL: Record<GearMaterial, string> = {
  forged: 'Baja tempa',
  rolled: 'Baja rolled bar',
  welded: 'Pelat baja las, hub baja atau baja cor',
  nodular: 'Besi nodular',
  grey: 'Besi kelabu',
};

/** Sec. 5 B.1.1 dan B.1.3. Pinion, roda, dan rim gear propulsi utama dianjurkan baja tempa; bar rolled hanya untuk poros polos tanpa flange. */
export function gearMaterialCheck(i: { material: GearMaterial | ''; part: 'shaft' | 'pinion' | 'wheelBody'; speed: number | null }): MatVerdict | null {
  if (!i.material) return null;
  const notes: string[] = ['Persyaratan material roda gigi mengikuti juga ISO 6336 bagian 5 (B.1.1).'];
  let level: MatLevel = 'ok';
  if (i.material === 'rolled' && i.part !== 'shaft') {
    level = 'tidak';
    notes.push('Baja rolled bar hanya untuk poros polos tanpa flange (B.1.1).');
  }
  if ((i.material === 'grey' || i.material === 'nodular') && i.part !== 'wheelBody') {
    level = 'tidak';
    notes.push('Besi cor hanya untuk badan roda gigi (wheel body), bukan poros atau pinion (B.1.1).');
  }
  if (i.material === 'grey') {
    if (i.speed !== null && i.speed > CAST_IRON_SPEED_LIMIT.gear) {
      level = 'tidak';
      notes.push(`Kecepatan keliling ${i.speed} m/s melebihi 60 m/s untuk roda besi cor.`);
    } else notes.push('Kecepatan keliling roda besi cor umumnya maks. 60 m/s.');
  }
  if (i.material === 'forged' && i.part === 'wheelBody') notes.push('Roda dan rim propulsi utama dianjurkan dari baja tempa.');
  return { level, notes };
}

export type CouplingKind = 'main' | 'genset' | 'aux';
export type CouplingMaterial = 'steel' | 'cast_steel' | 'nodular' | 'grey' | 'alu';
export const COUPLING_MATERIAL_LABEL: Record<CouplingMaterial, string> = {
  steel: 'Baja',
  cast_steel: 'Baja cor',
  nodular: 'Besi nodular (matriks dominan ferit)',
  grey: 'Besi kelabu',
  alu: 'Paduan aluminium cor',
};

/** Sec. 5 B.1.2 dan B.1.4. */
export function couplingMaterialCheck(i: { kind: CouplingKind | ''; material: CouplingMaterial | ''; speed: number | null; externalLight: boolean }): MatVerdict | null {
  if (!i.kind || !i.material) return null;
  const notes: string[] = [];
  let level: MatLevel = 'ok';
  const cast = i.material === 'grey' || i.material === 'alu';
  if (i.kind === 'main') {
    if (cast && !i.externalLight) {
      level = 'tidak';
      notes.push('Kopling propulsi utama: baja, baja cor, atau besi nodular ferit. Besi kelabu atau aluminium cor hanya untuk komponen luar berbeban ringan dan rotor atau casing hydraulic slip coupling (B.1.2).');
    } else if (cast) notes.push('Diterima hanya untuk komponen luar berbeban ringan, rotor, dan casing hydraulic slip coupling (B.1.2).');
  } else if (i.kind === 'genset') {
    if (i.material === 'grey' || i.material === 'alu') {
      level = 'tidak';
      notes.push('Genset: badan kopling dianjurkan besi nodular ferit, baja, atau baja cor agar tahan torsi kejut hubung singkat (B.1.4).');
    }
  } else if (i.material === 'alu' && !i.externalLight) {
    level = 'tidak';
    notes.push('Kopling fleksibel mesin bantu esensial: besi kelabu diterima; aluminium hanya untuk badan kopling luar (B.1.4).');
  }
  if (i.material === 'grey') {
    if (i.speed !== null && i.speed > CAST_IRON_SPEED_LIMIT.coupling) {
      level = 'tidak';
      notes.push(`Kecepatan keliling ${i.speed} m/s melebihi 40 m/s untuk clamp atau mangkuk besi cor.`);
    } else notes.push('Kecepatan keliling clamp atau mangkuk besi cor umumnya maks. 40 m/s.');
  }
  if (i.kind !== 'aux') notes.push('Material uji menurut Vol.V; pabrik dan BKI menyetujui sertifikatnya (B.2).');
  else notes.push('Cukup bukti material komponen utama, boleh Manufacturer Inspection Certificate pabrik baja (B.2).');
  return { level, notes };
}

// ───────────────────────────── Poros (Sec. 4 B) dan propeller (Sec. 6) ─────────────────────────────

/** Sec. 4 B.1: Rm yang dipakai menghitung Cw tidak melebihi nilai ini. */
export const SHAFT_RM_CAP = { propeller: 600, carbon: 760, alloy: 800 } as const;
export const SHAFT_RM_RANGE = { min: 400, max: 800 } as const;
/** Sec. 4 B.3: baja paduan untuk intermediate shaft dengan Rm di atas 800 dan di bawah 950 butuh persetujuan khusus. */
export const SHAFT_SPECIAL_RM = { above: 800, below: 950 } as const;

/** Tabel 6.1: nilai Cw material propeller (N/mm²). Padanan nama grade Vol.V untuk baja cor stainless perlu dikonfirmasi. */
export const PROPELLER_CW: { id: string; desc: string; cw: number }[] = [
  { id: 'Cu 1', desc: 'Cast manganese brass', cw: 440 },
  { id: 'Cu 2', desc: 'Cast manganese nickel brass', cw: 440 },
  { id: 'Cu 3', desc: 'Cast nickel aluminium bronze', cw: 590 },
  { id: 'Cu 4', desc: 'Cast manganese aluminium bronze', cw: 630 },
  { id: 'Fe 1', desc: 'Unalloyed cast steel', cw: 440 },
  { id: 'Fe 2', desc: 'Low-alloy cast steel', cw: 440 },
  { id: 'Fe 3', desc: 'Martensitic cast chrome steel 13/1-6', cw: 600 },
  { id: 'Fe 4', desc: 'Martensitic cast chrome steel 17/4', cw: 600 },
  { id: 'Fe 5', desc: 'Ferritic-austenitic cast steel 24/8', cw: 600 },
  { id: 'Fe 6', desc: 'Austenitic cast steel 18/8-11', cw: 500 },
];
/** Sec. 6 B.1: propeller dari paduan tembaga atau baja cor tahan air laut dengan Rm minimum 440 N/mm². */
export const PROPELLER_MIN_RM = 440;
/** Tabel 6.3 (IACS UR K3): E [N/mm²], ν, α [1/°C], untuk hitungan pull-up kerucut propeller. */
export const PROPELLER_ELASTIC = [
  { material: 'Baja', E: 205000, nu: 0.29, alpha: 12.0e-6 },
  { material: 'Paduan tembaga Cu1 dan Cu2', E: 105000, nu: 0.33, alpha: 17.5e-6 },
  { material: 'Paduan tembaga Cu3 dan Cu4', E: 115000, nu: 0.33, alpha: 17.5e-6 },
];

// ───────────────────────────── Kompresor udara, crankshaft (Sec. 2 M.3) ─────────────────────────────

/** Tabel 2.10: C1 menurut jumlah silinder z. */
export const COMPRESSOR_C1: [string, number][] = [['1', 1.0], ['2', 1.1], ['4', 1.2], ['6', 1.3], ['≥ 8', 1.4]];
/** Tabel 2.11: Cw poros baja menurut Rm (¹ hanya crankshaft drop-forged). */
export const COMPRESSOR_CW_STEEL: { rm: string; cw: number }[] = [
  { rm: '400', cw: 1.03 }, { rm: '440', cw: 0.94 }, { rm: '480', cw: 0.91 }, { rm: '520', cw: 0.85 }, { rm: '560', cw: 0.79 },
  { rm: '600', cw: 0.77 }, { rm: '640', cw: 0.74 }, { rm: '≥ 680', cw: 0.7 }, { rm: '720 (drop-forged)', cw: 0.66 }, { rm: '≥ 760 (drop-forged)', cw: 0.64 },
];
/** Tabel 2.12: Cw poros besi nodular. */
export const COMPRESSOR_CW_NODULAR: { rm: string; cw: number }[] = [
  { rm: '370', cw: 1.2 }, { rm: '400', cw: 1.1 }, { rm: '500', cw: 1.08 }, { rm: '600', cw: 0.98 }, { rm: '700', cw: 0.94 }, { rm: '≥ 800', cw: 0.9 },
];
/** Faktor susunan silinder f (M.3.1). */
export const COMPRESSOR_F: [string, number][] = [['Segaris', 1.0], ['V atau W, 90°', 1.2], ['V atau W, 60°', 1.5], ['V atau W, 45°', 1.8]];

/** Diameter pin dan journal minimum: dk = 0,126 · ∛(D² · pc · C1 · Cw · (2H + f · L)) [mm]; pc sampai 40 bar. */
export function compressorCrankDiameter(i: { d: number | null; pc: number | null; c1: number | null; cw: number | null; h: number | null; f: number | null; l: number | null }): number | null {
  if (!ok(i.d, i.pc, i.c1, i.cw, i.h, i.f, i.l)) return null;
  const p = i as { d: number; pc: number; c1: number; cw: number; h: number; f: number; l: number };
  if (p.d <= 0 || p.pc <= 0 || p.h <= 0 || p.l <= 0) return null;
  return round(0.126 * Math.cbrt(p.d * p.d * p.pc * p.c1 * p.cw * (2 * p.h + p.f * p.l)), 1);
}

/** Diameter silinder ekuivalen D untuk kompresor dua tahap dengan piston diferensial. */
export function compressorEquivalentBore(mode: 'single' | 'fig218' | 'fig219', dHd: number | null, dNd?: number | null): number | null {
  if (!ok(dHd) || (dHd as number) <= 0) return null;
  if (mode === 'single') return dHd;
  if (mode === 'fig218') return round(1.4 * (dHd as number), 2);
  if (!ok(dNd) || (dNd as number) <= (dHd as number)) return null;
  return round(Math.sqrt((dNd as number) ** 2 - (dHd as number) ** 2), 2);
}

// ───────────────────────────── Steering gear dan sistem hidrolik (Sec. 14) ─────────────────────────────

/** Sec. 14 A.3.1.1: komponen penerus gaya ke rudder stock dan casing bertekanan dari baja cor atau material ulet yang disetujui. */
export const STEERING_CAST = { minElongation: 12, maxRm: 650 } as const;

export function steeringCastCheck(rm: number | null, elongation: number | null): { ok: boolean; issues: string[] } | null {
  if (!ok(rm, elongation)) return null;
  const issues: string[] = [];
  if ((elongation as number) < STEERING_CAST.minElongation) issues.push(`Elongasi ${elongation} % di bawah ${STEERING_CAST.minElongation} %.`);
  if ((rm as number) > STEERING_CAST.maxRm) issues.push(`Rm ${rm} N/mm² melebihi ${STEERING_CAST.maxRm} N/mm².`);
  return { ok: issues.length === 0, issues };
}

/** Sec. 14 A.6.2 (5): pp = 1,5 · pc; di atas 200 bar tidak perlu melebihi pc + 100 bar. Berlaku juga untuk windlass (D.5.2), rudder propeller, thruster, dan sistem hidrolik (F.7.2). */
export function hydraulicComponentTestPressure(pc: number | null): { bar: number; basis: string } | null {
  if (!ok(pc) || (pc as number) <= 0) return null;
  const p = pc as number;
  if (p > 200) {
    const bar = Math.min(1.5 * p, p + 100);
    return { bar: round(bar), basis: 'pp = 1,5 × pc; di atas 200 bar tidak perlu melebihi pc + 100 bar.' };
  }
  return { bar: round(1.5 * p), basis: 'pp = 1,5 × pc.' };
}

export const STEERING = {
  main: { angle: 35, timeToOpposite: 28, openingAngle: 30 },
  aux: { angle: 15, timeS: 60, speedFraction: 0.5, minKnots: 7 },
  manualMain: { maxStockMm: 120, maxTurns: 25, maxForceN: 200 },
  manualAux: { maxStockMm: 230, refReH: 235 },
} as const;

/** A.4.3.1: steering gear bantu diuji pada 50 % kecepatan maksimum kapal, minimum 7 knot. */
export const auxSteeringTrialSpeed = (vMaxKn: number | null): number | null => (ok(vMaxKn) && (vMaxKn as number) > 0 ? round(Math.max(STEERING.aux.speedFraction * (vMaxKn as number), STEERING.aux.minKnots), 1) : null);

/** A.4.2.1: kapal tanker, kimia, gas ≥ 10.000 GT dan kapal lain ≥ 70.000 GT wajib dua power unit identik atau lebih. */
export function steeringNeedsTwoPowerUnits(kind: 'tanker' | 'other' | '', gt: number | null): boolean | null {
  if (!kind || !ok(gt) || (gt as number) <= 0) return null;
  return kind === 'tanker' ? (gt as number) >= 10000 : (gt as number) >= 70000;
}

/** Sec. 14 D.2.1.2: material cable lifter dan chain pulley. Diameter maks. rantai (mm) untuk besi nodular dan besi kelabu menurut grade KI 1, 2, 3. */
export const CABLE_LIFTER_IRON = {
  nodular: { 1: 50, 2: 42, 3: 35 },
  grey: { 1: 30, 2: 25, 3: 21 },
} as const;

export function cableLifterMaterial(material: 'cast_steel' | 'nodular' | 'grey' | '', chainD: number | null, grade: 1 | 2 | 3 | null): MatVerdict | null {
  if (!material) return null;
  if (material === 'cast_steel') return { level: 'ok', notes: ['Cable lifter dan chain pulley umumnya baja cor (D.2.1.2).'] };
  if (!ok(chainD) || grade === null) return null;
  const limit = CABLE_LIFTER_IRON[material][grade];
  const d = chainD as number;
  if (d <= limit) return { level: 'ok', notes: [`Rantai ${d} mm grade KI ${grade} ≤ ${limit} mm: ${material === 'nodular' ? 'besi nodular' : 'besi kelabu'} diterima (D.2.1.2).`] };
  return material === 'nodular'
    ? { level: 'syarat', notes: [`Di atas ${limit} mm untuk grade KI ${grade}: besi nodular hanya dengan kesepakatan BKI (D.2.1.2).`] }
    : { level: 'tidak', notes: [`Di atas ${limit} mm untuk grade KI ${grade}: besi kelabu tidak diterima (D.2.1.2).`] };
}

// ───────────────────────────── Kelas pipa dan korosi (Sec. 11 A.3, C.2.6, C.2.7) ─────────────────────────────

export type PipeMedium = 'toxic' | 'corrosive_flammable' | 'steam' | 'thermal_oil' | 'water_air' | 'fuel_oil' | 'cargo_oil' | 'cargo_gas_chem' | 'refrigerant' | 'open_ended';
export const PIPE_MEDIUM_LABEL: Record<PipeMedium, string> = {
  toxic: 'Media beracun',
  corrosive_flammable: 'Media korosif; mudah terbakar di atas flash point atau flash point ≤ 60 °C; gas cair',
  steam: 'Uap',
  thermal_oil: 'Minyak termal',
  water_air: 'Udara, gas, hidrolik tak mudah terbakar, air umpan, kondensat, air pendingin laut dan tawar, brine, urea SCR',
  fuel_oil: 'BBM, minyak lumas, hidrolik mudah terbakar',
  cargo_oil: 'Pipa kargo kapal tanker minyak',
  cargo_gas_chem: 'Pipa kargo dan venting kapal gas dan kimia',
  refrigerant: 'Refrigeran',
  open_ended: 'Pipa terbuka tanpa shutoff (drain, vent, overflow, blowdown)',
};

/** Tabel 11.1. Kelas II untuk media korosif dan mudah terbakar mungkin dengan pengaman khusus (catatan 1), tidak dihitung di sini. */
export function pipeClassFor(medium: PipeMedium | '', pr: number | null, tC: number | null): PipeClass | null {
  if (!medium) return null;
  if (medium === 'toxic' || medium === 'corrosive_flammable' || medium === 'cargo_gas_chem') return 'I';
  if (medium === 'cargo_oil' || medium === 'open_ended') return 'III';
  if (medium === 'refrigerant') return 'II';
  if (!ok(pr, tC) || (pr as number) <= 0) return null;
  const p = pr as number, t = tC as number;
  const lim = { steam: [16, 300, 7, 170], thermal_oil: [16, 300, 7, 150], water_air: [40, 300, 16, 200], fuel_oil: [16, 150, 7, 60] }[medium];
  if (p > lim[0] || t > lim[1]) return 'I';
  return p <= lim[2] && t <= lim[3] ? 'III' : 'II';
}

/** Tabel 11.11a dan 11.11b: korosi c (mm) per sistem. Dapat dikurangi maks. 50 % bila terlindung dengan persetujuan BKI. */
export const CORROSION_ALLOWANCE: { key: string; label: string; c: number }[] = [
  { key: 'sh', label: 'Baja: uap panas lanjut', c: 0.3 }, { key: 'sat', label: 'Baja: uap jenuh', c: 0.8 }, { key: 'coil', label: 'Baja: koil pemanas uap di tangki kargo', c: 2.0 },
  { key: 'fwc', label: 'Baja: air umpan, sirkuit tertutup', c: 0.5 }, { key: 'fwo', label: 'Baja: air umpan, sirkuit terbuka', c: 1.5 }, { key: 'bd', label: 'Baja: blowdown boiler', c: 1.5 },
  { key: 'air', label: 'Baja: udara tekan', c: 1.0 }, { key: 'oil', label: 'Baja: minyak hidrolik dan minyak lumas', c: 0.3 }, { key: 'fuel', label: 'Baja: BBM', c: 1.0 },
  { key: 'cargo', label: 'Baja: minyak kargo', c: 2.0 }, { key: 'r1', label: 'Baja: refrigeran grup 1', c: 0.3 }, { key: 'r2', label: 'Baja: refrigeran grup 2', c: 0.5 },
  { key: 'sw', label: 'Baja: air laut', c: 3.0 }, { key: 'fw', label: 'Baja: air tawar', c: 0.8 },
  { key: 'cu', label: 'Tembaga, kuningan, dan sejenisnya; Cu-Sn tanpa timbal', c: 0.8 }, { key: 'cusn', label: 'Cu-Ni dengan Ni ≥ 10 %', c: 0.5 },
];

/** C.2.7 (3): tolerance allowance t = s0 / (1 − |a|/100), a toleransi negatif tebal (%). */
export const toleranceAllowance = (s0: number | null, aPct: number | null): number | null => (ok(s0, aPct) && (s0 as number) > 0 && Math.abs(aPct as number) < 100 ? round((s0 as number) / (1 - Math.abs(aPct as number) / 100), 3) : null);

// ───────────────────────────── Pipa BBM, pipa udara, dan uji tekan pipa (Sec. 11 B.4, Q) ─────────────────────────────

/** Tabel 11.4: tekanan desain pipa BBM. PB ≤ 7 bar: terbesar dari 3 bar dan PB. PB > 7 bar: suhu ≤ 60 °C terbesar dari 14 bar dan PB; suhu > 60 °C sama dengan PB. */
export function fuelPipeDesignPressure(pb: number | null, tC: number | null): number | null {
  if (!ok(pb, tC) || (pb as number) <= 0) return null;
  const p = pb as number;
  if (p <= 7) return Math.max(3, p);
  return (tC as number) <= 60 ? Math.max(14, p) : p;
}

export type AirPipeGroup = 'A' | 'B' | 'C';
/** Tabel 11.22b: [da sampai (mm), A, B, C]. Diameter di sela baris memakai baris berikutnya. */
const T1122B: [number, number, number, number][] = [
  [82.5, 4.5, 7.1, 6.3], [88.9, 4.5, 8, 6.3], [114.3, 4.5, 8, 7.1], [139.7, 4.5, 8.8, 8], [152.4, 4.5, 10, 8.8],
  [177.8, 5, 10, 8.8], [193.7, 5.4, 12.5, 8.8], [219.1, 5.9, 12.5, 8.8], [457.2, 6.3, 12.5, 8.8],
];
/** Tebal minimum pipa udara, overflow, sounding, dan sanitary menurut kelompok A, B, C (kelompok dipilih dari Tabel 11.22a). null bila da di luar 38 sampai 457,2 mm. */
export function airPipeMinThickness(da: number | null, group: AirPipeGroup | ''): number | null {
  if (!group || !ok(da) || (da as number) < 38) return null;
  const row = T1122B.find(([to]) => (da as number) <= to);
  return row ? row[group === 'A' ? 1 : group === 'B' ? 2 : 3] : null;
}

/** B.4.2.1: pp = 1,5 · pc. Baja di atas 300 °C: pp = 1,5 · pc · σperm(100 °C) / σperm(t), tidak lebih dari 2 · pc. Berlaku kelas I dan II serta uap, air umpan, udara tekan, dan BBM dengan PR > 3,5 bar. */
export function pipeHydroTestPressure(i: { pc: number | null; sigma100?: number | null; sigmaT?: number | null; tempC?: number | null; steel?: boolean }): { bar: number; basis: string } | null {
  if (!ok(i.pc) || (i.pc as number) <= 0) return null;
  const pc = i.pc as number;
  if (i.steel && i.tempC !== null && i.tempC !== undefined && i.tempC > 300) {
    if (!ok(i.sigma100, i.sigmaT) || (i.sigmaT as number) <= 0) return null;
    const raw = 1.5 * pc * ((i.sigma100 as number) / (i.sigmaT as number));
    const bar = Math.min(raw, 2 * pc);
    return { bar: round(bar), basis: `Suhu > 300 °C: 1,5 · pc · σperm(100)/σperm(t) = ${round(raw)} bar, dibatasi 2 · pc${raw > 2 * pc ? ' (batas berlaku)' : ''}; boleh 1,5 · pc dengan persetujuan BKI untuk bend dan T-piece.` };
  }
  return { bar: round(1.5 * pc), basis: 'pp = 1,5 · pc.' };
}

/** B.4.3.2: koil pemanas di tangki dan pipa BBM diuji tidak kurang dari 1,5 · PR dan tidak kurang dari 4 bar. */
export const heatingCoilTestPressure = (pr: number | null): number | null => (ok(pr) && (pr as number) > 0 ? round(Math.max(1.5 * (pr as number), 4)) : null);

// ───────────────────────────── Kelompok tebal pipa baja menurut sistem dan lokasi (Sec. 11 Tabel 11.5, 11.22a) ─────────────────────────────

export const T115_SYSTEMS = [
  'Bilge', 'Ballast', 'Air laut', 'BBM', 'Minyak lumas', 'Minyak termal', 'Uap', 'Kondensat', 'Air umpan', 'Air minum', 'Air pendingin tawar', 'Udara tekan', 'Hidrolik',
] as const;
export const T115_LOCATIONS = [
  'Kamar mesin', 'Cofferdam / ruang kosong', 'Palka kargo', 'Tangki ballast', 'Tangki BBM dan changeover', 'Tangki air pendingin tawar', 'Tangki minyak lumas', 'Tangki minyak hidrolik',
  'Tangki air minum', 'Tangki minyak termal', 'Tangki kondensat dan air umpan', 'Akomodasi', 'Tangki kargo kapal tanker', 'Cofferdam kapal tanker', 'Kamar pompa kargo', 'Geladak cuaca',
] as const;

/** M, N, D = kelompok tebal; X = pipa tidak boleh dipasang; − = hanya dengan persetujuan khusus BKI; F1 = lihat Sec. 15 B.4.3. Per lokasi, 13 sistem sesuai urutan T115_SYSTEMS. Dibaca dari gambar Tabel 11.5; sel gabungan diperiksa satu per satu. */
type Cell = 'M' | 'N' | 'D' | 'X' | '-' | 'F1';
const col = (s: string): Cell[] => s.split(' ').map((c) => c as Cell);
const T115: Cell[][] = [
  col('M M M N N N N N N N N N N'), // kamar mesin
  col('M M M M M M M M M M M M M'), // cofferdam, ruang kosong
  col('M D D D - M M M M M M M M'), // palka kargo
  col('D M M D X M M M X X X M M'), // tangki ballast
  col('D D D N X M M M X X D M M'), // tangki BBM dan changeover
  col('X X X X X M M M X X N M X'), // tangki air pendingin tawar
  col('X X X X N M M M X X D M X'), // tangki minyak lumas
  col('X X X X - - - - X X X N N'), // tangki minyak hidrolik
  col('X X X X X X X X X N X X X'), // tangki air minum
  col('X X X X X N X X X X X N X'), // tangki minyak termal
  col('X X X X X X N N N X X X X'), // tangki kondensat dan air umpan
  col('M X M X X X N N X N X N X'), // akomodasi (air laut: pipa pembuangan air laut, Sec. 11 T)
  col('X F1 X X X M M M X X X X N'), // tangki kargo kapal tanker
  col('M - - - - - - - X X - N N'), // cofferdam kapal tanker
  col('M M M - - N N N X X - N N'), // kamar pompa kargo
  col('- N N N N N N N N N N N N'), // geladak cuaca
];

export type PipeGroupResult = { group: SteelPipeGroup | null; text: string };
export function pipeGroupFor(system: number | null, location: number | null): PipeGroupResult | null {
  if (system === null || location === null || !Number.isInteger(system) || !Number.isInteger(location)) return null;
  const cell = T115[location]?.[system];
  if (!cell) return null;
  if (cell === 'M' || cell === 'N' || cell === 'D') return { group: cell, text: `Kelompok ${cell}` };
  if (cell === 'X') return { group: null, text: 'Pipa tidak boleh dipasang di lokasi ini' };
  if (cell === '-') return { group: null, text: 'Hanya dengan persetujuan khusus BKI' };
  return { group: null, text: 'Lihat Sec. 15 B.4.3' };
}

export type AirPipeLocation = 'same_tanks' | 'other_tanks' | 'above_weather' | 'below_weather' | 'cargo_holds' | 'machinery';
export const AIR_PIPE_LOCATION_LABEL: Record<AirPipeLocation, string> = {
  same_tanks: 'Pipa udara, overflow, sounding: tangki dengan media sama',
  other_tanks: 'Pipa udara, overflow, sounding: tangki dengan media berbeda',
  above_weather: 'Pipa udara, overflow, sounding: di atas geladak cuaca',
  below_weather: 'Pipa udara, overflow, sounding: di bawah geladak cuaca',
  cargo_holds: 'Pipa udara, overflow, sounding: palka kargo',
  machinery: 'Pipa udara, overflow, sounding: kamar mesin',
};
/** Tabel 11.22a, baris pipa udara, overflow, dan sounding (baris pembuangan dan sanitary tetap dipilih manual dari tabel). */
export const airPipeGroupFor = (loc: AirPipeLocation | ''): AirPipeGroup | null => (loc === '' ? null : ({ same_tanks: 'A', other_tanks: 'C', above_weather: 'C', below_weather: 'A', cargo_holds: 'A', machinery: 'A' } as const)[loc]);
