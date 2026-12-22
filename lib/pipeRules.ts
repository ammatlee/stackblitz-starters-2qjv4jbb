/**
 * Aturan pipa baja, Rules for Materials (Pt.1, Vol.V) edisi Juli 2026, Sec. 5.
 * Murni fungsi (tanpa React), agar bisa dites.
 */

/** Tabel 5.2: ekspansi minimum (%) ring expanding test menurut rasio ID/OD. Pita: ≥0,9 · 0,8 sampai <0,9 · 0,7 sampai <0,8 · 0,6 sampai <0,7 · 0,5 sampai <0,6 · <0,5. */
const EXPAND_CCMN = [8, 10, 12, 20, 25, 30];
const EXPAND_ALLOY = [6, 8, 10, 15, 30, 30];
const ALLOY_IDS = ['0.3Mo', '1Cr0.5Mo', '2.25Cr1Mo', 'KI-R 0.5 Ni', 'KI-R 3.5 Ni', 'KI-R 9 Ni'];

/** Ekspansi minimum ring expanding test (Tabel 5.2). Baja austenitik (kategori E dan 1.4xxx): 30 %. */
export function ringExpandMin(id: string, cat: 'B' | 'C' | 'D' | 'E', od: number, t: number): number | null {
  if (!(od > 0) || !(t > 0) || 2 * t >= od) return null;
  if (cat === 'E' || id.startsWith('1.4')) return 30;
  const r = (od - 2 * t) / od;
  const band = r >= 0.9 ? 0 : r >= 0.8 ? 1 : r >= 0.7 ? 2 : r >= 0.6 ? 3 : r >= 0.5 ? 4 : 5;
  return (ALLOY_IDS.includes(id) ? EXPAND_ALLOY : EXPAND_CCMN)[band];
}
