/**
 * Kriteria penerimaan pelat baja kapal (ITS C-H01E): normal strength dan higher strength.
 * Sumber: Rules for Materials (Pt.1, Vol.V) edisi Juli 2026, Sec. 4 Tabel 4.2, 4.3, 4.7, 4.8 dan Sec. 4 B.6.3, B.6.4.
 * Baja high strength (Tabel 4.11 dan 4.14) belum dimasukkan: isinya direvisi dan baru berlaku 1 Januari 2027.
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
    chemistry.push({
      key: 'Ceq',
      label: 'Ceq = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15',
      unit: '%',
      req: {},
      info: true,
      derive: { from: ['C', 'Mn', 'Cr', 'Mo', 'V', 'Ni', 'Cu'], fn: ([c, mn, cr, mo, v, ni, cu]) => c + mn / 6 + (cr + mo + v) / 5 + (ni + cu) / 15 },
      note: 'Bila diminta: dihitung dari analisis ladle; isi 0 untuk unsur yang tidak ada. Rules tidak memberi batas Ceq di tabel ini; hanya gambaran mampu las baja karbon-mangan.',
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

export const PLATE_SET: AcceptanceSet = {
  procedureId: 'C-H01E',
  source: 'Vol.V Sec. 4 Tabel 4.2 dan 4.7 (normal strength), Tabel 4.3 dan 4.8 (higher strength), B.6.3 dan B.6.4 (impak), edisi Juli 2026. Baja high strength belum dimasukkan',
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
    },
    {
      key: 'orient',
      kind: 'select',
      label: 'Arah specimen impak',
      defaultValue: 'long',
      options: [
        { value: 'long', label: 'Longitudinal (umum)' },
        { value: 'trans', label: 'Transversal' },
      ],
    },
    { key: 'impactB', kind: 'check', label: 'KI-B diuji impak (Mn min. turun ke 0,60 %)', onlyGrade: 'KI-B' },
  ],
  grades: [
    normalGrade('KI-A', 'KI-A'),
    normalGrade('KI-B', 'KI-B'),
    normalGrade('KI-D', 'KI-D'),
    normalGrade('KI-E', 'KI-E'),
    ...(['32', '36', '40'] as const).flatMap((s) => (['A', 'D', 'E', 'F'] as const).map((l) => higherGrade(`KI-${l}${s}`, `KI-${l}${s}`))),
  ],
  notes: ['Rata-rata impak dari satu set tiga uji; satu nilai individu boleh di bawah rata-rata asalkan tidak kurang dari 70 % nilai itu (Sec. 4 B.6.4).'],
};
