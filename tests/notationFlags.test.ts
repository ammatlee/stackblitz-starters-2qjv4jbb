import { describe, it, expect } from 'vitest';
import { notationFlags } from '../lib/notationFlags';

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
