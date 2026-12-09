import React from 'react';

/* ---------- penampil isi: judul (# / ##), poin (- * • ◦ ▪ –), nomor (1. / 1)), tabel (| a | b | atau tab), **tebal**, paragraf ---------- */
function Inline({ t }: { t: string }) {
  return (
    <>
      {t.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
        p.length > 4 && p.startsWith('**') && p.endsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <React.Fragment key={i}>{p}</React.Fragment>
      )}
    </>
  );
}
const BULLET = /^(\s*)([-*•·▪◦‣●○–—])\s+(.*)$/;
const NUMBERED = /^(\s*)(\d+)[.)]\s+(.*)$/;
const isPipe = (ln: string) => /^\s*\|.*\|\s*$/.test(ln);
const isTab = (ln: string) => ln.includes('\t') && ln.trim() !== '';
type ListState = { ordered: boolean; items: { t: string; lvl: number }[] };

function Table({ rows }: { rows: string[][] }) {
  const w = Math.max(...rows.map((r) => r.length));
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse text-xs">
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className={ri === 0 ? 'bg-slate-100 font-semibold' : ''}>
              {Array.from({ length: w }, (_, ci) => (
                <td key={ci} className="border border-slate-300 px-2 py-1 align-top"><Inline t={r[ci] ?? ''} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Body({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let para: string[] = [];
  let list: ListState | null = null;
  const lvlOf = (indent: string) => Math.min(2, Math.floor(indent.replace(/\t/g, '  ').length / 2));

  const flushPara = (k: number) => {
    if (para.length) {
      out.push(<p key={'p' + k} className="whitespace-pre-line"><Inline t={para.join('\n')} /></p>);
      para = [];
    }
  };
  const flushList = (k: number) => {
    if (!list) return;
    const L: ListState = list;
    const items = L.items.map((it, i) => (
      <li key={i} style={{ marginLeft: it.lvl * 16 }} className="pl-1"><Inline t={it.t} /></li>
    ));
    out.push(
      L.ordered ? (
        <ol key={'l' + k} className="ml-5 list-decimal space-y-1">{items}</ol>
      ) : (
        <ul key={'l' + k} className="ml-5 list-disc space-y-1">{items}</ul>
      )
    );
    list = null;
  };

  const lines = text.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];

    // tabel: baris "| a | b |" atau baris bertab (hasil salin dari Word/Excel)
    if (isPipe(ln) || isTab(ln)) {
      const pipe = isPipe(ln);
      const block: string[] = [];
      while (i < lines.length && (pipe ? isPipe(lines[i]) : isTab(lines[i]))) {
        block.push(lines[i]);
        i++;
      }
      i--;
      flushPara(i);
      flushList(i);
      const rows = block
        .map((l) => (pipe ? l.trim().replace(/^\||\|$/g, '').split('|') : l.split('\t')).map((c) => c.trim()))
        .filter((r) => !r.every((c) => c === '' || /^:?-{2,}:?$/.test(c)));
      if (rows.length) out.push(<Table key={'t' + i} rows={rows} />);
      continue;
    }

    const b = ln.match(BULLET);
    const n = ln.match(NUMBERED);
    if (b || n) {
      flushPara(i);
      const ordered = !!n && !b;
      const t = (b ? b[3] : n![3]).trim();
      const lvl = lvlOf(b ? b[1] : n![1]);
      if (list && list.ordered !== ordered) flushList(i);
      if (!list) list = { ordered, items: [] };
      list.items.push({ t, lvl });
      continue;
    }
    if (ln.trim() === '') {
      flushPara(i);
      flushList(i);
      continue;
    }
    flushList(i);
    if (ln.startsWith('## ')) {
      flushPara(i);
      out.push(<h4 key={i} className="pt-1 text-sm font-bold">{ln.slice(3)}</h4>);
    } else if (ln.startsWith('# ')) {
      flushPara(i);
      out.push(<h3 key={i} className="pt-1 text-base font-bold">{ln.slice(2)}</h3>);
    } else {
      para.push(ln);
    }
  }
  flushPara(lines.length);
  flushList(lines.length);
  return <div className="space-y-3 text-sm leading-relaxed text-slate-800">{out}</div>;
}
