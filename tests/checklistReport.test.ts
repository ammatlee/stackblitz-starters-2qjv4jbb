import { describe, expect, it } from 'vitest';
import { buildChecklistReport, inspectionKey, inspectionTests, safeFileName } from '../lib/checklistReport';
import { checklistDocxBlob } from '../lib/checklistDocx';
import { acceptanceFor, resolveGrade } from '../lib/materialAcceptance';
import type { AccCtx } from '../lib/materialAcceptance';
import { PROCEDURES } from '../lib/materialProcedures';
import { paragraphsOf, readZip, textOf } from './helpers/unzip';

const proc = PROCEDURES.find((p) => p.id === 'C-H03E')!;
const set = acceptanceFor('C-H03E')!;
const grade = set.grades[0];
const ctx: AccCtx = Object.fromEntries((set.inputs ?? []).flatMap((i) => (i.kind === 'select' ? [[i.key, i.defaultValue]] : [])));
const chemKey = resolveGrade(grade, ctx).chemistry.find((x) => x.req.max !== undefined && !x.info && !x.derive)!;
const max = chemKey.req.max!;
const build = (vals: Record<string, string>, component: string | null = null) => buildChecklistReport({ procedure: proc, set, gradeId: grade.id, ctx, vals, component });

describe('laporan checklist material', () => {
  it('data sumber ada dan parameter uji punya batas atas', () => {
    expect(proc).toBeTruthy();
    expect(set).toBeTruthy();
    expect(chemKey).toBeTruthy();
  });
  it('kosong: semua parameter wajib dan pemeriksaan terhitung belum diisi', () => {
    const r = build({});
    expect(r.tally.tidak).toBe(0);
    expect(r.tally.belum).toBeGreaterThan(0);
    expect(r.sections[0].rows.every((x) => x.status === '—' && (x.result === '' || x.result === '—'))).toBe(true); // '—' = parameter turunan yang belum bisa dihitung
    expect(r.gradeLabel).toBe(grade.label);
    expect(r.source).toBe(set.source);
  });
  it('nilai di batas lulus (L), melewati batas tidak lulus (TL), dan tercatat apa adanya', () => {
    const ok = build({ [chemKey.key]: String(max).replace('.', ',') }).sections[0].rows.find((x) => x.label.startsWith(chemKey.label))!;
    expect(ok.status).toBe('L');
    expect(ok.result).toBe(String(max).replace('.', ','));
    const bad = build({ [chemKey.key]: String(max + 1) });
    expect(bad.sections[0].rows.find((x) => x.label.startsWith(chemKey.label))!.status).toBe('TL');
    expect(bad.tally.tidak).toBe(1);
  });
  it('pemeriksaan: TL dihitung tidak lulus, kosong dihitung belum', () => {
    const t = inspectionTests(proc);
    expect(t.length).toBeGreaterThan(0);
    const base = build({});
    const r = build({ [inspectionKey(t[0])]: 'TL', ...(t[1] ? { [inspectionKey(t[1])]: 'L' } : {}) });
    const sec = r.sections.find((s) => s.title === 'Pemeriksaan')!;
    expect(sec.rows[0].status).toBe('TL');
    expect(r.tally.tidak).toBe(base.tally.tidak + 1);
    expect(r.tally.belum).toBe(base.tally.belum - (t[1] ? 2 : 1));
  });
  it('komponen dicatat bila ada', () => {
    expect(build({}).component).toBeNull();
    expect(build({}, 'C-M18E').component).toBe('C-M18E');
  });
  it('nama berkas aman', () => {
    expect(safeFileName('C-H03E / Baja cor: C, C-Mn 400')).toBe('C-H03E-Baja-cor-C-C-Mn-400');
    expect(safeFileName('///')).toBe('berkas');
  });
});

describe('ekspor Word checklist material', () => {
  it('membuat berkas .docx berisi kepala, grade, hasil, dan status', async () => {
    const r = build({ [chemKey.key]: String(max + 1) }, 'C-M18E');
    const blob = await checklistDocxBlob(r, { dateIso: '2026-12-20' });
    const files = await readZip(blob);
    const text = paragraphsOf(textOf(files, 'word/document.xml')).join('\n');
    expect(text).toContain('Checklist material');
    expect(text).toContain(proc.title);
    expect(text).toContain('Komponen: C-M18E');
    expect(text).toContain('Kapal / proyek');
    expect(text).toContain('20.12.2026');
    expect(text).toContain(grade.label);
    expect(text).toContain('1 tidak lulus');
    expect(text).toContain('TL');
    expect(text).toContain('Komposisi kimia');
    expect(text).toContain('Pemeriksaan');
    expect(text).toContain(`Sumber: ${set.source}.`);
  });
  it('checklist kosong tetap bisa diunduh sebagai formulir cetak', async () => {
    const blob = await checklistDocxBlob(build({}), { dateIso: '2026-12-20' });
    const files = await readZip(blob);
    expect(Object.keys(files)).toContain('word/document.xml');
  });
});
