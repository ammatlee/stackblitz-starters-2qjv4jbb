// Membaca teks notasi dari sertifikat kelas menjadi daftar token beserta artinya (Vol.B Juli 2026).
import { ENTRIES, SHIP_TYPES, REMOVED, type Cat, type ShipType } from './notationData';

export type Token = {
  raw: string;
  cat: Cat | 'tipe' | 'special' | 'qualifier' | 'lama' | 'asing';
  label: string;
  text: string;
  page?: string;
  sub?: Token[]; // qualifier
};

const norm = (s: string) => s.replace(/[\s-]+/g, ' ').trim().toLowerCase();
const COMPILED = ENTRIES.filter((e) => e.re).map((e) => ({ e, re: new RegExp(`^(?:${e.re})$`, 'i') }));
const CHAR_CATS: Cat[] = ['konstruksi', 'kelas', 'jangkar', 'daerah'];
const TYPES_BY_LENGTH = [...SHIP_TYPES].sort((a, b) => b.name.length - a.name.length);

/** Pecah pada koma / titik koma di luar kurung. */
export function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    // koma desimal (D(0,6), 0,5) tidak memisah karena selalu di dalam kurung
    if ((c === ',' || c === ';') && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

/** Pecah pada spasi di luar kurung. */
function words(s: string): string[] {
  return s.match(/(?:[^\s()[\]]+|\([^)]*\)?|\[[^\]]*\]?)+/g) ?? [];
}

const fromEntry = (raw: string, pool: Cat[] | null): Token | null => {
  const hit = COMPILED.find(({ e, re }) => (pool ? pool.includes(e.cat) : !CHAR_CATS.includes(e.cat)) && re.test(raw));
  return hit ? { raw, cat: hit.e.cat, label: hit.e.code, text: hit.e.text, page: hit.e.page } : null;
};

const unknown = (raw: string): Token => ({ raw, cat: 'asing', label: raw, text: 'Tidak dikenali. Periksa ejaannya atau cari di Vol.B.' });

function qualifierToken(q: string, t: ShipType | null): Token {
  const key = (s: string) => norm(s.replace(/,/g, '').replace(/°\s?c/gi, '').replace(/…\s?[mt]?/g, '')).replace(/ /g, '');
  const k = key(q);
  const found = t?.qualifiers.find(([n]) => key(n) === k) ?? t?.qualifiers.find(([n]) => n.includes('…') && k.startsWith(key(n)));
  return found
    ? { raw: q, cat: 'qualifier', label: found[0], text: found[1], page: t!.page }
    : { raw: q, cat: 'asing', label: q, text: `Bukan qualifier ${t?.name ?? ''} yang tercantum di Vol.B.` };
}

function specialToken(raw: string, types: ShipType[]): Token | null {
  for (const t of types) {
    const hit = t.specials.find(([n]) => norm(n) === norm(raw) || (n === 'GRAB(X)' && /^GRAB ?[([]\d+[)\]]$/i.test(raw)));
    if (hit) return { raw, cat: 'special', label: hit[0], text: hit[1] || `Special notation ${t.name}.`, page: t.page };
  }
  return null;
}

/** Nama tipe kapal di awal segmen; kembalikan sisa teksnya. */
function matchType(seg: string): { token: Token; type: ShipType; rest: string } | null {
  for (const t of TYPES_BY_LENGTH) {
    const name = t.name.replace(/"X"/, '(?:Woodchips|Cement|Fly ?ash|Sugar)').replace(/[- ]/g, '[- ]?');
    const m = seg.match(new RegExp(`^(${name})(?![\\w-])\\s*(?:\\(([^)]*)\\))?\\s*`, 'i'));
    if (!m) continue;
    const sub = m[2] ? splitTop(m[2].replace(/coverless,\s*max/i, 'coverless max')).map((q) => qualifierToken(q, t)) : undefined;
    return { type: t, rest: seg.slice(m[0].length), token: { raw: m[0].trim(), cat: 'tipe', label: t.name, text: t.text, page: t.page, sub } };
  }
  return null;
}

/** Segmen bebas: cocokkan utuh, lalu per gabungan kata terpanjang. */
function matchWords(seg: string, types: ShipType[]): Token[] {
  const w = words(seg);
  const out: Token[] = [];
  let i = 0;
  while (i < w.length) {
    let j = w.length;
    let tok: Token | null = null;
    for (; j > i; j--) {
      const part = w.slice(i, j).join(' ');
      if (REMOVED.includes(part.toUpperCase().replace(/\(.*$/, ''))) {
        tok = { raw: part, cat: 'lama', label: part, text: 'Sudah dihapus di edisi Juli 2026. Diganti paling lambat saat pembaruan kelas (*Class Renewal*), Sec.1 A.4.2.', page: 'v' };
      } else tok = specialToken(part, types) ?? fromEntry(part, null);
      if (!tok && /^ESP$/i.test(part)) tok = { raw: part, cat: 'qualifier', label: 'ESP', text: 'Program survei diperketat (*Enhanced Survey Programme*); ditulis sebagai *qualifier* tipe kapal.', page: '2-7' };
      if (tok) break;
    }
    if (tok) {
      out.push(tok);
      i = j;
    } else {
      out.push(unknown(w[i]));
      i++;
    }
  }
  return out;
}

export function decodeNotation(input: string): Token[] {
  const out: Token[] = [];
  const types: ShipType[] = [];
  for (const line of input.replace(/\bA\s+(100|90)(?!\d)/gi, 'A$1').replace(/\b(A(?:100|90))(?=[A-Z①Ⓘ(])/g, '$1 ').split(/\n+/)) {
    let rest = line.trim();
    // karakter kelas: di awal baris, dipisah spasi
    rest = rest.replace(/\[\s*(✠_|✠|⊗|\+)\s*\]/g, '□ $1');
    for (;;) {
      if (matchType(rest)) break;
      const sym = rest.match(/^(✠_|\+_|✠|\+|⊗|⊠|□|①|Ⓘ)\s*/);
      const w = sym ? sym[1] : words(rest)[0];
      if (!w) break;
      const tok = fromEntry(w.replace(/[,;]$/, ''), CHAR_CATS);
      if (!tok) break;
      out.push(tok);
      rest = rest.slice(rest.indexOf(w) + w.length).replace(/^[\s,;]+/, '');
    }
    for (let seg of splitTop(rest)) {
      let m: ReturnType<typeof matchType>;
      while ((m = matchType(seg))) {
        out.push(m.token);
        types.push(m.type);
        seg = m.rest;
      }
      if (!seg) continue;
      const found = matchWords(seg, types);
      // Chemical Tanker boleh menyebut nama muatan bebas (Vol.B Sec.2 G.1.3.3)
      if (types.some((t) => t.name === 'Chemical Tanker') && found.every((t) => t.cat === 'asing')) {
        out.push({ raw: seg, cat: 'special', label: seg, text: 'Muatan spesifik (daftar Pt.1 Vol.X Sec.17).', page: '2-31' });
      } else out.push(...found);
    }
  }
  return out;
}

/** Pemeriksaan kelengkapan menurut Vol.B (IW–A100 berasal dari Pt.1 Vol.I, ada di classNotations). */
export function checkNotation(tokens: Token[]): string[] {
  const all = tokens.flatMap((t) => [t, ...(t.sub ?? [])]);
  const has = (re: RegExp) => all.some((t) => t.cat !== 'asing' && re.test(t.label));
  const type = (...n: string[]) => tokens.some((t) => t.cat === 'tipe' && n.includes(t.label));
  const special = (...n: string[]) => tokens.some((t) => t.cat === 'special' && n.includes(t.label));
  const w: string[] = [];
  if (type('Oil Tanker', 'Product Tanker', 'Chemical Tanker') && !has(/^ESP$/)) w.push('Tanker minyak atau kimia belum mencantumkan ESP. ESP wajib untuk 500 GT ke atas (hal. 2-25).');
  if (type('Oil Tanker') && !special('Crude', 'Storage Service')) w.push('Oil Tanker harus diikuti "Crude" atau "Storage Service" (hal. 2-25).');
  if (type('NLS Tanker') && !special('Z(18)')) w.push('NLS Tanker harus diikuti Z(18) (hal. 2-32).');
  if (type('FOI', 'FPSO', 'FPO', 'FSO', 'FOLGT', 'Floating Aquaculture Installation') && !has(/^POSMOSYS/)) w.push('Instalasi ini wajib memiliki notasi POSMOSYS, kecuali dibebaskan BKI.');
  if (type('Self-Elevating Unit', 'Column Stabilized Unit') && !tokens.some((t) => t.cat === 'special')) w.push('Unit ini wajib memiliki *special notation*.');
  if (special('Crane', 'Offshore Crane') && !has(/^LA/)) w.push('Special notation Crane / Offshore Crane harus disertai notasi LA (hal. 3-10).');
  if (special('Oil Storage Service') && !has(/^in \(/)) w.push('Barge "Oil Storage Service" harus disertai "in (lokasi)".');
  if (special('BC-A', 'BC-B') && !special('GRAB(X)') && !tokens.some((t) => /^GRAB/i.test(t.raw))) w.push('BC-A / BC-B mewajibkan GRAB(X) (hal. 2-8).');
  return w;
}
