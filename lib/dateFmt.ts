/** "2026-12-02" (atau "2026-12-02T08:00:00Z") tampil sebagai "02/12/2026". Selain itu: teks kosong. */
export function fmtDateId(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}
