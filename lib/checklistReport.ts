// Susunan laporan dari checklist material: data murni (tanpa tampilan dan tanpa pustaka dokumen) yang dipakai untuk
// ekspor ke Word dan mudah dites. Angka dan status dihitung dengan evaluate() yang sama seperti di layar.
import { num } from './classValidity/dateUtils';
import { evaluate, formatReq, resolveGrade } from './materialAcceptance';
import type { AccCtx, AccParam, AcceptanceSet } from './materialAcceptance';
import type { Procedure, TestRow } from './materialProcedures';

export type ReportStatus = 'L' | 'TL' | 'N/A' | '—';
export type ReportRow = { label: string; req: string; result: string; status: ReportStatus };
export type ReportSection = { title: string; rows: ReportRow[]; /** Ringkasan satu baris, mis. "3 lulus · 0 tidak · 9 belum". */ summary: string };
export type ChecklistReport = {
  procedureTitle: string;
  /** Komponen yang memakai material ini (mis. nomor prosedur komponen); null bila prosedur dibuka sendiri. */
  component: string | null;
  family: string;
  gradeLabel: string;
  context: { label: string; value: string }[];
  sections: ReportSection[];
  tally: { tidak: number; belum: number };
  warnings: string[];
  notes: string[];
  source: string;
};

/** Pemeriksaan non-angka di prosedur: semua uji selain komposisi dan sifat mekanik (yang sudah punya batas angka). */
export const inspectionTests = (p: Procedure): TestRow[] => p.tests.filter((t) => !/komposisi|mekanik|tarik|impak|kekerasan/i.test(t.name));
export const inspectionKey = (t: TestRow): string => `x|${t.group ?? ''}|${t.name}`;

const fmt = (n: number | null) => (n === null ? '—' : String(Math.round(n * 1000) / 1000).replace('.', ','));
const nOrNull = (s: string) => (s.trim() === '' ? null : num(s));

function numeric(title: string, params: AccParam[], vals: Record<string, string>): { section: ReportSection | null; tidak: number; kurang: number } {
  if (params.length === 0) return { section: null, tidak: 0, kurang: 0 };
  const raw = Object.fromEntries(params.filter((x) => !x.derive).map((x) => [x.key, nOrNull(vals[x.key] ?? '')]));
  const { rows, summary } = evaluate(params, raw);
  return {
    tidak: summary.tidak,
    kurang: summary.kurang,
    section: {
      title,
      summary: `${summary.lulus} lulus · ${summary.tidak} tidak · ${summary.kurang} belum`,
      rows: rows.map(({ param: x, value, verdict }) => ({
        label: x.label + (x.unit ? ` (${x.unit})` : ''),
        req: x.info ? '—' : formatReq(x.req),
        result: x.derive ? fmt(value) : (vals[x.key] ?? '').trim(),
        status: verdict === 'lulus' ? 'L' : verdict === 'tidak' ? 'TL' : '—',
      })),
    },
  };
}

export function buildChecklistReport(o: {
  procedure: Procedure;
  set: AcceptanceSet;
  gradeId: string;
  ctx: AccCtx;
  vals: Record<string, string>;
  component?: string | null;
}): ChecklistReport {
  const grade = o.set.grades.find((g) => g.id === o.gradeId) ?? o.set.grades[0];
  const res = resolveGrade(grade, o.ctx);

  const context: { label: string; value: string }[] = [];
  for (const i of o.set.inputs ?? []) {
    if (i.forFamilies && !i.forFamilies.includes(grade.family)) continue;
    const v = o.ctx[i.key] ?? (i.kind === 'select' ? i.defaultValue : '');
    if (i.kind === 'number') {
      if (v.trim() !== '') context.push({ label: i.label, value: i.unit ? `${v} ${i.unit}` : v });
    } else if (i.kind === 'select') {
      context.push({ label: i.label, value: i.options.find((x) => x.value === v)?.label ?? v });
    } else if (!i.onlyGrade || i.onlyGrade === grade.id) {
      context.push({ label: i.label, value: v === 'true' ? 'Ya' : 'Tidak' });
    }
  }

  const chem = numeric('Komposisi kimia', res.chemistry, o.vals);
  const mech = numeric('Sifat mekanik', res.mechanical, o.vals);
  const sections: ReportSection[] = [];
  if (chem.section) sections.push(chem.section);
  if (mech.section) sections.push(mech.section);

  const others = inspectionTests(o.procedure);
  let otherTidak = 0;
  let otherBelum = 0;
  if (others.length > 0) {
    const rows: ReportRow[] = others.map((t) => {
      const v = o.vals[inspectionKey(t)] ?? '';
      if (v === 'TL') otherTidak += 1;
      if (v === '') otherBelum += 1;
      const status: ReportStatus = v === 'L' || v === 'TL' || v === 'N/A' ? v : '—';
      return { label: t.group ? `${t.name} (${t.group})` : t.name, req: t.refs.map((r) => r.text).join('; '), result: '', status };
    });
    sections.push({ title: 'Pemeriksaan', rows, summary: `${otherTidak} tidak · ${otherBelum} belum` });
  }

  return {
    procedureTitle: o.procedure.title,
    component: o.component ?? null,
    family: grade.family,
    gradeLabel: grade.label,
    context,
    sections,
    tally: { tidak: chem.tidak + mech.tidak + otherTidak, belum: chem.kurang + mech.kurang + otherBelum },
    warnings: res.warnings ?? [],
    notes: res.notes ?? [],
    source: o.set.source,
  };
}

/** Nama berkas yang aman di semua sistem. */
export const safeFileName = (s: string): string => s.normalize('NFKD').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'berkas';
