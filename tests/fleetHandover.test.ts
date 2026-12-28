import { describe, it, expect } from 'vitest';
import { handoverValues } from '../lib/fleetHandover';

const P = { name: 'X', vessel_type: 'Barge', propelled: null, class_notation: '✠ A100 (II) P Barge\n✠ A-SM' };

describe('serah proyek bangunan baru ke data kapal', () => {
  it('kapal baru: nilai kosong tidak dikirim', () => {
    expect(handoverValues(P)).toEqual({ vessel_type: 'Barge', class_notation: P.class_notation, anchor_notation: true, has_machinery: true });
    expect(handoverValues({ ...P, class_notation: '' })).toEqual({ vessel_type: 'Barge' });
  });
  it('kapal yang sudah ada: hanya melengkapi yang kosong', () => {
    expect(handoverValues(P, { vessel_type: 'Tongkang', anchor_notation: false, class_notation: null })).toEqual({ class_notation: P.class_notation, has_machinery: true });
  });
});
