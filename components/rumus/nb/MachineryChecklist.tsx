'use client';

import React, { useState } from 'react';
import { airVesselClass, valveTestPressure, vesselTestPressure } from '../../../lib/materialProcedures';
import type { PipeClass } from '../../../lib/materialProcedures';
import { CHAIN } from './LoadCheck';
import { INSULATION_CLASSES, SHORT_CIRCUIT_CRITERION, TEMP_RISE, SWITCHBOARD_INSULATION, electricalTests, machineHvTest, machineInsulation, overloadCriterion, overspeedCriterion, switchboardHvTest, temperatureRise } from '../../../lib/electricalTests';
import type { Circuit, GenDrive, InsulationClass, MachineKind, MotorType, TestScope } from '../../../lib/electricalTests';
import { BEARING_LABEL, STERN_TUBE_TEST_BAR, STERN_TUBE_TEST_HOLD_MIN, bearingLimit, sternTubeBearing } from '../../../lib/sternTube';
import type { BearingKind } from '../../../lib/sternTube';

/** Checklist uji komponen permesinan, BKI Vol.III (Machinery). Template sama dengan material. */
export const MACHINERY_IDS = ['C-M01E', 'C-M05E', 'C-M09E', 'C-M10E', 'C-M11E', 'C-M06E', 'C-M07E', 'C-M15E', 'C-M17E', 'C-M18E', 'C-E01E', 'C-E02E', 'C-E03E'];

const TD = 'border border-slate-200 px-2 py-1 align-top';
const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';
const bar = (x: number | null) => (x === null ? 'isi data' : `${Math.round(x * 100) / 100} bar`);
/** [pengujian, batas terima, acuan] */
type Row = [string, string, string];

export default function MachineryChecklist({ id }: { id: string }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Record<string, string>>({});
  const n = (k: string) => {
    const x = Number((v[k] ?? '').replace(',', '.'));
    return v[k] && x > 0 ? x : null;
  };
  const set = (k: string, val: string) => setV((o) => ({ ...o, [k]: val }));
  const inp = (k: string, label: string) => <input key={k} inputMode="decimal" aria-label={label} placeholder={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} />;
  const sel = (k: string, label: string, options: [string, string][]) => (
    <select key={k} aria-label={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
    </select>
  );

  let inputs: React.ReactNode[] = [];
  let rows: Row[] = [];
  if (id === 'C-M06E') {
    const p = n('p');
    inputs = [inp('p', 'Tekanan akhir stage (bar)')];
    rows = [
      ['Hidrolik silinder dan liner', bar(p && 1.5 * p), 'Sec. 2 M.5.1.1'],
      ['Hidrolik ruang udara intercooler/aftercooler', bar(p && 1.5 * p), 'Sec. 2 M.5.1.2'],
      ['Performance test di pabrik + final inspection', 'Disaksikan BKI', 'Sec. 2 M.5.2'],
    ];
  } else if (id === 'C-M07E') {
    const pb = n('pb'), t = n('t');
    const test = vesselTestPressure(pb, n('pr'));
    const cls = airVesselClass(n('pr') ?? pb, t);
    inputs = [inp('pb', 'MAWP (bar)'), inp('pr', 'Tek. desain (bar)'), inp('t', 'Suhu desain (°C)')];
    rows = [
      ['Kelas bejana', cls ? `Kelas ${cls}` : 'isi data', 'Sec. 8 Tabel 8.1'],
      ['Uji hidrostatik', `${bar(test?.bar ?? null)}, tanpa deformasi permanen; tegangan ≤ ReH/1,1`, 'Sec. 8 F.1.1–1.2'],
    ];
  } else if (id === 'C-M15E') {
    const test = valveTestPressure(n('p'), (v.cls || null) as PipeClass | null, v.ship === 'ya');
    inputs = [inp('p', 'Tek. desain (bar)'), sel('cls', 'Kelas pipa', [['I', 'I'], ['II', 'II'], ['III', 'III']]), sel('ship', 'Valve sisi kapal?', [['ya', 'Ya'], ['tidak', 'Tidak']])];
    rows = [['Uji hidrolik body', !test ? 'isi data' : test.bar === null ? 'Tidak diwajibkan' : bar(test.bar), 'Sec. 11 B.4.4']];
  } else if (id === 'C-M17E') {
    const row = CHAIN.find((r) => String(r[0]) === v.d);
    const bl = row && v.g ? row[2 + Number(v.g) * 2] : null;
    const f = v.stop === 'ya' ? 0.45 : 0.8;
    inputs = [
      sel('d', 'Diameter rantai (mm)', CHAIN.map((r) => [String(r[0]), String(r[0])])),
      sel('g', 'Grade rantai', [['0', 'KI-K1'], ['1', 'KI-K2'], ['2', 'KI-K3']]),
      sel('stop', 'Chain stopper disetujui?', [['ya', 'Ada'], ['tidak', 'Tidak ada']]),
    ];
    rows = [
      ['Beban tahan rem cable lifter', bl && v.stop ? `${Math.round(bl * f)} kN (${f * 100} % × ${bl} kN), tanpa slip dan deformasi permanen` : 'isi data', 'Sec. 14 D.4.2.2'],
      ['Penggerak manual (windlass manual)', 'min. 0,033 m/s, gaya engkol ≤ 150 N', 'Sec. 14 D.4.1.5'],
      ['Kopling dapat dilepas manual saat darurat', 'Berfungsi', 'Sec. 14 D.3'],
    ];
  } else if (id === 'C-M01E') {
    const d = n('d'), type = v.type ?? '', rm = n('rm');
    const max = type === 'prop' ? 600 : v.mat === 'carbon' ? 760 : v.mat === 'alloy' ? 800 : null;
    inputs = [
      sel('type', 'Jenis poros', [['prop', 'Propeller shaft'], ['inter', 'Intermediate / thrust shaft']]),
      sel('mat', 'Baja', [['carbon', 'Carbon / C-Mn'], ['alloy', 'Alloy']]),
      inp('rm', 'Rm aktual (N/mm²)'),
      inp('d', 'Diameter minimum hitung (mm)'),
    ];
    rows = [
      ['Kekuatan tarik material', max && type ? `400–${max} N/mm²${rm ? `; nilai ${rm} ${rm >= 400 && rm <= max ? 'masuk' : 'di luar'} rentang` : ''}` : 'pilih jenis dan baja', 'Sec. 4 B.1'],
      ['Radius fillet flange', d && type ? `min. ${Math.ceil(d * (type === 'prop' ? 0.125 : 0.08))} mm (${type === 'prop' ? '12,5' : '8'} % d)` : 'isi data', 'Sec. 4 D.1'],
      ['Visual dan dimensi', 'Sesuai gambar disetujui, permukaan fillet halus', 'Sec. 4 D.1'],
      ['Mur baut kopling dan mur poros', 'Terkunci', 'Sec. 4 D.4.6'],
    ];
  } else if (id === 'C-M05E') {
    const pc = n('pc'), pd = n('pw'), di = n('di');
    inputs = [inp('pc', 'Tek. desain pc (bar)'), inp('pw', 'MAWP (bar)'), inp('di', 'Diameter dalam Di (mm)')];
    rows = [
      ['Uji material disaksikan BKI', pd && di ? `p × Di = ${Math.round(pd * di)}: ${pd * di > 20000 ? 'wajib (> 20.000)' : 'tidak wajib (≤ 20.000)'}` : 'isi data', 'Sec. 14 F.2.2'],
      ['Uji tekan', `${bar(pc && 1.5 * pc)} (1,5 × pc)`, 'Sec. 14 A.6.2'],
      ['Uji kekedapan', 'Tidak bocor', 'Sec. 14 A.6.2'],
    ];
  } else if (id === 'C-M09E') {
    rows = [
      ['Crack detection (MT/PT) zona hardened dan shrinkage', 'Tanpa retak; Manufacturer Inspection Certificate', 'Sec. 5 (tooth coupling 1.4; clutch 4.4.1)'],
      ['Final inspection (propulsi, genset, thruster)', 'Diserahkan ke BKI', 'Sec. 5 (1.4; 4.4.1)'],
      ['Uji fungsi dan kekedapan clutch, bila relevan', 'Berfungsi, tidak bocor', 'Sec. 5 (4.4.1)'],
      ['Sea trial clutch', 'Berfungsi, disaksikan surveyor', 'Sec. 5 (4.4.2)'],
    ];
  } else if (id === 'C-M10E' || id === 'C-M11E') {
    const q = n('q'), g = n('g'), rpm = n('rpm'), z = n('z');
    inputs = [inp('q', 'Faktor Q'), inp('g', 'Massa G (kg)'), inp('rpm', 'Putaran n (rpm)'), inp('z', 'Jumlah bidang z')];
    rows = [
      ['Balancing: sisa imbalance per bidang', q && g && rpm && z ? `U ≤ ${((9.6 * q * g) / (z * rpm)).toFixed(2)} kg·mm` : 'isi data', 'Sec. 5 F.1'],
      ['Uji operasi dan beban di pabrik (boleh saat dock trial)', 'Cek backlash dan contact pattern', 'Sec. 5 F.2.1'],
      ['Uji kekedapan komponen terkait', 'Tidak bocor', 'Sec. 5 F.2.1'],
      ['Sea trial: semua kecepatan maju dan mundur', 'Halus; suhu bearing dan kebersihan oli baik', 'Sec. 5 F.2.2'],
      ['Contact pattern setelah sea trial (diberi dye sebelumnya)', 'Sesuai Tabel 5.6', 'Sec. 5 F.2.2'],
    ];
  } else if (id === 'C-E01E' || id === 'C-E02E') {
    const kind: MachineKind = id === 'C-E01E' ? 'generator' : 'motor';
    const scope = (v.scope || 'type') as TestScope;
    const motor = (v.mt || 'induction') as MotorType;
    const hv = machineHvTest(n('un'), n('kw'));
    const ins = machineInsulation(n('un'));
    const heatRun = v.ic && v.hc ? temperatureRise(v.hc, v.ic as InsulationClass) : null;
    inputs = [
      sel('scope', 'Jenis uji', [['type', 'Type test (seri pertama)'], ['routine', 'Routine test (sudah type approved)']]),
      inp('kw', 'Daya (kW atau kVA)'),
      inp('un', 'Tegangan nominal Un (V)'),
      sel('ess', 'Essential services > 100 kW?', [['ya', 'Ya'], ['tidak', 'Tidak']]),
      sel('ic', 'Kelas isolasi (heat run)', INSULATION_CLASSES.map((c) => [c, c] as [string, string])),
      sel('hc', 'Komponen (heat run)', TEMP_RISE.map((r) => [r.key, r.name] as [string, string])),
      ...(kind === 'generator'
        ? [sel('drive', 'Penggerak generator', [['own', 'Penggerak sendiri'], ['propulsion', 'Dari penggerak utama, tidak di main shafting'], ['shaft', 'Shaft generator di main shafting']])]
        : [
            sel('mt', 'Jenis motor', [['induction', 'Induksi AC'], ['dc', 'DC (shunt/terpisah)'], ['dc_series', 'DC seri'], ['syn_salient', 'Sinkron kutub menonjol'], ['syn_cyl', 'Sinkron rotor silinder/belitan'], ['windlass', 'Motor windlass']]),
            sel('sq', 'Motor sangkar tupai?', [['ya', 'Ya'], ['tidak', 'Tidak']]),
            sel('vs', 'Kecepatan variabel?', [['ya', 'Ya'], ['tidak', 'Tidak']]),
          ]),
    ];
    const crit: Record<number, string> = {
      5: overloadCriterion(kind, motor) + (scope === 'routine' ? ' (uji rutin: overcurrent, boleh pada kecepatan rendah untuk motor atau hubung singkat untuk generator)' : ''),
      7: overspeedCriterion(kind, { drive: (v.drive || 'own') as GenDrive, motor, variableSpeed: v.vs === 'ya' }),
      6: SHORT_CIRCUIT_CRITERION,
      8: n('un') === null || n('kw') === null ? 'isi daya dan Un' : hv ? `${hv.volts} V AC, 1 menit; ulangan uji ${hv.repeatVolts} V (80 %). ${hv.basis}` : 'di luar Tabel 3.26 butir 1 sampai 3',
      9: n('un') === null ? 'isi Un' : ins ? `ukur DC ${ins.measureV} V, minimal ${Number(ins.minMohm.toFixed(2))} MΩ, di akhir urutan uji. ${ins.basis}` : 'di luar Tabel 3.27 (Un ≤ 15.000 V)',
      4: heatRun
        ? `Kenaikan suhu ${heatRun.name}: maks. ${heatRun.limitK} K pada ambient 45 °C (metode ${heatRun.method}); acuan ${heatRun.referenceK} K (10 % lebih rendah). Vol.W Tabel 3.25`
        : v.ic && v.hc ? 'Kombinasi komponen dan kelas isolasi tidak ada di Tabel 3.25' : 'Heat run sampai keseimbangan termal; kenaikan suhu tidak melebihi Tabel 3.25 (acuan minimal 10 % lebih rendah). Pilih kelas isolasi dan komponen untuk melihat angkanya',
    };
    rows = electricalTests(kind, scope, { essentialOver100: v.ess === 'ya', squirrelCage: v.sq === 'ya' }).map((t) => [`${t.no}. ${t.name}${t.note ? ` — ${t.note}` : ''}`, crit[t.no] ?? 'Dilaksanakan menurut Vol.W Sec. 3 T.3.13', `Vol.IV Sec. 20 A Tabel 20.1; Vol.W Sec. 3 T.3.13.${t.no}`] as Row);
  } else if (id === 'C-E03E') {
    const circuit = (v.circuit || 'main') as Circuit;
    const hv = switchboardHvTest(n('ui'), circuit, v.dc === 'ya');
    inputs = [
      inp('ui', 'Tegangan isolasi rating Ui (V)'),
      sel('circuit', 'Sirkuit', [['main', 'Sirkuit utama'], ['aux', 'Sirkuit bantu']]),
      sel('dc', 'Sistem DC?', [['ya', 'DC'], ['tidak', 'AC']]),
      sel('ta', 'Switchgear type-approved (uji rutin)?', [['ya', 'Ya'], ['tidak', 'Tidak']]),
    ];
    const hvText = n('ui') === null ? 'isi data' : hv ? `${hv.volts} V AC, 1 menit${v.ta === 'ya' ? ` (rutin type-approved boleh 85 %: ${hv.routineTypeApproved} V)` : ''}` : 'di luar Tabel 5.4 (di atas 1000 V hanya DC sampai 1500 V)';
    rows = [
      ['Komponen utama punya Type Approval', 'Breaker, load switch, disconnect switch, fuse ke busbar utama; pelindung generator', 'Vol.IV Sec. 5 H.1'],
      ['Visual dan dimensi', 'Sesuai gambar disetujui; komponen dan material sesuai Rules', 'Vol.IV Sec. 5 H.2.3.1'],
      ['Uji fungsi menurut test plan', 'Berfungsi', 'Vol.IV Sec. 5 H.2.3.2'],
      ['Uji tegangan tinggi', hvText, `Vol.IV ${hv?.basis ?? 'Sec. 5 H.2.3.3'}`],
      ['Tahanan isolasi, tiap seksi uji', `≥ ${SWITCHBOARD_INSULATION.minMohm} MΩ, diukur DC ≥ ${SWITCHBOARD_INSULATION.testVoltageDcMin} V setelah uji tegangan`, 'Vol.IV Sec. 5 H.2.3.4'],
    ];
  } else {
    const da = n('da'), load = n('q');
    const lub = (v.lub || null) as BearingKind | null;
    const limit = bearingLimit(lub);
    const bl = sternTubeBearing(lub, da, load);
    const len = (mm: number | undefined, f: string) => (bl && mm !== undefined ? `± ${mm} mm (${f} × da)` : 'isi data');
    const oil = lub === 'wm' || lub === 'syn';
    inputs = [
      sel('lub', 'Jenis bearing', (Object.keys(BEARING_LABEL) as BearingKind[]).map((k) => [k, BEARING_LABEL[k]] as [string, string])),
      inp('da', 'Diameter poros da (mm)'),
      ...(limit !== null ? [inp('q', 'Beban kontak (MPa)')] : []),
    ];
    rows = [
      ['Visual dan dimensi', 'Sesuai gambar stern tube yang disetujui', 'Vol.V Sec. 7 A.10.3 / Sec. 6 B.5.3'],
      ['NDT sambungan las, bila fabrikasi las', 'Lingkup per kasus; coran dilas: MT dan UT atau RT sesuai gambar; UT menurut ISO 17640 dan ISO 11666', 'Vol.VI Sec. 12 I.6.13; Vol.V Sec. 7 B.5.3.2'],
      ['Stern tube cor: kekedapan sebelum dipasang', `${STERN_TUBE_TEST_BAR} bar, ditahan min. ${STERN_TUBE_TEST_HOLD_MIN} menit, kondisi finish machined`, 'Vol.III Sec. 4 E.2'],
      ['Stern tube cor: kekedapan setelah dipasang', 'Tidak bocor', 'Vol.III Sec. 4 E.2'],
      ['Stern tube pelat las: kekedapan', 'Saat uji tekan ruang lambung yang dilewati', 'Vol.III Sec. 4 E.2'],
      ['Panjang bearing belakang', `${len(bl?.aftMm, lub === 'water' ? '4' : lub === 'grease' ? '2,5' : '2')}${bl?.reducedAftMm ? `; boleh ${bl.reducedAftMm} mm (1,5 × da)` : ''}`, 'Vol.III Sec. 4 D.5.2'],
      ['Panjang bearing depan', `${len(bl?.foreMm, lub === 'water' ? '1,5' : lub === 'grease' ? '1' : '0,8')}; boleh ditiadakan pada stern tube pendek`, 'Vol.III Sec. 4 D.5.2'],
      ...(lub === 'syn' || lub === 'water' ? [['Bearing sintetis', 'Type Approved', 'Vol.III Sec. 4 D.5.2'] as Row] : []),
      ...(oil ? [
        ['Header tank di atas garis muat, isi dapat dicek', 'Terpasang', 'Vol.III Sec. 4 D.5.4'] as Row,
        ['Indikasi suhu bearing belakang (poros < 400 mm boleh suhu oli)', 'Terpasang', 'Vol.III Sec. 4 D.5.4'] as Row,
        ['Sambungan isi, uji, drain, dan vent', 'Terpasang', 'Vol.III Sec. 4 D.5.5'] as Row,
      ] : []),
      ...(lub === 'water' ? [['Flushing line di depan bearing depan', 'Terpasang', 'Vol.III Sec. 4 D.5.5'] as Row] : []),
      ['Alignment bearing sebelum poros dipasang', 'Sudah diperiksa', 'Vol.III Sec. 4 D'],
    ];
  }
  const failed = rows.filter(([name]) => res[name] === 'TL').length;

  return (
    <div className="mb-3 text-xs">
      {inputs.length > 0 && <div className="mb-2 grid grid-cols-2 gap-1">{inputs}</div>}
      <table className="w-full border-collapse">
        <thead><tr>{['Pengujian', 'Batas terima', 'L/TL'].map((h) => <th key={h} className={`${TD} bg-slate-100 text-left`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(([name, req, ref]) => (
            <tr key={name}>
              <td className={`${TD} font-semibold`}>{name}<span className="block text-[10px] font-normal text-slate-500">{ref.startsWith('Vol.') ? ref : `Vol.III ${ref}`}</span></td>
              <td className={TD}>{req}</td>
              <td className={TD}>
                <select aria-label={`Status ${name}`} value={res[name] ?? ''} onChange={(e) => setRes((o) => ({ ...o, [name]: e.target.value }))}>
                  <option value="">—</option><option>L</option><option>TL</option><option>N/A</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-1 font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} item tidak lulus</p>
    </div>
  );
}
