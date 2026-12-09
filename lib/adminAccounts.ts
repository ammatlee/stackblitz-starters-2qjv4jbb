/** Penyaringan daftar akun di halaman Admin. Fungsi murni. */
export type Account = { user_id: string; email: string | null; approved: boolean; created_at: string };
export type AccountFilter = 'semua' | 'menunggu' | 'disetujui';

/** Menunggu dulu (perlu tindakan), lalu yang terbaru mendaftar. */
export function sortAccounts<T extends Account>(rows: T[]): T[] {
  return [...rows].sort((a, b) => Number(a.approved) - Number(b.approved) || b.created_at.localeCompare(a.created_at));
}

/** Menyaring menurut status dan kata kunci (email atau id akun, tanpa membedakan huruf besar/kecil). */
export function filterAccounts<T extends Account>(rows: T[], filter: AccountFilter, query: string): T[] {
  const q = query.trim().toLowerCase();
  return sortAccounts(rows).filter((r) => {
    if (filter === 'menunggu' && r.approved) return false;
    if (filter === 'disetujui' && !r.approved) return false;
    return !q || (r.email ?? '').toLowerCase().includes(q) || r.user_id.toLowerCase().includes(q);
  });
}

export function countAccounts(rows: Account[]): { semua: number; menunggu: number; disetujui: number } {
  const disetujui = rows.filter((r) => r.approved).length;
  return { semua: rows.length, menunggu: rows.length - disetujui, disetujui };
}
