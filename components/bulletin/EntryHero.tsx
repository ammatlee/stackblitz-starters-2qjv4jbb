import React from 'react';

/** Kepala entri: foto sampul penuh dengan judul di atasnya. Tanpa sampul: latar gradasi teal, tata letak sama. */
export default function EntryHero({ cover, badges, title, meta }: { cover?: string | null; badges: React.ReactNode; title: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <header className="relative isolate overflow-hidden rounded-2xl bg-slate-800">
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900" aria-hidden="true" />
      )}
      <div className="flex min-h-[11rem] flex-col justify-end bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/10 p-5 pt-24 sm:min-h-[15rem] sm:p-7 sm:pt-32">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">{badges}</div>
        <h1 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">{title}</h1>
        {meta ? <p className="mt-2 text-xs text-slate-200">{meta}</p> : null}
      </div>
    </header>
  );
}
