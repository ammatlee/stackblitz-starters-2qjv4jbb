/** Serah data proyek bangunan baru ke data kapal bersama. Data yang sudah terisi di kapal tidak pernah ditimpa. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { notationFlags } from './notationFlags';
import { findVessel, listVessels } from './vesselDirectory';

export type HandoverProject = { name: string; vessel_type: string | null; propelled: boolean | null; class_notation?: string | null };

export function handoverValues(p: HandoverProject, existing?: Record<string, unknown>) {
  const note = p.class_notation?.trim() ?? '';
  const flags = notationFlags(note);
  const all: Record<string, unknown> = {
    vessel_type: p.vessel_type || null,
    propelled: p.propelled,
    class_notation: note || null,
    anchor_notation: flags.anchor,
    has_machinery: flags.machinery,
  };
  return Object.fromEntries(
    Object.entries(all).filter(([k, v]) => v !== null && (!existing || existing[k] === null || existing[k] === undefined || existing[k] === '')),
  );
}

export async function findFleetVessel(sb: SupabaseClient, name: string) {
  const r = await listVessels(sb);
  return { vessel: findVessel(r.data ?? [], name), error: r.error };
}
