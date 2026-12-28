import { machineryFromNotation } from '../lib/vesselTypes';
import { describe, it, expect } from 'vitest';
import { machineryFromNotation } from '../lib/vesselTypes';
import { findVessel, uniqueNames } from '../lib/vesselDirectory';

describe('data kapal bersama', () => {
  it('mencari kapal tanpa membedakan huruf besar/kecil; nama kosong tidak cocok', () => {
    const list = [{ id: '1', name: 'TB Sinar Laut' }];
    expect(findVessel(list, ' tb sinar laut ')?.id).toBe('1');
    expect(findVessel(list, '')?.id).toBe(undefined);
  });
  it('saran nama unik', () => {
    expect(uniqueNames(['PT A', 'pt a ', '']).length).toBe(1);
  });
});

describe('permesinan dari notasi kelas', () => {
  it('A-SM / SM = bermesin; notasi lambung tanpa SM = tanpa; teks lain = belum diketahui', () => {
    for (const s of ['✠ A100 (I) P Barge\n✠ A-SM', 'A100 A.SM', 'A·SM', 'a-sm']) expect(machineryFromNotation(s), s).toBe(true);
    expect(machineryFromNotation('✠ A100 (I) P Pontoon')).toBe(false);
    for (const s of ['', 'Barge', 'ISM']) expect(machineryFromNotation(s), s).toBe(null);
  });
});
