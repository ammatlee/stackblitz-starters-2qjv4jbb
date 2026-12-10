'use client';

import React, { useId } from 'react';
import type { TestJoint, TestPiece } from '../../../lib/weldingRules';
import { nf } from '../parts';

/**
 * Sketsa ukuran test piece (bukan salinan gambar Rules): tampak atas untuk butt, penampang untuk T-joint dan cruciform.
 * Angka di sketsa ikut hasil hitung, jadi pengguna langsung melihat a mana yang dimaksud.
 */
export default function TestPieceSketch({ joint, piece }: { joint: TestJoint; piece: TestPiece }) {
  const mk = `ar${useId().replace(/:/g, '')}`;
  const m = `url(#${mk})`;
  const mm = (v: number | null) => `${nf(v)} mm`;
  const line = 'stroke-slate-400';
  const plate = 'fill-slate-100 stroke-slate-500';
  const weld = 'fill-amber-300 stroke-amber-600';
  const txt = 'fill-slate-600 text-[10px]';
  return (
    <figure className="mt-3 rounded-xl border border-slate-200 bg-white p-2">
      <svg viewBox="0 0 320 150" className="h-auto w-full max-w-sm" role="img" aria-label="Sketsa ukuran test piece">
        {joint === 'butt' && (
          <g>
            <rect x="60" y="20" width="200" height="90" className={plate} />
            <rect x="157" y="20" width="6" height="90" className={weld} />
            <line x1="60" y1="122" x2="160" y2="122" className={line} markerEnd={m} markerStart={m} />
            <line x1="160" y1="122" x2="260" y2="122" className={line} markerEnd={m} markerStart={m} />
            <text x="110" y="136" textAnchor="middle" className={txt}>a = {mm(piece.a)}</text>
            <text x="210" y="136" textAnchor="middle" className={txt}>a = {mm(piece.a)}</text>
            <line x1="44" y1="20" x2="44" y2="110" className={line} markerEnd={m} markerStart={m} />
            <text x="36" y="68" textAnchor="middle" className={txt} transform="rotate(-90 36 68)">b ≥ {mm(piece.length)}</text>
            <text x="160" y="14" textAnchor="middle" className={txt}>lebar 2a = {mm(piece.width)}</text>
          </g>
        )}
        {joint === 'tjoint' && (
          <g>
            <rect x="90" y="100" width="140" height="12" className={plate} />
            <rect x="154" y="20" width="12" height="80" className={plate} />
            <path d="M154 100 l-8 0 l8 -8 z M166 100 l8 0 l-8 -8 z" className={weld} />
            <line x1="90" y1="126" x2="230" y2="126" className={line} markerEnd={m} markerStart={m} />
            <text x="160" y="140" textAnchor="middle" className={txt}>a = {mm(piece.width)}</text>
            <line x1="190" y1="20" x2="190" y2="100" className={line} markerEnd={m} markerStart={m} />
            <text x="196" y="62" className={txt}>web a = {mm(piece.stem)}</text>
            <text x="160" y="12" textAnchor="middle" className={txt}>panjang b ≥ {mm(piece.length)}</text>
          </g>
        )}
        {joint === 'cruciform' && (
          <g>
            <rect x="80" y="64" width="160" height="12" className={plate} />
            <rect x="154" y="24" width="12" height="40" className={plate} />
            <rect x="154" y="76" width="12" height="40" className={plate} />
            <path d="M154 64 l-7 0 l7 -7 z M166 64 l7 0 l-7 -7 z M154 76 l-7 0 l7 7 z M166 76 l7 0 l-7 7 z" className={weld} />
            <line x1="80" y1="130" x2="160" y2="130" className={line} markerEnd={m} markerStart={m} />
            <line x1="160" y1="130" x2="240" y2="130" className={line} markerEnd={m} markerStart={m} />
            <text x="120" y="144" textAnchor="middle" className={txt}>≥ {mm(piece.a)}</text>
            <text x="200" y="144" textAnchor="middle" className={txt}>≥ {mm(piece.a)}</text>
            <line x1="190" y1="24" x2="190" y2="64" className={line} markerEnd={m} markerStart={m} />
            <text x="196" y="48" className={txt}>web ≥ {mm(piece.stem)}</text>
            <text x="160" y="14" textAnchor="middle" className={txt}>panjang b ≥ {mm(piece.length)}</text>
          </g>
        )}
        <defs>
          <marker id={mk} viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L6 3 L0 6 z" className="fill-slate-400" />
          </marker>
        </defs>
      </svg>
      <figcaption className="text-[11px] text-slate-500">Sketsa ukuran, tidak berskala. Lihat gambar asli di Rules untuk lokasi spesimen.</figcaption>
    </figure>
  );
}
