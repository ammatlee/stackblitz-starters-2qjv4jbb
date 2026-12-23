import { describe, it, expect } from 'vitest';
import { detectNotations, notationWarnings } from '../lib/classNotations';

describe('notasi kelas', () => {
  it('membaca notasi dari teks', () => {
    expect(detectNotations('A 100 ESP IW OT-S ES3')).toEqual(['A100', 'IW', 'OT', 'ESP', 'ICE']);
  });
  it('memperingatkan IW tanpa A100', () => {
    expect(notationWarnings(['IW'])).toHaveLength(1);
    expect(notationWarnings(['IW', 'A100'])).toHaveLength(0);
  });
});
