/**
 * Kriteria penerimaan baja cor (ITS C-H03E).
 * Sumber: Rules for Materials (Pt.1, Vol.V) edisi Juli 2026, Sec. 7 Tabel 7.1 (kimia), 7.2 (EN 10293), 7.3 (EN 10213), 7.4 (grade menurut B.2.3).
 * Tiga jalur mekanik: Tabel 7.4 (grade menurut kekuatan tarik), Tabel 7.2, dan Tabel 7.3. Grade standar (7.2, 7.3) memakai batas kimia
 * dari standarnya (Sec. 7 B.4.1.2), jadi tidak ada tabel kimia untuk keduanya di sini.
 */
import { num } from './classValidity/dateUtils';
import type { AccCtx, AccGrade, AccParam, AcceptanceSet, Req, Resolved } from './materialAcceptance';

const C = (key: string, label: string, req: Req, extra: Partial<AccParam> = {}): AccParam => ({ key, label, unit: '%', req, ...extra });
const r1 = (x: number) => Math.round(x * 10) / 10;

const tOf = (ctx: AccCtx): number | null => {
  const v = num(ctx.t ?? '');
  return v !== null && v > 0 ? v : null;
};
const isWelded = (ctx: AccCtx) => ctx.application === 'welded';

/** Tabel 7.4: [Rm min, ReH min, A5 min, Z min]. */
export const T74_CMN: [number, number, number, number][] = [[400, 200, 25, 40], [440, 220, 22, 30], [480, 240, 20, 27], [520, 260, 18, 25], [560, 300, 15, 20], [600, 320, 13, 20]];
export const T74_ALLOY_NONWELDED: [number, number, number, number][] = [[550, 340, 16, 35], [600, 400, 16, 35], [650, 450, 14, 32], [700, 540, 12, 28]];
export const T74_ALLOY_WELDED: [number, number, number, number][] = [[550, 355, 18, 30], [600, 400, 16, 30], [650, 450, 14, 30], [700, 540, 12, 28]];

const RESIDUALS: [string, number][] = [['Cu', 0.3], ['Cr', 0.3], ['Ni', 0.4], ['Mo', 0.15]];
const ALLOY_MIN: [string, number][] = [['Cu', 0.3], ['Cr', 0.4], ['Ni', 0.4], ['Mo', 0.15]];

function chemistry74(type: 'cmn' | 'alloy', welded: boolean): { params: AccParam[]; warnings: string[] } {
  if (type === 'alloy' && welded) {
    return { params: [], warnings: ['Coran las dari baja paduan: nilai unsur paduan disepakati dengan BKI. Tabel 7.1 tidak memberi angka.'] };
  }
  const params: AccParam[] = [
    C('C', 'C', { max: type === 'cmn' ? (welded ? 0.23 : 0.4) : 0.45 }),
    C('Si', 'Si', { max: 0.6 }),
    C('Mn', 'Mn', { min: 0.5, max: 1.6 }),
    C('S', 'S', { max: type === 'alloy' ? 0.03 : 0.035 }),
    C('P', 'P', { max: 0.035 }),
  ];
  if (type === 'cmn') {
    for (const [k, v] of RESIDUALS) params.push(C(k, k, { max: v }));
    params.push({
      key: 'Res',
      label: 'Total residu (Cu + Cr + Ni + Mo)',
      unit: '%',
      req: { max: 0.8 },
      derive: { from: ['Cu', 'Cr', 'Ni', 'Mo'], fn: ([cu, cr, ni, mo]) => cu + cr + ni + mo },
      note: 'Rules tidak mendefinisikan unsur pembentuk total residu; saya jumlahkan Cu, Cr, Ni, Mo. Konfirmasi bila ragu.',
    });
  } else {
    for (const [k, v] of ALLOY_MIN) params.push(C(k, k, { min: v }, { info: true, note: `Minimum ${String(v).replace('.', ',')} %; cukup satu unsur yang memenuhi (lihat baris di bawah). Isi 0 bila tidak ada.` }));
    params.push({
      key: 'AlloyOk',
      label: 'Jumlah unsur paduan yang memenuhi minimum',
      req: { min: 1 },
      derive: { from: ['Cu', 'Cr', 'Ni', 'Mo'], fn: ([cu, cr, ni, mo]) => (cu >= 0.3 ? 1 : 0) + (cr >= 0.4 ? 1 : 0) + (ni >= 0.4 ? 1 : 0) + (mo >= 0.15 ? 1 : 0) },
      note: 'Baja paduan: sedikitnya satu dari Cu, Cr, Ni, Mo harus memenuhi kandungan minimum (catatan 1 Tabel 7.1).',
    });
  }
  if (welded) {
    params.push(C('V', 'V', {}, { info: true, optional: true, note: 'Hanya dipakai untuk hitungan Ceq.' }));
    params.push({
      key: 'Ceq',
      label: 'Ceq = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15',
      unit: '%',
      req: {},
      info: true,
      derive: { from: ['C', 'Mn', 'Cr', 'Mo', 'V', 'Ni', 'Cu'], fn: ([c, mn, cr, mo, v, ni, cu]) => c + mn / 6 + (cr + mo + v) / 5 + (ni + cu) / 15 },
      note: 'Dipakai bila ada syarat khusus mampu las (Sec. 7 B.4.1.4); tidak ada batas Ceq di tabel. Isi 0 untuk unsur yang tidak ada.',
    });
  }
  return { params, warnings: [] };
}

function grade74(id: string, label: string, type: 'cmn' | 'alloy', rm: number): AccGrade {
  const family = type === 'cmn' ? 'Tabel 7.4: C dan C-Mn' : 'Tabel 7.4: baja paduan';
  const build = (ctx: AccCtx): Resolved => {
    const welded = isWelded(ctx);
    const rows = type === 'cmn' ? T74_CMN : welded ? T74_ALLOY_WELDED : T74_ALLOY_NONWELDED;
    const row = rows.find((r) => r[0] === rm)!;
    const chem = chemistry74(type, welded);
    const mechanical: AccParam[] = [
      { key: 'ReH', label: 'Yield strength ReH', unit: 'N/mm²', req: { min: row[1] } },
      { key: 'Rm', label: `Kekuatan tarik Rm (minimum ${rm})`, unit: 'N/mm²', req: { min: row[0], max: row[0] + 150 }, note: 'Hasil uji tidak boleh melebihi minimum yang ditetapkan lebih dari 150 N/mm² (catatan 2).' },
      { key: 'A5', label: 'Elongasi A5', unit: '%', req: { min: row[2] } },
      { key: 'Z', label: 'Reduksi penampang Z', unit: '%', req: { min: row[3] } },
      {
        key: 'KV',
        label: `Energi impak KV Charpy V (uji ${welded ? '0 °C' : 'suhu ambien 23 ± 5 °C'})`,
        unit: 'J',
        req: { min: 27 },
        note: 'Pertimbangan khusus untuk persyaratan impak alternatif dapat disepakati dengan BKI (catatan 3). Redaksi catatan ini diperjelas untuk kapal atau unit lepas pantai yang dikontrak pada atau setelah 1 Januari 2027; angkanya tidak berubah.',
      },
    ];
    return {
      chemistry: chem.params,
      mechanical,
      warnings: chem.warnings,
      notes: [`${welded ? 'Coran untuk konstruksi las' : 'Coran untuk konstruksi tanpa las'}. Kekuatan tarik di antara dua nilai bertingkat boleh diinterpolasi (catatan 1).`, 'Analisis kimia: analisis heat (Tabel 7.1).'],
    };
  };
  return { id, label, family, chemistry: [], mechanical: [], build };
}

/** Tabel 7.2 (EN 10293): [ReH, Rm, A5, Z, KV t≤30, KV t>30]. */
export const T72: Record<string, [number, number, number, number, number, number]> = {
  'GS-200 (N)': [200, 380, 25, 40, 35, 35],
  'GS-240 (N)': [230, 450, 22, 31, 27, 27],
  'G28Mn6 (N)': [260, 520, 18, 25, 27, 22],
  'G28Mn6 (QT)': [300, 600, 15, 21, 27, 20],
};

function grade72(id: string): AccGrade {
  const build = (ctx: AccCtx): Resolved => {
    const [reh, rm, a, z, kvLow, kvHigh] = T72[id];
    const t = tOf(ctx);
    const warnings: string[] = ['Grade standar: batas komposisi kimia mengikuti standarnya (Vol.V Sec. 7 B.4.1.2), bukan Tabel 7.1.'];
    if (isWelded(ctx)) warnings.push('Untuk coran struktur las di perkapalan berlaku Tabel 7.3 (catatan 1 Tabel 7.2).');
    const mechanical: AccParam[] = [
      { key: 'ReH', label: 'Yield strength ReH', unit: 'N/mm²', req: { min: reh } },
      { key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: { min: rm } },
      { key: 'A5', label: 'Elongasi A5', unit: '%', req: { min: a } },
      { key: 'Z', label: 'Reduksi penampang Z', unit: '%', req: { min: z } },
    ];
    if (t === null) warnings.push('Isi tebal sampel (t) untuk melihat batas energi impak (t ≤ 30 mm atau > 30 mm).');
    else mechanical.push({ key: 'KV', label: `Energi impak KV rata-rata 3 uji (suhu ruang), t ${t <= 30 ? '≤ 30' : '> 30'} mm`, unit: 'J', req: { min: t <= 30 ? kvLow : kvHigh } });
    return { chemistry: [], mechanical, warnings, notes: ['Tebal sampel uji (t) menentukan batas impak.'] };
  };
  return { id, label: id, family: 'Tabel 7.2: EN 10293', chemistry: [], mechanical: [], build };
}

/** Tabel 7.3 (EN 10213): per rentang tebal dinding: [ReH, Rm min, Rm max, A5, KV, suhu transisi 27 J (teks)]. ReH untuk tebal > 100 mm hanya perkiraan. */
type T73Row = { upTo: number; reh: number; rm: [number, number]; a: number; kv: number; t27: string; approx?: boolean };
export const T73: Record<string, T73Row[]> = {
  'GS-16Mn5 (N)': [
    { upTo: 50, reh: 260, rm: [430, 600], a: 25, kv: 65, t27: '−25 °C' },
    { upTo: 100, reh: 230, rm: [430, 600], a: 25, kv: 45, t27: '−15 °C' },
  ],
  'GS-20Mn5 (N)': [
    { upTo: 50, reh: 300, rm: [500, 650], a: 22, kv: 55, t27: '−20 °C' },
    { upTo: 100, reh: 260, rm: [500, 650], a: 22, kv: 40, t27: '−10 °C' },
    { upTo: 160, reh: 260, rm: [480, 630], a: 20, kv: 35, t27: '0 °C', approx: true },
    { upTo: Infinity, reh: 240, rm: [450, 600], a: 20, kv: 27, t27: 'suhu ruang', approx: true },
  ],
  'GS-20Mn5 (Q+T)': [
    { upTo: 50, reh: 360, rm: [500, 650], a: 24, kv: 70, t27: '−30 °C' },
    { upTo: 100, reh: 300, rm: [500, 650], a: 24, kv: 50, t27: '−20 °C' },
    { upTo: 160, reh: 280, rm: [500, 650], a: 22, kv: 40, t27: '−10 °C', approx: true },
    { upTo: Infinity, reh: 260, rm: [480, 630], a: 22, kv: 30, t27: 'suhu ruang', approx: true },
  ],
};

function grade73(id: string): AccGrade {
  const build = (ctx: AccCtx): Resolved => {
    const t = tOf(ctx);
    const warnings: string[] = ['Grade standar: batas komposisi kimia mengikuti standarnya (Vol.V Sec. 7 B.4.1.2), bukan Tabel 7.1.'];
    if (t === null) return { chemistry: [], mechanical: [], warnings: [...warnings, 'Isi tebal dinding (t): semua batas Tabel 7.3 bergantung pada tebal.'], notes: [] };
    const rows = T73[id];
    const row = rows.find((r) => t <= r.upTo);
    if (!row) return { chemistry: [], mechanical: [], warnings: [...warnings, 'Tebal di luar cakupan Tabel 7.3 untuk grade ini (grade GS-16Mn5 sampai 100 mm).'], notes: [] };
    const mechanical: AccParam[] = [
      {
        key: 'ReH',
        label: 'Yield strength ReH (0,2 % proof stress bila tidak ada yield jelas)',
        unit: 'N/mm²',
        req: { min: row.reh },
        optional: row.approx,
        note: row.approx ? 'Nilai dalam kurung di Tabel 7.3: hanya perkiraan minimum yield di dalam coran, bukan persyaratan.' : undefined,
      },
      { key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: { min: row.rm[0], max: row.rm[1] } },
      { key: 'A5', label: 'Elongasi A5', unit: '%', req: { min: row.a } },
      { key: 'KV', label: 'Energi impak KV rata-rata 3 uji (suhu ruang)', unit: 'J', req: { min: row.kv } },
      { key: 'KVi', label: 'KV individu terendah', unit: 'J', req: { min: r1(row.kv * 0.7) }, note: 'Minimal 70 % dari nilai rata-rata yang disyaratkan (catatan 3).' },
    ];
    return {
      chemistry: [],
      mechanical,
      warnings,
      notes: [`Suhu transisi T [27 J] ≈ ${row.t27}: persyaratan untuk struktur las di perkapalan (catatan 5).`, `Kondisi perlakuan panas: ${id.includes('(Q+T)') ? 'quenched and tempered' : 'normalized'}.`],
    };
  };
  return { id, label: id, family: 'Tabel 7.3: EN 10213', chemistry: [], mechanical: [], build };
}

export const CAST_SET: AcceptanceSet = {
  procedureId: 'C-H03E',
  source: 'Vol.V Sec. 7 Tabel 7.1 (kimia), 7.2 (EN 10293), 7.3 (EN 10213), 7.4 (grade menurut B.2.3), edisi Juli 2026',
  inputs: [
    {
      key: 'application',
      kind: 'select',
      label: 'Jenis konstruksi',
      defaultValue: 'nonwelded',
      options: [
        { value: 'nonwelded', label: 'Tanpa las' },
        { value: 'welded', label: 'Dilas' },
      ],
      forFamilies: ['Tabel 7.4: C dan C-Mn', 'Tabel 7.4: baja paduan', 'Tabel 7.2: EN 10293'],
    },
    { key: 't', kind: 'number', label: 'Tebal sampel / dinding t', unit: 'mm', hint: 'Menentukan batas impak (Tabel 7.2) dan semua batas Tabel 7.3.', forFamilies: ['Tabel 7.2: EN 10293', 'Tabel 7.3: EN 10213'] },
  ],
  grades: [
    ...T74_CMN.map((r) => grade74(`CMn-${r[0]}`, `C, C-Mn ${r[0]}`, 'cmn', r[0])),
    ...T74_ALLOY_NONWELDED.map((r) => grade74(`Alloy-${r[0]}`, `Paduan ${r[0]}`, 'alloy', r[0])),
    ...Object.keys(T72).map(grade72),
    ...Object.keys(T73).map(grade73),
  ],
  notes: ['Rata-rata impak dari satu set tiga uji; suhu uji dan nilai KV menurut tabel grade yang dipilih. Pengambilan sampel mengikuti Sec. 7 A.10.2 dan B.5.'],
};
