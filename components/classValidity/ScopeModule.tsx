import React from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Card, Fold, Progress, CheckRow } from '../../components/classValidity/ui';
import { gasCarrierItems, roroItems, livestockItems, containerItems, craneItems } from '../../lib/classValidity/otherTypesScope';
import { fuelInstallItems } from '../../lib/classValidity/fuelInstallScope';
import { espItems } from '../../lib/classValidity/espGeneralScope';
import { bulkCarrierItems } from '../../lib/classValidity/bulkCarrierScope';
import { oilTankerItems } from '../../lib/classValidity/oilTankerScope';
import { dryCargoItems, type ScopeList } from '../../lib/classValidity/dryCargoScope';
import { ANNUAL, INTERMEDIATE, RENEWAL, DOCKING, MACHINERY, METHOD, applicability, renewalTables, SHAFT_SYS, NA_UNPROPELLED } from '../../lib/classValidity/surveyRules';
import { fmt, cx } from '../../lib/classValidity/dateUtils';
import { PLANS, CONN_LABEL, OPEN_CFG_LABEL, extensionRules, shaftView } from '../../lib/shaftRules';
import { CARGO_SYSTEM_TYPES } from '../../lib/vesselTypes';
import { roman } from '../../lib/surveyStatus';
import type { StatusCalc } from '../../lib/classValidity/statusCalc';
import type { Conn, OpenCfg, PlanKey } from '../../lib/shaftRules';
import type { Item, Sel, ShaftSys, Status, SurveyKey, TRow } from '../../lib/classValidity/surveyRules';

import { Button, Notice, Chip } from '../Controls';
export type ScopeProps = {
  A: StatusCalc;
  checks: Record<string, string>;
  setCheck: (id: string, v: string) => void;
  setChecks: Dispatch<SetStateAction<Record<string, string>>>;
  name: string;
  vType: string;
  sel: Sel;
  expiry: string;
  extension: string;
  yearBuilt: string;
  lastNo: number | null;
  propelled?: boolean;
  notation?: boolean; // notasi jangkar: tanpa notasi tidak ada rantai & chain locker
  shaftSys: ShaftSys;
  setShaftSys: Dispatch<SetStateAction<ShaftSys>>;
  shaftPlan: PlanKey | '';
  setShaftPlan: Dispatch<SetStateAction<PlanKey | ''>>;
  propConn: Conn | '';
  setPropConn: Dispatch<SetStateAction<Conn | ''>>;
  openCfg: OpenCfg | '';
  setOpenCfg: Dispatch<SetStateAction<OpenCfg | ''>>;
  dsBulk?: boolean; // lambung Bulk Carrier double skin (bila diatur dari halaman, dipakai juga oleh Memo)
  setDsBulk?: (v: boolean) => void;
  quick?: boolean; // mode cepat (tab Rumus): tanpa agenda/tanggal, jadi teks yang merujuk Year Built, expiry, dan tab Status disesuaikan
};

/** Mode cepat (tab Rumus → Scope): daftar acuan saja, tanpa status centang. */
const QuickCtx = React.createContext(false);
type RowProps = { title: string; desc?: string; meta?: string; chip?: string; value: string; onChange: (v: string) => void };
function Row(r: RowProps) {
  const quick = React.useContext(QuickCtx);
  if (!quick) return <CheckRow {...r} />;
  return (
    <li className="py-1.5">
      <p className="text-sm font-semibold leading-snug">
        {r.title}
        {r.chip && <span className="ml-2 rounded-md bg-teal-100 px-1.5 py-0.5 text-[11px] font-bold text-teal-800">{r.chip}</span>}
      </p>
      {(r.desc || r.meta) && <p className="text-xs leading-snug text-slate-500">{[r.desc, r.meta].filter(Boolean).join(' · ')}</p>}
    </li>
  );
}

/** MODUL 2 — checklist scope: hanya scope yang aktif; item N/A / NONE disembunyikan. */
export default function ScopeModule(p: ScopeProps) {
  const { A, checks, setCheck, setChecks, name, vType, sel, expiry, extension, yearBuilt, lastNo, shaftSys, setShaftSys, shaftPlan, setShaftPlan, propConn, setPropConn, openCfg, setOpenCfg } = p;
  const quick = !!p.quick;
  const [dsLocal, setDsLocal] = React.useState(false); // jenis lambung Bulk Carrier; tidak disimpan
  const dsBulk = p.dsBulk ?? dsLocal;
  const setDsBulk = p.setDsBulk ?? setDsLocal;
  const [gasFuel, setGasFuel] = React.useState(false); // kapal berbahan bakar gas/low flash point; tidak disimpan
  const age = A.age;
  const propelled = p.propelled !== false; // kapal tanpa penggerak: item kemudi, propeller, dan mesin penggerak disembunyikan
  const hasAnchor = !!p.notation; // tanpa notasi jangkar: item Anchors & Chain Cables (termasuk uji pemompaan chain locker) disembunyikan
  const rn = A.rn ?? 4;
  const t = renewalTables(Math.min(rn, 4), age, vType, propelled); // tabel scope: IV dan seterusnya memakai aturan yang sama
  const val = (id: string) => checks[id] ?? 'NOT CHECKED';
  const prog = (ids: string[]) => ({ total: ids.length, done: ids.filter((i) => val(i) !== 'NOT CHECKED').length, def: ids.filter((i) => val(i) === 'DEFICIENCY').length });
  const P = ({ ids }: { ids: string[] }) => {
    if (quick) return <span className="text-xs tabular-nums text-slate-500">{ids.length} item</span>;
    const p = prog(ids);
    return <Progress done={p.done} total={p.total} def={p.def} />;
  };
  const hiddenNote = (n: number) => n > 0 && <p className="mt-2 text-xs text-slate-600">{n} item tidak berlaku untuk {vType}/umur kapal — disembunyikan.</p>;
  
  const checklist = (id: string, items: Item[]) => {
    const all = items.map((it, i) => ({ it, id: `${id}-${i}`, ap: applicability(it.a, it.g, vType, age, it.x) }));
    if (vType === 'General Cargo')
      dryCargoItems(id as ScopeList, age, A.rn).forEach((it, j) => all.push({ it, id: `${id}-gc${j}`, ap: it.a }));
    if (gasFuel && vType !== 'Gas Carrier')
      fuelInstallItems(id as ScopeList).forEach((it, j) => all.push({ it, id: `${id}-fu${j}`, ap: it.a }));
    if (vType === 'Oil Tanker' || vType === 'Chemical Tanker' || vType === 'Bulk Carrier')
      espItems(id as ScopeList, age, A.rn).forEach((it, j) => all.push({ it, id: `${id}-es${j}`, ap: it.a }));
    if (vType === 'Bulk Carrier')
      bulkCarrierItems(id as ScopeList, age, A.rn, dsBulk).forEach((it, j) => all.push({ it, id: `${id}-bc${j}`, ap: it.a }));
    if (vType === 'Gas Carrier')
      gasCarrierItems(id as ScopeList, age, A.rn).forEach((it, j) => all.push({ it, id: `${id}-gs${j}`, ap: it.a }));
    if (vType === 'Ro-Ro Passenger Ship' || vType === 'Ro-Ro Cargo Ship')
      roroItems(id as ScopeList).forEach((it, j) => all.push({ it, id: `${id}-rr${j}`, ap: it.a }));
    if (vType === 'Container Ship')
      containerItems(id as ScopeList).forEach((it, j) => all.push({ it, id: `${id}-ct${j}`, ap: it.a }));
    if (vType === 'Crane Barge')
      craneItems(id as ScopeList).forEach((it, j) => all.push({ it, id: `${id}-cr${j}`, ap: it.a }));
    if (vType === 'Livestock Carrier')
      livestockItems(id as ScopeList).forEach((it, j) => all.push({ it, id: `${id}-ls${j}`, ap: it.a }));
    if (vType === 'Oil Tanker' || vType === 'Chemical Tanker')
      oilTankerItems(id as ScopeList, age, A.rn, vType === 'Chemical Tanker').forEach((it, j) => all.push({ it, id: `${id}-ot${j}`, ap: it.a }));
    const rows = all.filter((r) => r.ap !== 'N/A' && (propelled || !NA_UNPROPELLED.includes(r.it.s)) && (hasAnchor || r.it.s !== 'Anchors & Chain Cables'));
    return { rows, ids: rows.map((r) => r.id), hidden: all.length - rows.length };
  };
  const listOf = (rows: { it: Item; id: string; ap: string }[]) => (
    <ul className="divide-y divide-slate-100">
      {rows.map((r) => (
        <Row key={r.id} title={r.it.s} desc={r.it.t} meta={[r.ap, r.it.n].filter(Boolean).join(' · ')} value={val(r.id)} onChange={(v) => setCheck(r.id, v)} />
      ))}
    </ul>
  );
  const tableList = (rows: TRow[]) => {
    const live = rows.filter((r) => !['NONE', 'N/A', '—'].includes(r.scope));
    return { live, ids: live.map((r) => r.id), hidden: rows.length - live.length };
  };
  const tblUi = (live: TRow[]) => (
    <ul className="divide-y divide-slate-100">
      {live.map((r) => <Row key={r.id} title={r.item} chip={r.scope} meta={r.note} value={val(r.id)} onChange={(v) => setCheck(r.id, v)} />)}
    </ul>
  );
  
  const an = checklist('AN', ANNUAL);
  const inn = checklist('IN', INTERMEDIATE);
  const rnw = checklist('RN', RENEWAL);
  const dk = checklist('DK', DOCKING);
  const tank = tableList(t.tanks);
  const ut = tableList(t.ut);
  const air = tableList(t.air);
  const mach = MACHINERY.map((m, i) => ({ m, id: `M-${i}` })).filter((r) => r.m[3] !== 'N/A' || CARGO_SYSTEM_TYPES.includes(vType)).filter((r) => propelled || r.m[0] !== 'Propulsion');
  const systems = Array.from(new Set(mach.map((r) => r.m[0])));
  const nothing = !Object.values(A.active).some(Boolean);
  // Default tampilan ringkas: hanya kelompok aktif pertama yang terbuka; yang lain tertutup dengan lencana progres tetap terlihat.
  const GROUP_ORDER = ['annual', 'inter', 'renewal', 'shaft', 'docking', 'machinery'] as const;
  const firstOpen = GROUP_ORDER.find((k) => A.active[k]);
  const groupIds: Partial<Record<(typeof GROUP_ORDER)[number], string[]>> = {
    annual: an.ids, inter: inn.ids, renewal: [...tank.ids, ...ut.ids, ...air.ids, ...rnw.ids], docking: dk.ids, machinery: mach.map((r) => r.id),
  };
  const groupProg = (k: (typeof GROUP_ORDER)[number]) => { const ids = groupIds[k]; return ids && ids.length ? (quick ? `${ids.length}` : `${ids.filter((i) => val(i) !== 'NOT CHECKED').length}/${ids.length}`) : ''; };
  // judul "Annual" hanya dipakai bila Annual memang dipilih atau pada kasus khusus (reinstatement A/C/D)
  const annualNamed = (['A1', 'A2', 'A3', 'A4', 'A5'] as SurveyKey[]).some((k) => sel[k]) || A.c === 'A' || A.c === 'C' || A.c === 'D';
  
  return (
    <QuickCtx.Provider value={quick}>
      <Card title="Scope Aktif" sub={`${name || 'Kapal'} · ${vType} · ${age ?? '—'} th · ${A.rnLabel}`}
        right={quick ? undefined : <Button onClick={() => {
          const confirmed = window.confirm('Reset seluruh hasil checklist pada agenda ini? Tindakan ini tidak dapat dibatalkan.');
          if (confirmed) setChecks({});
        }} size="sm">Reset checklist</Button>}>
        {vType !== 'Gas Carrier' && (
          <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={gasFuel} onChange={(e) => setGasFuel(e.target.checked)} /> Berbahan bakar gas / low flash point (Sec. 3.C)
          </label>
        )}
        {vType === 'Bulk Carrier' && (
          <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={dsBulk} onChange={(e) => setDsBulk(e.target.checked)} /> Double skin (Sec. 4-I.F); kosong = single skin (4-I.E)
          </label>
        )}
        <div className="flex flex-wrap gap-2 text-xs">
          {nothing && <span className="text-slate-500">{p.quick ? 'Pilih survei di atas.' : 'Pilih survei di tab Status.'}</span>}
          {([['annual', 'Annual'], ['inter', 'Intermediate'], ['renewal', 'Renewal'], ['docking', 'Docking'], ['shaft', 'Propeller Shaft'], ['machinery', 'Mesin & Utilitas']] as const)
            .filter(([k]) => A.active[k] && (k !== 'annual' || annualNamed))
            .map(([k, l]) => <span key={k} className="rounded-full bg-teal-100 px-3 py-1 font-semibold text-teal-800">{l}{groupProg(k) && <span className="ml-1.5 font-normal text-teal-700">{groupProg(k)}</span>}</span>)}
        </div>
        {A.c && (
          <Notice tone="success" size="xs" className="mt-3">
            <p className="font-bold">Reinstatement — {A.caseTitle[A.c]}</p>
            <p className="mt-1">{A.reinst[A.c][0]}</p>
            <p className="mt-1 font-semibold">{A.reinst[A.c][1]}</p>
          </Notice>
        )}
        {A.active.renewal && p.quick && <p className="mt-3 text-xs text-slate-600">Tangki, UT, dan air pipe head mengikuti umur {age ?? '—'} tahun, <b>{A.rnLabel}</b>. Aturan scope tangki/UT mengikuti tabel &quot;IV dan seterusnya&quot; untuk Renewal IV ke atas.</p>}
        {A.active.renewal && !p.quick && <p className="mt-3 text-xs text-slate-600">Tangki, UT, dan air pipe head dihitung otomatis dari Year Built {yearBuilt} dan expiry {fmt(A.exp)} → umur {age ?? '—'} tahun, <b>{A.rnLabel}</b>{A.rnBumped ? ` (naik karena Renewal sebelumnya ke-${roman(lastNo ?? 0)})` : ''}. Aturan scope tangki/UT mengikuti tabel &quot;IV dan seterusnya&quot; untuk Renewal IV ke atas.</p>}
        {sel.INT && sel.REN && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Intermediate & Renewal tidak boleh dikreditkan bersamaan.</p>}
      </Card>
  
      {A.active.annual && (
        <Fold
          title={annualNamed ? 'Annual Survey' : 'Pemeriksaan dasar'}
          sub={annualNamed ? 'Hull, safety, mesin, listrik, fire-fighting' : 'Cakupan Intermediate/Renewal memperluas pemeriksaan dasar ini. Annual yang belum dikerjakan tetap harus dikerjakan terpisah.'}
          right={<P ids={an.ids} />}
          open={firstOpen === 'annual'}
        >
          {listOf(an.rows)}{hiddenNote(an.hidden)}
        </Fold>
      )}
      {A.active.inter && (
        <Fold title="Intermediate Survey" sub="Tambahan di atas Annual" right={<P ids={inn.ids} />} open={firstOpen === 'inter'}>
          {listOf(inn.rows)}{hiddenNote(inn.hidden)}
        </Fold>
      )}
  
      {A.active.renewal && (
        <>
          <Fold title={`Renewal — Tangki (${A.rnLabel})`} sub="Pemeriksaan internal & pressure test" right={<P ids={tank.ids} />} open={firstOpen === 'renewal'}>
            {tblUi(tank.live)}{hiddenNote(tank.hidden)}
            {!quick && <p className="mt-2 text-xs text-slate-600">Peak tank (semua jenis) diperiksa internal di setiap Renewal. Bila hanya sebagian tangki FO/LO/FW yang dipilih, tangki yang diperiksa harus bergantian dari Renewal ke Renewal (Tabel 3.3, catatan 2). Tabel berlaku untuk tangki tipe integral/struktural.</p>}
          </Fold>
          <Fold title={`Renewal — UT Thickness (${A.rnLabel})`} sub="Lokasi pengukuran minimum" right={<P ids={ut.ids} />}>
            {tblUi(ut.live)}{hiddenNote(ut.hidden)}
          </Fold>
          {(air.live.length > 0 || age === null) && (
            <Fold title="Renewal — Air Pipe Heads" sub={`Umur ${age ?? '—'} tahun`} right={<P ids={air.ids} />}>
              {tblUi(air.live)}
              {!quick && <p className="mt-2 text-xs text-slate-500">Tabel 3.4 BKI mengacu nomor Renewal (I: umur ≤ 5, II: 5–10, III+: &gt; 10); di sini ditentukan dari umur kapal. Hasilnya sama kecuali nomor Renewal &ldquo;naik&rdquo; (jarang). Pemilihan head diserahkan kepada Surveyor, yang dapat meminta head lain diperiksa. Pengecualian dapat dipertimbangkan bila ada bukti kuat head sudah diganti sejak Renewal terakhir.</p>}
            </Fold>
          )}
          <Fold title="Renewal — Item Umum" sub="Hull, jangkar, struktur, sertifikat" right={<P ids={rnw.ids} />}>
            {listOf(rnw.rows)}{hiddenNote(rnw.hidden)}
          </Fold>
        </>
      )}
  
      {A.active.shaft && (() => {
        const sv = shaftView(shaftSys, propConn, openCfg, shaftPlan);
        const plan = sv.plan ? PLANS[sv.plan] : null;
        const isExt = sv.plan === 'E25' || sv.plan === 'E1' || sv.plan === 'E3';
        const sid = (k: string) => `PS-${sv.plan}-${k}`;
        const qid = (k: string) => `PQ-${sv.plan}-${k}`;
        const ids = [...sv.scope.map((x) => sid(x.k)), ...sv.prereq.map((x) => qid(x.k))];
        const step = (n: number, t: string) => <p className="mb-2 mt-4 text-xs font-bold text-slate-700"><span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-xs text-white">{n}</span>{t}</p>;
        const ext = extensionRules(shaftSys);
        return (
          <Fold title="Propeller Shaft Survey" sub="Ikuti langkah 1–3; checklist menyesuaikan pilihan Anda" right={plan ? <P ids={ids} /> : undefined} open={firstOpen === 'shaft'}>
            {step(1, 'Sistem pelumasan poros')}
            <div className="flex flex-wrap gap-2">
              {SHAFT_SYS.map(([k, l]) => <Chip key={k} onClick={() => setShaftSys(k)} selected={shaftSys === k}>{l}</Chip>)}
            </div>

            {step(2, 'Tipe sambungan propeller')}
            <div className="flex flex-wrap gap-2">
              {(['flanged', 'keyless', 'keyed'] as Conn[]).map((c) => <Chip key={c} onClick={() => setPropConn(c)} selected={propConn === c}>{CONN_LABEL[c]}</Chip>)}
            </div>
            {shaftSys === 'open' && (
              <div className="mt-3">
                <p className="mb-2 text-xs font-semibold text-slate-600">Konfigurasi poros (menentukan interval)</p>
                <div className="space-y-2">
                  {(['five', 'three'] as OpenCfg[]).map((c) => (
                    <button key={c} onClick={() => setOpenCfg(c)} className={cx('block w-full rounded-xl border px-3 py-2 text-left text-xs font-semibold transition', openCfg === c ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-300 bg-white text-slate-600 hover:border-teal-500')}>
                      {c === 'five' ? '5 tahun — ' : '3 tahun — '}{OPEN_CFG_LABEL[c]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Notice tone="success" size="xs" className="mt-4">
              <p className="font-bold text-teal-900">{sv.intervalText}</p>
              {sv.methods.length > 0 && <p className="mt-1">Method yang boleh dipakai: <b>{sv.methods.map((m) => PLANS[m].title).join(', ')}</b></p>}
              {!propConn && <p className="mt-1">Pilih tipe sambungan propeller untuk melihat Method yang boleh dipakai.</p>}
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-slate-600">{sv.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </Notice>

            {propConn && (
              <>
                {step(3, 'Yang dikerjakan pada survei ini')}
                <p className="mb-1 text-xs font-semibold text-slate-600">Survei poros penuh</p>
                <div className="flex flex-wrap gap-2">
                  {sv.methods.map((m) => <Chip key={m} onClick={() => setShaftPlan(m)} selected={sv.plan === m}>{PLANS[m].title}</Chip>)}
                </div>
                <p className="mb-1 mt-3 text-xs font-semibold text-slate-600">Atau perpanjangan (extension)</p>
                <div className="flex flex-wrap gap-2">
                  {sv.exts.map((m) => <Chip key={m} onClick={() => setShaftPlan(m)} selected={sv.plan === m}>{PLANS[m].title}</Chip>)}
                </div>
                <details className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <summary className="cursor-pointer font-semibold">Apa itu extension?</summary>
                  <p className="mt-2 leading-relaxed">Extension adalah survei <b>ringan</b> untuk menunda jatuh tempo survei poros penuh, tanpa membongkar poros. Syaratnya prasyarat dokumen terpenuhi. Dilakukan sebaiknya dalam <b>1 bulan</b> dari tanggal jatuh tempo, dan masa perpanjangan dihitung dari tanggal jatuh tempo. Bila dilakukan lebih dari 1 bulan sebelum jatuh tempo, masa perpanjangan dihitung dari tanggal survei extension selesai.</p>
                  <ul className="mt-2 space-y-2">
                    {ext.map((e) => (
                      <li key={e.key} className="rounded-lg border border-slate-200 bg-white p-2">
                        <p className="font-semibold">{e.label}</p>
                        <p className="text-slate-600">{e.limit}</p>
                        {e.again !== '—' && <p className="text-slate-600">{e.again}</p>}
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )}

            {plan && (
              <div className="mt-4">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-sm font-bold">{plan.title}{isExt ? ' — extension' : ''}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{plan.brief}</p>
                </div>
                {sv.prereq.length > 0 && (
                  <>
                    <p className="mb-1 mt-4 text-xs font-bold text-slate-700">Prasyarat (harus terpenuhi dulu)</p>
                    <ul className="divide-y divide-slate-100">
                      {sv.prereq.map((x) => <Row key={x.k} title={x.t} value={val(qid(x.k))} onChange={(v) => setCheck(qid(x.k), v)} />)}
                    </ul>
                  </>
                )}
                <p className="mb-1 mt-4 text-xs font-bold text-slate-700">Lingkup survei</p>
                <ul className="divide-y divide-slate-100">
                  {sv.scope.map((x) => <Row key={x.k} title={x.t} value={val(sid(x.k))} onChange={(v) => setCheck(sid(x.k), v)} />)}
                </ul>
              </div>
            )}
          </Fold>
        );
      })()}

      {A.active.docking && (
        <Fold title="Docking / Bottom Survey" sub="Interval maksimum 36 bulan" right={<P ids={dk.ids} />} open={firstOpen === 'docking'}>
          {listOf(dk.rows)}{hiddenNote(dk.hidden)}
        </Fold>
      )}
  
      {A.active.machinery && (
        <Fold title="Class Renewal — Mesin & Utilitas" sub="Aktif otomatis saat Renewal / Case C / Case D" right={<P ids={mach.map((r) => r.id)} />} open={firstOpen === 'machinery'}>
          <div className="space-y-4">
            {systems.map((sys) => (
              <div key={sys}>
                <h3 className="text-xs font-bold text-slate-700">{sys}</h3>
                <ul className="divide-y divide-slate-100">
                  {mach.filter((r) => r.m[0] === sys).map((r) => (
                    <Row key={r.id} title={r.m[1]} meta={`${METHOD[r.m[2]]} · ${r.m[3] === 'N/A' ? 'IF FITTED' : r.m[3]}`} value={val(r.id)} onChange={(v) => setCheck(r.id, v)} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {hiddenNote(MACHINERY.length - mach.length)}
          {!quick && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            <p className="font-bold text-slate-700">Method / Source Notes</p>
            <p><b>Method 1:</b> Pemeriksaan visual dengan membuka sebagian/seluruhnya sesuai penilaian Surveyor; uji fungsi atau tekanan bila relevan.</p>
            <p><b>Method 2:</b> Pemeriksaan visual tanpa bongkar; performance test wajib; open-up bila dinilai perlu; verifikasi overhaul terakhir.</p>
            <p>(1) Fuel mencakup fuel oil, fuel gas, dan cairan low-flashpoint. (2) Lepas insulasi bila perlu untuk memudahkan inspeksi. (3) Sisi non-return valve dan pompa yang terpapar fluida korosif diperiksa dengan Method 1. (4) Exhaust gas hanya uji fungsi fan. (5) Inert gas berlaku apapun jenis gas/tujuan kecuali fire-fighting. (6) Gas turbine: verifikasi catatan overhaul onboard dan laporan general-overhaul; overhaul oleh OEM/OEM-authorized.</p>
            <p className="mt-1"><b>Catatan:</b> Tabel 3.5 hanya berlaku untuk kapal yang tidak menerapkan PMS / CMS / Continuous Machinery Survey (BKI Pt.1 Vol.I Sec.3, 1.3.6). Kapal yang memakai CMS mengikuti skema CMS-nya.</p>
          </div>}
        </Fold>
      )}
    </QuickCtx.Provider>
  );
}