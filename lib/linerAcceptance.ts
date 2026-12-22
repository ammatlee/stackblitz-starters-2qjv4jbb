/** Shaft liner: Vol.V Juli 2026 Sec. 11 Tabel 11.10–11.11 (paduan tembaga cor) dan Sec. 7 Tabel 7.12–7.13 (baja cor stainless). */
import type { AcceptanceSet, AccGrade, AccParam, Req } from './materialAcceptance';

const p = (key: string, req: Req, unit = '%', label = key): AccParam => ({ key, label, unit, req });
/** "-0.01" = maks.; "88-90" = rentang; "84.5-" = min. */
const chem = (s: string): AccParam[] =>
  s.split(' ').map((item) => {
    const [el, v] = item.split(':');
    const [a, b] = v.split('-');
    return p(el, { ...(a ? { min: Number(a) } : {}), ...(b ? { max: Number(b) } : {}) });
  });

const COND = ['Sand cast', 'Permanent mould', 'Centrifugal', 'Continuous'];
/** Per kondisi suplai: [Rp0,2, Rm, A, HB]; null = tidak ada di Tabel 11.11. */
type M = ([number, number, number, number] | null)[];
const cu = (id: string, c: string, m: M, extra?: string): AccGrade => ({
  id, label: id, family: 'Paduan tembaga cor', chemistry: chem(c), mechanical: [],
  build: (ctx) => {
    const i = Number(ctx.kondisi ?? 0);
    const v = m[i];
    return {
      chemistry: chem(c),
      mechanical: v ? [p('Rp0,2', { min: v[0] }, 'N/mm²'), p('Rm', { min: v[1] }, 'N/mm²'), p('A', { min: v[2] }), p('HB', { min: v[3] }, '')] : [],
      warnings: v ? [] : [`${id} tidak memiliki nilai untuk kondisi ${COND[i]} di Tabel 11.11.`],
      notes: ['Uji kekedapan shaft liner: minimum 2 bar, disaksikan surveyor (Sec. 11 B.9.4).', ...(extra ? [extra] : [])],
    };
  },
});
const ss = (id: string, c: string, rp: number, rm: [number, number], a: number, kv: number): AccGrade => ({
  id, label: id, family: 'Baja cor stainless', chemistry: chem(c),
  mechanical: [p('Rp', { min: rp }, 'N/mm²'), p('Rm', { min: rm[0], max: rm[1] }, 'N/mm²'), p('A5', { min: a }), p('KV', { min: kv }, 'J', 'KV suhu ruang')],
  notes: [
    'Tebal maksimum 150 mm. Uji kekedapan shaft liner: minimum 2 bar.',
    'Perlakuan panas semua grade: solution annealing dan quench air (Tabel 7.13 catatan 1). KV suhu ruang: nilai individual tidak kurang dari 70 % (catatan 6).',
    ...(['1.4309', '1.4308', '1.4552', '1.4409', '1.4408', '1.4581', '1.4458'].includes(id) ? ['Rp1,0 pada tabel; Rp0,2 dapat diperkirakan dengan mengurangi 25 N/mm² (catatan 4).'] : ['Nilai Rp pada tabel adalah Rp0,2 (catatan 5).']),
    ...(id === '1.4552' || id === '1.4581' ? ['Nb: min. 8 × C dan maks. 1,00 (Tabel 7.12); hanya batas maksimum yang diperiksa di sini.'] : []),
    ...(id === '1.4469' ? ['Nilai pitting factor Pf = Cr + 3,3·Mo + 16·N ≥ 40 dapat diminta (Tabel 7.12 catatan 2).'] : []),
  ],
});

export const LINER: AcceptanceSet[] = [
  {
    procedureId: 'C-M02E',
    source: 'Vol.V Sec. 11 Tabel 11.10–11.11; Sec. 7 Tabel 7.12–7.13, edisi Juli 2026',
    inputs: [{ key: 'kondisi', kind: 'select', label: 'Kondisi cor', options: COND.map((label, i) => ({ value: String(i), label })), defaultValue: '0', forFamilies: ['Paduan tembaga cor'] }],
    grades: [
      cu('G-CuSn10', 'Al:-0.01 Cu:88-90 Fe:-0.2 Mn:-0.1 Ni:-0.2 P:-0.2 Pb:-1 S:-0.05 Sb:-0.2 Si:-0.02 Sn:9-11 Zn:-0.5', [[130, 270, 18, 70], [160, 270, 10, 80], [160, 270, 10, 80], [170, 280, 10, 80]]),
      cu('G-CuSn12', 'Al:-0.01 Cu:85-88.5 Fe:-0.2 Mn:-0.2 Ni:-0.2 P:-0.6 Pb:-0.7 S:-0.05 Sb:-0.15 Si:-0.01 Sn:11-13 Zn:-0.5', [[140, 260, 12, 60], [150, 270, 5, 65], [150, 280, 8, 65], [150, 300, 6, 65]]),
      cu('G-CuSn12Ni', 'Al:-0.01 Cu:84.5-87.5 Fe:-0.2 Mn:-0.2 Ni:1.5-2.5 P:0.05-0.4 Pb:-0.3 S:-0.05 Sb:-0.1 Si:-0.01 Sn:11-13 Zn:-0.4', [[160, 280, 14, 90], null, [180, 300, 8, 100], [180, 300, 10, 95]]),
      cu('G-CuSn5ZnPb', 'Al:-0.01 Cu:83-87 Fe:-0.3 Ni:-0.2 P:-0.1 Pb:4-6 S:-0.1 Sb:-0.25 Si:-0.01 Sn:4-6 Zn:4-6', [[90, 240, 18, 60], [110, 220, 8, 65], [110, 250, 13, 65], [110, 250, 13, 65]]),
      cu('G-CuSn7ZnPb', 'Al:-0.01 Cu:81-85 Fe:-0.2 Ni:-2 P:-0.1 Pb:5-8 S:-0.1 Sb:-0.3 Si:-0.01 Sn:6-8 Zn:2-5', [[120, 240, 15, 65], [120, 230, 12, 60], [130, 270, 13, 75], [130, 270, 16, 70]]),
      cu('G-CuAl10Ni', 'Al:8.5-10.5 Bi:-0.01 Cr:-0.05 Cu:76-83 Fe:4-5.5 Mg:-0.05 Mn:-3 Ni:4-6 Pb:-0.03 Si:-0.1 Sn:-0.1 Zn:-0.5', [[270, 600, 13, 140], [300, 650, 10, 150], [300, 700, 13, 160], [300, 700, 13, 160]]),
      cu('G-CuAl11Ni', 'Al:10-12 Cu:72-78 Fe:4-7 Mg:-0.05 Mn:-2.5 Ni:4-7.5 Pb:-0.05 Si:-0.1 Sn:-0.2 Zn:-0.5', [[320, 680, 5, 170], [400, 750, 5, 200], [400, 750, 5, 185], null]),
      cu('G-CuNi10', 'Al:-0.01 C:-0.1 Cu:84.5- Fe:1-1.8 Mg:-0.05 Mn:-2.5 Ni:4-7.5 Pb:-0.05 Si:-0.1 Sn:-0.2 Zn:-0.5', [[150, 310, 20, 100], null, [100, 280, 25, 70], [100, 280, 25, 70]],
        'Periksa kandungan Ni: Tabel 11.10 Rules mencetak Ni 4,0 sampai 7,5 %, tidak cocok dengan sebutan CuNi10 (standar EN 1982 biasanya sekitar 9 sampai 11 %). Kemungkinan salah cetak; konfirmasi ke BKI atau pakai spesifikasi yang disetujui.'),
      cu('G-CuNi30', 'Al:-0.01 B:-0.01 Bi:-0.01 C:-0.03 Cd:-0.02 Fe:0.5-1.5 Mg:-0.01 Mn:0.6-1.2 Nb:0.5-1 Ni:29-31 P:-0.01 Pb:-0.01 S:-0.01 Se:-0.01 Si:0.3-0.7 Te:-0.01 Zn:-0.5', [[230, 440, 18, 115], null, null, null]),
      ss('1.4309', 'C:-0.03 Si:-1.5 Mn:-2 P:-0.035 S:-0.025 Cr:18-20 Ni:9-12 N:-0.2', 210, [440, 640], 30, 80),
      ss('1.4308', 'C:-0.07 Si:-1.5 Mn:-1.5 P:-0.04 S:-0.03 Cr:18-20 Ni:8-11', 200, [440, 640], 30, 60),
      ss('1.4552', 'C:-0.07 Si:-1.5 Mn:-1.5 P:-0.04 S:-0.03 Cr:18-20 Ni:9-12 Nb:-1', 200, [440, 640], 25, 40),
      ss('1.4409', 'C:-0.03 Si:-1.5 Mn:-2 P:-0.035 S:-0.025 Cr:18-20 Mo:2-2.5 Ni:9-12 N:-0.2', 220, [440, 640], 30, 80),
      ss('1.4408', 'C:-0.07 Si:-1.5 Mn:-1.5 P:-0.04 S:-0.03 Cr:18-20 Mo:2-2.5 Ni:9-12', 210, [440, 640], 30, 60),
      ss('1.4581', 'C:-0.07 Si:-1.5 Mn:-1.5 P:-0.04 S:-0.03 Cr:18-20 Mo:2-2.5 Ni:9-12 Nb:-1', 210, [440, 640], 25, 40),
      ss('1.4458', 'C:-0.03 Si:-1 Mn:-2 P:-0.035 S:-0.025 Cr:19-22 Mo:2-2.5 Ni:26-30 Cu:-2 N:-0.2', 190, [430, 630], 30, 60),
      ss('1.4470', 'C:-0.03 Si:-1 Mn:-2 P:-0.035 S:-0.025 Cr:21-23 Mo:2.5-3.5 Ni:4.5-6.5 N:0.12-0.2', 420, [600, 800], 20, 30),
      ss('1.4517', 'C:-0.03 Si:-1 Mn:-1.5 P:-0.035 S:-0.025 Cr:24.5-26.5 Mo:2.5-3.5 Ni:5-7 Cu:2.75-3.5 N:0.12-0.22', 480, [650, 850], 22, 50),
      ss('1.4469', 'C:-0.03 Si:-1 Mn:-1 P:-0.035 S:-0.025 Cr:25-27 Mo:3-5 Ni:6-8 Cu:-1.3 N:0.12-0.22', 480, [650, 850], 22, 50),
    ],
  },
];
