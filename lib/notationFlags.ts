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
