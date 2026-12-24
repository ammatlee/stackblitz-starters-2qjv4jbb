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
  if (recSt === 'WITHDRAWN')
    add('Recommendation', 'Rules Sec. 2.B.4.5', 'Masa suspend lebih dari 6 bulan dapat diberikan (lay-up, casualty, attendance for reinstatement).');
  if (!st || !co) return out;

  for (const r of rows) {
    const w = r.w;
    const main = r.key === 'REN' || r.key === 'INT' || isAnnual(r.key);
    if (main && w && r.status === 'WITHDRAWN' && +st > +w.end)
      add(r.label, 'Rules Sec. 2.B.4.5', 'Dimulai saat suspend: masa suspend lebih dari 6 bulan dapat diberikan, antara lain untuk attendance for reinstatement. Harus diberikan BKI.');
    if (r.key === 'PS') {
      if (r.status === 'SUSPENDED' || r.status === 'WITHDRAWN')
        add('Propeller shaft', 'Rules Sec. 2.B.2.2.2', 'Survey selain Annual/Intermediate/Renewal: kelas "may be suspended", bukan otomatis. ND tidak mengaturnya.');
      if (r.status === 'VALID' && A.shaftDueD && +co > +A.shaftDueD && !(A.extDueD && +co <= +A.extDueD))
        add('Propeller shaft', 'Rules Sec. 2.B.2.2.2', `Selesai setelah jatuh tempo (${fmt(A.shaftDueD)}): Rules meminta survey dilaksanakan by due date, web tetap VALID karena mulai tepat waktu.`);
    }
    if (r.key === 'REN' && w && exp) {
      const late = +co > +addM(exp, 6);
      if (+st >= +w.start && +st <= +w.end && late)
        add('Renewal', 'Rules Sec. 2.B.2.2.1 vs Nota Dinas 87/SVY/III/2020 poin 4–5c', 'Perbedaan acuan: menurut Rules, Renewal yang sudah under attendance dalam time window tidak otomatis suspend selama proses penyelesaian dan kapal tidak boleh kembali trading. Namun hasil operasional RDK-Class mengikuti Nota Dinas: bila completion melewati expiry + 6 bulan, status menjadi WITHDRAWN dan lingkupnya Survey Penerimaan Kelas Kembali dengan periode baru dari completion date.');
      if (+st >= +w.start && +st <= +w.end && late)
        add('Renewal', 'ITS Part A 1.3.4', `Dimulai saat masih berlaku/extension: ITS tetap memakai periode lama (dihitung dari expiry ${fmt(exp)}), tanpa batas 6 bulan. ND poin 5c: periode baru dari completion (${fmt(co)}). Bila selesai melewati window Annual 1, ITS meminta konfirmasi Survey Division.`);
      if (+w.end > +exp && +st <= +w.end && late)
        add('Renewal', 'Rules Sec. 3.B.1.3.1.2', 'Dengan extension: periode kelas berikutnya dihitung dari expiry sebelum extension.');
      if (+st > +w.end && !late)
        add('Renewal', 'ITS Part A 1.3.5', `Dimulai setelah batas berlaku: ITS menghitung periode kelas baru dari completion (${fmt(co)}). ND poin 5a: tetap dihitung dari sertifikat lama.`);
      if (+w.end > +exp && late && +co <= +addM(w.end, 6))
        add('Renewal', 'Rules Sec. 2.B.4.5', `Ada extension: 6 bulan suspend dapat dibaca sejak akhir extension (sampai ${fmt(addM(w.end, 6))}). ND: withdrawn setelah expiry + 6 bulan.`);
    }
    if ((isAnnual(r.key) || r.key === 'INT') && w && +st >= +w.start && +st <= +w.end && +co > +addM(w.end, 6))
      add(r.label, 'Rules Sec. 2.B.2.2.1 vs Nota Dinas 87/SVY/III/2020 poin 3', `Perbedaan acuan: menurut Rules, survei yang sudah under attendance dalam time window tidak otomatis suspend dan kelas tetap VALID selama proses penyelesaian (kapal tidak boleh kembali trading sebelum selesai). Untuk hasil operasional RDK-Class, batas withdrawal tetap mengikuti Nota Dinas: completion setelah ${fmt(addM(w.end, 6))} ditampilkan WITHDRAWN meskipun survei dimulai dalam time window.`);
    if (r.key === 'INT' && w && +co < +w.start)
      add(r.label, 'ITS Part A 1.2.3', 'Intermediate lebih awal: anniversary baru dan endorsement "New anniversary date". ITS tidak menyebut selisih 3 bulan; web memakai aturan Annual (1.1.3).');
    if (r.key === 'D1' && r.status !== 'VALID' && r.status !== 'INPUT REQUIRED')
      add('Docking', 'Rules Sec. 2.B.2.2.2', 'Survey selain Annual/Intermediate/Renewal: kelas "may be suspended". Withdrawn baru setelah suspend 6 bulan (Sec. 2.B.4.5). ND tidak mengatur Docking.');
  }
  return out;
}
