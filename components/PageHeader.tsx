import React from 'react';

type PageHeaderProps = {
  eyebrow: string;
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
};

/** Header halaman bersama untuk menjaga hierarki judul dan aksi tetap konsisten. */
export default function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <section className="relative mb-5 overflow-hidden rounded-3xl bg-[#102b46] p-5 text-white shadow-lg md:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[28px] border-white/5" />
      <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">{eyebrow}</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">{title}</h1>
          <div className="mt-2 text-sm leading-6 text-slate-200">{description}</div>
        </div>
        {action && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">{action}</div>}
      </div>
    </section>
  );
}
