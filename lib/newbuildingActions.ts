/* Daftar "Perlu tindakan" per proyek: menggabungkan hal yang sudah dihitung di tiap pelacak
   (dokumen lewat target, temuan Open, uji tangki tidak lulus, N/A wajib tanpa alasan, angka sea trial di luar acuan)
   menjadi satu daftar pendek. Hanya pengingat: tidak mengubah status apa pun dan tidak masuk hitungan progress. */

import { dueState, isMissing, namesText } from './newbuildingCertDocs';
import type { CertSummary, Resolved } from './newbuildingCertDocs';
import { openFindingsText } from './newbuildingFindings';
import type { FindingSummary } from './newbuildingFindings';
import type { SeaItem, SeaSummary } from './newbuildingSeaTrial';
import type { TankSummary } from './newbuildingTankTests';
import type { NbView } from './newbuildingRoute';

/** high = sudah bermasalah (lewat target, gagal uji, di luar acuan); med = perlu dibereskan tetapi belum mendesak. */
export type ActionLevel = 'high' | 'med';

export type ActionItem = {
  /** Penanda tetap untuk key React dan tes. */
  id: 'doc-overdue' | 'doc-soon' | 'tank-failed' | 'sea-range' | 'finding-open' | 'sea-na';
  level: ActionLevel;
  text: string;
  /** Layar yang dibuka tombol "Buka". */
  view: NbView;
};

export type ActionInput = {
  /** null = data dokumen belum bisa dibaca. */
  cert: CertSummary | null;
  /** Target tanggal per kunci butir dokumen; null = kolom target belum ada / tidak terbaca. */
  due: ReadonlyMap<string, string | null | undefined> | null;
  findings: FindingSummary | null;
  tank: TankSummary | null;
  /** null bila data sea trial belum terbaca atau kapal tanpa penggerak. */
  sea: SeaSummary | null;
  today: string;
};

const MAX_NAMES = 3;

const seaNames = (list: SeaItem[]): string => {
  const names = list.slice(0, MAX_NAMES).map((i) => i.label);
  const rest = list.length - names.length;
  return names.join(', ') + (rest > 0 ? `, dan ${rest} lainnya` : '');
};

const docsIn = (cert: CertSummary, due: NonNullable<ActionInput['due']>, today: string, state: 'terlambat' | 'segera'): Resolved[] =>
  cert.items.filter((r) => isMissing(r) && dueState(due.get(r.item.key), today) === state);

/** Daftar tindakan, yang sudah bermasalah di atas. Daftar kosong = tidak ada yang perlu diurus. */
export function actionItems(i: ActionInput): ActionItem[] {
  const out: ActionItem[] = [];

  if (i.cert && i.due) {
    const late = docsIn(i.cert, i.due, i.today, 'terlambat');
    if (late.length > 0) out.push({ id: 'doc-overdue', level: 'high', view: 'docs', text: `${late.length} dokumen melewati target: ${namesText(late)}` });
  }
  if (i.tank && i.tank.failed > 0) {
    out.push({ id: 'tank-failed', level: 'high', view: 'tank', text: `${i.tank.failed} kompartemen ada uji yang tidak lulus` });
  }
  if (i.sea && i.sea.outOfRange.length > 0) {
    out.push({ id: 'sea-range', level: 'high', view: 'seatrial', text: `${i.sea.outOfRange.length} angka sea trial di luar acuan: ${seaNames(i.sea.outOfRange)}` });
  }
  if (i.findings && i.findings.open > 0) {
    out.push({ id: 'finding-open', level: 'med', view: 'finding', text: openFindingsText(i.findings.open) });
  }
  if (i.cert && i.due) {
    const soon = docsIn(i.cert, i.due, i.today, 'segera');
    if (soon.length > 0) out.push({ id: 'doc-soon', level: 'med', view: 'docs', text: `${soon.length} dokumen jatuh tempo dalam 7 hari: ${namesText(soon)}` });
  }
  if (i.sea && i.sea.naNoReason.length > 0) {
    out.push({ id: 'sea-na', level: 'med', view: 'seatrial', text: `${i.sea.naNoReason.length} item wajib sea trial ditandai N/A tanpa alasan: ${seaNames(i.sea.naNoReason)}` });
  }
  return out;
}
