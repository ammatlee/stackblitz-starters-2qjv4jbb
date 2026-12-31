/* Blok "Perlu perhatian" di beranda: mengumpulkan hal di luar dashboard armada yang perlu dibuka hari ini
   (pengingat Bulletin milik pengguna, temuan Open Bangunan Baru, dan antrean persetujuan untuk admin).
   Fungsi murni; hanya pengingat, tidak mengubah data apa pun. */
   import { fmtDateId } from './dateFmt';

   export type AttentionLevel = 'high' | 'med';
   
   export type AttentionItem = {
     /** Penanda tetap untuk key React dan tes. */
     id: string;
     /** high = sudah terlewat; med = perlu dibuka tetapi belum mendesak. */
     level: AttentionLevel;
     text: string;
     href: string;
   };
   
   export type Reminder = { id: string; title: string; remind_on: string | null };
   
   export type AttentionInput = {
     /** YYYY-MM-DD menurut jam perangkat (lihat lib/todayIso.ts). */
     today: string;
     /** Pengingat milik pengguna ini; yang lebih jauh dari 7 hari atau tanpa tanggal diabaikan. */
     reminders: Reminder[];
     /** Temuan Open di proyek yang tidak diarsipkan; null = tidak terbaca. */
     openFindings: { count: number; projects: number } | null;
  /** Rincian temuan per proyek agar dashboard dapat membuka proyek yang tepat. */
  findingProjects?: { projectId: string; projectName: string; count: number }[];
     /** Hanya admin: null = bukan admin atau tidak terbaca. */
     pendingAccounts: number | null;
     pendingBulletins: number | null;
   };
   
   export const REMINDER_DAYS = 7;
   export const MAX_REMINDERS = 3;
   
   /** Tambah n hari ke tanggal YYYY-MM-DD (aritmetika UTC, tidak terpengaruh jam musim panas). */
   export function addDaysIso(iso: string, n: number): string {
     const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
     return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
   }
   
   /** Daftar perhatian; yang sudah terlewat di atas. Daftar kosong = tidak ada yang perlu dibuka. */
   export function attentionItems(i: AttentionInput): AttentionItem[] {
     const out: AttentionItem[] = [];
     const limit = addDaysIso(i.today, REMINDER_DAYS);
     const due = i.reminders
       .filter((r): r is Reminder & { remind_on: string } => !!r.remind_on && r.remind_on.slice(0, 10) <= limit)
       .sort((a, b) => a.remind_on.localeCompare(b.remind_on));
   
     due.slice(0, MAX_REMINDERS).forEach((r) =>
       out.push({
         id: 'rem-' + r.id,
         level: r.remind_on.slice(0, 10) < i.today ? 'high' : 'med',
         text: `Pengingat ${fmtDateId(r.remind_on)} — ${r.title}`,
         href: '/bulletin?e=' + r.id,
       })
     );
     if (due.length > MAX_REMINDERS) {
       out.push({ id: 'rem-more', level: 'med', text: `${due.length - MAX_REMINDERS} pengingat lainnya`, href: '/bulletin' });
     }
     if (i.openFindings && i.openFindings.count > 0) {
       const projects = (i.findingProjects ?? []).filter((p) => p.count > 0).sort((a, b) => b.count - a.count || a.projectName.localeCompare(b.projectName, 'id'));
       if (projects.length) {
         projects.slice(0, 4).forEach((p) => out.push({
           id: `nb-findings-${p.projectId}`,
           level: 'med',
           text: `${p.count} temuan Open · ${p.projectName}`,
           href: `/newbuilding?p=${encodeURIComponent(p.projectId)}&v=finding`,
         }));
         if (projects.length > 4) out.push({ id: 'nb-findings-more', level: 'med', text: `${projects.length - 4} proyek lain memiliki temuan Open`, href: '/newbuilding' });
       } else {
         out.push({ id: 'nb-findings', level: 'med', text: `${i.openFindings.count} temuan Open di ${i.openFindings.projects} proyek Bangunan Baru`, href: '/newbuilding' });
       }
     }
     if (i.pendingBulletins && i.pendingBulletins > 0) {
       out.push({ id: 'pending-bulletins', level: 'med', text: `${i.pendingBulletins} entri Bulletin menunggu persetujuan`, href: '/bulletin?tab=pending' });
     }
     if (i.pendingAccounts && i.pendingAccounts > 0) {
       out.push({ id: 'pending-accounts', level: 'med', text: `${i.pendingAccounts} akun menunggu persetujuan`, href: '/admin' });
     }
     // urutan sama dipertahankan di dalam tiap tingkat (sort stabil)
     return out.sort((a, b) => Number(b.level === 'high') - Number(a.level === 'high'));
   }
   