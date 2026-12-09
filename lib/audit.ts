/** Riwayat perubahan: mengubah baris audit_log menjadi kalimat yang mudah dibaca. Fungsi murni. */
import { SHAFT_PLAN_OPTS } from './shaftPlans';

export type AuditRow = {
  id: number;
  at: string;
  actor: string | null;
  actor_email: string | null;
  tbl: string;
  op: 'INSERT' | 'UPDATE' | 'DELETE';
  vessel_id: string | null;
  vessel_name: string | null;
  owner: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
};

const LABEL: Record<string, string> = {
  name: 'Nama kapal',
  vessel_type: 'Jenis kapal',
  year_built: 'Tahun dibangun',
  cert_expiry: 'Expiry sertifikat',
  anniv_day: 'Anniversary (hari)',
  anniv_month: 'Anniversary (bulan)',
  last_renewal_no: 'Renewal terakhir ke-',
  last_special: 'Special Survey terakhir',
  last_annual: 'Annual terakhir',
  last_annual_no: 'Annual terakhir ke-',
  last_intermediate: 'Intermediate terakhir',
  last_docking: 'Docking terakhir',
  last_shaft: 'Propeller Shaft terakhir',
  last_shaft_plan: 'Method poros terakhir',
  last_shaft_major: 'Method 1/2 terakhir (batas 15 tahun)',
  shaft_exts: 'Extension poros',
  shaft_plan: 'Method / extension poros',
  postponed_until: 'Postponed s/d',
  propelled: 'Penggerak',
  anchor_notation: 'Notasi jangkar',
  shaft_system: 'Sistem pelumasan poros',
  prop_connection: 'Sambungan propeller',
  open_config: 'Konfigurasi poros open',
  surveys: 'Survei',
  completion: 'Tanggal selesai',
  agenda_no: 'Nomor agenda',
  inspection_start: 'Inspeksi mulai',
  inspection_completion: 'Inspeksi selesai',
  status: 'Status agenda',
  scenario: 'Skenario',
  finished: 'Ditandai selesai',
  finished_at: 'Waktu ditandai selesai',
};
const HIDDEN = new Set(['id', 'owner', 'vessel_id', 'created_at', 'updated_at', 'baseline_at', 'data']);
const SURVEY_NAME: Record<string, string> = { PS: 'Propeller Shaft', A1: 'Annual 1', A2: 'Annual 2', A3: 'Annual 3', A4: 'Annual 4', A5: 'Annual 5', INT: 'Intermediate', D1: 'Docking', REN: 'Renewal + Docking 2' };
const EXT_NAME: Record<string, string> = { E25: '2,5 tahun', E1: '1 tahun', E3: '3 bulan' };
const SHAFT_SYS: Record<string, string> = { open: 'Open loop', oil: 'Closed loop — oil', fw: 'Closed loop — fresh water' };

const dmy = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export function fmtVal(key: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Ya' : 'Tidak';
  if (Array.isArray(v)) {
    if (v.length === 0) return '—';
    const names = key === 'surveys' ? SURVEY_NAME : key === 'shaft_exts' ? EXT_NAME : null;
    return v.map((x) => (names ? names[String(x)] ?? String(x) : String(x))).join(', ');
  }
  if (typeof v === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(v)) return dmy(v);
    if (key === 'shaft_system') return SHAFT_SYS[v] ?? v;
    if (key === 'last_shaft_plan' || key === 'shaft_plan') return SHAFT_PLAN_OPTS.find((o) => o[0] === v)?.[1] ?? v;
    return v;
  }
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
}

export type ChangeLine = { label: string; from?: string; to?: string };

export function describeAudit(r: AuditRow): { title: string; lines: ChangeLine[] } {
  // [dibuat, diubah, dihapus] menurut tabelnya; tabel lain dianggap pembaruan manual
  const T: Record<string, [string, string, string]> = {
    vessels: ['Kapal dibuat', 'Data kapal diubah', 'Kapal dihapus'],
    agendas: ['Agenda dibuat', 'Agenda diubah', 'Agenda dihapus'],
    vessel_events: ['Pembaruan manual ditambahkan', 'Pembaruan manual diubah', 'Pembaruan manual dihapus'],
  };
  // tabel yang belum dikenal tidak boleh diberi label "pembaruan manual": tampilkan nama tabelnya apa adanya
  const t = T[r.tbl] ?? [`Data ditambahkan (${r.tbl})`, `Data diubah (${r.tbl})`, `Data dihapus (${r.tbl})`];
  const title = r.op === 'INSERT' ? t[0] : r.op === 'DELETE' ? t[2] : t[1];

  const keys = (d: Record<string, unknown> | null) => Object.keys(d ?? {}).filter((k) => !HIDDEN.has(k));
  const lines: ChangeLine[] = [];
  if (r.op === 'UPDATE') {
    const ks = Array.from(new Set([...keys(r.old_data), ...keys(r.new_data)]));
    for (const k of ks) lines.push({ label: LABEL[k] ?? k, from: fmtVal(k, r.old_data?.[k]), to: fmtVal(k, r.new_data?.[k]) });
  } else {
    const d = r.op === 'INSERT' ? r.new_data : r.old_data;
    // ringkas: hanya isian yang berisi
    const ks = keys(d).filter((k) => k !== 'name' && d?.[k] !== null && d?.[k] !== '' && !(Array.isArray(d?.[k]) && (d?.[k] as unknown[]).length === 0) && d?.[k] !== false);
    for (const k of ks.slice(0, 8)) lines.push({ label: LABEL[k] ?? k, to: fmtVal(k, d?.[k]) });
  }
  return { title, lines };
}

/**
 * Nama pelaku yang ditampilkan. Admin melihat email; anggota biasa hanya melihat "Anda" atau "Admin"
 * (anggota hanya bisa melihat riwayat datanya sendiri, jadi pelaku selain dirinya pasti admin).
 */
export function actorLabel(r: AuditRow, viewer: { isAdmin: boolean; userId?: string | null }): string {
  if (viewer.isAdmin) return r.actor_email ?? 'sistem / SQL Editor';
  if (!r.actor) return 'Sistem';
  return r.actor === viewer.userId ? 'Anda' : 'Admin';
}

export const fmtWhen = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const dayKeyOf = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Kunci hari lokal (yyyy-mm-dd) dari waktu ISO. */
export const auditDayKey = (iso: string) => dayKeyOf(new Date(iso));
/** Jam lokal HH:MM dari waktu ISO. */
export const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

export type AuditFilters = {
  q?: string;
  kind?: 'all' | 'vessels' | 'agendas' | 'vessel_events';
  op?: 'all' | AuditRow['op'];
  /** yyyy-mm-dd, inklusif, menurut hari lokal */
  from?: string;
  to?: string;
  isAdmin?: boolean;
};

/** Menyaring baris riwayat: jenis data, aksi, rentang tanggal, dan pencarian (nama kapal; admin juga email pelaku). */
export function filterAudit(rows: AuditRow[], f: AuditFilters): AuditRow[] {
  const s = (f.q ?? '').trim().toLowerCase();
  return rows.filter((r) => {
    if (f.kind && f.kind !== 'all' && r.tbl !== f.kind) return false;
    if (f.op && f.op !== 'all' && r.op !== f.op) return false;
    if (f.from || f.to) {
      const day = auditDayKey(r.at);
      if (f.from && day < f.from) return false;
      if (f.to && day > f.to) return false;
    }
    if (!s) return true;
    return (r.vessel_name ?? '').toLowerCase().includes(s) || (!!f.isAdmin && (r.actor_email ?? '').toLowerCase().includes(s));
  });
}

export type AuditGroup = { id: number; rows: AuditRow[] };
export type AuditDay = { key: string; label: string; count: number; groups: AuditGroup[] };

const MERGE_GAP_MS = 10 * 60 * 1000;

/**
 * Mengelompokkan baris riwayat (urut terbaru di atas) per hari, lalu menggabungkan baris yang berurutan bila kapal dan
 * pelakunya sama dan jaraknya ≤ 10 menit (satu kali simpan sering menghasilkan beberapa baris).
 */
export function groupAudit(rows: AuditRow[], now: Date = new Date()): AuditDay[] {
  const today = dayKeyOf(now);
  const yesterday = dayKeyOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const label = (key: string) => (key === today ? 'Hari ini' : key === yesterday ? 'Kemarin' : `${key.slice(8, 10)}.${key.slice(5, 7)}.${key.slice(0, 4)}`);
  const sameSubject = (a: AuditRow, b: AuditRow) =>
    (a.vessel_id ?? null) === (b.vessel_id ?? null) &&
    (a.vessel_id !== null || (a.vessel_name ?? null) === (b.vessel_name ?? null)) &&
    (a.actor ?? null) === (b.actor ?? null) &&
    (a.actor_email ?? null) === (b.actor_email ?? null);

  const days: AuditDay[] = [];
  for (const r of rows) {
    const key = auditDayKey(r.at);
    let day = days[days.length - 1];
    if (!day || day.key !== key) {
      day = { key, label: label(key), count: 0, groups: [] };
      days.push(day);
    }
    day.count += 1;
    const g = day.groups[day.groups.length - 1];
    const prev = g?.rows[g.rows.length - 1];
    if (g && prev && sameSubject(prev, r) && Math.abs(+new Date(prev.at) - +new Date(r.at)) <= MERGE_GAP_MS) g.rows.push(r);
    else day.groups.push({ id: r.id, rows: [r] });
  }
  return days;
}

/** Ringkasan satu baris untuk satu catatan: judul, dan untuk UPDATE perubahan pertama + jumlah sisanya. */
export function auditPreview(r: AuditRow): string {
  const d = describeAudit(r);
  if (r.op === 'UPDATE' && d.lines.length > 0) {
    const l = d.lines[0];
    const more = d.lines.length - 1;
    return `${d.title}: ${l.label} ${l.from ?? ''} → ${l.to ?? ''}${more > 0 ? ` (+${more})` : ''}`;
  }
  return d.title;
}

/** Ringkasan satu baris untuk satu kelompok: catatan tunggal memakai auditPreview; gabungan menyebut judul-judul yang berbeda. */
export function auditGroupPreview(rows: AuditRow[]): string {
  if (rows.length === 1) return auditPreview(rows[0]);
  const titles = Array.from(new Set(rows.map((r) => describeAudit(r).title)));
  return titles.slice(0, 2).join(' · ') + (titles.length > 2 ? ` · +${titles.length - 2}` : '');
}
