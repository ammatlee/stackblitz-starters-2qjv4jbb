import { detectNotations, notationWarnings, NOTATIONS } from './classNotations';
import { checkNotation, decodeNotation } from './notationDecode';
import { machineryFromNotation } from './vesselTypes';

/** Yang bisa disimpulkan dari teks notasi kelas. null = teks belum cukup, biarkan pilihan yang ada. */
export function notationFlags(text: string) {
  const tokens = text.trim() ? decodeNotation(text) : [];
  const has = (cat: string) => tokens.some((t) => t.cat === cat);
  const keys = detectNotations(text);
  return {
    anchor: has('jangkar') ? true : has('kelas') ? false : null, // karakter kelas tertulis tanpa simbol jangkar
    machinery: machineryFromNotation(text),
    survey: NOTATIONS.filter((n) => keys.includes(n.key)),
    warnings: tokens.length ? [...checkNotation(tokens), ...notationWarnings(keys)] : [],
  };
}

/** Menyisipkan simbol di posisi kursor dengan spasi pemisah; mengembalikan teks baru dan posisi kursor sesudahnya. */
export function insertSymbol(text: string, sym: string, start: number, end = start) {
  const before = text.slice(0, start);
  const after = text.slice(end);
  const head = before + (before && !/\s$/.test(before) ? ' ' : '') + sym + (/^\s/.test(after) ? '' : ' ');
  return { text: head + after, cursor: head.length };
}
