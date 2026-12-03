'use client';

import React, { useState } from 'react';

/**
 * Baris pelacak yang bisa diringkas jadi satu baris (item selesai / N/A).
 *  - eligible : baris BOLEH diringkas (mis. sudah selesai dan tidak ada yang perlu dilengkapi).
 *  - Awalnya baris yang eligible tampil ringkas; ketuk untuk membuka, "Ringkas" untuk melipat lagi.
 *  - keepOpen(): panggil saat pengguna mengubah status, supaya baris tidak langsung mengecil
 *    sebelum sempat mengisi tanggal atau catatan.
 */
export function useRowCollapse(eligible: boolean) {
  const [expanded, setExpanded] = useState(false);
  return {
    /** tampilkan versi satu baris */
    compact: eligible && !expanded,
    /** tombol "Ringkas" hanya tampil bila ketukannya benar-benar melipat baris */
    canCollapse: eligible && expanded,
    open: () => setExpanded(true),
    collapse: () => setExpanded(false),
    keepOpen: () => setExpanded(true),
  };
}

/** Versi satu baris: [lead] label ........ keterangan. Seluruh baris (di luar lead) bisa diketuk untuk membuka. */
export function CompactRow({
  na = false,
  lead,
  label,
  right,
  onOpen,
}: {
  na?: boolean;
  /** elemen di kiri (checkbox, penanda, nomor); tidak ikut membuka baris */
  lead?: React.ReactNode;
  label: React.ReactNode;
  right: React.ReactNode;
  onOpen: () => void;
}) {
  return (
    <li className={`rounded-xl border px-3 py-2 ${na ? 'border-slate-200 bg-slate-50 opacity-60' : 'border-teal-200 bg-teal-50/50'}`}>
      <div className="flex items-center gap-3">
        {lead}
        <button type="button" aria-expanded={false} onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className={`min-w-0 flex-1 truncate text-sm font-semibold ${na ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{label}</span>
          <span className="max-w-[45%] shrink-0 truncate text-[11px] font-semibold tabular-nums text-slate-500">{right}</span>
        </button>
      </div>
    </li>
  );
}

/** Penanda status bulat untuk lead: ✓ (selesai) atau – (N/A). */
export function StatusDot({ na }: { na: boolean }) {
  return (
    <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${na ? 'bg-slate-300 text-slate-700' : 'bg-teal-600 text-white'}`}>
      {na ? '–' : '✓'}
    </span>
  );
}

/** Tombol "▲ Ringkas". small = untuk dipasang sebaris dengan badge kecil. */
export function CollapseButton({ onClick, small = false }: { onClick: () => void; small?: boolean }) {
  return (
    <button
      type="button"
      aria-expanded={true}
      onClick={onClick}
      className={`shrink-0 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-50 print:hidden ${small ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'}`}
    >
      ▲ Ringkas
    </button>
  );
}
