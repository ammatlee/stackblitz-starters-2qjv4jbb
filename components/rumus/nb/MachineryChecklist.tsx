'use client';

import { Fold } from '../parts';
import React, { useState } from 'react';
import { airVesselClass, valveTestPressure, vesselTestPressure } from '../../../lib/materialProcedures';
import type { PipeClass } from '../../../lib/materialProcedures';
import { CHAIN } from './LoadCheck';
import { INSULATION_CLASSES, SHORT_CIRCUIT_CRITERION, TEMP_RISE, SWITCHBOARD_INSULATION, electricalTests, machineHvTest, machineInsulation, overloadCriterion, overspeedCriterion, switchboardHvTest, switchboardOutOfRangeText, temperatureRise } from '../../../lib/electricalTests';
import type { Circuit, GenDrive, InsulationClass, MachineKind, MotorType, TestScope } from '../../../lib/electricalTests';
import { BEARING_LABEL, STERN_TUBE_TEST_BAR, STERN_TUBE_TEST_HOLD_MIN, bearingLimit, sternTubeBearing } from '../../../lib/sternTube';
import type { BearingKind } from '../../../lib/sternTube';
import {
  CERT_LABEL, COMPRESSOR_C1, COMPRESSOR_CW_NODULAR, COMPRESSOR_CW_STEEL, COMPRESSOR_F, COUPLING_MATERIAL_LABEL, GEAR_MATERIAL_LABEL, PV_CERT, PV_MATERIALS, PV_MEDIUM_LABEL, STEERING, VALVE_MATERIAL_LABEL,
  auxSteeringTrialSpeed, cableLifterMaterial, compressorCrankDiameter, compressorEquivalentBore, couplingMaterialCheck, effectiveClass, gearMaterialCheck, hydraulicComponentTestPressure, peripheralSpeed,
  pressureVesselClass, steeringCastCheck, steeringNeedsTwoPowerUnits, valveCertificate, valveMaterialCheck,
} from '../../../lib/vol3Materials';
import { liftingProofLoad, looseGearProofLoad, cargoGearTestAngle } from '../../../lib/liftingRules';
import type { LooseGear } from '../../../lib/liftingRules';
import { DraftBar, STATUS_SELECT_CLS, useMachineryDraft } from './checklistPersist';
import { buildMachineryReport } from '../../../lib/machineryReport';
import type { MachField } from '../../../lib/machineryReport';
import type { CouplingKind, CouplingMaterial, GearMaterial, MatVerdict, PvMedium, ValveMaterial } from '../../../lib/vol3Materials';

/** Checklist uji komponen permesinan, BKI Vol.III (Machinery). Template sama dengan material. */
export const MACHINERY_IDS = ['C-M01E', 'C-M05E', 'C-M08E', 'C-M16E', 'C-M12E', 'C-M14E', 'C-M09E', 'C-M10E', 'C-M11E', 'C-M06E', 'C-M07E', 'C-M15E', 'C-M17E', 'C-M18E', 'C-E01E', 'C-E02E', 'C-E03E'];

const TD = 'border border-slate-200 px-2 py-1 align-top';
const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';
const bar = (x: number | null) => (x === null ? 'isi data' : `${Math.round(x * 100) / 100} bar`);
/** [pengujian, batas terima, acuan] */
type Row = [string, string, string];
const LEVEL_TEXT = { ok: 'Memenuhi', syarat: 'Dengan syarat', tidak: 'Tidak memenuhi' } as const;
const mv = (m: MatVerdict | null) => (m ? `${LEVEL_TEXT[m.level]}. ${m.notes.join(' ')}` : 'isi data');

export default function MachineryChecklist({ id, title }: { id: string; title?: string }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [res, setRes] = useState<Record<string, string>>({});
  const draft = useMachineryDraft(`mach|${id}`, v, res, setV, setRes);
  const fields: MachField[] = [];
  const n = (k: string) => {
    const x = Number((v[k] ?? '').replace(',', '.'));
    return v[k] && x > 0 ? x : null;
  };
  const set = (k: string, val: string) => setV((o) => ({ ...o, [k]: val }));
  const inp = (k: string, label: string) => {
    fields.push({ key: k, label });
    return (
      <label key={k} className="block">
        <span className="block truncate text-[10px] text-slate-500">{label}</span>
        <input inputMode="decimal" aria-label={label} placeholder={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
      </label>
    );
  };
  const sel = (k: string, label: string, options: [string, string][]) => {
    fields.push({ key: k, label, options });
    return (
    <label key={k} className="block">
      <span className="block truncate text-[10px] text-slate-500">{label}</span>
      <select aria-label={label} className={IN} value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)}>
        <option value="">{label}</option>
        {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
      </select>
    </label>
    );
  };

  let inputs: React.ReactNode[] = [];
  let rows: Row[] = [];
  if (id === 'C-M06E') {
    const p = n('p');
    const mode = (v.bm || 'single') as 'single' | 'fig218' | 'fig219';
    const bore = compressorEquivalentBore(mode, n('dd'), n('dn2'));
    const nod = v.cm === 'nod';
    const lf = v.lf ? Number(v.lf) : 1;
    const dk = compressorCrankDiameter({ d: bore, pc: n('pr'), c1: v.c1 ? Number(v.c1) : null, cw: v.cw ? Number(v.cw) : null, h: n('h'), f: v.f ? Number(v.f) : null, l: n('l') === null ? null : (n('l') as number) * lf });
    inputs = [
      inp('p', 'Tekanan akhir stage (bar)'),
      sel('bm', 'Jenis piston', [['single', 'Satu tahap atau dua tahap piston terpisah'], ['fig218', 'Diferensial, Gambar 2.18'], ['fig219', 'Diferensial, Gambar 2.19']]),
      inp('dd', mode === 'fig219' ? 'D_Hd (mm)' : mode === 'fig218' ? 'D_Hd tahap 2 (mm)' : 'Diameter silinder D (mm)'),
      ...(mode === 'fig219' ? [inp('dn2', 'D_Nd (mm)')] : []),
      inp('pr', 'Tekanan desain PR (bar, maks. 40)'),
      inp('h', 'Langkah piston H (mm)'),
      inp('l', 'Jarak main bearing L (mm)'),
      sel('lf', 'Posisi crank', [['1', 'Satu crank antar dua bearing: L'], ['0.85', 'Dua crank sudut berbeda: 0,85 L'], ['0.95', '2 atau 3 batang di satu crank: 0,95 L']]),
      sel('f', 'Susunan silinder f', COMPRESSOR_F.map(([l, x]) => [String(x), `${l}: ${x}`])),
      sel('c1', 'C1 (jumlah silinder)', COMPRESSOR_C1.map(([l, x]) => [String(x), `z ${l}: ${x}`])),
      sel('cm', 'Material crankshaft', [['steel', 'Baja (Tabel 2.11)'], ['nod', 'Besi nodular (Tabel 2.12)']]),
      sel('cw', 'Cw menurut Rm', (nod ? COMPRESSOR_CW_NODULAR : COMPRESSOR_CW_STEEL).map((r) => [String(r.cw), `Rm ${r.rm}: ${r.cw}`])),
    ];
    rows = [
      ['Hidrolik silinder dan liner', bar(p && 1.5 * p), 'Sec. 2 M.5.1.1'],
      ['Hidrolik ruang udara intercooler/aftercooler', bar(p && 1.5 * p), 'Sec. 2 M.5.1.2'],
      ['Performance test di pabrik + final inspection', 'Disaksikan BKI', 'Sec. 2 M.5.2'],
      ['Material crankshaft dan batang penghubung', 'Baja, baja cor, atau besi nodular; paduan besi cor khusus dengan persetujuan BKI', 'Sec. 2 M.2.1'],
      ['Diameter pin dan journal minimum dk', dk === null ? 'isi data' : `≥ ${dk} mm${n('pr') && (n('pr') as number) > 40 ? '; PR di atas 40 bar di luar rumus' : ''}`, 'Sec. 2 M.3.1'],
      ['Type test kompresor (skema sertifikasi alternatif, produksi massal)', 'Satu unit per tipe: leakage dan uji tekan, running terus-menerus 1 jam, uji kinerja, uji alat pengaman, bongkar dan periksa komponen utama. Uji tiap unit setelahnya: construction instruction, uji tekan, alat pengaman', 'Vol.W Sec. 3 M.2 dan M.3'],
      ['Uji material crankshaft', dk === null ? 'isi dk' : dk > 50 ? 'Uji material disaksikan BKI (dk > 50 mm)' : 'Cukup Manufacturer Inspection Certificate (dk ≤ 50 mm)', 'Sec. 2 M.2.2'],
    ];
  } else if (id === 'C-M07E') {
    const pb = n('pb'), t = n('t');
    const test = vesselTestPressure(pb, n('pr'));
    const cls = v.med ? pressureVesselClass(v.med as PvMedium, n('pr') ?? pb, t, v.rg ? (Number(v.rg) as 1 | 2) : null) : airVesselClass(n('pr') ?? pb, t);
    inputs = [
      inp('pb', 'MAWP (bar)'), inp('pr', 'Tekanan desain (bar)'), inp('t', 'Suhu desain (°C)'),
      sel('med', 'Media (kosong = udara tekan)', (Object.keys(PV_MEDIUM_LABEL) as PvMedium[]).map((k) => [k, PV_MEDIUM_LABEL[k]] as [string, string])),
      ...(v.med === 'refrigerant' ? [sel('rg', 'Grup refrigeran', [['1', 'Grup 1'], ['2', 'Grup 2']])] : []),
      sel('vf', 'Faktor las v (untuk NDT)', [['hi', 'v > 0,85'], ['lo', 'v ≤ 0,85']]),
    ];
    rows = [
      ['Kelas bejana', cls ? `Kelas ${cls}` : 'isi data', 'Sec. 8 Tabel 8.1'],
      ['Sertifikat material', cls ? `${CERT_LABEL[PV_CERT[cls].cert]}. ${PV_CERT[cls].text}` : 'isi data', 'Sec. 8 B.4'],
      ['Material yang disetujui', cls ? PV_MATERIALS.filter((r) => r[cls] !== '—').map((r) => `${r.product}: ${r[cls]}`).join(' | ') : 'isi data', 'Sec. 8 Tabel 8.2'],
      ['Persetujuan pabrik material dan bengkel las', cls === 'III' ? 'Tidak disyaratkan' : cls ? 'Pabrik material disetujui BKI; bengkel las dan uji prosedur las disetujui (Vol.VI)' : 'isi data', 'Sec. 8 Tabel 8.3'],
      ['Uji hidrostatik', `${bar(test?.bar ?? null)}, tanpa deformasi permanen; tegangan ≤ ReH/1,1`, 'Sec. 8 F.1.1–1.2'],
      ['NDT las bejana', `${v.vf === 'hi' ? 'RT 100 % las memanjang dan 25 % las keliling; uji retak permukaan min. 10 %' : v.vf === 'lo' ? 'Uji acak oleh manufaktur sekitar 2 % las memanjang (10 % bila tebal > 15 mm), dengan RT atau UT' : 'pilih faktor las v'}. Las nozzle dan reinforcing plate: lihat pasalnya. Batas terima: tidak boleh ada retak, lack of sidewall fusion, dan penetrasi akar kurang pada las satu sisi; cacat lain (pori, terak) menurut kode yang diakui, mis. ASME BPVC Sec. VIII`, 'Vol.VI Sec. 14 I.4.1.2 sampai 4.1.4'],
    ];
  } else if (id === 'C-M15E') {
    const test = valveTestPressure(n('p'), (v.cls || null) as PipeClass | null, v.ship === 'ya');
    const cls = (v.cls || null) as PipeClass | null;
    const ship = v.ship === 'ya';
    const eff = cls ? effectiveClass(cls, ship) : null;
    const cert = valveCertificate({ material: (v.mat || '') as ValveMaterial | '', cls: eff, tempC: v.tc ? Number(v.tc.replace(',', '.')) : null, pb: n('pb'), dn: n('dn') });
    const mat = valveMaterialCheck({ material: (v.mat || '') as ValveMaterial | '', cls, tempC: v.tc ? Number(v.tc.replace(',', '.')) : null, shipSide: ship, restricted: v.rs === 'ya', a5: n('a5') });
    inputs = [
      inp('p', 'Tekanan desain (bar)'), sel('cls', 'Kelas pipa', [['I', 'I'], ['II', 'II'], ['III', 'III']]), sel('ship', 'Valve sisi kapal?', [['ya', 'Ya'], ['tidak', 'Tidak']]),
      sel('mat', 'Material casing', (Object.keys(VALVE_MATERIAL_LABEL) as ValveMaterial[]).map((k) => [k, VALVE_MATERIAL_LABEL[k]] as [string, string])),
      inp('tc', 'Suhu desain (°C)'), inp('pb', 'PB (bar)'), inp('dn', 'DN'),
      ...(v.mat === 'nodular' ? [inp('a5', 'Elongasi A5 (%)')] : []),
      ...(v.mat === 'grey' ? [sel('rs', 'Sekat tubrukan, tangki BBM/minyak, atau relief valve?', [['ya', 'Ya'], ['tidak', 'Tidak']])] : []),
    ];
    rows = [
      ['Uji hidrolik body', !test ? 'isi data' : test.bar === null ? 'Tidak diwajibkan' : bar(test.bar), 'Sec. 11 B.4.4'],
      ...(test && test.bar !== null ? [['Uji kekedapan shut-off device', 'Diuji tambahan dengan tekanan nominal', 'Sec. 11 B.4.4'] as Row] : []),
      ['Material casing diterima', mv(mat), 'Sec. 11 Tabel 11.2, B.2'],
      ['Sertifikat material casing', cert ? `${cert.cert ? CERT_LABEL[cert.cert] : 'Tidak berlaku'}. ${cert.basis}${eff !== cls ? ' Dihitung kelas II karena di sisi kapal.' : ''}` : 'isi kelas, material, suhu, PB, dan DN', 'Sec. 11 Tabel 11.3'],
    ];
  } else if (id === 'C-M08E') {
    const swl = n('swl');
    const pl = liftingProofLoad(swl);
    inputs = [inp('swl', 'Beban kerja aman SWL (ton)')];
    rows = [
      ['Inspeksi visual dan dimensi', 'Sesuai gambar capstan yang disetujui', 'Gambar yang disetujui'],
      ['Uji beban (proof load)', pl ? `${pl.tonnes} ton. ${pl.basis}` : 'isi SWL', 'Pt.7 Vol.I Sec. 2 E.2.1 Tabel 2.12'],
      ['Penahan dan penahan beban', 'Sarana untuk menghentikan dan menahan beban di posisi apa pun harus dibuktikan; rem elektromagnetik yang efektif menggantikan rem mekanik manual', 'Pt.7 Vol.I Sec. 3 C.3.4'],
      ['Mesin diuji pada proof load', 'Winch dan mesin lain diuji sampai proof load', 'Pt.7 Vol.I Sec. 2 F.3'],
      ['Proteksi motor', 'Motor running protection disetel antara 100 % dan 125 % arus nominal motor', 'Pt.7 Vol.I Sec. 2 F.4'],
      ['Motor > 100 kW', 'Disertifikasi menurut C-E02E', 'Prasyarat prosedur'],
    ];
  } else if (id === 'C-M16E') {
    const swl = n('swl');
    const pl = liftingProofLoad(swl);
    const lg = looseGearProofLoad((v.lg || '') as LooseGear | '', n('lsw'));
    const ang = cargoGearTestAngle(swl);
    inputs = [
      inp('swl', 'SWL gear lengkap (ton)'),
      sel('lg', 'Loose gear', [['chain', 'Rantai, ring, hook, link, shackle, swivel'], ['single_block', 'Single sheave block'], ['multi_block', 'Multiple sheave block']]),
      inp('lsw', 'SWL loose gear (ton)'),
    ];
    rows = [
      ['Winch cargo handling, ramp door, hoisting gear: proof load gear lengkap', pl ? `${pl.tonnes} ton. ${pl.basis} Sudut boom ≤ ${ang}° dari horizontal (cargo gear).` : 'isi SWL', 'Pt.7 Vol.I Sec. 3 C.3.1 Tabel 3.5; Sec. 2 Tabel 2.12 (crane)'],
      ['Loose gear: proof load', lg ? `${lg.tonnes} ton. ${lg.basis}` : 'pilih jenis dan isi SWL loose gear', 'Pt.7 Vol.I Sec. 3 Tabel 3.3; Sec. 2 Tabel 2.11'],
      ['Pemeriksaan setelah uji', 'Semua gear dan aksesorinya diperiksa; tidak ada bagian rusak atau berubah bentuk permanen; sheave dan pin dilepas untuk pemeriksaan', 'Pt.7 Vol.I Sec. 3 C.1.2, C.3.2'],
      ['Kemampuan menahan beban', 'Winch harus punya sarana efektif menghentikan dan menahan beban di posisi apa pun, dan harus didemonstrasikan', 'Pt.7 Vol.I Sec. 3 C.3.4'],
      ['Towing winch: uji di workshop', 'Uji operasi pada rated load; hauling speed pada endurance test; uji rem minimal sebesar bollard pull. Komponen bertekanan: 1,5 × p (p > 200 bar: cukup p + 100 bar)', 'Vol.II Sec. 27 C.6.1.3'],
      ['Towing winch: uji di kapal', 'Operasi dari semua control station dan quick-release; uji beban sebesar holding power saat bollard pull test', 'Vol.II Sec. 27 C.6.2.4'],
      ['Towing winch: emergency release', 'Disaksikan surveyor; diuji saat commissioning di kapal', 'Vol.II Sec. 27 C.6.1.3 dan C.6.2'],
      ['Lifeboat winch: uji beban', 'Menurut Regulations for LSA Launching Appliances Pt.6 Vol.III Sec. 8.2.5 (belum ada di web ini)', 'Pt.6 Vol.III Sec. 8.2.5'],
      ['Cargo handling: Tabel 13-1', 'Rujukan prosedur: Pt.6 Vol.IV Sec. 13 Tabel 13-1 (belum ada di web ini); angka di atas dari Pt.7 Vol.I', 'Pt.6 Vol.IV Sec. 13'],
      ['Motor > 100 kW dan NDT', 'Motor disertifikasi menurut C-E02E; NDT sesuai catatan prosedur', 'Prasyarat prosedur'],
    ];
  } else if (id === 'C-M14E') {
    const pc = n('pc'), tp = hydraulicComponentTestPressure(pc);
    const cast = steeringCastCheck(n('rm'), n('a'));
    const two = steeringNeedsTwoPowerUnits((v.sk || '') as 'tanker' | 'other' | '', n('gt'));
    const aux = auxSteeringTrialSpeed(n('vm'));
    inputs = [
      inp('pc', 'Tekanan desain pc (bar)'), inp('rm', 'Rm komponen penerus gaya (N/mm²)'), inp('a', 'Elongasi komponen (%)'),
      sel('sk', 'Jenis kapal', [['tanker', 'Tanker, kimia, atau gas'], ['other', 'Kapal lain']]), inp('gt', 'GT'), inp('vm', 'Kecepatan maks. kapal (knot)'),
    ];
    rows = [
      ['Material komponen penerus gaya ke rudder stock dan casing bertekanan', cast ? (cast.ok ? 'Memenuhi: elongasi ≥ 12 % dan Rm ≤ 650 N/mm²' : `Tidak memenuhi. ${cast.issues.join(' ')}`) : 'Baja cor atau material ulet; elongasi min. 12 %, Rm maks. 650 N/mm². Isi Rm dan elongasi', 'Sec. 14 A.3.1.1'],
      ['Besi cor, bejana tekan', 'Besi cor hanya dengan persetujuan BKI; bejana tekan dari baja, baja cor, atau besi nodular ferit', 'Sec. 14 A.3.1.1'],
      ['Casing dengan bearing terpadu, kapal nozzle rudder kelas es', 'Tidak boleh besi kelabu', 'Sec. 14 A.3.1.2'],
      ['Pipa hidrolik', 'Baja seamless atau las memanjang; pipa tarik dingin teranil tidak boleh', 'Sec. 14 A.3.1.3'],
      ['Uji material', 'Komponen penerus gaya dan casing bertekanan diuji di bawah pengawasan BKI (Vol.V); pipa menurut Tabel 11.3; steering manual kecil boleh dibebaskan', 'Sec. 14 A.3.2'],
      ['NDT tiller dan komponen baja cor (VT, MT, UT)', 'VT dan MT (PT boleh menggantikan MT) serta UT pada tiller; RT tidak disyaratkan. Zona dan batas terima: Vol.AC Sec. 4 R-69 (belum dimasukkan)', 'Vol.V Sec. 7 G, H Tabel 7.14'],
      ['Uji tekan komponen', tp ? `${bar(tp.bar)} (pc ${pc} bar). ${tp.basis} Semua komponen bertekanan diuji tekan; pipa, valve, dan fitting menurut Sec. 11 B.4 dan T.5; uji kekedapan pada komponen yang sesuai.` : 'isi tekanan desain pc untuk menghitung tekanan uji', 'Sec. 14 A.6.2'],
      ['Uji power unit di bangku uji', 'Pompa power unit: type test min. 100 jam, bergantian idling dan beban maksimum; boleh dibebaskan bila terbukti andal. Hidrolik dengan daya ≥ 50 kW disaksikan surveyor', 'Sec. 14 A.6.1'],
      ['Final inspection, uji tekan, uji operasi', 'Overload protection disetel; bila pabrik tak punya fasilitas, uji di kapal dengan uji fungsi tanpa beban di pabrik', 'Sec. 14 A.6.3'],
      ['Dua power unit identik', two === null ? 'isi jenis kapal dan GT' : two ? 'Wajib (tanker, kimia, gas ≥ 10.000 GT; kapal lain ≥ 70.000 GT)' : 'Tidak wajib pada ukuran ini', 'Sec. 14 A.4.2.1'],
      ['Steering utama: waktu kemudi', `${STEERING.main.angle}° satu sisi ke ${STEERING.main.openingAngle}° sisi lain, maks. ${STEERING.main.timeToOpposite} detik, rudder terbenam penuh`, 'Sec. 14 A.4.2.1'],
      ['Steering bantu: waktu kemudi', `${STEERING.aux.angle}° ke ${STEERING.aux.angle}° dalam ${STEERING.aux.timeS} detik pada ${aux === null ? '50 % kecepatan maks., min. 7 knot' : `${aux} knot`}`, 'Sec. 14 A.4.3.1'],
      ['Operasi manual utama', `Hanya bila diameter stock ≤ ${STEERING.manualMain.maxStockMm} mm; maks. ${STEERING.manualMain.maxTurns} putaran roda kemudi, gaya ≤ ${STEERING.manualMain.maxForceN} N`, 'Sec. 14 A.4.2.2'],
      ['Operasi manual bantu', `Hanya sampai diameter stock teoretis ${STEERING.manualAux.maxStockMm} mm (ReH ${STEERING.manualAux.refReH} N/mm²)`, 'Sec. 14 A.4.3.2'],
      ['Uji di kapal (Z manoeuvre dan lainnya)', 'Z manoeuvre; transfer antar power unit; isolasi satu sistem aktuator dan waktu pulih; pengisian fluida; daya darurat; kontrol, komunikasi, alarm', 'Sec. 14 A.7'],
    ];
  } else if (id === 'C-M12E') {
    const pc = n('pc'), tp = hydraulicComponentTestPressure(pc);
    const kw = n('kw');
    inputs = [inp('pc', 'Tekanan desain pc (bar)'), inp('kw', 'Daya penggerak (kW)')];
    rows = [
      ['Uji tekan komponen bertekanan', tp ? `${bar(tp.bar)} (pc ${pc} bar). ${tp.basis} Uji kekedapan pada komponen yang sesuai.` : 'isi tekanan desain pc untuk menghitung tekanan uji', 'Sec. 14 A.6.2'],
      ['Uji pompa dan motor hidrolik di pabrik', kw === null ? 'isi daya' : kw >= 50 ? 'Menurut Vol.W Sec. 3 L, disaksikan surveyor (daya ≥ 50 kW)' : 'Menurut Vol.W Sec. 3 L, tanpa saksi wajib (daya < 50 kW)', 'Sec. 14 A.6.1.3'],
      ['Type test pompa power unit steering', 'Min. 100 jam, bergantian idling dan beban maksimum pada tekanan kerja maksimum; tanpa pemanasan abnormal atau getaran berlebih; bongkar dan periksa setelahnya', 'Sec. 14 A.6.1.4'],
      ['Material dinding bertekanan pompa dan motor', 'Mengikuti Sec. 11 B (lihat checklist valve untuk material dan sertifikat)', 'Sec. 14 F.2.1.3'],
      ['Material komponen penerus daya', 'Baja atau baja cor menurut Vol.V; material lain dengan persetujuan khusus BKI', 'Sec. 14 F.2.1.1'],
      ['Type test (skema sertifikasi alternatif, produksi massal; tipe gear, screw, vane, piston)', 'Satu unit acak per tipe: construction instruction, uji tekan, uji kinerja, running terus-menerus, getaran, kenaikan suhu, relief valve; lalu bongkar dan periksa komponen utama', 'Vol.W Sec. 3 L.1 dan L.2'],
      ['Uji tiap unit setelah tipe disetujui', 'Construction instruction, uji tekan, dan uji kinerja alat pengaman; bongkar bila ada bunyi atau getaran', 'Vol.W Sec. 3 L.3'],
    ];
  } else if (id === 'C-M17E') {
    const row = CHAIN.find((r) => String(r[0]) === v.d);
    const bl = row && v.g ? row[2 + Number(v.g) * 2] : null;
    const f = v.stop === 'ya' ? 0.45 : 0.8;
    inputs = [
      sel('d', 'Diameter rantai (mm)', CHAIN.map((r) => [String(r[0]), String(r[0])])),
      sel('g', 'Grade rantai', [['0', 'KI-K1'], ['1', 'KI-K2'], ['2', 'KI-K3']]),
      sel('stop', 'Chain stopper disetujui?', [['ya', 'Ada'], ['tidak', 'Tidak ada']]),
      sel('cmat2', 'Material cable lifter', [['cast_steel', 'Baja cor'], ['nodular', 'Besi nodular'], ['grey', 'Besi kelabu']]),
    ];
    rows = [
      ['Material cable lifter dan chain pulley', mv(cableLifterMaterial((v.cmat2 || '') as 'cast_steel' | 'nodular' | 'grey' | '', row ? Number(row[0]) : null, v.g ? ((Number(v.g) + 1) as 1 | 2 | 3) : null)) || 'isi data', 'Sec. 14 D.2.1.2'],
      ['Uji material komponen penerima tarikan rantai', 'Di bawah pengawasan BKI (Vol.V); rumah dan frame boleh Manufacturer Inspection Certificate; windlass rantai ≤ 14 mm cukup sertifikat pabrik', 'Sec. 14 D.2.2.1'],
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
      ['Kekuatan tarik material', `400–800 N/mm²${type === 'inter' && v.mat === 'alloy' ? ' (di atas 800 sampai di bawah 950 dengan persetujuan khusus)' : ''}${rm ? `; nilai ${rm} ${rm >= 400 && rm <= 800 ? 'masuk rentang' : type === 'inter' && v.mat === 'alloy' && rm > 800 && rm < 950 ? 'perlu persetujuan khusus BKI' : 'di luar rentang'}` : ''}`, 'Sec. 4 B.1, B.3'],
      ['Rm untuk hitungan Cw', max && type ? `maks. ${max} N/mm²${rm ? `; dipakai ${Math.min(rm, max)}` : ''}` : 'pilih jenis dan baja', 'Sec. 4 B.1'],
      [type === 'prop' ? 'Radius fillet flange belakang propeller shaft' : 'Radius fillet flange', d && type ? `min. ${Math.ceil(d * (type === 'prop' ? 0.125 : 0.08))} mm (${type === 'prop' ? '12,5' : '8'} % d)` : 'isi data', 'Sec. 4 D.1'],
      ['Bagian berbeban dinamik (poros, baut kopling)', 'Baja quenched and tempered dengan Rm > 500 N/mm²', 'Sec. 4 B.1'],
      ['Rm di atas batas hitung', 'Dimensi dari rumus (1) dan (2) tidak boleh dikurangi karena Rm yang lebih tinggi', 'Sec. 4 B.1'],
      ['Baja paduan intermediate shaft dengan 800 < Rm < 950', 'Persetujuan khusus BKI: uji kelelahan torsi bertakik dan tak bertakik (Tabel 4.1)', 'Sec. 4 B.3'],
      ['Pengujian material', 'Semua bagian penerus torsi, termasuk shaft liner logam, diuji menurut Vol.V dan Vol.VI', 'Sec. 4 B.2'],
      ['NDT (MT/PT dan UT)', 'Poros propeller, intermediate, dan thrust: VT; MT atau PT bila diameter ≥ 100 mm; UT bila diameter ≥ 200 mm. Zona dan batas terima: Guidance for Marine Industry (Pt.1, Vol.AC) Sec. 4 R-68 (belum dimasukkan)', 'Vol.V Sec. 6 I'],
      ['Visual dan dimensi', 'Sesuai gambar disetujui, permukaan fillet halus', 'Sec. 4 D.1'],
      ['Mur baut kopling dan mur poros', 'Terkunci', 'Sec. 4 D.4.6'],
    ];
  } else if (id === 'C-M05E') {
    const pc = n('pc'), pd = n('pw'), di = n('di');
    inputs = [inp('pc', 'Tekanan desain pc (bar)'), inp('pw', 'MAWP (bar)'), inp('di', 'Diameter dalam Di (mm)')];
    rows = [
      ['Uji material disaksikan BKI', pd && di ? `p × Di = ${Math.round(pd * di)}: ${pd * di > 20000 ? 'wajib (> 20.000)' : 'tidak wajib (≤ 20.000)'}` : 'isi data', 'Sec. 14 F.2.2'],
      ['Uji tekan', hydraulicComponentTestPressure(pc) ? `${bar(hydraulicComponentTestPressure(pc)?.bar ?? null)}. ${hydraulicComponentTestPressure(pc)?.basis}` : 'isi data', 'Sec. 14 A.6.2'],
      ['Uji kekedapan', 'Tidak bocor', 'Sec. 14 A.6.2'],
      ['NDT sambungan las (MT/PT dan UT)', 'Batas imperfeksi las baja menurut ISO 5817 level B, C, atau D mengikuti gambar yang disetujui. Tingkat penerimaan: RT ISO 10675-1 level 1, 2, 3; MT dan PT level 2X (B, C) atau 3X (D); UT ISO 11666 dengan Tabel 10.7', 'Vol.VI Sec. 10 G.2.1, K sampai N; Annex F'],
      ['Material silinder', 'Baja, baja cor, atau besi nodular (matriks dominan ferit); komponen penerus daya utama baja atau baja cor menurut Vol.V', 'Sec. 14 F.2.1.1'],
      ['Pipa hidrolik', 'Baja seamless atau las memanjang; pipa tekan DN > 50 diuji di bawah pengawasan BKI (sertifikat A, Tabel 11.3)', 'Sec. 14 F.2.1.2, F.2.2'],
      ['Dinding valve, fitting, pompa, motor yang bertekanan', 'Mengikuti Sec. 11 B', 'Sec. 14 F.2.1.3'],
    ];
  } else if (id === 'C-M09E') {
    const cm = peripheralSpeed(n('cd'), n('cn'));
    inputs = [
      sel('ck', 'Jenis kopling', [['main', 'Propulsi utama'], ['genset', 'Penggerak generator'], ['aux', 'Mesin bantu esensial lain']]),
      sel('cmat', 'Material', (Object.keys(COUPLING_MATERIAL_LABEL) as CouplingMaterial[]).map((k) => [k, COUPLING_MATERIAL_LABEL[k]] as [string, string])),
      sel('ext', 'Komponen luar berbeban ringan?', [['ya', 'Ya'], ['tidak', 'Tidak']]),
      inp('cd', 'Diameter clamp atau mangkuk (mm)'), inp('cn', 'Putaran (rpm)'),
    ];
    rows = [
      ['Kopling fleksibel: type approval', 'Uji torsi rata-rata yang diizinkan, torsi transien maks., torsi bolak-balik (dengan torsi rata-rata), kekakuan torsi; pada defleksi maks. bila mengontrol defleksi', 'Vol.W Sec. 3 N Tabel 3.13'],
      ['Material kopling', mv(couplingMaterialCheck({ kind: (v.ck || '') as CouplingKind | '', material: (v.cmat || '') as CouplingMaterial | '', speed: cm, externalLight: v.ext === 'ya' })), 'Sec. 5 B.1.2, B.1.4'],
      ['Crack detection (MT/PT) zona hardened dan shrinkage', 'Tanpa retak; Manufacturer Inspection Certificate', 'Sec. 5 (tooth coupling 1.4; clutch 4.4.1)'],
      ['Final inspection (propulsi, genset, thruster)', 'Diserahkan ke BKI', 'Sec. 5 (1.4; 4.4.1)'],
      ['Uji fungsi dan kekedapan clutch, bila relevan', 'Berfungsi, tidak bocor', 'Sec. 5 (4.4.1)'],
      ['Sea trial clutch', 'Berfungsi, disaksikan surveyor', 'Sec. 5 (4.4.2)'],
    ];
  } else if (id === 'C-M10E' || id === 'C-M11E') {
    const q = n('q'), g = n('g'), rpm = n('rpm'), z = n('z');
    const gs = peripheralSpeed(n('dw'), n('nw'));
    inputs = [
      inp('q', 'Faktor Q'), inp('g', 'Massa G (kg)'), inp('rpm', 'Putaran n (rpm)'), inp('z', 'Jumlah bidang z'),
      sel('gm', 'Material bagian', (Object.keys(GEAR_MATERIAL_LABEL) as GearMaterial[]).map((k) => [k, GEAR_MATERIAL_LABEL[k]] as [string, string])),
      sel('gp', 'Bagian', [['shaft', 'Poros'], ['pinion', 'Pinion'], ['wheelBody', 'Badan roda gigi']]),
      inp('dw', 'Diameter roda (mm)'), inp('nw', 'Putaran roda (rpm)'),
    ];
    rows = [
      ['Material roda gigi', mv(gearMaterialCheck({ material: (v.gm || '') as GearMaterial | '', part: (v.gp || 'wheelBody') as 'shaft' | 'pinion' | 'wheelBody', speed: gs })), 'Sec. 5 B.1.1, B.1.3'],
      ['Uji material komponen penerus torsi', 'Propulsi utama dan drive generator: uji menurut Vol.V. Mesin bantu esensial lain: bukti material, boleh Manufacturer Inspection Certificate pabrik baja', 'Sec. 5 B.2'],
      ['NDT tempa roda gigi', 'Roda gigi, poros gigi, pinion, dan rim roda: VT; MT atau PT; UT bila diameter ≥ 200 mm. Zona dan batas terima: Vol.AC Sec. 4 R-68 (belum dimasukkan)', 'Vol.V Sec. 6 D.7.8, I'],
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
    const hvText = n('ui') === null ? 'isi data' : hv ? `${hv.volts} V AC, 1 menit${v.ta === 'ya' ? ` (rutin type-approved boleh 85 %: ${hv.routineTypeApproved} V)` : ''}` : switchboardOutOfRangeText(n('ui') as number, v.dc === 'ya');
    rows = [
      ['Komponen utama punya Type Approval', 'Breaker, load switch, disconnect switch, fuse ke busbar utama; pelindung generator', 'Vol.IV Sec. 5 H.1'],
      ['Visual dan dimensi', 'Sesuai gambar disetujui; komponen dan material sesuai Rules', 'Vol.IV Sec. 5 H.2.3.1'],
      ['Uji fungsi menurut test plan', 'Berfungsi', 'Vol.IV Sec. 5 H.2.3.2'],
      ['Uji tegangan tinggi', hvText, `Vol.IV ${hv?.basis ?? ((n('ui') ?? 0) > 1000 && v.dc !== 'ya' ? 'Sec. 8 D.2.3' : 'Sec. 5 H.2.3.3')}`],
      ['Tahanan isolasi, tiap seksi uji', `≥ ${SWITCHBOARD_INSULATION.minMohm} MΩ, diukur DC ≥ ${SWITCHBOARD_INSULATION.testVoltageDcMin} V setelah uji tegangan`, 'Vol.IV Sec. 5 H.2.3.4'],
      ['Di kapal, konstruksi: proteksi', 'Proteksi terhadap benda asing dan air, proteksi sengatan listrik (pembumian), dan peralatan explosion-proof', 'Vol.IV Sec. 21 D.2.3'],
      ['Di kapal, konstruksi: jaringan kabel', 'Jalur, pemilihan dan pengikatan kabel, penetrasi kedap air dan api, pengukuran tahanan isolasi', 'Vol.IV Sec. 21 D.2.4'],
      ['Dock trial: switchgear', 'Akses; proteksi dari air dan minyak serta ventilasi; handrail, grating dan lantai isolasi di MSB/ESB; setting proteksi dan interlock; operasi manual genset', 'Vol.IV Sec. 21 D.3.4'],
      ['Dock trial: baterai', 'Pemasangan, ventilasi ruang atau boks baterai, charger, label peringatan', 'Vol.IV Sec. 21 D.3.3'],
      ['Dock trial: emergency remote shut-down', 'Fan kamar mesin, pompa bahan bakar, separator, blower boiler', 'Vol.IV Sec. 21 D.3.6'],
      ['Sea trial: daya dan kualitas jaringan', 'Daya utama dan darurat memadai; pemulihan setelah black-out; kualitas jaringan bila ada konverter semikonduktor', 'Vol.IV Sec. 21 D.4'],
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
      ['Stern tube cor: kekedapan sebelum dipasang', `${STERN_TUBE_TEST_BAR} bar, ditahan min. ${STERN_TUBE_TEST_HOLD_MIN} menit, kondisi finish machined`, 'Vol.III Sec. 4 E.2; waktu tahan: Vol.V Sec. 7 B.5.4'],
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
      ['Stern tube sealing device: type approval', 'Uji kinerja minimal 1.000 jam; suhu maks. 55 °C; konsumsi oli maks. 2 liter per hari (sistem oli); bongkar dan periksa dimensi, keausan, korosi', 'Vol.W Sec. 3 N Tabel 3.13'],
      ['Bearing belakang poros propeller: type approval', 'Uji karakteristik material, abrasi, beban kritis seizure, running test dengan tekanan bearing minimal 0,8 MPa (oli) atau 0,2 MPa (air)', 'Vol.W Sec. 3 N Tabel 3.13'],
    ];
  }
  const failed = rows.filter(([name]) => res[name] === 'TL').length;

  return (
    <div className="mb-3 text-xs">
      {inputs.length > 0 && <div className="mb-2 grid grid-cols-2 gap-1">{inputs}</div>}
      <table className="w-full table-fixed border-collapse">
        <colgroup><col /><col className="w-16" /></colgroup>
        <thead><tr>{[<>Pengujian (<i>test</i>), ketuk untuk batas terima</>, 'L/TL'].map((h, i) => <th key={i} className={`${TD} bg-slate-100 text-left`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(([name, req, ref]) => (
            <tr key={name}>
              <td className={TD}>
                <Fold title={<><span className="font-semibold">{name}</span><span className="block truncate text-[11px] font-normal text-teal-700">{req.split('. ')[0]}</span></>}>
                  <p>Batas terima (<i>acceptance criteria</i>): {req}</p>
                  <p className="text-[10px] text-slate-500">{/^Sec\./.test(ref) ? `Vol.III ${ref}` : ref}</p>
                </Fold>
              </td>
              <td className={TD}>
                <select aria-label={`Status ${name}`} className={STATUS_SELECT_CLS} value={res[name] ?? ''} onChange={(e) => setRes((o) => ({ ...o, [name]: e.target.value }))}>
                  <option value="">—</option><option>L</option><option>TL</option><option>N/A</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-1 font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} item tidak lulus (TL, <i>failed</i>)</p>
      <DraftBar
        restoredAt={draft.restoredAt}
        hasData={draft.hasData}
        onClear={draft.clearAll}
        fileBase={id}
        report={() => buildMachineryReport({ procedureTitle: title ?? id, heading: 'Vol.III Juli 2026', fields, v, rows, res, source: 'Rules for Machinery Installations (Pt.1, Vol.III), BKI edisi Juli 2026, dan volume yang dirujuk pada tiap baris' })}
      />
    </div>
  );
}
