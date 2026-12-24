'use client';

import React, { useState } from 'react';
import { Chip } from '../../Controls';
import { dateIn } from '../../classValidity/ui';
import CriteriaFold from '../../newbuilding/CriteriaFold';
import { num, parseD, fmt } from '../../../lib/classValidity/dateUtils';
import { todayIso } from '../../../lib/todayIso';
import {
  WELDING_CRITERIA, HEAT_COND_LABEL, MANDREL_LABEL, REVAL_LABEL, SHIP_KIND_LABEL, FRAME_LABEL,
  welderThickness, welderPipeDiameter, mandrelDiameter, welderDates, wpsTestPiece, wpsThickness, throatRangeSingle,
  heatInputLimit, HHI_NOT_FOR_550_PLUS, WELDING_AMENDMENT_NOTE, charpyReduced, testPositions, cruciformShear, CRUCIFORM_GRADE_LABEL,
  TEST_JOINT_LABEL, HHI_LABEL, wpsPositionRange, WPS_TEST_POSITIONS, WELD_POSITIONS,
  DOMESTIC_JOINT_LABEL, domesticTestPiece, domesticThickness, domesticDepositMax, domesticTestPositions,
} from '../../../lib/weldingRules';
import type { PlatePos, CruciformGrade, Range, MandrelMat, RevalOption, WeldMode, TestJoint, HhiKind, RunKind, JointKind, HeatCond, ShipKind, FrameKind, DomesticJoint } from '../../../lib/weldingRules';
import { Block, NumField, SelectField, Out, Note, Panel, nf } from '../parts';
import SubChips from './SubChips';
import TestPieceSketch from './TestPieceSketch';
import WeldPositions from './WeldPositions';
import WeldImperfections from './WeldImperfections';

const rng = (r: Range | null): string => (r ? (r.hi === null ? `≥ ${nf(r.lo)}` : `${nf(r.lo)} sampai ${nf(r.hi)}`) : '—');

/* ------------------------------------------------------------------ Welder (Sec. 3) */
function WelderPanel({ domestic }: { domestic: boolean }) {
  const [t, setT] = useState('');
  const [dia, setDia] = useState('');
  const [mat, setMat] = useState<MandrelMat>('steel');
  const [mt, setMt] = useState('');
  const [issue, setIssue] = useState('');
  const [opt, setOpt] = useState<RevalOption>(1);

  const tN = num(t);
  const today = parseD(todayIso()) as Date;
  const dates = welderDates(parseD(issue), opt, today);
  const expired = !!dates?.expiry && dates.expiry < today;

  return (
    <>
      {domestic && <Note>Kapal domestik: Bab 5 tidak mengubah ketentuan juru las (<i>welder</i>), sehingga Sec. 3 Rules for Welding tetap berlaku. Yang dilonggarkan hanya syarat welding supervisor (lihat tab WPS dan WPQR).</Note>}
      <Block title={<>Rentang kualifikasi juru las (<i>welder qualification range</i>)</>} formula="Tabel 3.10 (tebal deposit), Tabel 3.12 (diameter pipa), Tabel 3.1 (mandrel bend test)">
        <div className="grid grid-cols-2 gap-2">
          <NumField label={<>Tebal deposit benda uji (<i>test piece</i>) t</>} unit="mm" value={t} onChange={setT} />
          <Out label="Tebal yang terkualifikasi" value={rng(welderThickness(tN))} unit="mm" />
          <NumField label="Diameter luar pipa uji D" unit="mm" value={dia} onChange={setDia} />
          <Out label="Diameter yang terkualifikasi" value={rng(welderPipeDiameter(num(dia)))} unit="mm" />
        </div>
        {tN !== null && tN >= 12 && <p className="mt-2 text-xs text-slate-600">Benda uji 12 mm ke atas harus dilas minimal 3 lapis. Untuk multi-proses, t adalah tebal deposit tiap proses.</p>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <SelectField label="Material uji bend" value={mat} onChange={(v) => setMat(v as MandrelMat)}>
            {(Object.keys(MANDREL_LABEL) as MandrelMat[]).map((k) => (
              <option key={k} value={k}>
                {MANDREL_LABEL[k]}
              </option>
            ))}
          </SelectField>
          <NumField label="Tebal spesimen bend" unit="mm" value={mt} onChange={setMt} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Out label="Diameter mandrel" value={nf(mandrelDiameter(num(mt), mat))} unit="mm" />
        </div>
        <Note>Satu uji hanya berlaku untuk satu proses las. Butt mencakup fillet, tidak sebaliknya. Rentang posisi, grup filler, dan detail las ada di tabel acuan di bawah.</Note>
      </Block>

      <WeldPositions />

      <Block title={<>Tanggal sertifikat juru las (<i>welder certificate</i>)</>} formula="Ditandatangani tiap 6 bulan sejak terbit · revalidasi menurut opsi yang tertulis di sertifikat (Sec. 3 F)">
        <div className="flex flex-wrap gap-2">
          {([1, 2, 3] as RevalOption[]).map((o) => (
            <Chip key={o} selected={opt === o} onClick={() => setOpt(o)}>
              Opsi {o}
            </Chip>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-600">{REVAL_LABEL[opt]}</p>
        <label className="mt-2 block">
          <span className="mb-1 block text-xs font-semibold text-slate-600">Tanggal terbit sertifikat (<i>date of issue</i>)</span>
          {dateIn(issue, setIssue)}
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Out label="Tanda tangan berikutnya" value={dates ? fmt(dates.nextSign) : '—'} />
          {opt !== 3 && <Out label={opt === 1 ? 'Habis berlaku (uji ulang)' : 'Habis berlaku (revalidasi)'} value={dates?.expiry ? fmt(dates.expiry) : '—'} tone={expired ? 'bad' : 'idle'} />}
          {opt === 3 && <Out label="Verifikasi BKI paling lambat" value={dates?.verifyBy ? fmt(dates.verifyBy) : '—'} />}
          {opt === 2 && <Out label="Ambil dua las sejak" value={dates?.weldWindowFrom ? fmt(dates.weldWindowFrom) : '—'} />}
        </div>
        {expired && <p className="mt-2 text-xs text-red-700">Tanggal habis sudah lewat. Juru las perlu uji ulang (<i>retest</i>) atau revalidasi oleh BKI.</p>}
        <Note>Jeda mengelas lebih dari 6 bulan (seluruhnya, atau pada satu proses) mewajibkan uji ulang. Opsi 3 tidak punya tanggal habis, tetapi sertifikat harus tetap ditandatangani tiap 6 bulan dan sistem mutu welder galangan diverifikasi BKI.</Note>
      </Block>

      <Block title={<>Acuan juru las (<i>welder</i>) — Sec. 3</>}>
        <CriteriaFold bare set={WELDING_CRITERIA.welder} />
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ WPS dan WPQR, Seagoing (Sec. 4, Sec. 12.F) */
function WpsSeagoing() {
  const [mode, setMode] = useState<WeldMode>('manual');
  const [tj, setTj] = useState<TestJoint>('butt');
  const [tp, setTp] = useState('');
  const [hhi, setHhi] = useState<HhiKind>('none');
  const [pq, setPq] = useState<PlatePos[]>(['PC', 'PF']);
  const pr = wpsPositionRange(pq);
  const [joint, setJoint] = useState<JointKind>('butt');
  const [run, setRun] = useState<RunKind>('multi');
  const [tr, setTr] = useState('');
  const [down, setDown] = useState(false);
  const [th, setTh] = useState('');
  const [hi, setHi] = useState('');
  const [cond, setCond] = useState<HeatCond>('normal');
  const [cj, setCj] = useState('');
  const [cw, setCw] = useState<10 | 7.5 | 5>(10);
  const [cf, setCf] = useState('');
  const [csb, setCsb] = useState('');
  const [cwid, setCwid] = useState('35');
  const [cg, setCg] = useState<CruciformGrade>('normal');
  const cr = cruciformShear(num(cf), num(csb), num(cwid), cg);

  const piece = wpsTestPiece(num(tp), mode, tj);
  const trN = num(tr);
  const thick = wpsThickness(trN, run, joint, hhi, down);
  const heat = heatInputLimit(num(hi), cond);
  const heatWhy = heat === null ? '' : heat.by === 'ultra' ? 'Baja 890 dan 960: batas atas dan bawah masing-masing 10% dari heat input uji (9.10.4).' : heat.by === 'high' ? 'High heat input: hanya 10% di atas heat input uji.' : heat.by === 'pct' ? '25% di atas heat input uji.' : `Dibatasi ${cond === 'hsQT' ? '38,5' : '55'} kJ/cm.`;

  return (
    <>
      <Note>{WELDING_AMENDMENT_NOTE}</Note>
      <Block title={<>Benda uji (<i>test piece</i>) uji prosedur las</>} formula="Butt: lebar 2a · T-joint: lebar a · cruciform: angka tetap dari gambar (12.F.4.2.1 dan 12.F.4.3.1)">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TEST_JOINT_LABEL) as TestJoint[]).map((k) => (
            <Chip key={k} selected={tj === k} onClick={() => setTj(k)}>
              {TEST_JOINT_LABEL[k]}
            </Chip>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip selected={mode === 'manual'} onClick={() => setMode('manual')}>Manual / semi-otomatis</Chip>
          <Chip selected={mode === 'auto'} onClick={() => setMode('auto')}>Otomatis</Chip>
        </div>
        {tj !== 'cruciform' && (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <NumField label={<>Tebal pelat (<i>plate</i>) t</>} unit="mm" value={tp} onChange={setTp} />
          </div>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Out label={tj === 'butt' ? 'a (tiap sisi las)' : tj === 'tjoint' ? 'a (lebar pelat dasar)' : 'Flens tiap sisi web'} value={piece ? `≥ ${nf(piece.a)}` : '—'} unit="mm" />
          <Out label="Lebar total pelat dasar" value={piece ? `≥ ${nf(piece.width)}` : '—'} unit="mm" />
          <Out label="Panjang b minimum" value={piece ? `≥ ${nf(piece.length)}` : '—'} unit="mm" />
          {piece && piece.stem !== null ? <Out label="Tinggi web" value={`≥ ${nf(piece.stem)}`} unit="mm" /> : <Out label="Panjang pakai" value={piece && piece.usable !== null ? `≥ ${nf(piece.usable)}` : '—'} unit="mm" />}
        </div>
        {piece && <TestPieceSketch joint={tj} piece={piece} />}
        <Note>
          {tj === 'butt' && 'Batas minimum 150 mm (manual) atau 200 mm (otomatis) berlaku untuk a, setengah lebar di tiap sisi las, jadi lebar total 2a (Fig. 12.1). Ujung 50 mm di kedua sisi dibuang, jadi panjang pakai = b − 100 mm.'}
          {tj === 'tjoint' && 'Lebar pelat dasar a = 3t (min. 150) untuk manual dan otomatis; tidak dikali dua seperti butt. Tinggi web juga a (Fig. 12.7). Dilas satu sisi, satu posisi per test piece. Cukup untuk PA, PB, PD, PF pada pelat ber-shop primer.'}
          {tj === 'cruciform' && `Ukuran tidak bergantung pada t. ${mode === 'manual' ? 'Manual (Fig. 12.8, posisi PG): web ≥ 100 mm, panjang ≥ 350 mm.' : 'Otomatis (Fig. 12.9): web ≥ 150 mm, panjang ≥ 1000 mm, ujung 50 mm dibuang.'} Root gap fillet maks. 0,5 mm; throat sesuai produksi, maks. 0,5t.`}
          {' '}Untuk test piece yang jauh lebih pendek dari las produksi, las produksi pertama ikut diperiksa.
        </Note>
      </Block>

      <Block title={<>Rentang posisi las (<i>welding position</i>) pada WPS — baja</>} formula="12.F.9.6 · PF (heat input tertinggi) + PC (terendah) = semua posisi kecuali PG">
        <p className="text-xs font-semibold text-slate-600">Posisi yang dilas di PQR (boleh lebih dari satu):</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {WPS_TEST_POSITIONS.map((p) => (
            <Chip key={p} selected={pq.includes(p)} onClick={() => setPq((l) => (l.includes(p) ? l.filter((x) => x !== p) : [...l, p]))}>
              {p} · {WELD_POSITIONS[p].asme}
            </Chip>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2">
          <Out label="Posisi yang disetujui WPS" value={pr.covered.length ? pr.covered.join(', ') : '—'} tone={pr.allButPG ? 'ok' : 'idle'} />
        </div>
        {pr.allButPG && <p className="mt-2 text-xs font-semibold text-teal-800">Kombinasi 2G (PC) + 3G naik (PF) mencakup semua posisi kecuali vertikal turun (PG).{pq.includes('PG') ? ' PG ikut karena diuji juga.' : ' PG tetap harus diuji tersendiri.'}</p>}
        <Note>Satu posisi hanya berlaku untuk posisi itu; PC juga mencakup PA bila heat input sesuai 12.F.9.10. Kombinasi PF + PC berlaku karena keduanya umumnya posisi heat input tertinggi dan terendah; bila untuk proses tertentu tidak demikian, uji di posisi heat input tertinggi dan terendah yang sebenarnya. Bila WPQR tidak mendukung rentang posisi WPS, perlu test piece tambahan (12.F.10.3.5). Aluminium: satu posisi mencakup semua.</Note>
      </Block>

      <Block title={<>Rentang tebal (<i>thickness range</i>) yang disetujui WPS — baja</>} formula="Tabel 12.6 (hlm. 12-31)">
        <div className="flex flex-wrap gap-2">
          <Chip selected={joint === 'butt'} onClick={() => setJoint('butt')}>Butt dan T-joint</Chip>
          <Chip selected={joint === 'fillet'} onClick={() => setJoint('fillet')}>Fillet</Chip>
          <Chip selected={run === 'multi'} onClick={() => setRun('multi')}>Multi-run</Chip>
          <Chip selected={run === 'single'} onClick={() => setRun('single')}>Single-run</Chip>
          <Chip selected={down} onClick={() => setDown((d) => !d)}>Vertikal turun (PG)</Chip>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(HHI_LABEL) as HhiKind[]).map((k) => (
            <Chip key={k} selected={hhi === k} onClick={() => setHhi(k)}>
              {HHI_LABEL[k]}
            </Chip>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <NumField label="Tebal test piece t" unit="mm" value={tr} onChange={setTr} />
          <Out label="Tebal yang disetujui" value={rng(thick)} unit="mm" tone={thick ? 'ok' : 'idle'} />
        </div>
        {trN !== null && thick === null && <p className="mt-2 text-xs text-slate-600">{trN <= 3 ? 'Tabel 12.6 dimulai dari t di atas 3 mm.' : 'Tabel 12.6 tidak memuat single-run untuk t di atas 100 mm.'}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <NumField label="Throat fillet uji a (single-run)" unit="mm" value={th} onChange={setTh} />
          <Out label="Throat yang disetujui" value={rng(throatRangeSingle(num(th), hhi))} unit="mm" />
        </div>
        <Note>Throat 0,75a sampai 1,5a hanya untuk fillet single-run; multi-run tanpa batasan (12.F.9.5.2). High heat input (catatan 2 dan 8): butt single-run 0,7t sampai 1,0t atau 1,2t; fillet single-run pelat tanpa notasi 0,7t sampai 1,0t; batas atas throat 1,0a atau 1,2a. Pelat berbeda tebal: tebal yang lebih kecil menentukan. Las vertikal turun (PG): tebal uji adalah batas atas. Fillet yang dikualifikasi lewat uji butt: rentang throat dari tebal deposit.</Note>
      </Block>

      <Block title={<>Batas masukan panas (<i>heat input</i>) yang disetujui</>} formula="Atas: 25% di atas heat input uji atau 55 kJ/cm (QT: 38,5), mana lebih kecil · high heat input: 10% · bawah: 25% di bawah · 890/960: ±10% (12.F.9.10)">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(HEAT_COND_LABEL) as HeatCond[]).map((k) => (
            <Chip key={k} selected={cond === k} onClick={() => setCond(k)}>
              {HEAT_COND_LABEL[k]}
            </Chip>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <NumField label="Heat input saat uji" unit="kJ/cm" value={hi} onChange={setHi} />
          <Out label="Batas atas disetujui" value={nf(heat?.limit ?? null)} unit="kJ/cm" tone={heat ? 'ok' : 'idle'} />
          <Out label="Batas bawah disetujui" value={nf(heat?.lower ?? null)} unit="kJ/cm" tone={heat ? 'ok' : 'idle'} />
        </div>
        {heat && <p className="mt-2 text-xs text-slate-600">{heatWhy}</p>}
        {heat && heat.high && cond !== 'normal' && <p className="mt-2 text-xs font-semibold text-amber-800">{HHI_NOT_FOR_550_PLUS}</p>}
        <Note>High heat input: di atas 50 kJ/cm, atau di atas 35 kJ/cm untuk kondisi QT kekuatan 420 N/mm² ke atas. Pada pelat bernotasi high heat input, nilai di atas tidak boleh melebihi notasi pelat yang dipakai di produksi. Merek bahan las (<i>consumable</i>) tidak boleh diganti pada high heat input.</Note>
      </Block>

      <Block title={<>Energi Charpy untuk spesimen kecil (<i>subsize specimen</i>)</>} formula="Tabel 12.3: 10×7,5 → 5/6 · 10×5 → 2/3 dari nilai syarat">
        <div className="flex flex-wrap gap-2">
          {([10, 7.5, 5] as const).map((w) => (
            <Chip key={w} selected={cw === w} onClick={() => setCw(w)}>
              {w === 10 ? 'Penuh (10×10)' : `10×${String(w).replace('.', ',')}`}
            </Chip>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <NumField label="Energi syarat (Tabel 12.2)" unit="J" value={cj} onChange={setCj} />
          <Out label="Syarat untuk specimen ini" value={nf(charpyReduced(num(cj), cw))} unit="J" />
        </div>
        <Note>Specimen selebar tebal pelat (maks. 7,5 atau 5 mm) dipakai bila tebal di bawah 10 mm. Tebal di bawah 5 mm umumnya tanpa uji Charpy.</Note>
      </Block>

      <Block title={<>Kuat tarik-geser (<i>tensile shear strength</i>) spesimen <i>cruciform</i></>} formula="F / (SB × lebar) · SB = a1 + a2 atau a3 + a4 sesuai sisi patah (Fig. 12.13, Tabel 12.4)">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(CRUCIFORM_GRADE_LABEL) as CruciformGrade[]).map((k) => (
            <Chip key={k} selected={cg === k} onClick={() => setCg(k)}>
              {CRUCIFORM_GRADE_LABEL[k]}
            </Chip>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <NumField label="Beban patah F" unit="kN" value={cf} onChange={setCf} />
          <NumField label="Throat SB" unit="mm" value={csb} onChange={setCsb} />
          <NumField label="Lebar spesimen" unit="mm" value={cwid} onChange={setCwid} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Out label="Kuat tarik-geser" value={nf(cr?.strength ?? null, 0)} unit="N/mm²" tone={cr ? (cr.ok ? 'ok' : 'bad') : 'idle'} />
          <Out label="Minimum Tabel 12.4" value={cr ? `≥ ${cr.min}` : '—'} unit="N/mm²" />
        </div>
        <Note>Ukur throat a1 sampai a4 dan lebar spesimen (sekitar 35 mm) sebelum ditarik. SB diambil dari pasangan las di sisi yang patah. Satu set berisi 3 spesimen; bandingkan hasil tiap spesimen dengan minimum.</Note>
      </Block>

      <Block title="Acuan WPS dan WPQR (Sec. 4 dan 12.F)">
        <CriteriaFold bare set={WELDING_CRITERIA.wps} />
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Inspeksi dan mutu las, Seagoing (Sec. 12.I) */
function InspectSeagoing() {
  const [L, setL] = useState('');
  const [B, setB] = useState('');
  const [H, setH] = useState('');
  const [ship, setShip] = useState<ShipKind>('dry');
  const [frame, setFrame] = useState<FrameKind>('transverse');
  const [reduce, setReduce] = useState(false);
  const r = testPositions({ L: num(L), B: num(B), H: num(H), ship, frame, reduce70: reduce });

  return (
    <>
      <Block title={<>Jumlah titik uji NDT (<i>test positions</i>), grade 1 dan 2</>} formula="A = 0,8 · AL · cp · (AB·cB + AH·cH) · AL = L/(16·a0) · a0 = L/500 + 0,48 (maks. 1,5) · AB = B/2,5 · AH = H/2,5">
        <div className="grid grid-cols-3 gap-2">
          <NumField label={<>Panjang (<i>length</i>) L</>} unit="m" value={L} onChange={setL} />
          <NumField label={<>Lebar (<i>breadth</i>) B</>} unit="m" value={B} onChange={setB} />
          <NumField label={<>Tinggi geladak (<i>depth</i>) H</>} unit="m" value={H} onChange={setH} />
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <SelectField label="Tipe kapal (cB, cH)" value={ship} onChange={(v) => setShip(v as ShipKind)}>
            {(Object.keys(SHIP_KIND_LABEL) as ShipKind[]).map((k) => (
              <option key={k} value={k}>
                {SHIP_KIND_LABEL[k]}
              </option>
            ))}
          </SelectField>
          <SelectField label={<>Sistem gading (<i>framing system</i>), cp</>} value={frame} onChange={(v) => setFrame(v as FrameKind)}>
            {(Object.keys(FRAME_LABEL) as FrameKind[]).map((k) => (
              <option key={k} value={k}>
                {FRAME_LABEL[k]}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="mt-2">
          <Chip selected={reduce} onClick={() => setReduce(!reduce)}>Tanpa bukti kekuatan memanjang khusus (70%)</Chip>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Out label="Jumlah titik uji A" value={nf(r?.A ?? null, 1)} tone={r ? 'ok' : 'idle'} />
          <Out label="Grade 1 (sekitar 2/3)" value={nf(r?.grade1 ?? null, 1)} />
          <Out label="Grade 2 (sekitar 1/3)" value={nf(r?.grade2 ?? null, 1)} />
        </div>
        <Note>Satu titik adalah film radiografi 480 mm; bila diganti UT, 1 m las per titik. Pembulatan dan distribusi akhir disepakati dengan Surveyor dan dicatat di inspection schedule. Pengurangan 70% untuk kapal tanpa bukti kekuatan memanjang khusus (umumnya di bawah 65 m) harus disepakati dengan BKI. Tongkang dan ponton dengan daerah layar terbatas mengacu Peraturan Kapal Domestik (Pt.8 Vol.I) Bab 5: pilih rezim Domestik di atas.</Note>
      </Block>

      <WeldImperfections />

      <Block title={<>Acuan inspeksi dan mutu las (<i>weld inspection and quality</i>) — Sec. 12.I</>}>
        <CriteriaFold bare set={WELDING_CRITERIA.inspect} />
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ WPS dan WPQR, Domestik (Pt.8 Vol.I Bab 5) */
function WpsDomestic() {
  const [kind, setKind] = useState<DomesticJoint>('plate');
  const [t, setT] = useState('');
  const [s, setS] = useState('');
  const piece = domesticTestPiece(kind);
  const tN = num(t);
  const parent = domesticThickness(tN);
  const dep = domesticDepositMax(tN, num(s));

  return (
    <>
      <Block title={<>Sampel uji prosedur (<i>procedure test</i>) — ISO 15614-1 Level 1</>} formula="Gbr. 5.1 sampai 5.3 (hlm. 5-2 dan 5-3)">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(DOMESTIC_JOINT_LABEL) as DomesticJoint[]).map((k) => (
            <Chip key={k} selected={kind === k} onClick={() => setKind(k)}>
              {DOMESTIC_JOINT_LABEL[k]}
            </Chip>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Out label="a minimum (tiap sisi las)" value={`≥ ${nf(piece.a)}`} unit="mm" />
          <Out label="b minimum" value={piece.b === null ? 'tidak ada' : `≥ ${nf(piece.b)}`} unit={piece.b === null ? undefined : 'mm'} />
        </div>
        <Note>Berbeda dengan seagoing: ukuran tidak bergantung pada tebal atau jenis las. Pipa: a minimal 150 mm dan D adalah diameter luar pipa. Ujung pelat dibuang 25 mm saat spesimen diambil (Gbr. 5.4 dan 5.6).</Note>
      </Block>

      <Block title={<>Rentang tebal las tumpul (<i>butt weld</i>) yang dikualifikasi</>} formula="Tabel 5.2 (hlm. 5-5)">
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Tebal sampel uji t" unit="mm" value={t} onChange={setT} />
          <NumField label="Tebal deposit per proses s" unit="mm" value={s} onChange={setS} />
          <Out label={<>Tebal material induk (<i>parent material</i>)</>} value={rng(parent)} unit="mm" tone={parent ? 'ok' : 'idle'} />
          <Out label="Deposit maksimal" value={nf(dep)} unit="mm" />
        </div>
        {tN !== null && parent === null && <p className="mt-2 text-xs text-slate-600">Tabel 5.2 memuat t di atas 3 mm sampai 150 mm.</p>}
        <Note>Baris 3 &lt; t ≤ 12 memakai 0,5t (minimal 3 mm) sampai 2t, sama dengan Rules for Welding Tabel 12.6. Butt dan fillet mengkualifikasi semua ukuran fillet dan semua tebal.</Note>
      </Block>

      <Block title="Acuan WPS dan WPQR (Domestik Bab 5)">
        <CriteriaFold bare set={WELDING_CRITERIA.domWps} />
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Inspeksi dan mutu las, Domestik */
function InspectDomestic() {
  const [L, setL] = useState('');
  const [B, setB] = useState('');
  const [H, setH] = useState('');
  const r = domesticTestPositions(num(L), num(B), num(H));
  return (
    <>
      <Block title={<>Jumlah titik uji NDT (<i>test positions</i>) — domestik</>} formula="A = L (B + H) / 46,5 · L = Lpp · H diukur pada L/2 (Bab 5 B.3.1)">
        <div className="grid grid-cols-3 gap-2">
          <NumField label="Lpp" unit="m" value={L} onChange={setL} />
          <NumField label={<>Lebar (<i>breadth</i>) B</>} unit="m" value={B} onChange={setB} />
          <NumField label="Tinggi H" unit="m" value={H} onChange={setH} />
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Out label="Jumlah minimum posisi uji A" value={nf(r?.A ?? null, 1)} tone={r ? 'ok' : 'idle'} />
          <Out label="Grade 1 (2/3)" value={nf(r?.grade1 ?? null, 1)} />
          <Out label="Grade 2 (1/3)" value={nf(r?.grade2 ?? null, 1)} />
        </div>
        <Note>Pembagian grade mengikuti Rules for Welding Tabel 12.10 (lihat acuan Seagoing di bawah). Pengurangan dapat dipertimbangkan untuk las otomatis dengan mutu konsisten. Pembulatan dan distribusi akhir disepakati dengan Surveyor.</Note>
      </Block>

      <WeldImperfections />

      <Block title="Acuan inspeksi domestik (Bab 5 B.3)">
        <CriteriaFold bare set={WELDING_CRITERIA.domInspect} />
      </Block>

      <Block title={<>Acuan <i>Seagoing</i> yang tetap berlaku — Sec. 12.I</>}>
        <CriteriaFold bare set={WELDING_CRITERIA.inspect} />
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Kontainer */
type Sub = 'welder' | 'wps' | 'inspect';
const SUBS: { key: Sub; label: string }[] = [
  { key: 'welder', label: 'Welder (Sec. 3)' },
  { key: 'wps', label: 'WPS dan WPQR' },
  { key: 'inspect', label: 'Inspeksi dan mutu las' },
];
type Regime = 'seagoing' | 'domestic';

export default function WeldingGroup() {
  const [sub, setSub] = useState<Sub>('welder');
  const [regime, setRegime] = useState<Regime>('seagoing');
  const sea = regime === 'seagoing';
  return (
    <div className="space-y-3">
      <div>
        <div className="flex flex-wrap gap-2">
          <Chip selected={sea} onClick={() => setRegime('seagoing')}>Seagoing (Rules for Welding)</Chip>
          <Chip selected={!sea} onClick={() => setRegime('domestic')}>Domestik (Pt.8 Vol.I Bab 5)</Chip>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">Pilih sesuai peraturan yang berlaku untuk kapal. Bab 5 Domestik mengubah uji prosedur, rentang tebal, dan jumlah titik NDT; ketentuan juru las (<i>welder</i>) tetap mengikuti Sec. 3.</p>
      </div>
      <SubChips items={SUBS} value={sub} onChange={setSub} />
      <Panel show={sub === 'welder'}>
        <WelderPanel domestic={!sea} />
      </Panel>
      <Panel show={sub === 'wps' && sea}>
        <WpsSeagoing />
      </Panel>
      <Panel show={sub === 'wps' && !sea}>
        <WpsDomestic />
      </Panel>
      <Panel show={sub === 'inspect' && sea}>
        <InspectSeagoing />
      </Panel>
      <Panel show={sub === 'inspect' && !sea}>
        <InspectDomestic />
      </Panel>
    </div>
  );
}
