import { describe, it, expect } from 'vitest';
import { insertSymbol, notationFlags } from '../lib/notationFlags';

describe('notasi kelas → isian kapal', () => {
  it('jangkar dan mesin terbaca dari notasi lengkap', () => {
    const a = notationFlags('✠ A100 (II) P Barge\n✠ A-SM');
    expect([a.anchor, a.machinery]).toEqual([true, true]);
    expect(notationFlags('A100 ① P Tug\n✠ SM').anchor).toBe(true);
    const b = notationFlags('✠ A100 P Pontoon');
    expect([b.anchor, b.machinery]).toEqual([false, false]);
  });
  it('teks kosong atau belum lengkap tidak mengubah apa pun', () => {
    for (const s of ['', 'Barge']) expect([notationFlags(s).anchor, notationFlags(s).machinery], s).toEqual([null, null]);
  });
  it('notasi survei dikenali', () => {
    expect(notationFlags('✠ A100 (I) Oil Tanker ESP').survey.map((n) => n.key)).toEqual(['A100', 'ESP']);
  });
});

describe('sisip simbol notasi', () => {
  it('menambah spasi pemisah dan menaruh kursor setelah simbol', () => {
    expect(insertSymbol('', '✠', 0)).toEqual({ text: '✠ ', cursor: 2 });
    expect(insertSymbol('✠ A100', '(II)', 6).text).toBe('✠ A100 (II) ');
    expect(insertSymbol('A100 P', '(I)', 4).text).toBe('A100 (I) P');
  });
  it('hasil ketukan tombol terbaca', () => {
    let t = insertSymbol('', '✠', 0).text + 'A100';
    t = insertSymbol(t, '(II)', t.length).text + 'P Barge';
    expect([notationFlags(t).anchor, notationFlags(t).machinery]).toEqual([true, false]);
  });
});
