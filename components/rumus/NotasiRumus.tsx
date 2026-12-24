'use client';

import React, { useState } from 'react';
import { NOTATIONS, detectNotations, notationWarnings } from '../../lib/classNotations';
import { CATS, CHARACTER, ENTRIES, SHIP_TYPES, type ShipType } from '../../lib/notationData';
import { decodeNotation, checkNotation, type Token } from '../../lib/notationDecode';
import { Chip, Notice } from '../Controls';
import { Tabs, Fold } from './parts';
import Sym from './NotasiSymbol';

type View = 'baca' | 'kamus';
const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/25';

const EXAMPLES: [string, string][] = [
  ['Tanker', '✠ A100 (I) P Product Tanker (FP ≤60°C, ESP, Double hull)\nIW, SPM(1), HBT\n✠ SM GF(DF), RP(1x%), INERT, OT, CM-PS'],
  ['Cargo', '✠ A100 (I) P(ID) General Dry Cargo Ship (Hatch coverless, max Hs 7 m), ECC'],
  ['Barge', '✠ A100 (I) P Barge, Crane, Deck Cargo, LA-C1(SWL 40 t)'],
];

type Picked = Partial<Record<string, string>>;

const groupOf = (v: string) => CHARACTER.find((g) => g.options.some((o) => o.v === v))?.key;

/** Pisahkan karakter kelas yang ikut tertempel dari sisa teks notasi. */
function splitCharacter(text: string): { chars: Picked; rest: string } {
  const chars: Picked = {};
  const rest: string[] = [];
  for (const t of decodeNotation(text)) {
    const key = ['konstruksi', 'kelas', 'jangkar', 'daerah'].includes(t.cat) ? groupOf(t.label) : undefined;
    if (key) chars[t.label === '□' ? 'kotak' : key] = t.label;
    else rest.push(t.sub ? `${t.label} (${t.sub.map((q) => q.raw).join(', ')})` : t.raw);
  }
  return { chars, rest: rest.join(', ') };
}

/** Tombol pilih karakter kelas: simbol yang tidak bisa disalin cukup diketuk. */
function CharPicker({ value, onPick }: { value: Picked; onPick: (key: string, v: string | undefined) => void }) {
  const [all, setAll] = useState<Record<string, boolean>>({});
  const btn = (on: boolean) => `inline-flex min-w-[2.75rem] items-center justify-center rounded-lg border px-2.5 py-1.5 font-serif text-sm font-bold ${on ? 'border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-600' : 'border-slate-300 bg-white text-slate-800 hover:border-teal-500'}`;
  return (
    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
      {CHARACTER.map((g) => {
        const options = g.options.filter((o) => o.v !== '□' && (all[g.key] || !o.more || value[g.key] === o.v));
        const hidden = g.options.some((o) => o.more);
        return (
          <div key={g.key} role="group" aria-label={g.label} className="px-3 py-2">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{g.label}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {g.none && (
                <button type="button" aria-pressed={!value[g.key]} className={`${btn(!value[g.key])} !font-sans !text-xs`} onClick={() => onPick(g.key, undefined)}>{g.none.label}</button>
              )}
              {options.map((o) => (
                <button key={o.v} type="button" title={plain(o.text)} aria-pressed={value[g.key] === o.v} className={btn(value[g.key] === o.v)} onClick={() => onPick(g.key, value[g.key] === o.v ? undefined : o.v)}><Sym v={o.v} /></button>
              ))}
              {g.key === 'konstruksi' && (
                <button type="button" aria-pressed={!!value.kotak} className={`${btn(!!value.kotak)} gap-1 !font-sans !text-xs`} onClick={() => onPick('kotak', value.kotak ? undefined : '□')}><Sym v="□" /> Kotak</button>
              )}
              {hidden && (
                <button type="button" className="px-1 text-xs font-semibold text-teal-700 underline" onClick={() => setAll({ ...all, [g.key]: !all[g.key] })}>{all[g.key] ? 'Ringkas' : 'Lainnya'}</button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Buang penanda *istilah* (untuk pencarian dan tooltip). */
const plain = (s: string) => s.replace(/\*/g, '');

/** Teks dengan istilah Inggris (ditulis *seperti ini* di data) dicetak miring. */
const Txt = ({ t }: { t: string }) => <>{t.split('*').map((part, i) => (i % 2 ? <i key={i}>{part}</i> : part))}</>;

/** Satu baris hasil: kode di kiri, arti di kanan. */
function Row({ code, text, page, bad, children }: { code: React.ReactNode; text: string; page?: string; bad?: boolean; children?: React.ReactNode }) {
  return (
    <li className={`grid grid-cols-[5rem_1fr] gap-x-3 px-3 py-2 sm:grid-cols-[11rem_1fr] ${bad ? 'bg-amber-50' : ''}`}>
      <span className="break-words font-mono text-[13px] font-bold text-slate-900">{code}</span>
      <div className="text-sm leading-snug text-slate-700">
        <Txt t={text} />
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
  const [input, setInput] = useState('');
  const [picked, setPicked] = useState<Picked>({});
  const typed = splitCharacter(input);
  const chars: Picked = { ...picked, ...typed.chars };

  // Gabungan pilihan tombol + teks, dalam urutan sertifikat: konstruksi, kelas, jangkar, daerah … mesin di baris kedua.
  const hull = [chars.kotak, chars.konstruksi, chars.lambung, chars.jangkar, chars.daerah].filter(Boolean).join(' ');
  const text = [hull, typed.rest, chars.mesin].filter(Boolean).join('\n');
  const tokens = decodeNotation(text);
  const survey = NOTATIONS.filter((n) => detectNotations(text).includes(n.key));
  const warnings = [...checkNotation(tokens), ...notationWarnings(survey.map((n) => n.key))];
  const unrestricted = text !== '' && !chars.daerah ? CHARACTER.find((g) => g.key === 'daerah')!.none! : null;

  const pick = (key: string, v: string | undefined) => {
    // karakter dari teks dipindah ke tombol supaya pilihan bisa diubah
    setPicked({ ...chars, [key]: v });
    if (Object.keys(typed.chars).length) setInput(typed.rest);
  };
  const example = (v: string) => { setPicked({}); setInput(v); };

  return (
    <div>
      <p className="mb-1 text-xs font-bold text-slate-700">1. Teks notasi (tempel dari sertifikat / situs BKI)</p>
      <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={2} aria-label="Notasi dari sertifikat kelas" className={`${inputCls} font-mono`} placeholder="mis. Pontoon , DL = 6 t/m2" />
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">Contoh:</span>
        {EXAMPLES.map(([label, v]) => (
          <button key={label} type="button" className="text-xs font-semibold text-teal-700 underline" onClick={() => example(v)}>{label}</button>
        ))}
        {text && <button type="button" className="ml-auto text-xs font-semibold text-slate-500 underline" onClick={() => example('')}>Hapus semua</button>}
      </div>

      <p className="mb-1 mt-3 text-xs font-bold text-slate-700">2. Karakter kelas (ketuk sesuai sertifikat)</p>
      <CharPicker value={chars} onPick={pick} />

      {text && (
        <div className="mt-3 rounded-xl border border-slate-300 bg-white px-3 py-3 text-center">
          <p className="flex flex-wrap items-center justify-center gap-x-2 font-serif text-xl font-bold text-slate-900">
            {chars.konstruksi && <span className={chars.kotak ? 'border-2 border-current px-0.5' : ''}><Sym v={chars.konstruksi} /></span>}
            {[chars.lambung, chars.jangkar, chars.daerah, chars.mesin].map((v) => v && <Sym key={v} v={v} />)}
          </p>
          {typed.rest && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{typed.rest}</p>}
        </div>
      )}

      {warnings.length > 0 && (
        <Notice tone="warn" size="xs" className="mt-3">
          <ul className="space-y-1">{warnings.map((w) => <li key={w}><Txt t={w} /></li>)}</ul>
        </Notice>
      )}

      {GROUPS.map((g) => {
        const rows = tokens.filter((t) => g.cats.includes(t.cat));
        const none = g.title === 'Karakter kelas' ? unrestricted : null;
        if (!rows.length && !none) return null;
        return (
          <section key={g.title}>
            <H>{g.title}</H>
            <List>
              {rows.map((t, i) => (
                <Row key={`${t.raw}-${i}`} code={t.cat === 'konstruksi' || t.cat === 'jangkar' || t.label.endsWith('_') ? <Sym v={t.label} /> : t.cat === 'tipe' || t.cat === 'special' ? t.label : t.raw} text={t.text} page={t.page} bad={t.cat === 'asing' || t.cat === 'lama'}>
                  {t.sub?.map((q) => (
                    <p key={q.raw} className={`mt-1 border-l-2 pl-2 text-xs ${q.cat === 'asing' ? 'border-amber-400 text-amber-900' : 'border-teal-300'}`}>
                      <b>{q.raw}</b>: <Txt t={q.text} />
                    </p>
                  ))}
                </Row>
              ))}
              {none && <Row code="Tanpa simbol daerah" text={none.text} page={none.page} />}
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
  const match = (s: string) => plain(s).toLowerCase().includes(q);
  const onTitle = q === '' || match(`${t.name} ${t.text}`);
  return (
    <li className="px-3 py-2 text-sm">
      <details open={!onTitle} className="group/t">
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="mr-1.5 inline-block text-slate-400 transition-transform group-open/t:rotate-90">›</span>
          <b className="text-slate-900">{t.name}</b> <span className="text-slate-600"><Txt t={t.text} /></span>
        </summary>
        <div className="mt-2 overflow-hidden rounded-lg border border-slate-200">
          {([['Qualifier', 'ditulis dalam kurung', t.qualifiers], ['Special notation', 'setelah nama kapal', t.specials]] as const).map(([label, hint, all]) => {
            const list = onTitle ? all : all.filter(([n, d]) => match(`${n} ${d}`));
            return list.length > 0 && (
              <table key={label} className="w-full table-fixed border-collapse text-left text-[13px] leading-snug">
                <caption className="border-b border-slate-200 bg-slate-100 px-2.5 py-1.5 text-left text-[11px] font-bold uppercase tracking-wide text-slate-600">
                  {label} <span className="font-normal normal-case text-slate-500">({hint})</span>
                </caption>
                <tbody>
                  {list.map(([n, d]) => (
                    <tr key={n} className="border-b border-slate-100 align-top last:border-0 even:bg-slate-50">
                      <th scope="row" className="w-[38%] break-words px-2.5 py-1.5 font-semibold text-slate-900 sm:w-56">{n}</th>
                      <td className="px-2.5 py-1.5 text-slate-700"><Txt t={d} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            );
          })}
          {!t.qualifiers.length && !t.specials.length && <p className="px-2.5 py-1.5 text-[13px] text-slate-500">Tanpa qualifier dan special notation.</p>}
          <p className="border-t border-slate-200 px-2.5 py-1 text-right text-[11px] text-slate-400">Vol.B hal. {t.page}</p>
        </div>
      </details>
    </li>
  );
}

function Dictionary() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<(typeof CATS)[number]['key'] | null>(null);
  const q = query.trim().toLowerCase();
  const hit = (...s: string[]) => plain(s.join(' ')).toLowerCase().includes(q);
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
              : c.rows.map((e) => <Row key={e.code} code={<Sym v={e.code} />} text={e.text} page={e.page} />)}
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
