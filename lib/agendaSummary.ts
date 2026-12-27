/**
 * Ringkasan agenda selesai untuk hitungan Survey Status, dari SEMUA akun (view agenda_summary, SQL 06).
 * Bila view belum ada (SQL 06 belum dijalankan) kembali ke tabel agendas seperti perilaku lama.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchAllRows } from './fetchAll';
import { plansQuery, withPlans } from './shaftPlans';
import type { PlanRow } from './shaftPlans';
import type { AgInput } from './fleet';

const COLS = 'vessel_id,agenda_no,surveys,inspection_start,inspection_completion,scenario,finished_at';

/** Hanya "view tidak ditemukan" yang boleh jatuh ke cara lama; galat lain harus tampil (jangan hitung dari data sebagian). */
export const viewMissing = (e: { message: string; code?: string } | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /agenda_summary.*(does not exist|schema cache)|(does not exist|could not find).*agenda_summary/i.test(e.message));

export async function loadFinishedAgendas(sb: SupabaseClient): Promise<{ data: AgInput[]; error: { message: string } | null }> {
  const v = await fetchAllRows((f, t) => sb.from('agenda_summary').select(`${COLS},plan:shaft_plan`).order('id').range(f, t));
  if (!v.error) return { data: v.data as AgInput[], error: null };
  if (!viewMissing(v.error)) return { data: [], error: v.error };
  const [a, pl] = await Promise.all([
    fetchAllRows((f, t) => sb.from('agendas').select(COLS).eq('finished', true).order('id').range(f, t)),
    fetchAllRows((f, t) => sb.from('agendas').select(plansQuery).eq('finished', true).order('id').range(f, t)),
  ]);
  if (a.error) return { data: [], error: a.error };
  return { data: withPlans(a.data as AgInput[], (pl.error ? [] : pl.data) as PlanRow[]), error: null };
}
