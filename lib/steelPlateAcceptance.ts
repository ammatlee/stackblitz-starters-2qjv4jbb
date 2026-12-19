/**
 * Kriteria penerimaan pelat baja kapal (ITS C-H01E): normal strength, higher strength, dan high strength.
 * Sumber: Rules for Materials (Pt.1, Vol.V) edisi Juli 2026, Sec. 4 Tabel 4.2, 4.3, 4.7, 4.8 dan Sec. 4 B.6.3, B.6.4 (normal dan higher strength);
 * Tabel 4.4 (Ceq baja higher strength TM-rolled), Tabel 4.11, 4.12, 4.13, 4.14, 4.15 dan D.3.2, D.4.8.2 (high strength, yield 420 sampai 960 N/mm²).
 * Tabel 4.11, 4.12, dan 4.14 direvisi dan baru berlaku untuk kapal yang dikontrak, atau permohonan sertifikasi produk bajanya,
 * pada atau setelah 1 Januari 2027. Angka yang tampil adalah edisi Juli 2026; edisi sebelumnya belum ada di tangan.
 */
import { num } from './classValidity/dateUtils';
import type { AccCtx, AccGrade, AccParam, AcceptanceSet, Req, Resolved } from './materialAcceptance';

const C = (key: string, label: string, req: Req, extra: Partial<AccParam> = {}): AccParam => ({ key, label, unit: '%', req, ...extra });

const tOf = (ctx: AccCtx): number | null => {
  const v = num(ctx.t ?? '');
  return v !== null && v > 0 ? v : null;
};

/** 0: t ≤ 50; 1: 50 < t ≤ 70; 2: 70 < t ≤ 100; null di luar tabel. */
const band = (t: number): 0 | 1 | 2 | null => (t <= 50 ? 0 : t <= 70 ? 1 : t <= 100 ? 2 : null);

/** Elongasi A200 (specimen pelat datar) menurut tebal; kolom batas atas 5, 10, 15, 20, 25, 30, 40, 50 mm. */
const A200_UPPER = [5, 10, 15, 20, 25, 30, 40, 50];
const A200: Record<string, number[]> = {
  normal: [14, 16, 17, 18, 19, 20, 21, 22],
  '32': [14, 16, 17, 18, 19, 20, 21, 22],
  '36': [13, 15, 16, 17, 18, 19, 20, 21],
  '40': [12, 14, 15, 16, 17, 18, 19, 20],
};

export function a200For(strength: 'normal' | '32' | '36' | '40', t: number): number | null {
  if (!(t > 0) || t > 50) return null;
  const i = A200_UPPER.findIndex((u) => t <= u);
  return A200[strength][i];
}

const KV_NORMAL: Record<string, [number | null, number | null][]> = {
  'KI-A': [[null, null], [34, 24], [41, 27]],
  'KI-B': [[27, 20], [34, 24], [41, 27]],
  'KI-D': [[27, 20], [34, 24], [41, 27]],
  'KI-E': [[27, 20], [34, 24], [41, 27]],
};
const TEMP_NORMAL: Record<string, number> = { 'KI-A': 20, 'KI-B': 0, 'KI-D': -20, 'KI-E': -40 };

const KV_HIGHER: Record<string, [number, number][]> = {
  '32': [[31, 22], [38, 26], [46, 31]],
  '36': [[34, 24], [41, 27], [50, 34]],
  '40': [[39, 26], [46, 31], [55, 37]],
};
const TEMP_HIGHER: Record<string, number> = { A: 0, D: -20, E: -40, F: -60 };

/** Tabel 4.4: Ceq maksimum baja higher strength TM-rolled sampai tebal 100 mm: [t ≤ 50, 50 < t ≤ 100]. */
export const CEQ_TM_HIGHER: Record<'32' | '36' | '40', [number, number]> = { '32': [0.36, 0.38], '36': [0.38, 0.4], '40': [0.4, 0.42] };

/** Tabel 4.15: elongasi A200 (specimen 25 mm lebar, L0 = 200 mm, arah transversal) baja high strength 420 sampai 690. Batas atas tebal: 10, 15, 20, 25, 40, 50, 70 mm. */
export const A200_HS_UPPER = [10, 15, 20, 25, 40, 50, 70];
export const A200_HS: Record<number, number[]> = {
  420: [11, 13, 14, 15, 16, 17, 18],
  460: [11, 12, 13, 14, 15, 16, 17],
  500: [10, 11, 12, 13, 14, 15, 16],
  550: [10, 11, 12, 13, 14, 15, 16],
  620: [9, 11, 12, 12, 13, 14, 15],
  690: [9, 10, 11, 11, 12, 13, 14],
};
export function a200HsFor(strength: number, t: number): number | null {
  const row = A200_HS[strength];
  if (!row || !(t > 0) || t > 70) return null;
  return row[A200_HS_UPPER.findIndex((u) => t <= u)];
}

const KV_NOTE = 'Rata-rata satu set 3 uji, specimen standar 10 × 10 mm. Specimen 10 × 7,5: 5/6 nilai tabel; 10 × 5: 2/3 nilai tabel (Sec. 4 B.6.3).';
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Dua parameter impak: rata-rata dan nilai individu terendah (≥ 70 % dari rata-rata yang disyaratkan, Sec. 4 B.6.4). */
function impactParams(kv: number, temp: number, orient: string, optional: boolean, note?: string): AccParam[] {
  const dir = orient === 'trans' ? 'transversal' : 'longitudinal';
  const tt = `${temp > 0 ? '+' : temp < 0 ? '−' : ''}${Math.abs(temp)} °C`;
  return [
    { key: 'KV', label: `KV rata-rata, ${dir}, uji ${tt}`, unit: 'J', req: { min: kv }, optional, note: [note, KV_NOTE].filter(Boolean).join(' ') },
    { key: 'KVi', label: 'KV individu terendah (satu nilai boleh di bawah rata-rata)', unit: 'J', req: { min: r1(kv * 0.7) }, optional, note: 'Minimal 70 % dari nilai rata-rata yang disyaratkan (Sec. 4 B.6.4).' },
  ];
}

function elongationParams(ctx: AccCtx, strength: 'normal' | '32' | '36' | '40', a5: number, t: number | null): { params: AccParam[]; warnings: string[] } {
  if ((ctx.specimen ?? 'A5') !== 'A200') return { params: [{ key: 'A5', label: 'Elongasi A5 (specimen proporsional)', unit: '%', req: { min: a5 } }], warnings: [] };
  if (t === null) return { params: [], warnings: ['Isi tebal pelat untuk melihat batas elongasi A200.'] };
  const min = a200For(strength, t);
  if (min === null) return { params: [], warnings: ['Tabel elongasi A200 hanya mencakup tebal sampai 50 mm.'] };
  return { params: [{ key: 'A200', label: 'Elongasi A200 (specimen pelat datar, L0 = 200 mm, lebar 25 mm)', unit: '%', req: { min }, note: `Untuk tebal ${t} mm.` }], warnings: [] };
}

function normalGrade(id: 'KI-A' | 'KI-B' | 'KI-D' | 'KI-E', label: string): AccGrade {
  const build = (ctx: AccCtx): Resolved => {
    const t = tOf(ctx);
    const warnings: string[] = [];
    const impactB = ctx.impactB === 'true';
    const chemistry: AccParam[] = [
      C('C', 'C', { max: id === 'KI-E' ? 0.18 : 0.21 }, id === 'KI-A' ? { note: 'Maks. 0,23 % untuk profil (sections).' } : {}),
    ];
    if (id === 'KI-A') {
      chemistry.push(C('Mn', 'Mn', {}, { info: true, note: 'Batasnya lewat rasio Mn/C di bawah.' }));
      chemistry.push({ key: 'MnC', label: 'Rasio Mn/C', req: { min: 2.5 }, derive: { from: ['Mn', 'C'], fn: ([mn, c]) => mn / c }, note: 'Mn minimal 2,5 × C.' });
    } else {
      const mnMin = id === 'KI-B' ? (impactB ? 0.6 : 0.8) : id === 'KI-D' ? 0.6 : 0.7;
      chemistry.push(C('Mn', 'Mn', { min: mnMin }, id === 'KI-B' ? { note: 'Minimal 0,80 %; boleh 0,60 % bila KI-B diuji impak (catatan 3). Centang di atas bila diuji impak.' } : {}));
    }
    chemistry.push(C('Si', 'Si', { max: id === 'KI-A' ? 0.5 : 0.35 }));
    chemistry.push(C('P', 'P', { max: 0.035 }));
    chemistry.push(C('S', 'S', { max: 0.035 }));
    if (id === 'KI-D') {
      chemistry.push(C('Al', 'Al larut asam', { min: 0.015 }, { optional: t === null || t <= 25, note: 'Wajib untuk tebal > 25 mm. Boleh Al total min. 0,020 % sebagai pengganti (catatan 6).' }));
      if (t === null) warnings.push('Isi tebal pelat: Al min. 0,015 % wajib untuk KI-D tebal > 25 mm.');
    }
    if (id === 'KI-E') chemistry.push(C('Al', 'Al larut asam', { min: 0.015 }, { note: 'Boleh Al total min. 0,020 % sebagai pengganti (catatan 6).' }));
    chemistry.push({ key: 'CMn', label: 'C + Mn/6', req: { max: 0.4 }, derive: { from: ['C', 'Mn'], fn: ([c, mn]) => c + mn / 6 }, unit: '%', note: 'Tidak boleh melebihi 0,40 %.' });
    for (const [k, v] of [['Cu', 0.3], ['Cr', 0.2], ['Ni', 0.4], ['Mo', 0.08]] as [string, number][]) {
      chemistry.push(C(k, k, { max: v }, { optional: true, note: 'Batas pada analisis melt (catatan 7), bila diukur.' }));
    }

    const mechanical: AccParam[] = [
      { key: 'ReH', label: 'Yield strength ReH', unit: 'N/mm²', req: { min: 235 } },
      { key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: { min: 400, max: 520 }, note: id === 'KI-A' ? 'Profil KI-A: batas atas boleh sampai 570 N/mm².' : undefined },
    ];
    const el = elongationParams(ctx, 'normal', 22, t);
    mechanical.push(...el.params);
    warnings.push(...el.warnings);
    const notes: string[] = [];
    if (t === null) warnings.push('Isi tebal pelat untuk melihat batas energi impak.');
    else {
      const b = band(t);
      if (b === null) warnings.push('Tabel energi impak hanya mencakup tebal sampai 100 mm.');
      else {
        const [lg, tr] = KV_NORMAL[id][b];
        const kv = ctx.orient === 'trans' ? tr : lg;
        if (kv === null) notes.push('KI-A tebal ≤ 50 mm: uji impak tidak disyaratkan di Tabel 4.7.');
        else {
          const waive = id === 'KI-B' && t <= 25 ? 'Uji impak pada umumnya tidak disyaratkan untuk KI-B tebal ≤ 25 mm (catatan 3).' : id === 'KI-A' ? 'KI-A tebal > 50 mm tidak perlu uji impak bila baja fine grain treated dan normalised (catatan 4).' : undefined;
          mechanical.push(...impactParams(kv, TEMP_NORMAL[id], ctx.orient ?? 'long', Boolean(waive), waive));
        }
      }
    }
    notes.push(
      id === 'KI-A' ? 'Deoksidasi KI-A: sembarang metode kecuali rimmed untuk t ≤ 50 mm; killed untuk t > 50 mm.' : id === 'KI-B' ? 'Deoksidasi KI-B: sembarang metode kecuali rimmed untuk t ≤ 50 mm; killed untuk t > 50 mm.' : id === 'KI-D' ? 'Deoksidasi KI-D: killed untuk t ≤ 25 mm; killed dan fine grain treated untuk t > 25 mm.' : 'Deoksidasi KI-E: killed dan fine grain treated.',
      'Baja thermo-mechanically rolled: variasi komposisi kimia boleh diizinkan atau disyaratkan (catatan 4).',
      'Analisis ladle. Unsur tambahan yang dipakai proses pembuatan dicantumkan di sertifikat manufaktur (catatan 8).',
    );
    return { chemistry, mechanical, notes, warnings };
  };
  return { id, label, family: 'Normal strength', chemistry: [], mechanical: [], build };
}

function higherGrade(id: string, label: string): AccGrade {
  const letter = id.charAt(3); // KI-A32 → A
  const str = id.slice(4) as '32' | '36' | '40';
  const isF = letter === 'F';
  const build = (ctx: AccCtx): Resolved => {
    const t = tOf(ctx);
    const warnings: string[] = [];
    const mnMin = t !== null && t <= 12.5 ? 0.7 : 0.9;
    const chemistry: AccParam[] = [
      C('C', 'C', { max: isF ? 0.16 : 0.18 }),
      C('Mn', 'Mn', { min: mnMin, max: 1.6 }, { note: 'Sampai tebal 12,5 mm, Mn minimum boleh diturunkan ke 0,70 % (catatan 2). Isi tebal pelat agar batas ini otomatis.' }),
      C('Si', 'Si', { max: 0.5 }),
      C('P', 'P', { max: isF ? 0.025 : 0.035 }),
      C('S', 'S', { max: isF ? 0.025 : 0.035 }),
      C('Al', 'Al larut asam', { min: 0.015 }, { optional: true, note: 'Baja harus mengandung Al, Nb, V, atau unsur grain refining lain, tunggal atau gabungan. Dipakai tunggal: minimum unsur itu berlaku; gabungan: minimum tidak berlaku (catatan 4). Al total min. 0,020 % boleh menggantikan (catatan 3).' }),
      C('Nb', 'Nb', { min: 0.02, max: 0.05 }, { optional: true, note: 'Lihat catatan 4: wajib hanya bila dipakai sebagai satu-satunya grain refiner.' }),
      C('V', 'V', { min: 0.05, max: 0.1 }, { optional: true, note: 'Lihat catatan 4: wajib hanya bila dipakai sebagai satu-satunya grain refiner.' }),
      { key: 'NbV', label: 'Nb + V', unit: '%', req: { max: 0.12 }, optional: true, derive: { from: ['Nb', 'V'], fn: ([nb, v]) => nb + v } },
      C('Ti', 'Ti', { max: 0.02 }),
      C('Cu', 'Cu', { max: 0.35 }, { note: 'Tabel 4.3 mencetak baris ini sebagai "C maks. 0,35" (di antara Ti dan Cr). Saya baca sebagai Cu; konfirmasi bila ragu.' }),
      C('Cr', 'Cr', { max: 0.2 }),
      C('Ni', 'Ni', { max: isF ? 0.8 : 0.4 }),
      C('Mo', 'Mo', { max: 0.08 }),
    ];
    if (isF) chemistry.push(C('N', 'N', { max: 0.009 }, { note: 'Maks. 0,012 % bila ada Al.' }));
    const tm = ctx.tmRolled === 'true';
    let ceqMax: number | null = null;
    if (tm) {
      if (t === null) warnings.push('Isi tebal pelat untuk melihat batas Ceq baja TM-rolled (Tabel 4.4).');
      else if (t > 100) warnings.push('Tabel 4.4 hanya mencakup tebal sampai 100 mm.');
      else ceqMax = CEQ_TM_HIGHER[str][t <= 50 ? 0 : 1];
    }
    chemistry.push({
      key: 'Ceq',
      label: 'Ceq = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15',
      unit: '%',
      req: ceqMax === null ? {} : { max: ceqMax },
      info: ceqMax === null,
      derive: { from: ['C', 'Mn', 'Cr', 'Mo', 'V', 'Ni', 'Cu'], fn: ([c, mn, cr, mo, v, ni, cu]) => c + mn / 6 + (cr + mo + v) / 5 + (ni + cu) / 15 },
      note: ceqMax === null
        ? 'Bila diminta: dihitung dari analisis ladle; isi 0 untuk unsur yang tidak ada. Baja TM-rolled punya batas Ceq di Tabel 4.4: centang "TM-rolled" di atas. Untuk baja lain Rules tidak memberi batas di tabel ini.'
        : 'Tabel 4.4 (baja TM-rolled sampai 100 mm), dari analisis ladle; isi 0 untuk unsur yang tidak ada. Pabrik dan galangan boleh menyepakati nilai lebih rendah (catatan 1).',
    });
    const reh = str === '32' ? 315 : str === '36' ? 355 : 390;
    const rm: Req = str === '32' ? { min: 440, max: 570 } : str === '36' ? { min: 490, max: 630 } : { min: 510, max: 660 };
    const mechanical: AccParam[] = [
      { key: 'ReH', label: 'Yield strength ReH', unit: 'N/mm²', req: { min: reh } },
      { key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: rm, note: 'Baja TM-rolled: kekuatan tarik boleh sampai 30 N/mm² di bawah batas bawah (catatan 2).' },
    ];
    const el = elongationParams(ctx, str, str === '32' ? 22 : str === '36' ? 21 : 20, t);
    mechanical.push(...el.params);
    warnings.push(...el.warnings);
    const notes: string[] = ['Deoksidasi: killed dan fine grain treated.', 'Huruf "H" boleh ditambahkan pada nama grade (mis. KI-AH36).', 'Baja thermo-mechanically rolled: variasi komposisi kimia boleh disetujui atau disyaratkan (catatan 5).'];
    if (t === null) warnings.push('Isi tebal pelat untuk melihat batas energi impak.');
    else {
      const b = band(t);
      if (b === null) warnings.push('Tabel energi impak hanya mencakup tebal sampai 100 mm.');
      else {
        const [lg, tr] = KV_HIGHER[str][b];
        const kv = ctx.orient === 'trans' ? tr : lg;
        const relax = letter === 'A' && (str === '32' || str === '36') && b === 0 ? 'Untuk KI-A32 dan A36 tebal ≤ 50 mm, jumlah uji impak boleh dikurangi lewat kesepakatan khusus (catatan 4).' : undefined;
        mechanical.push(...impactParams(kv, TEMP_HIGHER[letter], ctx.orient ?? 'long', false, relax));
      }
    }
    return { chemistry, mechanical, notes, warnings };
  };
  return { id, label, family: 'Higher strength', chemistry: [], mechanical: [], build };
}


/* ------------------------------------------------------------------ High strength (Sec. 4 D) */

export const HS_STRENGTHS = [420, 460, 500, 550, 620, 690, 890, 960] as const;
const HS_LETTERS_ALL = ['A', 'D', 'E', 'F'] as const;
const HS_TEMP: Record<string, number> = { A: 0, D: -20, E: -40, F: -60 };
export const HS_EFFECTIVE = '2027-01-01';

/** Grade yang tersedia: [kekuatan, huruf] menurut kondisi suplai (Tabel 4.11). */
export function hsAvailable(delivery: string, letter: string, strength: number): boolean {
  if (delivery === 'N') return (strength === 420 || strength === 460) && 'ADE'.includes(letter);
  if (delivery === 'TM') return strength <= 690 ? true : strength === 890 ? 'ADE'.includes(letter) : false;
  if (delivery === 'QT') return strength <= 690 ? true : 'ADE'.includes(letter);
  return false;
}

/** Tabel 4.14: [ReH ≥3–50, >50–100, >100–250], [Rm ≥3–100, >100–250], A5 [L, T], KV [L, T]. */
export const HS_MECH: Record<number, { reh: [number, number | null, number | null]; rm: [[number, number], [number, number] | null]; a: [number, number]; kv: [number, number] }> = {
  420: { reh: [420, 390, 365], rm: [[520, 680], [470, 650]], a: [21, 19], kv: [42, 28] },
  460: { reh: [460, 430, 390], rm: [[540, 720], [500, 710]], a: [19, 17], kv: [46, 31] },
  500: { reh: [500, 480, 440], rm: [[590, 770], [540, 720]], a: [19, 17], kv: [50, 33] },
  550: { reh: [550, 530, 490], rm: [[640, 820], [590, 770]], a: [18, 16], kv: [55, 37] },
  620: { reh: [620, 580, 560], rm: [[700, 890], [650, 830]], a: [17, 15], kv: [62, 41] },
  690: { reh: [690, 650, 630], rm: [[770, 940], [710, 900]], a: [16, 14], kv: [69, 46] },
  890: { reh: [890, 830, null], rm: [[940, 1100], null], a: [13, 11], kv: [69, 46] },
  960: { reh: [960, null, null], rm: [[980, 1150], null], a: [12, 10], kv: [69, 46] },
};

type CeqRow = { plate: (number | null)[]; section: number | null; bar: number | null; tubular: number | null; cet: number | null; pcm: number | null };
const n = null;
/** Tabel 4.12: Ceq maksimum menurut produk dan tebal; CET dan Pcm berlaku untuk semua. Kunci: kekuatan → kondisi suplai. */
export const HS_CEQ: Record<number, Partial<Record<'N' | 'TM' | 'QT', CeqRow>>> = {
  420: {
    N: { plate: [0.46, 0.48, 0.52, 0.52], section: 0.47, bar: 0.53, tubular: 0.47, cet: n, pcm: n },
    TM: { plate: [0.43, 0.45, 0.47, n], section: 0.44, bar: n, tubular: n, cet: n, pcm: n },
    QT: { plate: [0.45, 0.47, 0.49, n], section: n, bar: n, tubular: 0.46, cet: n, pcm: n },
  },
  460: {
    N: { plate: [0.5, 0.52, 0.54, 0.54], section: 0.51, bar: 0.55, tubular: 0.51, cet: 0.25, pcm: n },
    TM: { plate: [0.45, 0.47, 0.48, n], section: 0.46, bar: n, tubular: n, cet: 0.3, pcm: 0.23 },
    QT: { plate: [0.47, 0.48, 0.5, n], section: n, bar: n, tubular: 0.48, cet: 0.32, pcm: 0.24 },
  },
  500: {
    TM: { plate: [0.46, 0.48, 0.5, n], section: n, bar: n, tubular: n, cet: 0.32, pcm: 0.24 },
    QT: { plate: [0.48, 0.5, 0.54, n], section: n, bar: n, tubular: 0.5, cet: 0.34, pcm: 0.25 },
  },
  550: {
    TM: { plate: [0.48, 0.5, 0.54, n], section: n, bar: n, tubular: n, cet: 0.34, pcm: 0.25 },
    QT: { plate: [0.56, 0.6, 0.64, n], section: n, bar: n, tubular: 0.58, cet: 0.36, pcm: 0.28 },
  },
  620: {
    TM: { plate: [0.5, 0.52, n, n], section: n, bar: n, tubular: n, cet: 0.34, pcm: 0.26 },
    QT: { plate: [0.56, 0.6, 0.64, n], section: n, bar: n, tubular: 0.58, cet: 0.38, pcm: 0.3 },
  },
  690: {
    TM: { plate: [0.56, n, n, n], section: n, bar: n, tubular: n, cet: 0.36, pcm: 0.3 },
    QT: { plate: [0.64, 0.66, 0.7, n], section: n, bar: n, tubular: 0.68, cet: 0.4, pcm: 0.33 },
  },
  890: {
    TM: { plate: [0.6, n, n, n], section: n, bar: n, tubular: n, cet: 0.38, pcm: 0.28 },
    QT: { plate: [0.68, 0.75, n, n], section: n, bar: n, tubular: n, cet: 0.4, pcm: n },
  },
  960: { QT: { plate: [0.75, n, n, n], section: n, bar: n, tubular: n, cet: 0.4, pcm: n } },
};

/** Tabel 4.13: tebal maksimum persetujuan (mm); 'bki' = kebijakan BKI, null = tidak berlaku. */
export const HS_MAXT: Record<'N' | 'TM' | 'QT', Record<'plate' | 'section' | 'bar' | 'tubular', number | 'bki' | null>> = {
  N: { plate: 250, section: 50, bar: 250, tubular: 65 },
  TM: { plate: 150, section: 50, bar: null, tubular: null },
  QT: { plate: 150, section: 50, bar: null, tubular: 50 },
};

const DELIVERY_LABEL: Record<string, string> = { N: 'N/NR', TM: 'TM', QT: 'QT' };

/** Tabel 4.13, baris NR: pelat maks. 150 mm; profil, batang, dan tubular menurut kebijakan BKI. Kimia, Ceq, dan mekanik NR sama dengan N (kolom N/NR). */
export const HS_MAXT_NR: Record<'plate' | 'section' | 'bar' | 'tubular', number | 'bki'> = { plate: 150, section: 'bki', bar: 'bki', tubular: 'bki' };

function hsChemistry(delivery: 'N' | 'TM' | 'QT', letter: string, strength: number, product: string): AccParam[] {
  const right = letter === 'E' || letter === 'F' || (strength >= 890 && (letter === 'D' || letter === 'E'));
  const i = right ? 1 : 0;
  const sec = product === 'section' ? 0.005 : 0;
  const secNote = product === 'section' ? 'Untuk profil (sections), P dan S boleh 0,005 % lebih tinggi dari tabel (catatan 3); batas di sini sudah ditambah.' : undefined;
  const t = delivery === 'N' ? { C: [0.2, 0.18], P: [0.03, 0.025], S: [0.025, 0.02], Si: 0.6, Al: 0.02, Nb: 0.05, V: 0.2, Ni: 0.8, Cu: 0.55, Cr: 0.3, Mo: 0.1, N: 0.025 }
    : delivery === 'TM' ? { C: [0.16, 0.14], P: [0.025, 0.02], S: [0.015, 0.01], Si: 0.6, Al: 0.02, Nb: 0.05, V: 0.12, Ni: 2.0, Cu: 0.55, Cr: 0.5, Mo: 0.5, N: 0.025 }
    : { C: [0.18, 0.18], P: [0.025, 0.02], S: [0.015, 0.01], Si: 0.8, Al: 0.018, Nb: 0.06, V: 0.12, Ni: 2.0, Cu: 0.5, Cr: 1.5, Mo: 0.7, N: 0.015 };
  const r4 = (x: number) => Math.round(x * 10000) / 10000;
  const params: AccParam[] = [
    C('C', 'C', { max: t.C[i] }),
    delivery === 'QT' ? C('Mn', 'Mn', { max: 1.7 }, { note: 'Untuk QT, 1,70 adalah kandungan maksimum yang diizinkan (catatan 8; klarifikasi berlaku mulai 1 Jan 2027).' }) : C('Mn', 'Mn', { min: 1.0, max: 1.7 }),
    C('Si', 'Si', { max: t.Si }),
    C('P', 'P', { max: r4(t.P[i] + sec) }, secNote ? { note: secNote } : {}),
    C('S', 'S', { max: r4(t.S[i] + sec) }, secNote ? { note: secNote } : {}),
    C('Al', 'Al total', { min: t.Al }, { note: 'Rasio Al/N minimal 2 : 1; bila unsur pengikat nitrogen lain dipakai, nilai Al minimum dan rasio Al/N tidak berlaku (catatan 4).' }),
    C('Nb', 'Nb', { max: t.Nb }),
    C('V', 'V', { max: t.V }),
    C('Ti', 'Ti', { max: 0.05 }),
    C('Ni', 'Ni', { max: t.Ni }, delivery === 'N' ? {} : { note: 'Kandungan Ni lebih tinggi boleh disetujui atas kebijakan BKI (catatan 6).' }),
    C('Cu', 'Cu', { max: t.Cu }),
    C('Cr', 'Cr', { max: t.Cr }),
    C('Mo', 'Mo', { max: t.Mo }),
    C('N', 'N', { max: t.N }),
    { key: 'AlN', label: 'Rasio Al/N', req: { min: 2 }, optional: true, derive: { from: ['Al', 'N'], fn: ([al, nn]) => al / nn }, note: 'Minimal 2 : 1 (catatan 4); tidak berlaku bila unsur pengikat nitrogen lain dipakai.' },
    C('B', 'B', { max: 0.005 }, { optional: true, note: 'Boron hanya bila sengaja ditambahkan untuk hardenability: maks. 0,005 % dan hasil analisis dilaporkan (D.3.2.1). Isi 0 bila tidak ada.' }),
  ];
  if (delivery !== 'QT') {
    params.push({ key: 'NbVTi', label: 'Nb + V + Ti', unit: '%', req: { max: 0.26 }, derive: { from: ['Nb', 'V', 'Ti'], fn: ([nb, v, ti]) => nb + v + ti }, note: 'Total maks. 0,26 %; tidak berlaku untuk baja QT (catatan 5).' });
    params.push({ key: 'MoCr', label: 'Mo + Cr', unit: '%', req: { max: 0.65 }, derive: { from: ['Mo', 'Cr'], fn: ([mo, cr]) => mo + cr }, note: 'Total maks. 0,65 %; tidak berlaku untuk baja QT (catatan 5).' });
  }
  if (strength >= 890 && (letter === 'D' || letter === 'E') && delivery !== 'N') {
    params.push({ key: 'O', label: 'Oksigen', unit: 'ppm', req: { max: 50 }, note: 'Batas oksigen hanya untuk KI-D 890, KI-E 890, KI-D 960, KI-E 960 (catatan 7).' });
  }
  return params;
}

function hsCarbonEquivalents(delivery: 'N' | 'TM' | 'QT', strength: number, product: string, t: number | null): { params: AccParam[]; warnings: string[] } {
  const row = HS_CEQ[strength]?.[delivery];
  const warnings: string[] = [];
  let limit: number | null = null;
  if (row) {
    if (product === 'plate') {
      if (t === null) warnings.push('Isi tebal pelat untuk melihat batas Ceq (Tabel 4.12 per rentang tebal).');
      else limit = t <= 50 ? row.plate[0] : t <= 100 ? row.plate[1] : t <= 150 ? row.plate[2] : t <= 250 ? row.plate[3] : null;
    } else if (product === 'section') limit = t !== null && t > 50 ? null : row.section;
    else if (product === 'bar') limit = row.bar;
    else limit = t !== null && t > 65 ? null : row.tubular;
  }
  const ceq: AccParam = {
    key: 'Ceq',
    label: 'Ceq = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15',
    unit: '%',
    req: limit === null ? {} : { max: limit },
    optional: true,
    info: limit === null,
    derive: { from: ['C', 'Mn', 'Cr', 'Mo', 'V', 'Ni', 'Cu'], fn: ([c, mn, cr, mo, v, ni, cu]) => c + mn / 6 + (cr + mo + v) / 5 + (ni + cu) / 15 },
    note: limit === null ? 'Tabel 4.12 tidak memberi nilai Ceq untuk kombinasi kekuatan, kondisi suplai, produk, dan tebal ini.' : 'Dihitung dari analisis ladle (D.3.2.2 a). Isi 0 untuk unsur yang tidak ada. Ceq, CET, atau Pcm dipakai sesuai pilihan manufaktur.',
  };
  const params: AccParam[] = [ceq];
  if (strength >= 460) {
    params.push({
      key: 'CET',
      label: 'CET = C + (Mn+Mo)/10 + (Cr+Cu)/20 + Ni/40',
      unit: '%',
      req: row?.cet == null ? {} : { max: row.cet },
      optional: true,
      info: row?.cet == null,
      derive: { from: ['C', 'Mn', 'Mo', 'Cr', 'Cu', 'Ni'], fn: ([c, mn, mo, cr, cu, ni]) => c + (mn + mo) / 10 + (cr + cu) / 20 + ni / 40 },
      note: 'Untuk grade 460 ke atas, CET boleh dipakai menggantikan Ceq atas kebijakan manufaktur (D.3.2.2 b).',
    });
  }
  if (delivery === 'TM' || delivery === 'QT') {
    params.push({
      key: 'Pcm',
      label: 'Pcm = C + Si/30 + Mn/20 + Cu/20 + Ni/60 + Cr/20 + Mo/15 + V/10 + 5B',
      unit: '%',
      req: row?.pcm == null ? {} : { max: row.pcm },
      optional: true,
      info: row?.pcm == null,
      derive: { from: ['C', 'Si', 'Mn', 'Cu', 'Ni', 'Cr', 'Mo', 'V', 'B'], fn: ([c, si, mn, cu, ni, cr, mo, v, b]) => c + si / 30 + mn / 20 + cu / 20 + ni / 60 + cr / 20 + mo / 15 + v / 10 + 5 * b },
      note: 'Untuk TM dan QT dengan C ≤ 0,12 %, Pcm boleh dipakai menggantikan Ceq atau CET (D.3.2.2 c). Suku terakhir tercetak "58" di Rules; saya baca sebagai 5B (boron). Isi B = 0 bila tidak ada.',
    });
  }
  return { params, warnings };
}

function hsGrade(strength: number, letter: string): AccGrade {
  const id = `KI-${letter}${strength}`;
  const build = (ctx: AccCtx): Resolved => {
    const rawDelivery = ctx.delivery ?? 'TM';
    const isNR = rawDelivery === 'NR';
    const DELLBL = rawDelivery === 'NR' ? 'NR' : DELIVERY_LABEL[rawDelivery] ?? rawDelivery;
    const delivery = (isNR ? 'N' : rawDelivery) as 'N' | 'TM' | 'QT';
    const product = ctx.product ?? 'plate';
    const t = tOf(ctx);
    const warnings: string[] = [`Angka Tabel 4.11, 4.12, dan 4.14 edisi Juli 2026. Revisi tabel-tabel ini baru berlaku untuk kapal yang dikontrak, atau permohonan sertifikasi produk bajanya, pada atau setelah 1 Januari 2027. Untuk yang lebih awal, edisi Rules sebelumnya yang berlaku dan angkanya bisa berbeda.`];
    if (!hsAvailable(delivery, letter, strength)) {
      return { chemistry: [], mechanical: [], warnings: [...warnings, `${id} tidak tersedia dalam kondisi suplai ${DELLBL} di Tabel 4.11. Kondisi yang tersedia: ${(['N', 'TM', 'QT'] as const).filter((d) => hsAvailable(d, letter, strength)).map((d) => DELIVERY_LABEL[d]).join(', ') || 'tidak ada'}.`], notes: [] };
    }
    const chemistry = hsChemistry(delivery, letter, strength, product);
    const ce = hsCarbonEquivalents(delivery, strength, product, t);
    chemistry.push(...ce.params);
    warnings.push(...ce.warnings);
    const m = HS_MECH[strength];
    const mechanical: AccParam[] = [];
    if (t === null) warnings.push('Isi tebal nominal untuk melihat batas yield dan kekuatan tarik.');
    else if (t < 3) warnings.push('Tabel 4.14 mencakup tebal nominal mulai 3 mm.');
    else if (t > 250) warnings.push('Tabel 4.14 mencakup tebal nominal sampai 250 mm.');
    else if (t > 150 && delivery !== 'N') warnings.push('Persyaratan mekanik untuk tebal > 150 sampai 250 mm hanya berlaku untuk pelat N (catatan 5 Tabel 4.14).');
    else {
      const reh = t <= 50 ? m.reh[0] : t <= 100 ? m.reh[1] : m.reh[2];
      const rm = t <= 100 ? m.rm[0] : m.rm[1];
      if (reh === null || rm === null) warnings.push(`KI-${letter}${strength}: Tabel 4.14 tidak memberi nilai yield atau kekuatan tarik untuk tebal ${t} mm.`);
      else {
        mechanical.push({ key: 'ReH', label: 'Yield strength ReH (atau Rp0,2 bila ReH tidak dapat ditentukan)', unit: 'N/mm²', req: { min: reh }, note: 'Lulus bila salah satu, ReH atau Rp0,2, memenuhi minimum (catatan 1).' });
        mechanical.push({ key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: { min: rm[0], max: rm[1] } });
      }
    }
    const trans = ctx.orient === 'trans';
    if ((ctx.specimen ?? 'A5') === 'A200') {
      if (strength >= 890) warnings.push('Grade 890 dan 960: specimen harus proporsional (A5), Tabel 4.15 tidak mencakupnya.');
      else if (t === null) warnings.push('Isi tebal pelat untuk melihat batas elongasi A200 (Tabel 4.15).');
      else {
        const a200 = a200HsFor(strength, t);
        if (a200 === null) warnings.push('Tabel 4.15 hanya mencakup tebal sampai 70 mm; di atas itu pakai specimen proporsional (A5).');
        else mechanical.push({ key: 'A200', label: 'Elongasi A200 (specimen pelat datar, L0 = 200 mm, lebar 25 mm), arah transversal', unit: '%', req: { min: a200 }, note: `Untuk tebal ${t} mm (Tabel 4.15). ${strength === 690 && t <= 20 ? 'Pelat 690 tebal ≤ 20 mm boleh memakai specimen bulat menurut Sec. 2 (catatan 2).' : ''}`.trim() });
      }
    } else mechanical.push({ key: 'A5', label: `Elongasi A5 (L0 = 5,65·√S0), arah ${trans ? 'transversal' : 'longitudinal'}`, unit: '%', req: { min: trans ? m.a[1] : m.a[0] }, note: 'Specimen paralel dengan arah rol akhir: pakai nilai longitudinal (catatan 3).' });
    const kv = trans ? m.kv[1] : m.kv[0];
    const temp = HS_TEMP[letter];
    const tt = `${temp > 0 ? '+' : temp < 0 ? '−' : ''}${Math.abs(temp)} °C`;
    mechanical.push({ key: 'KV', label: `KV rata-rata 3 uji, ${trans ? 'transversal' : 'longitudinal'}, uji ${tt}`, unit: 'J', req: { min: kv }, note: 'Satu set tiga specimen Charpy V.' });
    mechanical.push({ key: 'KVi', label: 'KV individu terendah', unit: 'J', req: { min: Math.round(kv * 0.7 * 10) / 10 }, note: 'Retest bila lebih dari satu nilai di bawah rata-rata yang disyaratkan atau satu nilai di bawah 70 % darinya (D.4.8.2).' });
    const maxT = isNR ? HS_MAXT_NR[product as 'plate' | 'section' | 'bar' | 'tubular'] : HS_MAXT[delivery][product as 'plate' | 'section' | 'bar' | 'tubular'];
    const notes: string[] = [`Kondisi suplai ${DELLBL}. Baja dikirim menurut proses yang disetujui BKI; dibuat killed dan fine grain treated (D.3.1.1).`];
    if (maxT === null) warnings.push(`Kondisi ${DELLBL} tidak berlaku untuk produk ini (Tabel 4.13).`);
    else if (maxT === 'bki') notes.push('Tebal maksimum persetujuan untuk produk ini ditentukan kebijakan BKI (Tabel 4.13).');
    else if (t !== null && t > maxT) warnings.push(`Tebal ${String(t).replace('.', ',')} mm melebihi tebal maksimum persetujuan ${maxT} mm untuk kondisi ${DELLBL} (Tabel 4.13); tebal lebih besar perlu pertimbangan khusus BKI.`);
    if (strength >= 690) notes.push('Vacuum degassing wajib untuk grade 690, 890, dan 960 (D.3.1.2).');
    notes.push('Untuk aplikasi yang menuntut sifat tarik terjaga di sepanjang tebal (mis. rak pada anjungan lepas pantai), penurunan nilai minimum tidak diizinkan seiring bertambahnya tebal (catatan 4 Tabel 4.14).');
    return { chemistry, mechanical, notes, warnings };
  };
  return { id, label: `KI-${letter} ${strength}`, family: `High strength ${strength}`, chemistry: [], mechanical: [], build };
}

const HS_FAMILIES = HS_STRENGTHS.map((s) => `High strength ${s}`);
const HS_GRADES: AccGrade[] = HS_STRENGTHS.flatMap((s) => HS_LETTERS_ALL.filter((l) => !((s === 890 || s === 960) && l === 'F')).map((l) => hsGrade(s, l)));

export const PLATE_SET: AcceptanceSet = {
  procedureId: 'C-H01E',
  source: 'Vol.V Sec. 4 Tabel 4.2 dan 4.7 (normal strength), Tabel 4.3 dan 4.8 (higher strength), B.6.3 dan B.6.4 (impak), Tabel 4.11 sampai 4.14 (high strength), edisi Juli 2026',
  inputs: [
    { key: 't', kind: 'number', label: 'Tebal pelat t', unit: 'mm', hint: 'Menentukan batas impak, elongasi A200, dan Mn/Al.' },
    {
      key: 'specimen',
      kind: 'select',
      label: 'Specimen tarik',
      defaultValue: 'A5',
      options: [
        { value: 'A5', label: 'Proporsional (A5)' },
        { value: 'A200', label: 'Pelat datar (A200)' },
      ],
      forFamilies: ['Normal strength', 'Higher strength', ...HS_FAMILIES],
    },
    { key: 'tmRolled', kind: 'check', label: 'Baja TM-rolled (batas Ceq Tabel 4.4)', forFamilies: ['Higher strength'] },
    {
      key: 'orient',
      kind: 'select',
      label: 'Arah specimen (impak dan elongasi)',
      defaultValue: 'long',
      options: [
        { value: 'long', label: 'Longitudinal (umum)' },
        { value: 'trans', label: 'Transversal' },
      ],
    },
    { key: 'impactB', kind: 'check', label: 'KI-B diuji impak (Mn min. turun ke 0,60 %)', onlyGrade: 'KI-B' },
    {
      key: 'delivery',
      kind: 'select',
      label: 'Kondisi suplai',
      defaultValue: 'TM',
      options: [
        { value: 'N', label: 'N (normalized)' },
        { value: 'NR', label: 'NR (normalized rolled)' },
        { value: 'TM', label: 'TM' },
        { value: 'QT', label: 'QT' },
      ],
      forFamilies: HS_FAMILIES,
    },
    {
      key: 'product',
      kind: 'select',
      label: 'Bentuk produk',
      defaultValue: 'plate',
      options: [
        { value: 'plate', label: 'Pelat' },
        { value: 'section', label: 'Profil (sections)' },
        { value: 'bar', label: 'Batang (bars)' },
        { value: 'tubular', label: 'Tubular' },
      ],
      forFamilies: HS_FAMILIES,
    },
  ],
  grades: [
    normalGrade('KI-A', 'KI-A'),
    normalGrade('KI-B', 'KI-B'),
    normalGrade('KI-D', 'KI-D'),
    normalGrade('KI-E', 'KI-E'),
    ...(['32', '36', '40'] as const).flatMap((s) => (['A', 'D', 'E', 'F'] as const).map((l) => higherGrade(`KI-${l}${s}`, `KI-${l}${s}`))),
    ...HS_GRADES,
  ],
  notes: ['Rata-rata impak dari satu set tiga uji; satu nilai individu boleh di bawah rata-rata asalkan tidak kurang dari 70 % nilai itu (Sec. 4 B.6.4).'],
};
