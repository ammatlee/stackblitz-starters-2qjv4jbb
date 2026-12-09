/**
 * Ringkasan pengingat untuk email mingguan (fungsi murni; pengiriman ada di scripts/send-reminders.ts).
 * Isinya: survei yang sudah lewat batas, survei yang batasnya dalam N hari ke depan, dan pengingat Bulletin milik penerima.
 * Hanya pengingat; tidak mengubah data. Mengembalikan null bila tidak ada yang perlu disampaikan (email tidak dikirim).
 */
import { daysLabel, dmy } from './fleet';
import type { FleetItem } from './fleet';
import { addDaysIso, REMINDER_DAYS } from './attention';
import { fmtDateId } from './dateFmt';

export type DigestReminder = { id: string; title: string; remind_on: string | null };
export type DigestOpts = {
  windowDays?: number;
  maxRows?: number;
  appUrl?: string;
  /** buildDigest: laporan yang belum selesai milik penerima (hasil pendingReports). */
  reports?: ReportLine[];
  /** digestsByOwner: laporan belum selesai per pemilik. */
  reportsByOwner?: Record<string, ReportLine[]>;
};
export type Digest = { subject: string; text: string; html: string; counts: { overdue: number; soon: number; reminders: number; reports?: number } };

/* ---------- tenggat laporan ---------- */
/** Batas laporan = tanggal inspeksi selesai + REPORT_DAYS (sama dengan reportDue di components/classValidity/VisitsModule.tsx). */
export const REPORT_DAYS = 7;
/** Agenda lama tanpa kunjungan dan lewat batas lebih dari ini dianggap sudah dilaporkan (sama dengan daftar di AgendaPanel). */
export const REPORT_STALE_DAYS = 30;
export type ReportRow = { id: string; owner: string; agendaNo: string; vessel: string; completion: string | null; reportDone: string | null; visits: number };
export type ReportLine = { id: string; vessel: string; agendaNo: string; days: number; dueISO: string };

/** Survei yang lewat batas lebih lama dari ini diringkas jadi satu baris (biasanya data lama atau contoh). */
export const ANCIENT_DAYS = 365;
const dotted = (iso: string) => iso.slice(0, 10).split('-').reverse().join('.');

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const utcMs = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Sisa hari ke batas laporan (negatif = terlambat). null bila tanggal selesai kosong atau tidak valid. */
export function reportDueInfo(completion: string | null | undefined, today: string): { dueISO: string; days: number } | null {
  if (!completion || !ISO.test(completion)) return null;
  const dueMs = utcMs(completion) + REPORT_DAYS * 86400000;
  return { dueISO: new Date(dueMs).toISOString().slice(0, 10), days: Math.round((dueMs - utcMs(today)) / 86400000) };
}

/** Agenda selesai yang laporannya belum selesai, paling terlambat di atas. */
export function pendingReports(rows: ReportRow[], today: string): ReportLine[] {
  const out: ReportLine[] = [];
  for (const r of rows) {
    if (r.reportDone) continue;
    const info = reportDueInfo(r.completion, today);
    if (!info) continue;
    if (r.visits === 0 && info.days < -REPORT_STALE_DAYS) continue;
    out.push({ id: r.id, vessel: r.vessel || '(tanpa nama)', agendaNo: r.agendaNo, days: info.days, dueISO: info.dueISO });
  }
  return out.sort((a, b) => a.days - b.days || a.vessel.localeCompare(b.vessel));
}

type Line = { vessel: string; kind: string; days: number; deadline: string };

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function buildDigest(items: FleetItem[], reminders: DigestReminder[], today: string, opts: DigestOpts = {}): Digest | null {
  const windowDays = opts.windowDays ?? 30;
  const maxRows = opts.maxRows ?? 10;
  const appUrl = (opts.appUrl ?? '').replace(/\/$/, '');

  const overdue: Line[] = [];
  const soon: Line[] = [];
  for (const it of items) {
    for (const p of it.pending) {
      const line = { vessel: it.name || '(tanpa nama)', kind: p.kind, days: p.days, deadline: dmy(p.deadline) };
      if (p.urgency === 'OVERDUE' || p.days < 0) overdue.push(line);
      else if (p.days <= windowDays) soon.push(line);
    }
  }
  overdue.sort((a, b) => a.days - b.days || a.vessel.localeCompare(b.vessel));
  soon.sort((a, b) => a.days - b.days || a.vessel.localeCompare(b.vessel));

  const limit = addDaysIso(today, REMINDER_DAYS);
  const rems = reminders
    .filter((r): r is DigestReminder & { remind_on: string } => !!r.remind_on && r.remind_on.slice(0, 10) <= limit)
    .sort((a, b) => a.remind_on.localeCompare(b.remind_on));

  const toLine = (r: ReportLine): Line => ({ vessel: r.vessel, kind: `Laporan agenda ${r.agendaNo}`, days: r.days, deadline: dotted(r.dueISO) });
  const repOver = (opts.reports ?? []).filter((r) => r.days < 0).map(toLine);
  const repOpen = (opts.reports ?? []).filter((r) => r.days >= 0).map(toLine);

  if (overdue.length + soon.length + rems.length + repOver.length + repOpen.length === 0) return null;

  const counts: Digest['counts'] = { overdue: overdue.length, soon: soon.length, reminders: rems.length };
  if (repOver.length + repOpen.length) counts.reports = repOver.length + repOpen.length;
  const parts: string[] = [];
  if (repOver.length) parts.push(`${repOver.length} laporan lewat batas`);
  if (repOpen.length) parts.push(`${repOpen.length} laporan belum selesai`);
  if (counts.overdue) parts.push(`${counts.overdue} survei lewat batas`);
  if (counts.soon) parts.push(`${counts.soon} survei dalam ${windowDays} hari`);
  if (counts.reminders) parts.push(`${counts.reminders} pengingat`);
  const subject = `RDK: ${parts.join(', ')}`;

  const recentOverdue = overdue.filter((l) => l.days >= -ANCIENT_DAYS);
  const ancient = overdue.filter((l) => l.days < -ANCIENT_DAYS);
  const ancientNames = Array.from(new Set(ancient.map((l) => l.vessel))).sort();
  const ancientNote = ancient.length
    ? `${ancient.length} survei lewat batas lebih dari 1 tahun (${ancientNames.slice(0, 5).join(', ')}${ancientNames.length > 5 ? ', dll' : ''}): periksa apakah datanya masih berlaku.`
    : '';

  const cut = <T,>(a: T[]) => ({ shown: a.slice(0, maxRows), more: Math.max(0, a.length - maxRows) });
  const lineText = (l: Line) => `- ${l.vessel} — ${l.kind}: ${daysLabel(l.days)} (batas ${l.deadline})`;

  const summary = parts.join(' · ');
  const text: string[] = ['Ringkasan pengingat RDK', `Per ${fmtDateId(today)}`, summary, ''];
  const html: string[] = [
    `<h2 style="margin:0 0 4px">Ringkasan pengingat RDK</h2><p style="margin:0 0 4px;color:#475569">Per ${esc(fmtDateId(today))}</p><p style="margin:0 0 12px;font-weight:600">${esc(summary)}</p>`,
  ];
  const moreText = (n: number) => `dan ${n} lainnya${appUrl ? ' (lihat semua di aplikasi)' : ''}`;
  const section = (title: string, lines: Line[], color: string, note = '') => {
    if (!lines.length && !note) return;
    const { shown, more } = cut(lines);
    text.push(title, ...shown.map(lineText), ...(more ? [`...${moreText(more)}`] : []), ...(note ? [`- ${note}`] : []), '');
    html.push(
      `<h3 style="margin:16px 0 6px;color:${color}">${esc(title)}</h3><ul style="margin:0;padding-left:18px">` +
        shown.map((l) => `<li><b>${esc(l.vessel)}</b> — ${esc(l.kind)}: ${esc(daysLabel(l.days))} (batas ${esc(l.deadline)})</li>`).join('') +
        (more ? `<li>…${esc(moreText(more))}</li>` : '') +
        (note ? `<li style="color:#64748b">${esc(note)}</li>` : '') +
        '</ul>'
    );
  };
  // laporan lebih dulu: tenggatnya pendek dan bisa langsung ditindak
  section(`Laporan lewat batas (${repOver.length})`, repOver, '#b91c1c');
  section(`Laporan belum selesai, batas dalam ${REPORT_DAYS} hari (${repOpen.length})`, repOpen, '#b45309');
  section(`Survei lewat batas (${overdue.length})`, recentOverdue, '#b91c1c', ancientNote);
  section(`Survei batas dalam ${windowDays} hari (${soon.length})`, soon, '#b45309');
  if (rems.length) {
    const { shown, more } = cut(rems);
    text.push(`Pengingat Bulletin (${rems.length})`, ...shown.map((r) => `- ${fmtDateId(r.remind_on)} — ${r.title}`), ...(more ? [`...dan ${more} lainnya`] : []), '');
    html.push(
      `<h3 style="margin:16px 0 6px">Pengingat Bulletin (${rems.length})</h3><ul style="margin:0;padding-left:18px">` +
        shown.map((r) => `<li>${esc(fmtDateId(r.remind_on))} — ${esc(r.title)}</li>`).join('') +
        (more ? `<li>…dan ${more} lainnya</li>` : '') +
        '</ul>'
    );
  }
  if (appUrl) {
    text.push(`Buka aplikasi: ${appUrl}`);
    html.push(`<p style="margin-top:16px"><a href="${esc(appUrl)}">Buka aplikasi</a></p>`);
  }
  text.push('', 'Email ini hanya pengingat; periksa status resmi di aplikasi.');
  html.push('<p style="margin-top:16px;color:#64748b;font-size:12px">Email ini hanya pengingat; periksa status resmi di aplikasi.</p>');
  return { subject, text: text.join('\n'), html: `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#0f172a">${html.join('')}</div>`, counts };
}

export type OwnerMail = { owner: string; to: string; digest: Digest };

/**
 * Satu email per pemilik data. Hanya akun yang punya alamat email dan disetujui (emails berisi hanya akun itu);
 * kapal/pengingat milik akun tanpa alamat dilewati dan dilaporkan di `skipped`, bukan dikirim ke orang lain.
 */
export function digestsByOwner(
  items: FleetItem[],
  remindersByOwner: Record<string, DigestReminder[]>,
  emails: Record<string, string>,
  today: string,
  opts: DigestOpts = {}
): { mails: OwnerMail[]; skipped: string[] } {
  const owners = Array.from(new Set([...items.map((i) => i.owner), ...Object.keys(remindersByOwner), ...Object.keys(opts.reportsByOwner ?? {})].filter(Boolean))).sort();
  const mails: OwnerMail[] = [];
  const skipped: string[] = [];
  for (const owner of owners) {
    const d = buildDigest(items.filter((i) => i.owner === owner), remindersByOwner[owner] ?? [], today, { ...opts, reports: opts.reportsByOwner?.[owner] ?? [] });
    if (!d) continue;
    const to = emails[owner];
    if (to) mails.push({ owner, to, digest: d });
    else skipped.push(owner);
  }
  return { mails, skipped };
}
