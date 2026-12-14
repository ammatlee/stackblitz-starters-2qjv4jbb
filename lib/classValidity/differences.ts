/** Perbedaan acuan untuk kasus yang diinput. Status di web tetap mengacu Nota Dinas (ND) 87/SVY/III/2020;
 *  fungsi ini hanya memberi informasi tambahan dan TIDAK mengubah hasil perhitungan. */
import type { StatusCalc } from './statusCalc';
import { addM, fmt } from './dateUtils';
import { isAnnual } from './surveyRules';

export type Difference = { scope: string; source: string; text: string };

export function findDifferences(A: StatusCalc): Difference[] {
  const { st, co, exp, win, rows, recSt } = A;
  const out: Difference[] = [];
  const add = (scope: string, source: string, text: string) => out.push({ scope, source, text });

  if (recSt === 'SUSPENDED')
    add('Recommendation', 'Rules Sec. 2.B.2.2.2', 'Kelas "may be suspended" sesuai prosedur suspension, bukan otomatis.');
  if (!st || !co) return out;

  for (const r of rows) {
    const w = r.w;
    if (r.key === 'REN' && w && exp) {
      const late = +co > +addM(exp, 6);
      if (+st <= +w.end && late)
        add('Renewal', 'Rules Sec. 2.B.2.2.1', 'Under attendance tidak auto-suspend (kapal belum boleh trading). ND poin 5c: withdrawn.');
      if (+st <= +w.end && late)
        add('Renewal', 'ITS Part A 1.3.4', `Dimulai saat masih berlaku/extension: ITS tetap memakai periode lama (dihitung dari expiry ${fmt(exp)}), tanpa batas 6 bulan. ND poin 5c: periode baru dari completion (${fmt(co)}).`);
      if (+st > +w.end && !late)
        add('Renewal', 'ITS Part A 1.3.5', `Dimulai setelah batas berlaku: ITS menghitung periode kelas baru dari completion (${fmt(co)}). ND poin 5a: tetap dihitung dari sertifikat lama.`);
      if (+w.end > +exp && late && +co <= +addM(w.end, 6))
        add('Renewal', 'Rules Sec. 2.B.4.5', `Ada extension: 6 bulan suspend dapat dibaca sejak akhir extension (sampai ${fmt(addM(w.end, 6))}). ND: withdrawn setelah expiry + 6 bulan.`);
    }
    if ((isAnnual(r.key) || r.key === 'INT') && w && +st <= +w.end && +co > +addM(w.end, 6))
      add(r.label, 'Rules Sec. 2.B.2.2.1', 'Under attendance tidak auto-suspend, hitungan 6 bulan menuju withdrawn belum berjalan. Web: withdrawn (ND hanya mengatur Renewal).');
    if (r.key === 'INT' && w && +co < +w.start)
      add(r.label, 'ITS Part A 1.2.3 (perlu dicek)', 'Intermediate lebih awal: ITS mencontohkan anniversary baru, web belum menggeser anniversary dari Intermediate.');
    if (r.key === 'D1' && r.status !== 'VALID' && r.status !== 'INPUT REQUIRED')
      add('Docking', 'Rules Sec. 2.B.2.2.2', 'Survey selain Annual/Intermediate/Renewal: kelas "may be suspended". Status withdrawn untuk Docking adalah kebijakan di web ini, ND tidak mengaturnya.');
  }
  return out;
}
