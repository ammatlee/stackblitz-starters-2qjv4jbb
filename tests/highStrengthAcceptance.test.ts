import { describe, expect, it } from 'vitest';
import { acceptanceFor, evaluate, resolveGrade } from '../lib/materialAcceptance';
import { HS_EFFECTIVE, hsAvailable } from '../lib/steelPlateAcceptance';

const set = acceptanceFor('C-H01E')!;
const res = (id: string, ctx: Record<string, string> = {}) => resolveGrade(set.grades.find((g) => g.id === id)!, { delivery: 'TM', product: 'plate', orient: 'long', ...ctx });
const mech = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).mechanical.find((p) => p.key === key);
const chem = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).chemistry.find((p) => p.key === key);
const warn = (id: string, ctx: Record<string, string>) => (res(id, ctx).warnings ?? []).join(' | ');

describe('baja high strength: daftar dan ketersediaan', () => {
  it('30 grade: 6 kekuatan × A, D, E, F dan 890, 960 × A, D, E', () => {
    const hs = set.grades.filter((g) => g.family.startsWith('High strength'));
    expect(hs).toHaveLength(30);
    expect(hs.map((g) => g.id)).toContain('KI-F690');
    expect(hs.map((g) => g.id)).not.toContain('KI-F890');
    expect(hs.map((g) => g.id)).toContain('KI-E960');
    expect(set.grades).toHaveLength(46);
  });
  it('kondisi suplai yang tersedia menurut Tabel 4.11', () => {
    expect(hsAvailable('N', 'A', 460)).toBe(true);
    expect(hsAvailable('N', 'F', 420)).toBe(false);
    expect(hsAvailable('N', 'D', 500)).toBe(false);
    expect(hsAvailable('TM', 'F', 690)).toBe(true);
    expect(hsAvailable('TM', 'D', 960)).toBe(false);
    expect(hsAvailable('QT', 'E', 960)).toBe(true);
    expect(hsAvailable('QT', 'D', 890)).toBe(true);
  });
  it('grade yang tidak tersedia: peringatan dengan kondisi yang tersedia, tanpa baris', () => {
    const r = res('KI-D500', { delivery: 'N' });
    expect(r.mechanical).toHaveLength(0);
    expect(r.warnings?.join(' ')).toContain('tidak tersedia dalam kondisi suplai N/NR');
    expect(r.warnings?.join(' ')).toContain('TM, QT');
  });
  it('selalu ada keterangan tanggal berlaku 1 Januari 2027', () => {
    expect(HS_EFFECTIVE).toBe('2027-01-01');
    expect(warn('KI-D420', { t: '40' })).toContain('1 Januari 2027');
  });
  it('isian kondisi suplai dan produk hanya untuk family high strength; specimen untuk semua family pelat', () => {
    const d = set.inputs!.find((i) => i.key === 'delivery')!;
    const pr = set.inputs!.find((i) => i.key === 'product')!;
    const sp = set.inputs!.find((i) => i.key === 'specimen')!;
    expect(d.forFamilies).toContain('High strength 420');
    expect(d.forFamilies).not.toContain('Normal strength');
    expect(pr.forFamilies).toContain('High strength 420');
    expect(pr.forFamilies).not.toContain('Normal strength');
    // Tabel 4.15 (elongasi A200) berlaku untuk high strength 420 sampai 690, jadi specimen tampil juga di sana
    expect(sp.forFamilies).toContain('High strength 420');
    expect(sp.forFamilies).toContain('Normal strength');
    expect(sp.forFamilies).toContain('Higher strength');
  });
});

describe('Tabel 4.11: komposisi kimia', () => {
  it('N/NR: kolom A/D dan kolom E', () => {
    expect(chem('KI-A420', { delivery: 'N' }, 'C')?.req).toEqual({ max: 0.2 });
    expect(chem('KI-A420', { delivery: 'N' }, 'P')?.req).toEqual({ max: 0.03 });
    expect(chem('KI-A420', { delivery: 'N' }, 'S')?.req).toEqual({ max: 0.025 });
    expect(chem('KI-E460', { delivery: 'N' }, 'C')?.req).toEqual({ max: 0.18 });
    expect(chem('KI-E460', { delivery: 'N' }, 'P')?.req).toEqual({ max: 0.025 });
    expect(chem('KI-E460', { delivery: 'N' }, 'S')?.req).toEqual({ max: 0.02 });
    expect(chem('KI-A420', { delivery: 'N' }, 'V')?.req).toEqual({ max: 0.2 });
    expect(chem('KI-A420', { delivery: 'N' }, 'Ni')?.req).toEqual({ max: 0.8 });
    expect(chem('KI-A420', { delivery: 'N' }, 'Mn')?.req).toEqual({ min: 1, max: 1.7 });
  });
  it('TM: C 0,16 (A/D) dan 0,14 (E/F); V 0,12; Ni 2,00; Cr, Mo 0,50', () => {
    expect(chem('KI-D500', {}, 'C')?.req).toEqual({ max: 0.16 });
    expect(chem('KI-F500', {}, 'C')?.req).toEqual({ max: 0.14 });
    expect(chem('KI-D500', {}, 'P')?.req).toEqual({ max: 0.025 });
    expect(chem('KI-F500', {}, 'S')?.req).toEqual({ max: 0.01 });
    expect(chem('KI-D500', {}, 'V')?.req).toEqual({ max: 0.12 });
    expect(chem('KI-D500', {}, 'Ni')?.req).toEqual({ max: 2 });
    expect(chem('KI-D500', {}, 'Cr')?.req).toEqual({ max: 0.5 });
    expect(chem('KI-D500', {}, 'Mo')?.req).toEqual({ max: 0.5 });
    expect(chem('KI-D500', {}, 'Cu')?.req).toEqual({ max: 0.55 });
  });
  it('QT: Mn maks. 1,70, Si 0,80, Al 0,018, Nb 0,06, Cr 1,50, Mo 0,70, N 0,015, C 0,18', () => {
    expect(chem('KI-D500', { delivery: 'QT' }, 'Mn')?.req).toEqual({ max: 1.7 });
    expect(chem('KI-D500', { delivery: 'QT' }, 'Si')?.req).toEqual({ max: 0.8 });
    expect(chem('KI-D500', { delivery: 'QT' }, 'Al')?.req).toEqual({ min: 0.018 });
    expect(chem('KI-D500', { delivery: 'QT' }, 'Nb')?.req).toEqual({ max: 0.06 });
    expect(chem('KI-D500', { delivery: 'QT' }, 'Cr')?.req).toEqual({ max: 1.5 });
    expect(chem('KI-D500', { delivery: 'QT' }, 'Mo')?.req).toEqual({ max: 0.7 });
    expect(chem('KI-D500', { delivery: 'QT' }, 'N')?.req).toEqual({ max: 0.015 });
    expect(chem('KI-F500', { delivery: 'QT' }, 'C')?.req).toEqual({ max: 0.18 });
    expect(chem('KI-F500', { delivery: 'QT' }, 'P')?.req).toEqual({ max: 0.02 });
    expect(chem('KI-D500', { delivery: 'QT' }, 'Cu')?.req).toEqual({ max: 0.5 });
  });
  it('890 dan 960: kolom E/F untuk grade D dan E; oksigen 50 ppm hanya untuk D/E 890 dan 960', () => {
    expect(chem('KI-D890', {}, 'C')?.req).toEqual({ max: 0.14 });
    expect(chem('KI-A890', {}, 'C')?.req).toEqual({ max: 0.16 });
    expect(chem('KI-D890', {}, 'O')?.req).toEqual({ max: 50 });
    expect(chem('KI-A890', {}, 'O')).toBeUndefined();
    expect(chem('KI-D500', {}, 'O')).toBeUndefined();
    expect(chem('KI-E960', { delivery: 'QT' }, 'O')?.req).toEqual({ max: 50 });
    expect(chem('KI-A960', { delivery: 'QT' }, 'O')).toBeUndefined();
    expect(chem('KI-A960', { delivery: 'QT' }, 'C')?.req).toEqual({ max: 0.18 });
  });
  it('profil (sections): P dan S ditambah 0,005', () => {
    expect(chem('KI-D420', { product: 'section' }, 'P')?.req).toEqual({ max: 0.03 });
    expect(chem('KI-D420', { product: 'section' }, 'S')?.req).toEqual({ max: 0.02 });
    expect(chem('KI-D420', { product: 'section' }, 'P')?.note).toContain('0,005');
  });
  it('turunan: Nb+V+Ti ≤ 0,26 dan Mo+Cr ≤ 0,65 tidak berlaku untuk QT', () => {
    expect(chem('KI-D420', {}, 'NbVTi')).toBeDefined();
    expect(chem('KI-D420', {}, 'MoCr')).toBeDefined();
    expect(chem('KI-D420', { delivery: 'QT' }, 'NbVTi')).toBeUndefined();
    expect(chem('KI-D420', { delivery: 'QT' }, 'MoCr')).toBeUndefined();
    const v = (id: string, vals: Record<string, number>, ctx: Record<string, string> = {}) => evaluate(res(id, ctx).chemistry, vals).rows;
    expect(v('KI-A420', { Nb: 0.05, V: 0.12, Ti: 0.05 }, { delivery: 'N' }).find((r) => r.param.key === 'NbVTi')?.verdict).toBe('lulus');
    expect(v('KI-A420', { Nb: 0.05, V: 0.2, Ti: 0.05 }, { delivery: 'N' }).find((r) => r.param.key === 'NbVTi')?.verdict).toBe('tidak');
    expect(v('KI-D500', { Mo: 0.5, Cr: 0.5 }).find((r) => r.param.key === 'MoCr')?.verdict).toBe('tidak');
    expect(v('KI-D500', { Mo: 0.1, Cr: 0.3 }).find((r) => r.param.key === 'MoCr')?.verdict).toBe('lulus');
  });
  it('rasio Al/N ≥ 2 (opsional)', () => {
    const v = (vals: Record<string, number>) => evaluate(res('KI-D500').chemistry, vals).rows.find((r) => r.param.key === 'AlN')!;
    expect(v({ Al: 0.03, N: 0.012 }).verdict).toBe('lulus');
    expect(v({ Al: 0.02, N: 0.015 }).verdict).toBe('tidak');
    expect(v({ Al: 0.03 }).verdict).toBe('kosong');
  });
});

describe('Tabel 4.14: sifat mekanik', () => {
  it('KI-D420 t=40: ReH 420, Rm 520–680, A5 21 (L), KV 42 pada −20 °C dan individu 29,4', () => {
    expect(mech('KI-D420', { t: '40' }, 'ReH')?.req).toEqual({ min: 420 });
    expect(mech('KI-D420', { t: '40' }, 'Rm')?.req).toEqual({ min: 520, max: 680 });
    expect(mech('KI-D420', { t: '40' }, 'A5')?.req.min).toBe(21);
    expect(mech('KI-D420', { t: '40' }, 'KV')?.req.min).toBe(42);
    expect(mech('KI-D420', { t: '40' }, 'KV')?.label).toContain('−20 °C');
    expect(mech('KI-D420', { t: '40' }, 'KVi')?.req.min).toBe(29.4);
  });
  it('arah transversal: A5 19, KV 28, individu 19,6', () => {
    expect(mech('KI-D420', { t: '40', orient: 'trans' }, 'A5')?.req.min).toBe(19);
    expect(mech('KI-D420', { t: '40', orient: 'trans' }, 'KV')?.req.min).toBe(28);
    expect(mech('KI-D420', { t: '40', orient: 'trans' }, 'KVi')?.req.min).toBe(19.6);
  });
  it('suhu uji menurut huruf: A 0, D −20, E −40, F −60', () => {
    expect(mech('KI-A460', { t: '40' }, 'KV')?.label).toContain('0 °C');
    expect(mech('KI-E460', { t: '40' }, 'KV')?.label).toContain('−40 °C');
    expect(mech('KI-F460', { t: '40' }, 'KV')?.label).toContain('−60 °C');
  });
  it('yield per rentang tebal: ≤50, 50–100, 100–250', () => {
    expect(mech('KI-D500', { t: '50' }, 'ReH')?.req.min).toBe(500);
    expect(mech('KI-D500', { t: '50.1' }, 'ReH')?.req.min).toBe(480);
    expect(mech('KI-D500', { t: '100' }, 'Rm')?.req).toEqual({ min: 590, max: 770 });
    expect(mech('KI-D500', { t: '120' }, 'ReH')?.req.min).toBe(440);
    expect(mech('KI-D500', { t: '120' }, 'Rm')?.req).toEqual({ min: 540, max: 720 });
  });
  it('nilai tiap kekuatan: 620 → 700–890, 690 → 770–940 dan KV 69, 890 → 940–1100, 960 → 980–1150', () => {
    expect(mech('KI-D620', { t: '20' }, 'Rm')?.req).toEqual({ min: 700, max: 890 });
    expect(mech('KI-D620', { t: '20' }, 'KV')?.req.min).toBe(62);
    expect(mech('KI-D690', { t: '20' }, 'Rm')?.req).toEqual({ min: 770, max: 940 });
    expect(mech('KI-D690', { t: '20' }, 'KV')?.req.min).toBe(69);
    expect(mech('KI-D890', { t: '20' }, 'Rm')?.req).toEqual({ min: 940, max: 1100 });
    expect(mech('KI-D890', { t: '20' }, 'A5')?.req.min).toBe(13);
    expect(mech('KI-D960', { t: '20', delivery: 'QT' }, 'Rm')?.req).toEqual({ min: 980, max: 1150 });
    expect(mech('KI-D960', { t: '20', delivery: 'QT' }, 'A5')?.req.min).toBe(12);
  });
  it('890 dan 960 tanpa nilai pada tebal besar; tebal > 150 hanya pelat N', () => {
    expect(mech('KI-D890', { t: '60' }, 'ReH')?.req.min).toBe(830);
    expect(mech('KI-D890', { t: '120' }, 'ReH')).toBeUndefined();
    expect(warn('KI-D890', { t: '120' })).toContain('tidak memberi nilai');
    expect(mech('KI-D960', { t: '60', delivery: 'QT' }, 'ReH')).toBeUndefined();
    expect(warn('KI-D500', { t: '200' })).toContain('hanya berlaku untuk pelat N');
    expect(mech('KI-D420', { t: '200', delivery: 'N', product: 'plate' }, 'ReH')?.req.min).toBe(365);
  });
  it('tebal kosong atau di luar 3–250 mm: peringatan; A5 dan KV tetap tampil', () => {
    expect(warn('KI-D420', {})).toContain('Isi tebal nominal');
    expect(mech('KI-D420', {}, 'A5')?.req.min).toBe(21);
    expect(warn('KI-D420', { t: '2' })).toContain('mulai 3 mm');
    expect(warn('KI-D420', { t: '300' })).toContain('sampai 250 mm');
  });
  it('tebal maksimum persetujuan (Tabel 4.13)', () => {
    expect(warn('KI-D420', { t: '160', delivery: 'QT' })).toContain('melebihi tebal maksimum persetujuan 150');
    expect(warn('KI-D420', { t: '200', delivery: 'N' })).not.toContain('melebihi');
    expect(warn('KI-D420', { t: '20', product: 'bar' })).toContain('tidak berlaku untuk produk ini');
    expect(warn('KI-D420', { t: '60', product: 'section' })).toContain('melebihi tebal maksimum persetujuan 50');
  });
  it('vacuum degassing disebut untuk 690 ke atas', () => {
    expect((res('KI-D690', { t: '20' }).notes ?? []).join(' ')).toContain('Vacuum degassing');
    expect((res('KI-D500', { t: '20' }).notes ?? []).join(' ')).not.toContain('Vacuum degassing');
  });
});

describe('Tabel 4.12: Ceq, CET, Pcm', () => {
  const ceq = (id: string, ctx: Record<string, string>) => res(id, ctx).chemistry.find((p) => p.key === 'Ceq')!;
  it('pelat TM 420: 0,43 / 0,45 / 0,47 menurut tebal; tebal kosong → peringatan', () => {
    expect(ceq('KI-D420', { t: '40' }).req).toEqual({ max: 0.43 });
    expect(ceq('KI-D420', { t: '80' }).req).toEqual({ max: 0.45 });
    expect(ceq('KI-D420', { t: '120' }).req).toEqual({ max: 0.47 });
    expect(ceq('KI-D420', { t: '200' }).info).toBe(true);
    expect(warn('KI-D420', {})).toContain('batas Ceq');
  });
  it('pelat N 420 sampai 250 mm: 0,52 pada 150–250', () => {
    expect(ceq('KI-D420', { t: '200', delivery: 'N' }).req).toEqual({ max: 0.52 });
  });
  it('QT 960 dan N 460', () => {
    expect(ceq('KI-D960', { t: '30', delivery: 'QT' }).req).toEqual({ max: 0.75 });
    expect(ceq('KI-D460', { t: '30', delivery: 'N' }).req).toEqual({ max: 0.5 });
  });
  it('profil, batang, tubular', () => {
    expect(ceq('KI-D420', { t: '30', product: 'section' }).req).toEqual({ max: 0.44 });
    expect(ceq('KI-D420', { t: '30', product: 'bar', delivery: 'N' }).req).toEqual({ max: 0.53 });
    expect(ceq('KI-D420', { t: '30', product: 'tubular', delivery: 'QT' }).req).toEqual({ max: 0.46 });
    expect(ceq('KI-D420', { t: '30', product: 'bar' }).info).toBe(true);
  });
  it('CET hanya untuk 460 ke atas dengan batas tabel; Pcm hanya TM dan QT', () => {
    const k = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).chemistry.find((p) => p.key === key);
    expect(k('KI-D420', { t: '30' }, 'CET')).toBeUndefined();
    expect(k('KI-D460', { t: '30' }, 'CET')?.req).toEqual({ max: 0.3 });
    expect(k('KI-D460', { t: '30', delivery: 'N' }, 'CET')?.req).toEqual({ max: 0.25 });
    expect(k('KI-D460', { t: '30' }, 'Pcm')?.req).toEqual({ max: 0.23 });
    expect(k('KI-D460', { t: '30', delivery: 'N' }, 'Pcm')).toBeUndefined();
    expect(k('KI-D890', { t: '30', delivery: 'QT' }, 'Pcm')?.info).toBe(true);
    expect(k('KI-D500', { t: '30', delivery: 'QT' }, 'CET')?.req).toEqual({ max: 0.34 });
  });
  it('perhitungan dari analisis: Ceq, CET, Pcm', () => {
    const p = res('KI-D460', { t: '30' }).chemistry;
    const vals = { C: 0.08, Mn: 1.4, Si: 0.3, Cr: 0.2, Mo: 0.1, V: 0.05, Ni: 0.5, Cu: 0.2, B: 0.001 };
    const rows = evaluate(p, vals).rows;
    const val = (k: string) => rows.find((r) => r.param.key === k)!.value ?? NaN;
    const near = (a: number, b: number) => Math.abs(a - b) < 0.00011;
    expect(near(val('Ceq'), 0.08 + 1.4 / 6 + 0.35 / 5 + 0.7 / 15)).toBe(true);
    expect(near(val('CET'), 0.08 + 1.5 / 10 + 0.4 / 20 + 0.5 / 40)).toBe(true);
    expect(near(val('Pcm'), 0.08 + 0.3 / 30 + 1.4 / 20 + 0.2 / 20 + 0.5 / 60 + 0.2 / 20 + 0.1 / 15 + 0.05 / 10 + 5 * 0.001)).toBe(true);
    expect(rows.find((r) => r.param.key === 'Ceq')!.verdict).toBe('lulus');
  });
  it('Ceq, CET, Pcm opsional: dipakai salah satu sesuai pilihan manufaktur', () => {
    for (const k of ['Ceq', 'CET', 'Pcm']) expect(res('KI-D460', { t: '30' }).chemistry.find((p) => p.key === k)?.optional).toBe(true);
  });
});
