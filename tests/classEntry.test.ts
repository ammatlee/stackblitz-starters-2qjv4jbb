import { describe, it, expect } from 'vitest';
import { classEntry } from '../lib/classValidity/classEntry';

const q = (age: number, o: { esp?: boolean; gas?: boolean; tanker?: boolean } = {}) => classEntry('qscs', { age, esp: !!o.esp, gas: o.gas, tanker: o.tanker });

describe('class entry survey menurut umur (Rules 2.D.2.2.3)', () => {
  it('< 5 tahun: Annual', () => expect(q(3).hull[0]).toMatch(/^Annual Survey\.$/));
  it('5–10 tahun: Annual + ballast representatif', () => expect(q(7).hull[0]).toMatch(/ballast/));
  it('10–20 tahun: Annual + ballast dan cargo', () => expect(q(12).hull[0]).toMatch(/cargo/));
  it('ESP 15–20 tahun: Renewal atau Intermediate', () => expect(q(17, { esp: true }).hull[0]).toMatch(/Renewal Survey atau Intermediate/));
  it('non-ESP 17 tahun tetap Annual + ballast + cargo', () => expect(q(17).hull[0]).toMatch(/cargo/));
  it('20 tahun ke atas: Renewal', () => expect(q(25).hull[0]).toMatch(/Class Renewal/));
});

describe('class entry: interim certificate dan kasus lain', () => {
  it('< 15 tahun: BKI menyelesaikan survey overdue; ≥ 15: society lama', () => {
    expect(q(14).interim).toMatch(/setelah BKI/);
    expect(q(15).interim).toMatch(/society lama/);
  });
  it('Gas carrier dan tanker 10–15 tahun mendapat catatan khusus', () => {
    expect(q(12, { gas: true }).notes.join(' ')).toMatch(/Gas carrier/);
    expect(q(12, { tanker: true }).notes.join(' ')).toMatch(/tanker/);
    expect(q(16, { tanker: true }).notes.join(' ')).not.toMatch(/Oil\/chemical tanker 10–15/);
  });
  it('Serah terima dan dual class: Annual minimal', () => {
    expect(classEntry('delivery', { age: 0, esp: false }).hull[0]).toMatch(/Annual/);
    expect(classEntry('dual', { age: 8, esp: false }).hull[0]).toMatch(/Annual/);
  });
});
