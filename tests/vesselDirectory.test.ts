import { describe, it, expect } from 'vitest';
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
