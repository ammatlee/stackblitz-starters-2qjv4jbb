// Laporan Word dan draft untuk checklist komponen mesin (Vol.III), memakai ChecklistReport yang sama dengan checklist material.
// Murni fungsi tanpa tampilan agar bisa dites.
import type { ChecklistReport, ReportRow, ReportStatus } from './checklistReport';

export type MachField = { key: string; label: string; options?: [string, string][] };
export type MachRow = [string, string, string];

/** Draft disimpan sebagai pasangan string: isian 'v|kunci', status baris 'r|nama baris'. */
export function packDraft(v: Record<string, string>, res: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, x] of Object.entries(v)) if (x !== '') out[`v|${k}`] = x;
  for (const [k, x] of Object.entries(res)) if (x !== '') out[`r|${k}`] = x;
  return out;
}

export function unpackDraft(vals: Record<string, string>): { v: Record<string, string>; res: Record<string, string> } {
  const v: Record<string, string> = {};
  const res: Record<string, string> = {};
  for (const [k, x] of Object.entries(vals)) {
    if (k.startsWith('v|')) v[k.slice(2)] = x;
    else if (k.startsWith('r|')) res[k.slice(2)] = x;
  }
  return { v, res };
}

const STATUS: ReportStatus[] = ['L', 'TL', 'N/A'];

export function buildMachineryReport(o: {
  procedureTitle: string;
  heading: string;
  fields: MachField[];
  v: Record<string, string>;
  rows: MachRow[];
  res: Record<string, string>;
  source: string;
  component?: string | null;
}): ChecklistReport {
  const context: { label: string; value: string }[] = [];
  const seen = new Set<string>();
  for (const f of o.fields) {
    if (seen.has(f.key)) continue;
    seen.add(f.key);
    const x = (o.v[f.key] ?? '').trim();
    if (x === '') continue;
    context.push({ label: f.label, value: f.options ? f.options.find(([val]) => val === x)?.[1] ?? x : x });
  }
  let tidak = 0;
  let belum = 0;
  const rows: ReportRow[] = o.rows.map(([name, req, ref]) => {
    const s = o.res[name] ?? '';
    if (s === 'TL') tidak += 1;
    if (s === '') belum += 1;
    const status: ReportStatus = (STATUS as string[]).includes(s) ? (s as ReportStatus) : '—';
    return { label: `${name} (${ref.startsWith('Vol.') ? ref : `Vol.III ${ref}`})`, req, result: '', status };
  });
  return {
    procedureTitle: o.procedureTitle,
    component: o.component ?? null,
    family: 'Komponen mesin',
    gradeLabel: o.heading,
    context,
    sections: [{ title: 'Pemeriksaan', rows, summary: `${tidak} tidak · ${belum} belum` }],
    tally: { tidak, belum },
    warnings: [],
    notes: [],
    source: o.source,
  };
}
