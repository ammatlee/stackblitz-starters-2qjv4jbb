/**
 * Pembantu input Kunjungan Survey (fungsi murni, tanpa React): saran item pemeriksaan, duplikat kunjungan,
 * dan daftar isian yang belum lengkap sebelum cetak. Dipakai components/classValidity/VisitsModule.tsx.
 */

type V = { id: string; ds: string; ts: string; de: string; te: string; place: string; act: string };

/** Item pemeriksaan yang umum dipakai; urutannya = urutan saran bila belum ada riwayat. Isi sendiri lewat ketikan bebas tetap bisa. */
export const VISIT_PRESET_ITEMS = [
  'General check of hull & load line',
  'General check engine room & steering room',
  'Performance test of machinery & electrical',
  'Function test',
  'Final check',
];

const norm = (t: string) => t.trim().replace(/\s+/g, ' ');
const key = (t: string) => norm(t).toLowerCase();
export const actLines = (act: string) => act.split('\n').map(norm).filter(Boolean);

/**
 * Saran item untuk satu kunjungan: baris yang pernah diketik di kunjungan lain (paling sering dulu), lalu item umum,
 * tanpa yang sudah ada di kunjungan ini. Maksimal `max`.
 */
export function visitItemSuggestions(visits: V[], currentId: string, max = 6): string[] {
  const cur = visits.find((v) => v.id === currentId);
  const have = new Set(actLines(cur?.act ?? '').map(key));
  const freq = new Map<string, { text: string; n: number }>();
  for (const v of visits) {
    if (v.id === currentId) continue;
    for (const l of actLines(v.act)) {
      const e = freq.get(key(l));
      if (e) e.n++;
      else freq.set(key(l), { text: l, n: 1 });
    }
  }
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (t: string) => {
    if (out.length >= max || have.has(key(t)) || seen.has(key(t))) return;
    seen.add(key(t));
    out.push(t);
  };
  [...freq.values()].sort((a, b) => b.n - a.n).forEach((e) => push(e.text));
  VISIT_PRESET_ITEMS.forEach(push);
  return out;
}

/** Menambah satu item ke akhir ketikan kunjungan (baris baru), tanpa menggandakan yang sudah ada. */
export function appendVisitItem(act: string, item: string): string {
  if (actLines(act).some((l) => key(l) === key(item))) return act;
  const base = act.replace(/\s+$/, '');
  return base ? base + '\n' + item : item;
}

/** Jam sekarang "HH:MM" untuk jam mulai kunjungan baru. */
export function nowHM(d: Date = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Salinan kunjungan untuk hari ini: isi sama (jam, tempat, item, surveyor), status "belum di web BKI". */
export function duplicateVisit<T extends V & { sent: boolean }>(v: T, id: string, today: string): T {
  return { ...v, id, ds: today, de: today, sent: false };
}

/** Isian kunjungan yang belum lengkap sebelum dicetak; urut sesuai tanggal. Hanya peringatan, tidak menghalangi cetak. */
export function visitWarnings(visits: V[]): string[] {
  const sorted = [...visits].sort((a, b) => (a.ds + a.ts).localeCompare(b.ds + b.ts));
  const out: string[] = [];
  sorted.forEach((v, i) => {
    const miss: string[] = [];
    if (!v.ds) miss.push('tanggal');
    if (!v.ts || !v.te) miss.push('jam');
    if (!v.place.trim()) miss.push('tempat');
    if (actLines(v.act).length === 0) miss.push('item pemeriksaan');
    if (miss.length) out.push(`Kunjungan ${i + 1}: ${miss.join(', ')} belum diisi`);
    else if (v.de === v.ds && v.te <= v.ts) out.push(`Kunjungan ${i + 1}: jam selesai tidak setelah jam mulai`);
  });
  return out;
}
