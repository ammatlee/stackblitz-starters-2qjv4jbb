/* Logika murni halaman Bulletin (tanpa React/Supabase): estimasi waktu baca, artikel terkait, tautan bagikan.
   Dites di tests/bulletinMeta.test.ts. */

export const WORDS_PER_MINUTE = 200;
/** Kategori bawaan: terlalu umum untuk dianggap "sama topik". */
export const GENERIC_CATEGORY = 'Umum';

export function countWords(text: string | null | undefined): number {
  const t = (text ?? '').trim();
  return t ? t.split(/\s+/).length : 0;
}

/** Menit baca, dibulatkan ke atas, minimal 1. Teks kosong = 0. */
export function readingMinutes(text: string | null | undefined): number {
  const w = countWords(text);
  return w === 0 ? 0 : Math.max(1, Math.ceil(w / WORDS_PER_MINUTE));
}

/** "6 menit baca"; teks kosong = "" (tidak ditampilkan). */
export function readingLabel(text: string | null | undefined): string {
  const m = readingMinutes(text);
  return m === 0 ? '' : `${m} menit baca`;
}

/* ---------- artikel terkait ---------- */
export type RelatableEntry = {
  id: string;
  category: string | null;
  tags: string[] | null;
  status: string;
  visibility: string;
  created_at: string;
};

const norm = (s: string) => s.trim().toLowerCase();

/** Skor kemiripan: tiap tag yang sama = 2, kategori yang sama (selain "Umum") = 1. */
export function relatedScore(a: RelatableEntry, b: RelatableEntry): number {
  const tagsA = new Set((a.tags ?? []).map(norm).filter(Boolean));
  const tagsB = new Set((b.tags ?? []).map(norm).filter(Boolean));
  let shared = 0;
  tagsB.forEach((t) => {
    if (tagsA.has(t)) shared += 1;
  });
  const sameCat = !!a.category && a.category !== GENERIC_CATEGORY && a.category === b.category ? 1 : 0;
  return shared * 2 + sameCat;
}

/**
 * Entri yang mirip dengan `cur`, paling mirip dulu (seri: yang terbaru).
 * Hanya entri yang sudah disetujui dan bukan "Hanya saya"; entri "Anggota" hanya bila pembaca login.
 * Tanpa kemiripan sama sekali, tidak ditampilkan (tidak diisi entri acak).
 */
export function relatedEntries<T extends RelatableEntry>(cur: T, all: T[], opts: { canSeeMembers: boolean; limit?: number }): T[] {
  const limit = opts.limit ?? 3;
  return all
    .filter((e) => e.id !== cur.id && e.status === 'approved' && (e.visibility === 'public' || (opts.canSeeMembers && e.visibility === 'members')))
    .map((e) => ({ e, s: relatedScore(cur, e) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || (x.e.created_at < y.e.created_at ? 1 : x.e.created_at > y.e.created_at ? -1 : 0) || (x.e.id < y.e.id ? -1 : 1))
    .slice(0, limit)
    .map((x) => x.e);
}

/* ---------- bagikan ---------- */
/** Hanya entri yang disetujui dan publik yang boleh dibagikan lewat tautan. */
export const isShareable = (e: { status: string; visibility: string }) => e.status === 'approved' && e.visibility === 'public';

export const entryPath = (id: string) => '/bulletin?e=' + encodeURIComponent(id);
export const entryUrl = (origin: string, id: string) => origin + entryPath(id);

export const whatsappUrl = (url: string, title: string) => 'https://wa.me/?text=' + encodeURIComponent(`${title}\n${url}`);
