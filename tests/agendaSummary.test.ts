import { describe, it, expect } from 'vitest';
import { viewMissing } from '../lib/agendaSummary';

describe('ringkasan agenda', () => {
  it('hanya view yang belum ada yang jatuh ke cara lama', () => {
    expect(viewMissing({ message: 'x', code: 'PGRST205' } as { message: string })).toBe(true);
    expect(viewMissing({ message: 'Failed to fetch' })).toBe(false);
    expect(viewMissing({ message: 'permission denied for view agenda_summary' })).toBe(false);
  });
});
