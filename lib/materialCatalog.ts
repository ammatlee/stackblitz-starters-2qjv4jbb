/**
 * Satu sumber daftar material dan komponen untuk Rumus dan Bangunan Baru.
 * Circular 22-SV-185 (84 produk) dikaitkan ke prosedur ITS Part C. Prosedur material dasar
 * (baja cor, round bar, pipa, pelat) ikut tertaut ke komponen yang memakainya lewat `materialFrom`.
 */
import { MATERIAL_ITEMS } from './materialRules';
import type { MatItem } from './materialRules';
import { PROCEDURES, proceduresForItem } from './materialProcedures';
import type { Procedure } from './materialProcedures';

/** Material dasar yang bisa dipilih untuk komponen: [nama, prosedur ITS yang memuat parameternya]. */
export const MATERIAL_KIND: Record<string, [string, string]> = {
  cast: ['Baja cor', 'C-H03E'],
  bar: ['Round bar (tempa)', 'C-H04E'],
  pipe: ['Pipa baja', 'C-H05E'],
  plate: ['Pelat baja (las)', 'C-H01E'],
};

/** Komponen yang materialnya mengacu ke material dasar di atas. */
export const COMPONENT_MATERIALS: Record<string, string[]> = {
  'C-M01E': ['bar'],
  'C-M05E': ['bar', 'pipe', 'cast'],
  'C-M09E': ['bar', 'cast'],
  'C-M10E': ['bar'],
  'C-M11E': ['bar', 'cast', 'plate'],
  'C-M14E': ['cast', 'bar', 'pipe'],
  'C-M18E': ['cast', 'bar', 'pipe', 'plate'],
  'C-E01E': ['bar'],
  'C-E02E': ['bar'],
};

const ID_RE = /C-[A-Z]\d{2}E/g;

/** Prosedur material dasar yang disebut `materialFrom` satu prosedur. */
export function baseProcedures(p: Procedure): Procedure[] {
  const ids = new Set((p.materialFrom ?? []).flatMap((t) => t.match(ID_RE) ?? []));
  for (const k of COMPONENT_MATERIALS[p.id] ?? []) ids.add(MATERIAL_KIND[k][1]);
  ids.delete(p.id);
  return PROCEDURES.filter((x) => ids.has(x.id));
}

/** Prosedur untuk satu item Circular: langsung, lalu material dasarnya (tanpa duplikat). */
export function relatedProcedures(no: number, kind?: string): { direct: Procedure[]; base: Procedure[] } {
  const direct = proceduresForItem(no, kind);
  const seen = new Set(direct.map((p) => p.id));
  const base: Procedure[] = [];
  for (const p of direct) for (const b of baseProcedures(p)) if (!seen.has(b.id)) { seen.add(b.id); base.push(b); }
  return { direct, base };
}

export type CatalogRow = { item: MatItem; direct: Procedure[]; base: Procedure[] };

/** Seluruh item Circular dengan prosedurnya: dipakai Rumus (tanpa agenda) dan dicocokkan dengan pelacak Bangunan Baru. */
export const catalogRows = (): CatalogRow[] => MATERIAL_ITEMS.map((item) => ({ item, ...relatedProcedures(item.no, item.kind) }));

/** Prosedur yang tidak punya item Circular sendiri (material dasar): tetap dijangkau lewat komponen yang memakainya. */
export const standaloneProcedures = (): Procedure[] => PROCEDURES.filter((p) => p.items.length === 0);
