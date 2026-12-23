import React from 'react';

/* Simbol karakter kelas digambar mengikuti bentuk di Pt.0 Vol.B Tabel 1.1–1.4,
   supaya tampil sama di semua HP tanpa bergantung pada font. */
const svg = { viewBox: '0 0 24 24', 'aria-hidden': true, className: 'inline-block h-[1.35em] w-[1.35em] align-[-0.3em]' } as const;

const Maltese = () => (
  <svg {...svg}>
    {[0, 90, 180, 270].map((r) => (
      <path key={r} fill="currentColor" transform={`rotate(${r} 12 12)`} d="M12 12C11 8 8 4.500 4.500 1L12 2.500 19.500 1C16 4.500 13 8 12 12Z" />
    ))}
  </svg>
);

const Circled = ({ bars, sub }: { bars: 1 | 2; sub?: string }) => (
  <svg {...svg}>
    <circle cx="12" cy="12" r="10.700" fill="none" stroke="currentColor" strokeWidth="1.500" />
    {(bars === 1 ? [sub ? 8.500 : 12] : sub ? [7, 10.500] : [10, 14]).map((x) => (
      <path key={x} d={`M${x} 6v12`} stroke="currentColor" strokeWidth="1.700" />
    ))}
    {sub && <text x={sub.length > 1 ? 10 : 13} y="17.500" fontSize={sub.length > 1 ? 7.500 : 9} fontWeight="700" fill="currentColor">{sub}</text>}
  </svg>
);

export default function Sym({ v }: { v: string }) {
  if (v === '✠') return <span role="img" aria-label="Salib Malta"><Maltese /></span>;
  if (v === '✠_') return <span role="img" aria-label="Salib Malta bergaris bawah" className="inline-block border-b-2 border-current leading-none"><Maltese /></span>;
  if (v === '⊗') return (
    <span role="img" aria-label="Lingkaran silang">
      <svg {...svg}><g fill="none" stroke="currentColor" strokeWidth="1.600"><circle cx="12" cy="12" r="10" /><path d="m5 5 14 14M19 5 5 19" /></g></svg>
    </span>
  );
  if (v === '□') return <span role="img" aria-label="Kotak" className="inline-block h-[1.100em] w-[1.100em] border-2 border-current align-[-0.15em]" />;
  const circ = v.match(/^\((I{1,2})(L|F|SP)?\)$/);
  if (circ) return <span role="img" aria-label={`Simbol jangkar ${circ[1]} ${circ[2] ?? ''}`}><Circled bars={circ[1].length as 1 | 2} sub={circ[2]} /></span>;
  const dom = v.match(/^\((I{1,2})(DN|SD)(-\d+)?\)$/);
  if (dom) return <span className="whitespace-nowrap">({dom[1]}<sub className="text-[0.65em]">{dom[2]}</sub>{dom[3]})</span>;
  if (v === 'SM_' || v === 'A-SM_') return <span className="border-t-2 border-current">{v.slice(0, -1)}</span>;
  return <>{v}</>;
}
