'use client';

import React from 'react';
import { DeviceNote, useDraftState } from './checklistPersist';

/** Vol.V Juli 2026 Tabel 12.1: [massa kg, beban uji kN]. */
export const ANCHOR: number[][] = [[50,23.2],[55,25.2],[60,27.1],[65,28.9],[70,30.7],[75,32.4],[80,33.9],[90,36.3],[100,39.1],[120,44.3],[140,49],[160,53.3],[180,57.4],[200,61.3],[225,65.8],[250,70.4],[275,74.9],[300,79.5],[325,84.1],[350,88.8],[375,93.4],[400,97.9],[425,103],[450,107],[475,112],[500,116],[550,124],[600,132],[650,140],[700,149],[750,158],[800,166],[850,175],[900,182],[950,191],[1000,199],[1050,208],[1100,216],[1150,224],[1200,231],[1250,239],[1300,247],[1350,255],[1400,262],[1450,270],[1500,278],[1600,292],[1700,307],[1800,321],[1900,335],[2000,349],[2100,362],[2200,376],[2300,388],[2400,401],[2500,414],[2600,427],[2700,438],[2800,450],[2900,462],[3000,474],[3100,484],[3200,495],[3300,506],[3400,517],[3500,528],[3600,537],[3700,547],[3800,557],[3900,567],[4000,577],[4100,586],[4200,595],[4300,604],[4400,613],[4500,622],[4600,631],[4700,638],[4800,645],[4900,653],[5000,661],[5100,669],[5200,677],[5300,685],[5400,691],[5500,699],[5600,706],[5700,713],[5800,721],[5900,728],[6000,735],[6100,740],[6200,747],[6300,754],[6400,760],[6500,767],[6600,773],[6700,779],[6800,786],[6900,794],[7000,804],[7200,818],[7400,832],[7600,845],[7800,861],[8000,877],[8200,892],[8400,908],[8600,922],[8800,936],[9000,949],[9200,961],[9400,975],[9600,987],[9800,998],[10000,1010],[10500,1040],[11000,1070],[11500,1090],[12000,1110],[12500,1130],[13000,1160],[13500,1180],[14000,1210],[14500,1230],[15000,1260],[15500,1280],[16000,1300],[16500,1330],[17000,1360],[17500,1390],[18000,1410],[18500,1440],[19000,1470],[19500,1490],[20000,1520],[21000,1570],[22000,1620],[23000,1670],[24000,1720],[25000,1770],[26000,1800],[27000,1850],[28000,1900],[29000,1940],[30000,1990],[31000,2030],[32000,2070],[34000,2160],[36000,2250],[38000,2330],[40000,2410],[42000,2490],[44000,2570],[46000,2650],[48000,2730]];
/** Tabel 13.7 rantai stud link: [d mm, K1 proof, K1 break, K2 proof, K2 break, K3 proof, K3 break], kN. */
export const CHAIN: number[][] = [[12.5,46,66,66,92,92,132],[14,58,82,82,116,116,165],[16,76,107,107,150,150,216],[17.5,89,127,127,179,179,256],[19,105,150,150,211,211,301],[20.5,123,175,175,244,244,349],[22,140,200,200,280,280,401],[24,167,237,237,332,332,476],[26,194,278,278,389,389,556],[28,225,321,321,449,449,642],[30,257,368,368,514,514,735],[32,291,417,417,583,583,833],[34,328,468,468,655,655,937],[36,366,523,523,732,732,1050],[38,406,581,581,812,812,1160],[40,448,640,640,896,896,1280],[42,492,703,703,981,981,1400],[44,538,769,769,1080,1080,1540],[46,585,837,837,1170,1170,1680],[48,635,908,908,1270,1270,1810],[50,696,981,981,1370,1370,1960],[52,739,1060,1060,1480,1480,2110],[54,794,1140,1140,1590,1590,2270],[56,851,1220,1220,1710,1710,2430],[58,909,1290,1290,1810,1810,2600],[60,969,1380,1380,1940,1940,2770],[62,1030,1470,1470,2060,2060,2940],[64,1100,1560,1560,2190,2190,3130],[66,1160,1660,1660,2310,2310,3300],[68,1230,1750,1750,2450,2450,3500],[70,1290,1840,1840,2580,2580,3690],[73,1390,1990,1990,2790,2790,3990],[76,1500,2150,2150,3010,3010,4300],[78,1580,2260,2260,3160,3160,4500],[81,1690,2410,2410,3380,3380,4820],[84,1800,2580,2580,3610,3610,5160],[87,1920,2750,2750,3850,3850,5500],[90,2050,2920,2920,4090,4090,5840],[92,2130,3040,3040,4260,4260,6080],[95,2260,3280,3280,4510,4510,6440],[97,2340,3340,3340,4680,4680,6690],[100,2470,3530,3530,4940,4940,7060],[102,2560,3660,3660,5120,5120,7320],[105,2700,3850,3850,5390,5390,7700],[107,2790,3980,3980,5570,5570,7960],[111,2970,4250,4250,5940,5940,8480],[114,3110,4440,4440,6230,6230,8890],[117,3260,4650,4650,6510,6510,9300],[120,3400,4850,4850,6810,6810,9720],[122,3500,5000,5000,7000,7000,9990],[124,3600,5140,5140,7200,7200,10280],[127,3750,5350,5350,7490,7490,10710],[130,3900,5570,5570,7800,7800,11140],[132,4000,5720,5720,8000,8000,11420],[137,4260,6080,6080,8510,8510,12160],[142,4520,6450,6450,9030,9030,12910],[147,4790,6840,6840,9560,9560,13660],[152,5050,7220,7220,10100,10100,14430],[157,5320,7600,7600,10640,10640,15200],[162,5590,7990,7990,11170,11170,15970]];

/** Interpolasi linear (catatan 1 Tabel 12.1); null bila di luar tabel. */
export function anchorLoad(mass: number): number | null {
  const i = ANCHOR.findIndex(([m]) => m >= mass);
  if (i < 0 || mass < ANCHOR[0][0]) return null;
  const [m2, l2] = ANCHOR[i];
  if (m2 === mass) return l2;
  const [m1, l1] = ANCHOR[i - 1];
  return l1 + ((l2 - l1) * (mass - m1)) / (m2 - m1);
}

const TD = 'border border-slate-200 px-2 py-1';
const IN = 'w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1';
const num = (s: string) => Number(s.replace(',', '.'));

function Check({ name, rows, onClear, children }: { name: string; rows: [string, number | null][]; onClear: () => void; children: React.ReactNode }) {
  const [act, setAct, resetAct] = useDraftState(`${name}-aktual`, {} as Record<string, string>);
  return (
    <div className="mb-3 text-xs">
      <div className="grid grid-cols-2 gap-1">{children}</div>
      <table className="mt-1 w-full border-collapse">
        <thead><tr>{[<>Beban (<i>load</i>)</>, 'Minimum (kN)', <>Aktual (<i>actual</i>), kN</>, 'L/TL'].map((h, i) => <th key={i} className={`${TD} bg-slate-100 text-left`}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(([label, min]) => {
            const x = num(act[label] ?? '');
            const v = min === null || !act[label] || Number.isNaN(x) ? '—' : x >= min ? 'L' : 'TL';
            return (
              <tr key={label}>
                <td className={`${TD} font-semibold`}>{label}</td>
                <td className={TD}>{min === null ? '—' : Math.round(min * 10) / 10}</td>
                <td className={TD}><input inputMode="decimal" aria-label={`Aktual ${label}`} className={IN} value={act[label] ?? ''} onChange={(e) => setAct((o) => ({ ...o, [label]: e.target.value }))} /></td>
                <td className={`${TD} font-bold ${v === 'TL' ? 'text-red-700' : 'text-teal-700'}`}>{v}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <DeviceNote onClear={() => { resetAct(); onClear(); }} />
    </div>
  );
}

export function AnchorLoad() {
  const [form, setForm, reset] = useDraftState('anchor', { mass: '', k: '1' });
  const { mass, k } = form;
  const setMass = (x: string) => setForm((o) => ({ ...o, mass: x }));
  const setK = (x: string) => setForm((o) => ({ ...o, k: x }));
  const load = anchorLoad(num(mass) * Number(k));
  return (
    <Check name="anchor" onClear={reset} rows={[['Proof load jangkar', load]]}>
      <input inputMode="decimal" aria-label="Massa jangkar" placeholder="Massa jangkar (kg)" className={IN} value={mass} onChange={(e) => setMass(e.target.value)} />
      <select aria-label="Tipe jangkar" className={IN} value={k} onChange={(e) => setK(e.target.value)}>
        <option value="1">Stockless, atau stocked (massa tanpa stock)</option>
        <option value="1.33">HHP atau mooring (×1,33)</option>
        <option value="2">VHHP (×2,0)</option>
      </select>
    </Check>
  );
}

export function ChainLoad() {
  const [form, setForm, reset] = useDraftState('chain', { d: '', g: 0 });
  const { d, g } = form;
  const setD = (x: string) => setForm((o) => ({ ...o, d: x }));
  const setG = (x: number) => setForm((o) => ({ ...o, g: x }));
  const row = CHAIN.find((r) => r[0] === num(d));
  return (
    <Check name="chain" onClear={reset} rows={[['Proof load', row ? row[1 + g * 2] : null], ['Breaking load', row ? row[2 + g * 2] : null]]}>
      <select aria-label="Diameter rantai" className={IN} value={d} onChange={(e) => setD(e.target.value)}>
        <option value="">Diameter (mm)</option>
        {CHAIN.map((r) => <option key={r[0]} value={r[0]}>{r[0]}</option>)}
      </select>
      <select aria-label="Grade rantai" className={IN} value={g} onChange={(e) => setG(Number(e.target.value))}>
        <option value={0}>KI-K1</option><option value={1}>KI-K2</option><option value={2}>KI-K3</option>
      </select>
    </Check>
  );
}
