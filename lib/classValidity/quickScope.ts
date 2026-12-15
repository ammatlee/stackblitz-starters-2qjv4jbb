/**
 * Scope cepat (tab Rumus → Scope): menyusun "StatusCalc" sintetis dari isian minimal tanpa agenda, tanpa tanggal.
 * Memakai computeStatus yang sama dengan halaman Class Validity, jadi aturan scope tidak ada dua versi.
 * Fungsi murni, tanpa React/Supabase.
 */
import { computeStatus } from './statusCalc';
import type { StatusCalc } from './statusCalc';
import type { Sel, SurveyKey } from './surveyRules';
import { roman } from '../surveyStatus';

/** Survei yang bisa dipilih di mode cepat (Annual tahun ke-berapa tidak memengaruhi isi scope). */
export type QuickKey = 'ANN' | 'INT' | 'REN' | 'D1' | 'PS';
export const QUICK_SURVEYS: { key: QuickKey; label: string }[] = [
  { key: 'ANN', label: 'Annual' },
  { key: 'INT', label: 'Intermediate' },
  { key: 'REN', label: 'Renewal' },
  { key: 'D1', label: 'Docking' },
  { key: 'PS', label: 'Propeller Shaft' },
];

export type QuickScopeInput = {
  vType: string;
  age: number | null; // umur kapal (tahun); null = belum diisi
  rnPick: number | null; // nomor Renewal yang dipilih manual; null = ikut umur
  picked: Partial<Record<QuickKey, boolean>>;
  propelled: boolean;
};

/** Pilihan chip → Sel milik computeStatus. Annual memakai A1 (tahun ke-berapa tidak mengubah isi scope); Propeller Shaft hanya untuk kapal berpenggerak. */
export const quickSel = (picked: Partial<Record<QuickKey, boolean>>, propelled: boolean): Sel =>
  ({ A1: !!picked.ANN, A2: false, A3: false, A4: false, A5: false, INT: !!picked.INT, D1: !!picked.D1, REN: !!picked.REN, PS: !!picked.PS && propelled }) as Record<SurveyKey, boolean>;

const BASE_YEAR = 2000; // tahun bangun sintetis; hanya supaya umur = tahun expiry − tahun bangun

export function quickScope(i: QuickScopeInput): StatusCalc {
  const age = i.age !== null && Number.isFinite(i.age) && i.age > 0 ? Math.min(Math.round(i.age), 99) : null;
  const sel = quickSel(i.picked, i.propelled);
  const A = computeStatus({
    vType: i.vType,
    expiry: age === null ? '' : `${BASE_YEAR + age}-06-30`,
    startDate: '', compDate: '', extension: '',
    yearBuilt: age === null ? '' : String(BASE_YEAR),
    annivD: null, annivM: null, sel, shaftPlan: '',
    recDue: '', recDone: '', recAssess: '',
    lastNo: i.rnPick !== null && i.rnPick > 1 ? i.rnPick - 1 : null, // lastNo + 1 = nomor Renewal yang dipilih
    statusInfo: null,
  });
  // Nomor Renewal yang dipilih manual menang atas hitungan umur (bisa lebih kecil dari umur, mis. Renewal pertama setelah lama tertunda).
  if (i.rnPick !== null) return { ...A, rn: i.rnPick, rnLabel: `RENEWAL ${roman(i.rnPick)}`, rnBumped: false };
  return { ...A, rnBumped: false };
}
