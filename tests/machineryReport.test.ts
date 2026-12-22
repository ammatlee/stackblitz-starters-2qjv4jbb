import { describe, expect, it } from 'vitest';
import { buildMachineryReport, packDraft, unpackDraft } from '../lib/machineryReport';

describe('draft checklist komponen mesin', () => {
  it('pack dan unpack bolak-balik, nilai kosong dibuang', () => {
    const packed = packDraft({ pc: '120', mat: '', cls: 'II' }, { 'Uji tekan': 'L', Lain: '' });
    expect(packed).toEqual({ 'v|pc': '120', 'v|cls': 'II', 'r|Uji tekan': 'L' });
    expect(unpackDraft(packed)).toEqual({ v: { pc: '120', cls: 'II' }, res: { 'Uji tekan': 'L' } });
  });

  it('kunci tanpa awalan diabaikan', () => {
    expect(unpackDraft({ x: '1' })).toEqual({ v: {}, res: {} });
  });
});

describe('laporan checklist komponen mesin', () => {
  const rows: [string, string, string][] = [
    ['Uji tekan', '150 bar', 'Sec. 14 A.6.2'],
    ['Material', 'Memenuhi', 'Vol.V Sec. 4'],
    ['Visual', 'Baik', 'Sec. 14 A'],
  ];
  const r = buildMachineryReport({
    procedureTitle: 'Steering gear',
    heading: 'Vol.III Juli 2026',
    fields: [{ key: 'pc', label: 'Tek. desain (bar)' }, { key: 'sk', label: 'Jenis kapal', options: [['tanker', 'Tanker'], ['other', 'Lain']] }, { key: 'x', label: 'Kosong' }],
    v: { pc: '100', sk: 'tanker' },
    rows,
    res: { 'Uji tekan': 'L', Material: 'TL' },
    source: 'Vol.III',
  });

  it('konteks hanya yang terisi, select memakai teks pilihan', () => {
    expect(r.context).toEqual([{ label: 'Tek. desain (bar)', value: '100' }, { label: 'Jenis kapal', value: 'Tanker' }]);
  });

  it('baris dan tally', () => {
    expect(r.sections[0].rows.map((x) => x.status)).toEqual(['L', 'TL', '—']);
    expect(r.tally).toEqual({ tidak: 1, belum: 1 });
    expect(r.sections[0].rows[0].label).toBe('Uji tekan (Vol.III Sec. 14 A.6.2)');
    expect(r.sections[0].rows[1].label).toBe('Material (Vol.V Sec. 4)');
    expect(r.sections[0].summary).toBe('1 tidak · 1 belum');
  });
});
