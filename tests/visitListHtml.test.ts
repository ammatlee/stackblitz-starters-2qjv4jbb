import { describe, expect, it } from 'vitest';
import { buildVisitListHtml } from '../lib/visitListHtml';

const base = {
  vessel: 'KM. <Contoh>',
  owner: 'PT. Contoh',
  surveyor: 'Budi',
  reportNo: 'X/1',
  jenis: 'SURVEY TAHUNAN',
  flags: ['kerja'],
  visits: [{ ds: '2026-12-02', ts: '08:00', de: '2026-12-02', te: '16:00', place: 'Surabaya', act: 'Cek plat\nCek propeller' }],
};

describe('buildVisitListHtml', () => {
  it('memuat kode formulir, judul, landscape, dan tanda centang pada kotak yang dipilih saja', () => {
    const h = buildVisitListHtml(base);
    expect(h).toContain('FQ.088-2014/Rev.0');
    expect(h).toContain('DAFTAR KUNJUNGAN SURVEY');
    expect(h).toContain('size:A4 landscape');
    expect(h.match(/class="bx">✓/g)?.length).toBe(1);
    expect(h.match(/class="bx"><\/span>/g)?.length).toBe(2);
    expect(h).not.toContain('Luar Dok');
  });

  it('teks di-escape dan logo hanya muncul bila diberikan', () => {
    expect(buildVisitListHtml(base)).toContain('KM. &lt;CONTOH&gt;');
    expect(buildVisitListHtml(base)).not.toContain('class="lg"');
    expect(buildVisitListHtml({ ...base, logoUrl: 'https://x.test/logo-bki.png' })).toContain('<img class="lg" src="https://x.test/logo-bki.png"');
  });

  it('tabel memenuhi halaman: tanpa garis pemisah antar kunjungan, tiap halaman punya baris pengisi dan kode formulir', () => {
    const mk = (n: number) => ({ ...base, visits: Array.from({ length: n }, (_, i) => ({ ds: '2026-12-02', ts: '09:00', de: '2026-12-02', te: '12:00', place: 'Surabaya', act: 'Function test ' + (i + 1) })) });
    const one = buildVisitListHtml(mk(2));
    expect(one).toContain('table.t tbody td{border-top:0;border-bottom:0}');
    expect(one.match(/<tr class="fill"/g)?.length).toBe(1);
    expect(one.match(/class="ft"/g)?.length).toBe(1);
    expect(one).not.toContain('pg brk');

    const many = buildVisitListHtml(mk(14));
    const n = many.match(/<tr class="fill"/g)?.length ?? 0;
    expect(n).toBeGreaterThan(1);
    expect(many.match(/class="pg brk"/g)?.length).toBe(n - 1);
    expect(many.match(/class="ft"/g)?.length).toBe(n);
    expect(many.match(/<td class="c">\d+\.<\/td>/g)?.length).toBe(14);
  });
});
