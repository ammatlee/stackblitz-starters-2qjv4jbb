import React from 'react';

/** Teks Indonesia diikuti istilah Inggris miring dalam kurung; tanpa padanan, teks tampil apa adanya. */
export function Bi({ t, en, block = false }: { t: string; en: Record<string, string>; /** Istilah Inggris di baris sendiri (untuk judul panjang). */ block?: boolean }) {
  const e = en[t];
  if (!e) return <>{t}</>;
  return block ? (
    <>{t}<span className="block text-[11px] font-normal italic text-slate-500">{e}</span></>
  ) : (
    <>{t} <span className="font-normal text-slate-500">(<i>{e}</i>)</span></>
  );
}
