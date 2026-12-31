import React from 'react';
import Link from 'next/link';
import { PANDUAN } from '../../lib/panduan';

export default function PanduanPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-3 p-4">
      <h1 className="text-lg font-bold">Panduan pengguna</h1>
      <p className="text-sm">Pelajari fungsi tiap modul sebelum mulai. Jika menemukan bug atau punya saran, gunakan tombol masukan di kanan bawah.</p>
      {PANDUAN.map((m) => (
        <section key={m.href} className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-900">
          <h2 className="font-bold">{m.judul}</h2>
          <p className="mt-1">{m.fungsi}</p>
          <ol className="mt-2 list-decimal pl-5">
            {m.langkah.map((l) => <li key={l}>{l}</li>)}
          </ol>
          <Link href={m.href} className="mt-2 inline-block text-teal-700 underline">Buka modul</Link>
        </section>
      ))}
    </main>
  );
}
