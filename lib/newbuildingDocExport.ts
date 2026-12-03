/**
 * Ekspor daftar dokumen sertifikasi Bangunan Baru ke CSV yang dibuka di Excel. Fungsi murni.
 * Format sama dengan ekspor gambar: titik koma, baris "sep=;", BOM UTF-8, dan perlindungan rumus.
 */
import { DOC_STATUS_LABEL, SECTION_TITLE, safeLink } from './newbuildingCertDocs';
import type { DocRow, Phase, Resolved } from './newbuildingCertDocs';
import { isoToDMY } from './drawingExport';
import { safeCell } from './fleetExport';

export const DOC_CSV_HEAD = ['Bagian', 'Kode', 'Dokumen', 'Wajib Interim', 'Status', 'Tanggal diterima', 'Revisi', 'Tautan', 'Penanggung jawab', 'Target tanggal', 'Keterangan / catatan'];

const quote = (v: string | number): string => {
  const s = String(v);
  return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

/** Satu baris per butir pada fase ini (apa pun tampilan di layar), termasuk yang sudah Ada dan N/A. */
export function docsToCSV(projectName: string, phase: Phase, list: Resolved[], rows: ReadonlyMap<string, DocRow>): string {
  const counted = list.filter((r) => r.status !== 'tidak_ada');
  const done = counted.filter((r) => r.status === 'ada').length;
  const body = list.map((r) => {
    const row = rows.get(r.item.key);
    const note = [r.auto ? r.detail : '', row?.note ?? ''].filter(Boolean).join(' | ');
    return [
      SECTION_TITLE[r.item.section],
      safeCell(r.item.code ?? ''),
      safeCell(r.item.label),
      r.item.interim ? 'Ya' : 'Tidak',
      DOC_STATUS_LABEL[r.status],
      r.status === 'ada' && !r.auto ? isoToDMY(row?.recv_date) : '',
      safeCell(row?.rev ?? ''),
      safeLink(row?.link) ?? '',
      safeCell(row?.pihak ?? ''),
      r.status === 'ada' || r.status === 'tidak_ada' ? '' : isoToDMY(row?.due_date),
      safeCell(note),
    ];
  });
  return (
    '﻿' +
    [
      'sep=;',
      quote(`Dokumen sertifikasi ${phase === 'interim' ? 'Interim' : 'Permanent'}: ${safeCell(projectName)}`),
      quote(`Ada ${done} dari ${counted.length}${counted.length < list.length ? ` (N/A ${list.length - counted.length} tidak dihitung)` : ''}`),
      DOC_CSV_HEAD.map(quote).join(';'),
      ...body.map((r) => r.map(quote).join(';')),
    ].join('\r\n') +
    '\r\n'
  );
}
