'use client';

import React, { useState } from 'react';
import { NOTATIONS, detectNotations, notationWarnings } from '../../lib/classNotations';
import { CATS, ENTRIES, SHIP_TYPES, type ShipType } from '../../lib/notationData';
import { decodeNotation, checkNotation, type Token } from '../../lib/notationDecode';
import { Chip, Button, Notice } from '../Controls';
import { Tabs, Fold } from './parts';

type View = 'baca' | 'kamus';
const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/25';

const EXAMPLES: [string, string][] = [
  ['Tanker', '✠ A100 ① P Product Tanker (FP ≤60°C, ESP, Double hull)\nIW, SPM(1), HBT\n✠ SM GF(DF), RP(1x%), INERT, OT, CM-PS'],
  ['Cargo', '✠ A100 ① P(ID) General Dry Cargo Ship (Hatch coverless, max Hs 7 m), ECC'],
  ['Barge', '✠ A100 Ⓘ P Barge, Crane, Deck Cargo, LA-C1(SWL 40 t)'],
];

/** Sisipkan karakter kelas di depan teks, mengikuti urutan sertifikat (✠ A100 ① P). */
function addCharacter(text: string, s: string): string {
  const head = text.match(/^(?:(?:✠|A100|A90|①|P|L)(?![a-z0-9])\s*)*/)?.[0] ?? '';
  const order = ['✠', 'A100', 'A90', '①', 'P', 'L'];
  const parts = [...(head.match(/✠|A100|A90|①|P|L/g) ?? []), s];
  const sorted = Array.from(new Set(parts)).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return `${sorted.join(' ')} ${text.slice(head.length)}`;
}

/** Satu baris hasil: kode di kiri, arti di kanan. */
function Row({ code, text, page, bad, children }: { code: string; text: string; page?: string; bad?: boolean; children?: React.ReactNode }) {
  return (
    <li className={`grid grid-cols-[5rem_1fr] gap-x-3 px-3 py-2 sm:grid-cols-[11rem_1fr] ${bad ? 'bg-amber-50' : ''}`}>
      <span className="break-words font-mono text-[13px] font-bold text-slate-900">{code}</span>
      <div className="text-sm leading-snug text-slate-700">
        {text}
        {page && <span className="ml-1 whitespace-nowrap text-[11px] text-slate-400">hal. {page}</span>}
        {children}
      </div>
    </li>
  );
}

const List = ({ children }: { children: React.ReactNode }) => <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">{children}</ul>;
const H = ({ children }: { children: React.ReactNode }) => <h3 className="mb-1 mt-3 text-xs font-bold uppercase tracking-wide text-slate-500">{children}</h3>;

const GROUPS: { title: string; cats: Token['cat'][] }[] = [
  { title: 'Karakter kelas', cats: ['konstruksi', 'kelas', 'jangkar', 'daerah'] },
  { title: 'Tipe kapal', cats: ['tipe', 'special', 'qualifier'] },
  { title: 'Notasi tambahan', cats: ['lambung', 'mesin', 'lain'] },
  { title: 'Perlu dicek', cats: ['lama', 'asing'] },
];

function Decoder() {
  const [text, setText] = useState('');
  const tokens = decodeNotation(text);
  const survey = NOTATIONS.filter((n) => detectNotations(text).includes(n.key));
  const warnings = [...checkNotation(tokens), ...notationWarnings(survey.map((n) => n.key))];

  return (
    <div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} aria-label="Notasi dari sertifikat kelas" className={`${inputCls} font-mono`} placeholder={'Tempel dari sertifikat, mis.\n✠ A100 ① P Oil Tanker (ESP), Crude, IW'} />
      <p className="mt-1 text-xs text-slate-500">Simbol tidak ikut tersalin? Tempel teksnya saja, lalu tambahkan karakter kelas lewat tombol di bawah.</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {['✠', 'A100', 'A90', '①', 'P', 'L'].map((s) => (
          <Button key={s} size="sm" aria-label={`Sisipkan ${s}`} onClick={() => setText((t) => addCharacter(t, s))}>{s}</Button>
        ))}
        <span className="ml-auto text-xs text-slate-500">Contoh:</span>
        {EXAMPLES.map(([label, v]) => (
          <button key={label} type="button" className="text-xs font-semibold text-teal-700 underline" onClick={() => setText(v)}>{label}</button>
        ))}
        {text && <button type="button" className="text-xs font-semibold text-slate-500 underline" onClick={() => setText('')}>Hapus</button>}
      </div>

      {warnings.length > 0 && (
        <Notice tone="warn" size="xs" className="mt-3">
          <ul className="space-y-1">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </Notice>
      )}

      {GROUPS.map((g) => {
        const rows = tokens.filter((t) => g.cats.includes(t.cat));
        if (!rows.length) return null;
        return (
          <section key={g.title}>
            <H>{g.title}</H>
            <List>
              {rows.map((t, i) => (
                <Row key={`${t.raw}-${i}`} code={t.cat === 'tipe' || t.cat === 'special' ? t.label : t.raw} text={t.text} page={t.page} bad={t.cat === 'asing' || t.cat === 'lama'}>
                  {t.sub?.map((q) => (
                    <p key={q.raw} className={`mt-1 border-l-2 pl-2 text-xs ${q.cat === 'asing' ? 'border-amber-400 text-amber-900' : 'border-teal-300'}`}>
                      <b>{q.raw}</b>: {q.text}
                    </p>
                  ))}
                </Row>
              ))}
            </List>
          </section>
        );
      })}

      {survey.length > 0 && (
        <section>
          <H>Dampak survei (Pt.1 Vol.I)</H>
          <div className="space-y-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
            {survey.map((n) => (
              <Fold key={n.key} title={<b className="font-mono text-[13px]">{n.label}</b>}>
                <ul className="list-disc space-y-1 pl-4 text-sm">{n.points.map((p) => <li key={p}>{p}</li>)}</ul>
                <p className="text-[11px] text-slate-400">Pt.1 Vol.I (Juli 2026), {n.ref}</p>
              </Fold>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Tipe kapal: saat mencari, terbuka sendiri dan hanya menampilkan baris yang cocok bila kecocokannya ada di dalam. */
function TypeRow({ t, q }: { t: ShipType; q: string }) {
  const match = (s: string) => s.toLowerCase().includes(q);
  const onTitle = q === '' || match(`${t.name} ${t.text}`);
  return (
    <li className="px-3 py-2 text-sm">
      <details open={!onTitle} className="group/t">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="mr-1.5 inline-block text-slate-400 transition-transform group-open/t:rotate-90">›</span>
          <b className="text-slate-900">{t.name}</b> <span className="text-slate-600">{t.text}</span>
        </summary>
        <div className="mt-1 pl-3 text-slate-700">
          {([['Qualifier', t.qualifiers], ['Special notation', t.specials]] as const).map(([label, all]) => {
            const list = onTitle ? all : all.filter(([n, d]) => match(`${n} ${d}`));
            return list.length > 0 && (
              <div key={label}>
                <p className="mt-1 text-[11px] font-bold uppercase text-slate-500">{label}</p>
                <ul>{list.map(([n, d]) => <li key={n}><b className="font-mono text-[13px] text-slate-900">{n}</b> {d}</li>)}</ul>
              </div>
            );
          })}
          <p className="text-[11px] text-slate-400">hal. {t.page}</p>
        </div>
      </details>
    </li>
  );
}

function Dictionary() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<(typeof CATS)[number]['key'] | null>(null);
  const q = query.trim().toLowerCase();
  const hit = (...s: string[]) => s.join(' ').toLowerCase().includes(q);
  const open = q !== '' || cat !== null;
  const types = SHIP_TYPES.filter((t) => hit(t.name, t.text, ...t.qualifiers.flat(), ...t.specials.flat()));

  const sections = CATS.filter((c) => !cat || c.key === cat).map((c) => ({
    ...c,
    rows: c.key === 'tipe' ? [] : ENTRIES.filter((e) => e.cat === c.key && hit(e.code, e.text)),
    count: c.key === 'tipe' ? types.length : ENTRIES.filter((e) => e.cat === c.key && hit(e.code, e.text)).length,
  })).filter((c) => c.count > 0);

  return (
    <div>
      <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" aria-label="Cari notasi" placeholder="Cari kode atau arti, mis. DP, kontainer, ESP" className={inputCls} />
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {CATS.map((c) => (
          <Chip key={c.key} className="shrink-0 whitespace-nowrap" selected={cat === c.key} onClick={() => setCat(cat === c.key ? null : c.key)}>{c.label}</Chip>
        ))}
      </div>
      {!sections.length && <p className="mt-3 text-sm text-slate-500">Tidak ada yang cocok.</p>}
      {sections.map((c) => (
        // key ikut `open` supaya daftar terbuka sendiri saat mencari / memfilter
        <details key={`${c.key}-${open}`} open={open} className="group mt-2 rounded-xl border border-slate-200 bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-sm font-bold text-slate-900">
            {c.label}
            <span className="text-xs font-normal text-slate-400">{c.count} <span aria-hidden className="inline-block transition group-open:rotate-180">▼</span></span>
          </summary>
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {c.key === 'tipe'
              ? types.map((t) => <TypeRow key={`${t.name}-${q}`} t={t} q={q} />)
              : c.rows.map((e) => <Row key={e.code} code={e.code} text={e.text} page={e.page} />)}
          </ul>
        </details>
      ))}
    </div>
  );
}

export default function NotasiRumus() {
  const [view, setView] = useState<View>('baca');
  return (
    <div className="space-y-3">
      <Tabs level={2} items={[{ key: 'baca' as View, label: 'Baca notasi' }, { key: 'kamus' as View, label: 'Kamus' }]} value={view} onChange={setView} />
      <div hidden={view !== 'baca'}><Decoder /></div>
      <div hidden={view !== 'kamus'}><Dictionary /></div>
      <p className="text-xs text-slate-500">Ringkasan BKI Pt.0 Vol.B (Juli 2026), bukan pengganti Rules. Hasil baca otomatis perlu dicocokkan dengan sertifikat.</p>
    </div>
  );
}
