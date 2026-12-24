import { describe, it, expect } from 'vitest';
import { decodeNotation, checkNotation } from '../lib/notationDecode';
import { CHARACTER, ENTRIES, SHIP_TYPES } from '../lib/notationData';

const labels = (s: string) => decodeNotation(s).map((t) => t.label);
const unknowns = (s: string) => decodeNotation(s).flatMap((t) => [t, ...(t.sub ?? [])]).filter((t) => t.cat === 'asing').map((t) => t.raw);

describe('baca notasi Vol.B', () => {
  it('membaca contoh tanker dari Sec.1 B', () => {
    const s = '✠ A100 ① P Product Tanker (FP ≤60 °C, ESP, Double hull)\nIW, RSD(F25), SPM(1), HBT\n✠ SM GF(DF), RP(1x%), INERT, OT, CM-PS';
    expect(unknowns(s)).toEqual([]);
    expect(checkNotation(decodeNotation(s))).toEqual([]);
    expect(labels(s).slice(0, 5)).toEqual(['✠', 'A100', '(I)', 'P', 'Product Tanker']);
  });
  it('membaca tipe kapal, qualifier, special notation, dan format lama tanpa koma', () => {
    expect(unknowns('✠ A100 ① P(ID) General Dry Cargo Ship (Hatch coverless, max Hs 7 m), ECC')).toEqual([]);
    expect(unknowns('✠ A100 (ISD) SD Multi-Purpose Dry Cargo Ship in Sungai Musi')).toEqual([]);
    expect(labels('A 100 ESP IW OT-S ES3')).toEqual(['A100', 'ESP', 'IW', 'OT-S', 'ES(1–4)']);
    expect(labels('Barge, Crane, Deck Cargo')).toEqual(['Barge', 'Crane', 'Deck Cargo']);
  });
  it('menerima nama muatan bebas pada Chemical Tanker', () => {
    expect(unknowns('Chemical Tanker (ESP, FP >60 °C), Type 2, 2G, Palm acid oil')).toEqual([]);
  });
  it('membaca salinan sertifikat dan situs BKI', () => {
    expect(labels('✠A100P Pontoon , Max Deck Load 6 t/m²')).toEqual(['✠', 'A100', 'P', 'Pontoon', 'DL / SL / WHL / AXL / Md =…']);
    expect(unknowns('Pontoon , DL = 6 t/m2')).toEqual([]);
  });
  it('membaca semua karakter kelas yang bisa dipilih', () => {
    for (const g of CHARACTER) for (const o of g.options) expect(labels(o.v)).toEqual([o.v]);
    expect(labels('[✠] A100 (II) D(0,6)')).toEqual(['□', '✠', 'A100', '(II)', 'D(0,6)']);
  });
  it('penanda istilah *...* selalu berpasangan', () => {
    const all = [...ENTRIES.map((e) => e.text), ...SHIP_TYPES.flatMap((t) => [t.text, ...t.qualifiers.map((q) => q[1]), ...t.specials.map((q) => q[1])])];
    expect(all.filter((s) => (s.split('*').length - 1) % 2 !== 0)).toEqual([]);
  });
  it('menandai yang tidak dikenal dan yang dihapus', () => {
    expect(unknowns('A100 XYZ')).toEqual(['XYZ']);
    expect(decodeNotation('HLP')[0].cat).toBe('lama');
  });
  it('memeriksa kelengkapan wajib', () => {
    expect(checkNotation(decodeNotation('Oil Tanker'))).toHaveLength(2);
    expect(checkNotation(decodeNotation('Oil Tanker (ESP), Crude'))).toHaveLength(0);
    expect(checkNotation(decodeNotation('Barge, Crane'))).toHaveLength(1);
    expect(checkNotation(decodeNotation('FPSO'))).toHaveLength(1);
  });
  it('setiap pola dan nama tipe kapal bisa dibaca', () => {
    for (const e of ENTRIES) if (e.re) expect(() => new RegExp(e.re!)).not.toThrow();
    for (const t of SHIP_TYPES.filter((x) => x.name !== '"X" Carrier')) expect(labels(t.name)).toEqual([t.name]);
  });
});
