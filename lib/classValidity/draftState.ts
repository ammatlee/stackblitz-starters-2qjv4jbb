/** Menentukan apakah form Class Validity sudah berisi pekerjaan yang perlu diamankan sebagai draf. */
export function hasClassValidityDraft(data: Record<string, unknown>): boolean {
  const textKeys = ['agenda', 'extension', 'startDate', 'compDate', 'recDue', 'recDone', 'recAssess', 'reportDone'];
  if (textKeys.some((key) => typeof data[key] === 'string' && (data[key] as string).trim() !== '')) return true;

  if (Array.isArray(data.visits) && data.visits.length > 0) return true;

  const sel = data.sel;
  if (sel && typeof sel === 'object' && Object.values(sel as Record<string, unknown>).some(Boolean)) return true;

  const checks = data.checks;
  if (checks && typeof checks === 'object' && Object.keys(checks as Record<string, unknown>).length > 0) return true;

  const docs = data.docs;
  if (docs && typeof docs === 'object') {
    const d = docs as Record<string, unknown>;
    if (d.done && typeof d.done === 'object' && Object.keys(d.done as Record<string, unknown>).length > 0) return true;
    if (Array.isArray(d.specials) && d.specials.length > 0) return true;
    if (Array.isArray(d.extraCols) && d.extraCols.length > 0) return true;
    if (typeof d.notes === 'string' && d.notes.trim() !== '') return true;
  }

  return false;
}
