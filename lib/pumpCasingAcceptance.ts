/**
 * Kriteria penerimaan material casing pompa dan katup (ITS C-M13E): baja cor, besi cor, paduan tembaga cor.
 * Sumber: Rules for Materials (Pt.1, Vol.V) edisi Juli 2026:
 *  - Sec. 7 Tabel 7.1–7.4 (baja cor; dipakai ulang dari C-H03E)
 *  - Sec. 8 Tabel 8.1–8.4 (besi nodular) dan Tabel 8.5 (besi kelabu)
 *  - Sec. 11 Tabel 11.10–11.11 (paduan tembaga cor; dipakai ulang dari set shaft liner)
 */
import { num } from './classValidity/dateUtils';
import { CAST_SET } from './castSteelAcceptance';
import { LINER } from './linerAcceptance';
import type { AccCtx, AccCtxInput, AccGrade, AccParam, AcceptanceSet, Resolved } from './materialAcceptance';

const P = (key: string, label: string, unit: string, req: AccParam['req'], extra: Partial<AccParam> = {}): AccParam => ({ key, label, unit, req, ...extra });
const tOf = (ctx: AccCtx): number | null => {
  const v = num(ctx.t ?? '');
  return v !== null && v > 0 ? v : null;
};

/** Tabel 8.1 (sampel 25 mm, t ≤ 30 mm): [Rp0,2, Rm, A]. */
export const T81: Record<string, [number, number, number]> = {
  '350-22-LT': [220, 350, 22], '350-22-RT': [220, 350, 22], '350-22': [220, 350, 22],
  '400-18-LT': [240, 400, 18], '400-18-RT': [250, 400, 18], '400-18': [250, 400, 18], '400-15': [250, 400, 15],
  '450-10': [310, 450, 10], '500-7': [320, 500, 7], '550-5': [350, 550, 5], '600-3': [370, 600, 3],
  '700-2': [420, 700, 2], '800-2': [480, 800, 2], '900-2': [600, 900, 2],
  '450-18': [350, 450, 18], '500-14': [400, 500, 14], '600-10': [470, 600, 10],
};
/** Tabel 8.2 (Y-block): [30<t≤60, 60<t≤200]; null = disepakati pabrik dan pembeli. */
type R3 = [number, number, number] | null;
export const T82: Record<string, [R3, R3]> = {
  '350-22-LT': [[210, 330, 18], [200, 320, 15]], '350-22-RT': [[220, 330, 18], [210, 320, 15]], '350-22': [[220, 330, 18], [210, 320, 15]],
  '400-18-LT': [[230, 380, 15], [220, 360, 12]], '400-18-RT': [[250, 390, 15], [240, 370, 12]], '400-18': [[250, 390, 15], [240, 370, 12]],
  '400-15': [[250, 390, 14], [240, 370, 11]],
  '450-10': [null, null], '500-7': [[300, 450, 7], [290, 420, 5]], '550-5': [[330, 520, 4], [320, 500, 3]],
  '600-3': [[360, 600, 2], [340, 550, 1]], '700-2': [[400, 700, 2], [380, 650, 1]], '800-2': [null, null], '900-2': [null, null],
  '450-18': [[340, 430, 14], null], '500-14': [[390, 480, 12], null], '600-10': [[450, 580, 8], null],
};
/** Tabel 8.3 / 8.4: [suhu uji °C | 'RT', KV rata-rata min t≤30, 30<t≤60, 60<t≤200]. */
export const T83: Record<string, [string, number, number, number]> = {
  '350-22-LT': ['−40 °C', 12, 12, 10], '350-22-RT': ['suhu ruang', 17, 17, 15],
  '400-18-LT': ['−20 °C', 12, 12, 10], '400-18-RT': ['suhu ruang', 14, 14, 12],
};
const SOLID = ['450-18', '500-14', '600-10'];

function ductile(id: string): AccGrade {
  const build = (ctx: AccCtx): Resolved => {
    const t = tOf(ctx);
    const warnings: string[] = ['Kimia besi nodular ditetapkan pabrik: laporkan C, Si, Mn, P, S, Mg (serta Ni, Cu bila ditambahkan). Tabel 8.1 tidak memberi batas unsur.'];
    const notes = ['Nodularitas minimal 90 %, grafit bentuk V/VI.', SOLID.includes(id) ? 'Matriks dominan ferit (perlit maks. 5 %), sementit bebas maks. 1 %.' : 'Struktur matriks menurut kolom "recommended matrix structure".'];
    if (t === null) return { chemistry: [], mechanical: [], warnings: [...warnings, 'Isi tebal dinding relevan (t): Tabel 8.1 (t ≤ 30 mm), Tabel 8.2 (30 < t ≤ 200 mm).'], notes };
    let row: R3;
    if (t <= 30) row = T81[id];
    else if (t <= 200) {
      const pair = T82[id];
      row = t <= 60 ? pair[0] : pair[1];
    } else return { chemistry: [], mechanical: [], warnings: [...warnings, 'Tebal > 200 mm: sifat minimum, jenis dan ukuran sampel disepakati pabrik dan pembeli dengan pertimbangan khusus BKI (catatan 3 Tabel 8.2).'], notes };
    if (!row) return { chemistry: [], mechanical: [], warnings: [...warnings, `Grade ${id} pada tebal ${t} mm: sifat minimum disepakati pabrik dan pembeli (Tabel 8.2).`], notes };
    const mechanical: AccParam[] = [
      P('Rp', 'Proof stress Rp0,2', 'N/mm²', { min: row[0] }),
      P('Rm', 'Kekuatan tarik Rm', 'N/mm²', { min: row[1] }),
      P('A', 'Elongasi A (5,65√S0)', '%', { min: row[2] }),
    ];
    const kv = T83[id];
    if (kv) mechanical.push(P('KV', `Energi impak KV rata-rata (V-notch, uji ${kv[0]})`, 'J', { min: t <= 30 ? kv[1] : t <= 60 ? kv[2] : kv[3] }, { note: 'Rata-rata tiga uji (Tabel 8.3 untuk t ≤ 30 mm, Tabel 8.4 untuk t > 30 mm).' }));
    else notes.push('Grade ini tidak punya persyaratan impak di Tabel 8.3 dan 8.4.');
    return { chemistry: [], mechanical, warnings, notes: [t <= 30 ? 'Sampel menurut Tabel 8.1 (sampel 25 mm).' : 'Sampel Y-block / cast-on menurut Tabel 8.2.', ...notes] };
  };
  return { id: `GJS-${id}`, label: `Besi nodular ${id}`, family: 'Besi nodular (Tabel 8.1–8.4)', chemistry: [], mechanical: [], build };
}

/** Tabel 8.5: kekuatan tarik Rm minimum terpilih; rentang sampel Type II; minimum sampel cor-on menurut tebal 20–40/40–80/80–150/150–300 mm. */
export const T85: Record<number, { type2: [number, number]; castOn: [number, number, number, number] }> = {
  200: { type2: [200, 300], castOn: [170, 155, 140, 130] },
  225: { type2: [225, 325], castOn: [190, 170, 155, 145] },
  250: { type2: [250, 350], castOn: [210, 190, 170, 160] },
  275: { type2: [275, 375], castOn: [230, 210, 190, 180] },
  300: { type2: [300, 400], castOn: [250, 225, 210, 190] },
  350: { type2: [350, 450], castOn: [290, 260, 240, 220] },
};

function grey(rm: number): AccGrade {
  const build = (ctx: AccCtx): Resolved => {
    const row = T85[rm];
    const cast = ctx.sample === 'caston';
    const t = tOf(ctx);
    const warnings: string[] = [];
    const notes = ['Hanya kekuatan tarik yang diuji; Rm minimum terpilih tidak boleh kurang dari 200 N/mm².', 'Derajat kejenuhan Sc = %C / (4,3 − 0,33 (%Si + %P)) maks. 1,0 (lihat baris Sc).', 'NDT umumnya tidak disyaratkan (Sec. 8 C.5.5).'];
    let req: AccParam['req'];
    if (!cast) req = { min: row.type2[0], max: row.type2[1] };
    else if (t === null) { warnings.push('Isi tebal dinding (t) untuk batas sampel cor-on (20–300 mm).'); req = {}; }
    else if (t < 20 || t > 300) { warnings.push('Tebal di luar 20–300 mm: batas sampel cor-on tidak ada di Tabel 8.5.'); req = {}; }
    else req = { min: row.castOn[t <= 40 ? 0 : t <= 80 ? 1 : t <= 150 ? 2 : 3] };
    const mechanical: AccParam[] = [P('Rm', cast ? 'Kekuatan tarik Rm (sampel cor-on)' : 'Kekuatan tarik Rm (sampel Type II)', 'N/mm²', req, cast && !Object.keys(req).length ? { info: true } : {})];
    const chemistry: AccParam[] = [
      P('C', 'C', '%', {}, { info: true }), P('Si', 'Si', '%', {}, { info: true }), P('P', 'P', '%', {}, { info: true }),
      { key: 'Sc', label: 'Sc = C / (4,3 − 0,33 (Si + P))', req: { max: 1 }, derive: { from: ['C', 'Si', 'P'], fn: ([c, si, p]) => c / (4.3 - 0.33 * (si + p)) } },
    ];
    return { chemistry, mechanical, warnings, notes };
  };
  return { id: `GJL-${rm}`, label: `Besi kelabu Rm ${rm}`, family: 'Besi kelabu (Tabel 8.5)', chemistry: [], mechanical: [], build };
}

const copper = LINER[0].grades.filter((g) => g.family === 'Paduan tembaga cor');
const copperInput = (LINER[0].inputs ?? []).filter((i) => i.key === 'kondisi');
const ownInputs: AccCtxInput[] = [
  { key: 't', kind: 'number', label: 'Tebal dinding relevan t', unit: 'mm', hint: 'Menentukan tabel besi nodular (8.1 atau 8.2), impak, dan batas sampel cor-on besi kelabu.', forFamilies: ['Besi nodular (Tabel 8.1–8.4)', 'Besi kelabu (Tabel 8.5)'] },
  { key: 'sample', kind: 'select', label: 'Jenis sampel uji', defaultValue: 'type2', options: [{ value: 'type2', label: 'Sampel terpisah Type II' }, { value: 'caston', label: 'Sampel cor-on (cast-on)' }], forFamilies: ['Besi kelabu (Tabel 8.5)'] },
];
const inputs: AccCtxInput[] = [...(CAST_SET.inputs ?? []), ...ownInputs, ...copperInput].filter((i, idx, a) => a.findIndex((j) => j.key === i.key) === idx);

export const PUMP_CASING: AcceptanceSet[] = [
  {
    procedureId: 'C-M13E',
    source: 'Vol.V Sec. 7 Tabel 7.1–7.4 (baja cor), Sec. 8 Tabel 8.1–8.5 (besi cor), Sec. 11 Tabel 11.10–11.11 (paduan tembaga cor), edisi Juli 2026',
    inputs,
    grades: [...CAST_SET.grades, ...Object.keys(T81).map(ductile), ...Object.keys(T85).map((k) => grey(Number(k))), ...copper],
    notes: ['Berlaku untuk casing pompa kelas I dan II. Kelas III: sertifikat atau laporan uji manufaktur cukup.'],
  },
];
