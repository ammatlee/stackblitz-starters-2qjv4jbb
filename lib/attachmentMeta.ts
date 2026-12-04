// Teks ukuran dan jumlah halaman lampiran (fungsi murni, tanpa Supabase).

export const fmtSize = (n: number) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

/** "12 hlm · 2.4 MB" untuk PDF yang jumlah halamannya diketahui; selain itu hanya ukuran. */
export const fmtAttachmentMeta = (a: { size: number; pages?: number }) =>
  (a.pages && a.pages > 0 ? a.pages + ' hlm · ' : '') + fmtSize(a.size);
