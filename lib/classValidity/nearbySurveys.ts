/**
 * Pengingat "kerjakan sekalian": survei lain yang belum dipilih, tetapi pada tanggal inspeksi sudah lewat windownya
 * atau sudah berada di dalam windownya. Survei yang windownya belum terbuka TIDAK diingatkan.
 *
 * Murni pengingat (tanpa React/Supabase). Tidak mengubah perhitungan status maupun skenario reinstatement Case A–D;
 * hanya membaca jendela yang sudah dihitung `computeStatus` (`A.win`) sehingga angkanya sama dengan tab Status.
 *
 * Contoh: Annual 1 terlambat dan dikerjakan saat window Annual 2 sudah terbuka → Annual 2 diingatkan agar dikerjakan juga.
 */
import { SURVEYS, isAnnual } from './surveyRules';
import type { Sel, SurveyKey } from './surveyRules';
import { addM, daysBetween, fmt } from './dateUtils';

export type NearbyLevel = 'overdue' | 'inWindow';
export type Nearby = {
  key: SurveyKey;
  label: string;
  level: NearbyLevel;
  /** overdue: hari sejak window end; inWindow: sisa hari sampai window end. */
  days: number;
  start: Date | null;
  end: Date | null;
  text: string;
};
export type NearbyInput = {
  /** `A.win` dari computeStatus. */
  win: Partial<Record<SurveyKey, { start: Date; end: Date }>>;
  sel: Sel;
  /** Survei yang masih boleh dipilih (hasil `chipVisible` di page.tsx). */
  candidates: SurveyKey[];
  /** Tanggal acuan: Inspection Start bila diisi, kalau tidak hari ini. */
  ref: Date;
  /** Jatuh tempo efektif Propeller Shaft dari Survey Status (null bila tidak ada). */
  shaftDue?: Date | null;
  /** Survei yang sudah otomatis dinilai terlewat (`A.implied`): sudah ditangani skenario reinstatement, tidak diulang di sini. */
  skip?: SurveyKey[];
};

const short = (l: string) => l.replace('Annual Survey — ', 'Annual ').replace('Renewal Survey + Docking 2', 'Renewal + Docking 2');

export function nearbySurveys(i: NearbyInput): Nearby[] {
  const out: Nearby[] = [];
  for (const k of i.candidates) {
    if (i.sel[k] || i.skip?.includes(k)) continue;
    // Intermediate dan Class Renewal tidak boleh dikreditkan bersamaan.
    if ((k === 'INT' && i.sel.REN) || (k === 'REN' && i.sel.INT)) continue;
    // Annual scope sudah tercakup ketika Intermediate atau Class Renewal dipilih;
    // jangan tampilkan Annual terpisah sebagai rekomendasi tambahan.
    if (isAnnual(k) && (i.sel.INT || i.sel.REN)) continue;
    const label = short(SURVEYS.find((s) => s.key === k)!.label);

    if (k === 'PS') {
      // Poros tidak punya window start; survei penuh dalam 3 bulan sebelum jatuh tempo masih mengikuti jatuh tempo itu
      if (!i.shaftDue || +i.ref < +addM(i.shaftDue, -3)) continue;
      const d = daysBetween(i.ref, i.shaftDue);
      out.push({
        key: k, label, level: d < 0 ? 'overdue' : 'inWindow', days: Math.abs(d), start: addM(i.shaftDue, -3), end: i.shaftDue,
        text: d < 0 ? `Jatuh tempo poros ${fmt(i.shaftDue)} sudah lewat ${-d} hari.` : `Jatuh tempo poros ${fmt(i.shaftDue)}, ${d} hari lagi.`,
      });
      continue;
    }

    const w = i.win[k];
    if (!w || +i.ref < +w.start) continue; // window belum terbuka: tidak diingatkan
    if (+i.ref > +w.end) {
      const late = daysBetween(w.end, i.ref);
      out.push({ key: k, label, level: 'overdue', days: late, start: w.start, end: w.end, text: `Window berakhir ${fmt(w.end)}, sudah lewat ${late} hari.` });
    } else {
      const left = daysBetween(i.ref, w.end);
      out.push({ key: k, label, level: 'inWindow', days: left, start: w.start, end: w.end, text: `Window ${fmt(w.start)} – ${fmt(w.end)}, sisa ${left} hari.` });
    }
  }
  // yang sudah lewat window di atas (paling lama dulu), lalu yang dalam window (paling cepat berakhir dulu)
  return out.sort((a, b) => (a.level === b.level ? (a.level === 'overdue' ? b.days - a.days : a.days - b.days) : a.level === 'overdue' ? -1 : 1));
}

/** Ringkasan satu baris untuk dialog Finish. Kosong bila tidak ada pengingat. */
export function nearbySummary(list: Nearby[]): string {
  const part = (lv: NearbyLevel, t: string) => {
    const x = list.filter((n) => n.level === lv).map((n) => n.label);
    return x.length ? `${t}: ${x.join(', ')}` : '';
  };
  return [part('overdue', 'Sudah lewat window'), part('inWindow', 'Sedang dalam window')].filter(Boolean).join(' · ');
}
