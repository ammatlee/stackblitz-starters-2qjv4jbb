import { describe, expect, it } from 'vitest';
import { MATERIAL_ITEMS } from '../lib/materialRules';
import { PROCEDURES, SEC4_AMENDMENT_EFFECTIVE, airVesselClass, compressorCrankTest, editionState, hydraulicCylinderWitness, pipeTestPressure, procedureById, proceduresForItem, refTiming, valveTestPressure, vesselTestPressure } from '../lib/materialProcedures';

describe('PROCEDURES (ITS Part C, kelompok H)', () => {
  it('C-H01E sampai C-H12E lalu seri M yang sudah dimasukkan, id unik', () => {
    const ids = PROCEDURES.map((p) => p.id);
    expect(ids).toEqual([...Array.from({ length: 12 }, (_, i) => `C-H${String(i + 1).padStart(2, '0')}E`), 'C-M01E', 'C-M02E', 'C-M03E', 'C-M04E', 'C-M05E', 'C-M06E', 'C-M07E', 'C-M08E', 'C-M09E', 'C-M10E', 'C-M11E', 'C-M12E', 'C-M13E', 'C-M14E', 'C-M15E', 'C-M16E', 'C-M17E', 'C-M18E', 'C-E01E', 'C-E02E', 'C-E03E']);
    expect(new Set(ids).size).toBe(33);
  });

  it('setiap tautan item menunjuk item Circular yang ada', () => {
    for (const p of PROCEDURES) {
      for (const l of p.items) {
        const hit = MATERIAL_ITEMS.some((m) => m.no === l.no && (l.kind === undefined || m.kind === l.kind));
        expect(hit, `${p.id} → item ${l.no} ${l.kind ?? ''}`).toBe(true);
      }
    }
  });

  it('acuan "diperbarui" dan "menunggu" selalu punya catatan penjelasnya', () => {
    for (const p of PROCEDURES) {
      for (const t of p.tests) {
        for (const r of t.refs) {
          if (r.status === 'diperbarui' || r.status === 'menunggu') expect(r.note, `${p.id} ${t.name}`).toBeTruthy();
        }
      }
    }
  });

  it('H01: uji mekanik high strength memakai Tabel 4.14, bukan 4.12/4.13 dari ITS lama', () => {
    const row = procedureById('C-H01E')!.tests.find((t) => t.group === 'High strength' && t.name === 'Uji mekanik')!;
    expect(row.refs[0].text).toContain('Tabel 4.14');
    expect(row.refs[0].status).toBe('diperbarui');
    expect(row.refs[0].effectiveFrom).toBe(SEC4_AMENDMENT_EFFECTIVE);
  });

  it('H06 dan H07: Sec. 6 H.3 ditandai diperbarui (Sec. 6 H kini menunjuk Vol.AC)', () => {
    for (const id of ['C-H06E', 'C-H07E']) {
      const r = procedureById(id)!.tests[0].refs[0];
      expect(r.status).toBe('diperbarui');
      expect(r.note).toContain('Vol.AC');
    }
  });
});

describe('Seri M (Vol.III dan Vol.V Juli 2026)', () => {
  it('M01 sampai M03 tertaut ke item Shaft (38), Shaft Liner (40), Propeller (50)', () => {
    expect(proceduresForItem(38).map((p) => p.id)).toEqual(['C-M01E']);
    expect(proceduresForItem(40).map((p) => p.id)).toEqual(['C-M02E']);
    expect(proceduresForItem(50, 'FPP / CPP').map((p) => p.id)).toEqual(['C-M03E']);
  });
  it('M03: uji tarik baja cor stainless memakai Tabel 17.2, bukan 17.3 dari ITS', () => {
    const row = procedureById('C-M03E')!.tests.find((t) => t.group === 'Baja cor stainless' && t.name === 'Uji tarik dan impak')!;
    expect(row.refs[0].text).toContain('Tabel 17.2');
    expect(row.refs[0].status).toBe('diperbarui');
  });
  it('acuan huruf "P" yang tidak ada di Vol.V ditandai diperbarui dan memakai kata penafsiran', () => {
    for (const id of ['C-M01E', 'C-M03E']) {
      const flagged = procedureById(id)!.tests.flatMap((t) => t.refs).filter((r) => (r.note ?? '').includes('huruf P'));
      expect(flagged.length > 0, id).toBe(true);
      for (const r of flagged) expect(r.status).toBe('diperbarui');
    }
  });
});

describe('proceduresForItem', () => {
  it('item tanpa sub-jenis cocok ke semua sub-jenisnya', () => {
    expect(proceduresForItem(11, 'HHP / VHHP').map((p) => p.id)).toEqual(['C-H09E']);
    expect(proceduresForItem(11).map((p) => p.id)).toEqual(['C-H09E']);
  });
  it('item dengan sub-jenis hanya cocok ke sub-jenis itu', () => {
    expect(proceduresForItem(5, 'Watertight door').map((p) => p.id)).toEqual(['C-H10E']);
    expect(proceduresForItem(5, 'Fire door')).toEqual([]);
  });
  it('nomor item bisa punya lebih dari satu prosedur', () => {
    expect(proceduresForItem(1).map((p) => p.id)).toEqual(['C-H01E', 'C-H02E']);
  });
});

describe('editionState', () => {
  it('tanpa tanggal: pakai edisi Juli 2026, tingkat unknown', () => {
    expect(editionState(null, null).level).toBe('unknown');
  });
  it('kontrak sebelum 1 Juli 2026: peringatan', () => {
    expect(editionState('2025-11-03', null).level).toBe('warn');
    expect(editionState('2026-06-30', null).level).toBe('warn');
  });
  it('kontrak sejak 1 Juli 2026: ok', () => {
    expect(editionState('2026-07-01', null).level).toBe('ok');
  });
  it('tanggal kontrak diutamakan; tanggal permohonan jadi cadangan', () => {
    expect(editionState('2026-08-01', '2025-01-01').level).toBe('ok');
    expect(editionState(null, '2025-01-01').level).toBe('warn');
    expect(editionState('', '2026-09-01').level).toBe('ok');
  });
});

describe('refTiming', () => {
  const ref = { text: 'x', status: 'ok' as const, effectiveFrom: '2027-01-01' };
  it('acuan tanpa tanggal selalu berlaku', () => {
    expect(refTiming({ text: 'x', status: 'ok' }, null)).toBe('berlaku');
  });
  it('isi baru belum berlaku sebelum tanggalnya atau bila tanggal belum diisi', () => {
    expect(refTiming(ref, '2026-12-15')).toBe('belum');
    expect(refTiming(ref, null)).toBe('belum');
    expect(refTiming(ref, '2027-01-01')).toBe('berlaku');
  });
});

describe('pipeTestPressure (Vol.V Sec. 5 A.8.8.2)', () => {
  it('≤ 25 bar: 50 bar; di atasnya 80 bar', () => {
    expect(pipeTestPressure(10)?.bar).toBe(50);
    expect(pipeTestPressure(25)?.bar).toBe(50);
    expect(pipeTestPressure(25.1)?.bar).toBe(80);
    expect(pipeTestPressure(60)?.bar).toBe(80);
  });
  it('masukan kosong atau tidak valid: null', () => {
    expect(pipeTestPressure(null)).toBeNull();
    expect(pipeTestPressure(0)).toBeNull();
    expect(pipeTestPressure(Number.NaN)).toBeNull();
  });
});

describe('M04 sampai M07', () => {
  it('tertaut ke item Diesel Engine (32), Air Compressor (34), Pressure Vessel (55)', () => {
    expect(proceduresForItem(32).map((p) => p.id)).toEqual(['C-M04E']);
    expect(proceduresForItem(34).map((p) => p.id)).toEqual(['C-M06E']);
    expect(proceduresForItem(55).map((p) => p.id)).toEqual(['C-M07E']);
  });
  it('M04: FAT di E.2.3 berlaku mulai 1 Jan 2027, dokumen di Tabel 2.1–2.3 (bukan 2.4)', () => {
    const rows = procedureById('C-M04E')!.tests;
    const fat = rows.find((t) => t.name.startsWith('Work Trial'))!.refs[0];
    expect(fat.text).toContain('E.2.3');
    expect(fat.effectiveFrom).toBe('2027-01-01');
    expect(refTiming(fat, '2026-12-15')).toBe('belum');
    expect(rows.find((t) => t.name.startsWith('Dokumen'))!.refs[0].text).toContain('2.1, 2.2, dan 2.3');
  });
  it('M05 dan M14 lama: uji pabrik steering gear sudah A.6, bukan A.5', () => {
    const r = procedureById('C-M05E')!.tests.find((t) => t.name.startsWith('Uji tekan'))!.refs[0];
    expect(r.text).toContain('A.6.2');
    expect(r.status).toBe('diperbarui');
  });
  it('M04 punya langkah ACS sendiri (Type Approval ber-ACS)', () => {
    expect(procedureById('C-M04E')!.acsSteps?.[0]).toContain('Type Approval');
  });
});

describe('airVesselClass (Vol.III Sec. 8 Tabel 8.1, udara tekan)', () => {
  it('kelas paling spesifik yang syaratnya terpenuhi', () => {
    expect(airVesselClass(7, 170)).toBe('III');
    expect(airVesselClass(7.1, 100)).toBe('II');
    expect(airVesselClass(16, 300)).toBe('II');
    expect(airVesselClass(16.1, 50)).toBe('I');
    expect(airVesselClass(10, 301)).toBe('I');
    expect(airVesselClass(30, 40)).toBe('I');
  });
  it('masukan kosong atau tidak valid: null', () => {
    expect(airVesselClass(null, 50)).toBeNull();
    expect(airVesselClass(0, 50)).toBeNull();
    expect(airVesselClass(10, Number.NaN)).toBeNull();
  });
});

describe('vesselTestPressure (Vol.III Sec. 8 F.1.2)', () => {
  it('1,5 × MAWP, minimum MAWP + 1 bar', () => {
    expect(vesselTestPressure(30)?.bar).toBe(45);
    expect(vesselTestPressure(2)?.bar).toBe(3);
    expect(vesselTestPressure(1)?.bar).toBe(2);
    expect(vesselTestPressure(1.5)?.bar).toBe(2.5);
  });
  it('tekanan desain lebih tinggi dari MAWP menjadi dasar', () => {
    expect(vesselTestPressure(30, 33)?.bar).toBe(49.5);
    expect(vesselTestPressure(30, 25)?.bar).toBe(45);
  });
  it('masukan tidak valid: null', () => {
    expect(vesselTestPressure(null)).toBeNull();
    expect(vesselTestPressure(-5)).toBeNull();
  });
});

describe('hydraulicCylinderWitness (Vol.III Sec. 14 F.2.2)', () => {
  it('disaksikan bila MAWP × Di > 20.000', () => {
    expect(hydraulicCylinderWitness(200, 100)).toEqual({ product: 20000, witnessed: false });
    expect(hydraulicCylinderWitness(200, 100.1)?.witnessed).toBe(true);
    expect(hydraulicCylinderWitness(100, 250)?.witnessed).toBe(true);
  });
  it('masukan tidak valid: null', () => {
    expect(hydraulicCylinderWitness(null, 100)).toBeNull();
    expect(hydraulicCylinderWitness(100, 0)).toBeNull();
  });
});

describe('compressorCrankTest (Vol.III Sec. 2 M.2.2)', () => {
  it('> 50 mm disaksikan; ≤ 50 mm sertifikat manufaktur', () => {
    expect(compressorCrankTest(50)).toBe('sertifikat-manufaktur');
    expect(compressorCrankTest(50.1)).toBe('disaksikan');
    expect(compressorCrankTest(null)).toBeNull();
  });
});

describe('M09, M10, M11, M15, M17, M18', () => {
  it('tertaut ke item Circular', () => {
    expect(proceduresForItem(41).map((p) => p.id)).toEqual(['C-M09E']);
    expect(proceduresForItem(49).map((p) => p.id)).toEqual(['C-M09E']);
    expect(proceduresForItem(44).map((p) => p.id)).toEqual(['C-M10E']);
    expect(proceduresForItem(45).map((p) => p.id)).toEqual(['C-M11E']);
    expect(proceduresForItem(59).map((p) => p.id)).toEqual(['C-H05E', 'C-M15E']);
    expect(proceduresForItem(66).map((p) => p.id)).toEqual(['C-M17E']);
    expect(proceduresForItem(43).map((p) => p.id)).toEqual(['C-M18E']);
  });
  it('M09, M11, M15 memakai ACS berbasis Type Approval', () => {
    for (const id of ['C-M09E', 'C-M11E', 'C-M15E']) expect(procedureById(id)!.acsSteps?.[0], id).toContain('Type Approval');
  });
  it('M10: NDT gear di D.7.8 (bukan D.7.9 dari ITS)', () => {
    const r = procedureById('C-M10E')!.tests.find((t) => t.name === 'NDT')!.refs[0];
    expect(r.text).toContain('D.7.8');
    expect(r.status).toBe('diperbarui');
  });
  it('M18 stern tube: uji kekedapan di Vol.III Sec. 4 E.2', () => {
    const r = procedureById('C-M18E')!.tests.find((t) => t.name.startsWith('Uji kekedapan'))!.refs[0];
    expect(r.text).toContain('Sec. 4 E.2');
  });
});

describe('M08, M12 sampai M14, M16, E01 sampai E03', () => {
  it('tertaut ke item Circular: pompa 61, steering gear 62, hyd. pump/motor 63, winch 67 dan 28, mesin listrik 71, switchboard 73', () => {
    expect(proceduresForItem(61).map((p) => p.id)).toEqual(['C-M13E']);
    expect(proceduresForItem(62).map((p) => p.id)).toEqual(['C-M14E']);
    expect(proceduresForItem(63).map((p) => p.id)).toEqual(['C-M12E']);
    expect(proceduresForItem(67).map((p) => p.id)).toEqual(['C-M16E']);
    expect(proceduresForItem(28).map((p) => p.id)).toEqual(['C-M16E']);
    expect(proceduresForItem(71, 'Generators and motors for essential equipment').map((p) => p.id)).toEqual(['C-E01E', 'C-E02E']);
    expect(proceduresForItem(73, 'Main switchboards').map((p) => p.id)).toEqual(['C-E03E']);
  });
  it('M14: uji pabrik steering gear di Vol.III Sec. 14 A.6 (bukan A.5 dari ITS)', () => {
    for (const name of ['Uji tekan dan kekedapan', 'Final inspection dan uji operasional']) {
      const r = procedureById('C-M14E')!.tests.find((t) => t.name.startsWith(name))!.refs[0];
      expect(r.text).toContain('A.6');
      expect(r.status).toBe('diperbarui');
    }
  });
  it('M08, M12, E01 sampai E03 memakai jalur ACS berbasis Type Approval atau MPA yang sesuai', () => {
    for (const id of ['C-M08E', 'C-M12E', 'C-M14E', 'C-E01E', 'C-E02E']) expect(procedureById(id)!.acsSteps !== undefined, id).toBe(true);
  });
});

describe('valveTestPressure (Vol.III Sec. 11 B.4.4)', () => {
  it('kelas I dan II: 1,5 × PR', () => {
    expect(valveTestPressure(16, 'I', false)?.bar).toBe(24);
    expect(valveTestPressure(10, 'II', false)?.bar).toBe(15);
  });
  it('sisi kapal: minimum 5,0 bar; bila 1,5 × PR lebih besar, itu yang dipakai', () => {
    expect(valveTestPressure(2, 'I', true)?.bar).toBe(5);
    expect(valveTestPressure(10, 'II', true)?.bar).toBe(15);
  });
  it('kelas III: hanya valve sisi kapal yang punya syarat; selain itu tidak diwajibkan', () => {
    expect(valveTestPressure(null, 'III', true)?.bar).toBe(5);
    expect(valveTestPressure(null, 'III', false)).toEqual({ bar: null, basis: 'Kelas III di luar sisi kapal: Sec. 11 B.4.4 tidak mewajibkan uji hidrolik di hadapan surveyor.' });
  });
  it('masukan tidak lengkap atau tidak valid: null', () => {
    expect(valveTestPressure(null, 'I', false)).toBeNull();
    expect(valveTestPressure(10, null, false)).toBeNull();
    expect(valveTestPressure(-1, 'II', false)).toBeNull();
  });
});
