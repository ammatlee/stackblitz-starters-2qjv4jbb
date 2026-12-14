/** Periode kelas tidak dipertahankan (Rules Sec. 2.B.2.6 & 4.5) dan contoh endorsement (BKI Circular 12-SV-034, Issue 2, 23.05.2012). */
import type { StatusCalc } from './statusCalc';
import { addM, fmt } from './dateUtils';
import { isAnnual } from './surveyRules';

export type OutOfClass = { scope: string; text: string };
export type Endorsement = { title: string; text: string };

export function outOfClass(A: StatusCalc): OutOfClass[] {
  const out: OutOfClass[] = [];
  for (const r of A.rows) {
    const main = r.key === 'REN' || r.key === 'INT' || isAnnual(r.key);
    if (!main || !r.w || (r.status !== 'SUSPENDED' && r.status !== 'WITHDRAWN')) continue;
    const limit = fmt(addM(r.w.end, 6));
    const text =
      r.status === 'WITHDRAWN'
        ? `Kelas tidak dipertahankan (suspended) setelah ${fmt(r.w.end)}, dicabut (withdrawn) setelah ${limit}, sampai diterima kembali.`
        : A.co
        ? `Kelas tidak dipertahankan (suspended) setelah ${fmt(r.w.end)} sampai reinstatement (completion ${fmt(A.co)}). Batas withdrawn: ${limit}.`
        : `Kelas tidak dipertahankan (suspended) setelah ${fmt(r.w.end)} sampai reinstatement. Batas withdrawn: ${limit}.`;
    out.push({ scope: r.label, text });
  }
  return out;
}

const KEEP = 'Kelas dipertahankan.';
const v = (l: string, m: string, after = KEEP) => `(L) ${l}\n${after}\n\n(M) ${m}\n${after}`;

/** Visa hanya untuk status VALID: Circular tidak memuat kalimat reinstatement / penerimaan kelas kembali. */
export function endorsements(A: StatusCalc): Endorsement[] {
  if (A.overall !== 'VALID') return [];
  const out: Endorsement[] = [];
  const add = (title: string, text: string) => out.push({ title, text });
  const sel = (f: (k: string) => boolean) => A.rows.some((r) => f(r.key));
  const annual = sel((k) => isAnnual(k as never));
  const int = sel((k) => k === 'INT');
  const dock = sel((k) => k === 'D1');
  const shaft = sel((k) => k === 'PS');
  const ren = sel((k) => k === 'REN');

  if (ren) {
    add('1.8 Pembaruan kelas di atas dok (kolom visa laporan survey)',
      v('Survey pembaruan kelas lambung dan survey pengedokan.', 'Survey pembaruan kelas instalasi mesin, di atas dok.', 'Kelas dapat diperbarui.'));
  } else if (int && shaft) {
    add('1.4 Antara, pengedokan & poros baling-baling',
      v('Survey antara lambung dan survey pengedokan.', 'Survey antara instalasi mesin dan survey poros baling-baling di atas dok.\nPoros baling-baling dicabut dan diperiksa.'));
  } else if (int) {
    add('1.2 Tahunan, antara & pengedokan',
      v('Survey tahunan, survey antara lambung dan survey pengedokan.', 'Survey tahunan, survey antara instalasi mesin di atas dok.'));
  } else if (annual) {
    add('1.1 Survey tahunan', v('Survey tahunan lambung, terapung.', 'Survey tahunan instalasi mesin, terapung.'));
    add('1.1 Survey tahunan dengan rekomendasi',
      v('Survey tahunan lambung, terapung.', 'Survey tahunan instalasi mesin, terapung.',
        'Kelas dipertahankan dengan catatan: (isi rekomendasi) agar dilaksanakan/diganti baru paling lambat (tanggal-bulan-tahun).'));
  } else if (dock) {
    add('1.3 Survey pengedokan', v('Survey pengedokan.', 'Survey instalasi mesin di atas dok.'));
  }
  const end = A.win.REN?.end;
  if (end && A.exp && +end > +A.exp) {
    add('1.6 Perpanjangan kelas',
      v('Survey perpanjangan kelas lambung, terapung.', 'Survey perpanjangan kelas instalasi mesin, terapung.',
        `Kelas dan masa berlaku sertifikat dipertahankan dan diperpanjang sampai ${fmt(end)}.`));
  }
  if (out.length) add('3. Rekomendasi visa sebelumnya masih berlaku', `Survey ………, terapung/di atas dok.\n${KEEP}\nVisa No. …. masih berlaku.`);
  return out;
}
