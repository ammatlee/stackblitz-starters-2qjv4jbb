/** Data kapal bersama (nama, jenis, pemilik) untuk saran ketik dan simpan dari Memo Cepat. Memo-nya sendiri tidak disimpan. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchAllRows } from './fetchAll';

export type VesselRef = { id: string; name: string; vessel_type?: string | null; owner_company?: string | null; shaft_system?: string | null; has_machinery?: boolean | null; class_notation?: string | null };

/** Daftar unik tanpa membedakan huruf besar/kecil, untuk saran ketik. */
export function uniqueNames(list: string[]): string[] {
  const m = new Map<string, string>();
  for (const x of list) {
    const t = x.trim();
    if (t && !m.has(t.toLowerCase())) m.set(t.toLowerCase(), t);
  }
  return Array.from(m.values()).sort((a, b) => a.localeCompare(b));
}

export const findVessel = (list: VesselRef[], name: string) => {
  const n = name.trim().toLowerCase();
  return n ? list.find((v) => v.name.trim().toLowerCase() === n) : undefined;
};

/** select('*') supaya daftar tetap terbaca sebelum kolom owner_company ada. */
export async function listVessels(sb: SupabaseClient) {
  const r = await fetchAllRows((f, t) => sb.from('vessels').select('*').order('name').order('id').range(f, t));
  return { data: r.data as VesselRef[], error: r.error };
}

/** Kapal baru ditambahkan; kapal lama hanya diperbarui pemiliknya (jenis diisi bila masih kosong) dan penanda permesinannya. Isian kosong tidak menimpa. */
export async function saveVessel(sb: SupabaseClient, userId: string, existing: VesselRef | undefined, v: { name: string; type: string; owner: string; machinery?: boolean }): Promise<string | null> {
  const owner = v.owner.trim();
  const mach = v.machinery === undefined ? {} : { has_machinery: v.machinery };
  if (!existing) {
    const r = await sb.from('vessels').insert({ owner: userId, name: v.name.trim(), vessel_type: v.type || null, owner_company: owner || null, ...mach });
    return r.error?.message ?? null;
  }
  const patch: Record<string, string | boolean> = {};
  if (owner) patch.owner_company = owner;
  if (v.type && !existing.vessel_type) patch.vessel_type = v.type;
  if (v.machinery !== undefined && v.machinery !== existing.has_machinery) patch.has_machinery = v.machinery;
  if (!Object.keys(patch).length) return null;
  const r = await sb.from('vessels').update(patch).eq('id', existing.id);
  return r.error?.message ?? null;
}

export async function saveNotation(sb: SupabaseClient, id: string, text: string): Promise<string | null> {
  // select() supaya pembaruan yang ditolak RLS (0 baris) tidak dianggap berhasil
  const r = await sb.from('vessels').update({ class_notation: text.trim() || null }).eq('id', id).select('id');
  return r.error?.message ?? (r.data?.length ? null : 'tidak ada data yang diperbarui (periksa hak akses)');
}
