import { describe, expect, it } from 'vitest';
import { SEATRIAL_ITEMS, SEATRIAL_STAGE_ITEM, criteriaOf, evalMeasure, isMandatory, measureRule, parseMeasure, seaItems, seaTrialGate, summarizeSeaTrial } from '../lib/newbuildingSeaTrial';
import type { SeaRow, SeaStatus } from '../lib/newbuildingSeaTrial';
import { CRITERIA_SOURCES } from '../lib/newbuildingCriteria';
import { STAGES } from '../lib/newbuildingStages';

const row = (key: string, status: SeaStatus, extra: Partial<SeaRow> = {}): [string, SeaRow] => [key, { item_key: key, status, done_date: null, value: null, note: null, ...extra }];
const byKey = (k: string) => SEATRIAL_ITEMS.find((i) => i.key === k)!;

describe('Katalog sea trial', () => {
  it('kunci item unik', () => {
    const keys = SEATRIAL_ITEMS.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('kolom Tabel 1 dicatat sesuai gambar halaman 1-3 dan 1-4', () => {
    expect(byKey('anchor').req).toEqual(['class']);
    expect(byKey('steering').req).toEqual(['statutory', 'class']);
    expect(byKey('speed').req).toEqual(['recommended']);
    expect(byKey('turning').req).toEqual(['statutory']);
    expect(byKey('zigzag').req).toEqual(['statutory']);
    expect(byKey('spiral').req).toEqual(['recommended']);
    expect(byKey('pullout').req).toEqual(['recommended']);
    expect(byKey('williamson').req).toEqual(['statutory']);
    expect(byKey('stopping').req).toEqual(['statutory', 'class']);
    expect(byKey('noise').req).toEqual(['statutory']);
    expect(byKey('astern').req).toEqual(['class']);
    expect(byKey('nav').req).toEqual(['statutory', 'recommended']);
  });

  it('item hanya untuk bangunan baru tidak muncul di existing ship', () => {
    expect(seaItems('NB').some((i) => i.key === 'noise')).toBe(true);
    expect(seaItems('ES').some((i) => i.key === 'noise')).toBe(false);
    expect(seaItems('MM').some((i) => i.key === 'start_air')).toBe(false);
  });

  it('item pengukuran punya acuan sesuai Guidance', () => {
    expect(byKey('anchor').measure).toMatchObject({ op: '>=', limit: 9 });
    expect(byKey('steering').measure).toMatchObject({ op: '<=', limit: 28 });
    expect(byKey('steering_aux').measure).toMatchObject({ op: '<=', limit: 60 });
    expect(byKey('astern').measure).toMatchObject({ op: '>=', limit: 10 });
  });

  it('Class dan prosedur dihitung wajib, statutory saja dan recommended tidak', () => {
    expect(isMandatory(byKey('anchor'))).toBe(true);
    expect(isMandatory(byKey('program'))).toBe(true);
    expect(isMandatory(byKey('turning'))).toBe(false);
    expect(isMandatory(byKey('speed'))).toBe(false);
  });
});

describe('Ringkasan', () => {
  it('tanpa data: semua item wajib belum selesai', () => {
    const s = summarizeSeaTrial(new Map());
    expect(s.mandatory.done).toBe(0);
    expect(s.mandatory.missing.length).toBe(s.mandatory.total);
    expect(s.mandatory.total).toBeGreaterThan(10);
  });

  it('N/A tidak dihitung ke total, selesai menaikkan progress', () => {
    const base = summarizeSeaTrial(new Map());
    const s = summarizeSeaTrial(new Map([row('anchor', 'selesai'), row('dp', 'tidak_ada', { note: 'tidak bernotasi DP' })]));
    expect(s.mandatory.total).toBe(base.mandatory.total - 1);
    expect(s.mandatory.done).toBe(1);
    expect(s.mandatory.missing.some((i) => i.key === 'anchor')).toBe(false);
  });

  it('N/A pada item wajib tanpa alasan diingatkan, kecuali item "jika ada"', () => {
    const s = summarizeSeaTrial(new Map([row('anchor', 'tidak_ada'), row('dp', 'tidak_ada'), row('endurance', 'tidak_ada', { note: 'disetujui BKI' })]));
    expect(s.naNoReason.map((i) => i.key)).toEqual(['anchor']);
  });

  it('statutory di luar Class dihitung terpisah', () => {
    const s = summarizeSeaTrial(new Map([row('turning', 'selesai')]));
    expect(s.statutory.done).toBe(1);
    expect(s.statutory.total).toBeGreaterThanOrEqual(3);
  });

  it('angka di luar acuan ditandai', () => {
    const s = summarizeSeaTrial(new Map([row('steering', 'selesai', { value: 31 }), row('anchor', 'selesai', { value: 10 })]));
    expect(s.outOfRange.map((i) => i.key)).toEqual(['steering']);
  });
});

describe('Pembanding angka ukur', () => {
  it('batas atas dan bawah', () => {
    expect(evalMeasure(byKey('steering'), 28)).toBe('ok');
    expect(evalMeasure(byKey('steering'), 28.5)).toBe('luar');
    expect(evalMeasure(byKey('anchor'), 9)).toBe('ok');
    expect(evalMeasure(byKey('anchor'), 8.9)).toBe('luar');
    expect(evalMeasure(byKey('astern'), 10)).toBe('ok');
  });
  it('tanpa angka atau tanpa acuan: tidak ada penilaian', () => {
    expect(evalMeasure(byKey('steering'), null)).toBeNull();
    expect(evalMeasure(byKey('speed'), 14)).toBeNull();
    expect(evalMeasure(byKey('turning'), 5)).toBeNull();
  });
  it('tulisan aturan', () => {
    expect(measureRule({ label: 'x', unit: 's', op: '<=', limit: 28 })).toBe('≤ 28 s');
    expect(measureRule({ label: 'x', unit: 'knot' })).toBeNull();
  });
  it('membaca angka dengan koma, menolak yang bukan angka', () => {
    expect(parseMeasure('9,5')).toBe(9.5);
    expect(parseMeasure(' 28 ')).toBe(28);
    expect(parseMeasure('abc')).toBeNull();
    expect(parseMeasure('-3')).toBeNull();
    expect(parseMeasure('28 s')).toBeNull();
  });
});

describe('Pengingat di Tahapan', () => {
  it('hanya berlaku untuk item Sea trial', () => {
    expect(seaTrialGate('commissioning.launching', summarizeSeaTrial(new Map()))).toBeNull();
    expect(SEATRIAL_STAGE_ITEM).toBe('commissioning.seatrial');
  });
  it('item Sea trial di Tahapan memang ada', () => {
    const st = STAGES.find((s) => s.key === 'commissioning');
    expect(st?.items.some((i) => `${st.key}.${i.key}` === SEATRIAL_STAGE_ITEM)).toBe(true);
  });
  it('data belum terbaca: ada pesan, bukan dianggap lengkap', () => {
    expect(seaTrialGate(SEATRIAL_STAGE_ITEM, null)).toMatch(/belum bisa dibaca/);
  });
  it('ada item wajib belum selesai: ada pesan jumlahnya', () => {
    expect(seaTrialGate(SEATRIAL_STAGE_ITEM, summarizeSeaTrial(new Map()))).toMatch(/Masih ada \d+ item/);
  });
  it('semua item wajib selesai atau N/A: tidak ada pesan', () => {
    const all = new Map(seaItems('NB').filter(isMandatory).map((i) => row(i.key, 'selesai')));
    expect(seaTrialGate(SEATRIAL_STAGE_ITEM, summarizeSeaTrial(all))).toBeNull();
  });
});

describe('Kriteria untuk tampilan', () => {
  it('item dengan angka punya grup penerimaan dan sumber BKI', () => {
    const c = criteriaOf(byKey('steering'))!;
    expect(c.source).toBe('bkiSeaTrial');
    expect(CRITERIA_SOURCES[c.source]).toMatch(/Sea Trials/);
    expect(c.groups[0].title).toBe('Kriteria penerimaan');
    expect(c.groups[0].rows[0].value).toMatch(/28 s/);
  });
  it('item tanpa angka penerimaan diberi catatan eksplisit, bukan dikosongkan', () => {
    const c = criteriaOf(byKey('thruster'))!;
    expect(c.groups.some((g) => g.title === 'Kriteria penerimaan')).toBe(false);
    expect(c.notes.join(' ')).toMatch(/tidak memuat angka/);
  });
  it('turning menyebut bahwa angka batas tidak ada di Guidance', () => {
    expect(criteriaOf(byKey('turning'))!.notes.join(' ')).toMatch(/MSC\.137\(76\)/);
  });
  it('item prosedur murni tanpa isi tidak punya lipatan', () => {
    expect(criteriaOf(byKey('program'))).toBeNull();
  });
  it('setiap baris kriteria punya rujukan', () => {
    for (const it of SEATRIAL_ITEMS) for (const c of it.criteria ?? []) expect(c.ref.length).toBeGreaterThan(3);
  });
});
