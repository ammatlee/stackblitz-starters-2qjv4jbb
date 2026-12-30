/**
 * Memo Cepat (menu Tools → Memo): template memorandum tanpa agenda untuk dikirim begitu SPS diterima.
 * Butir umum berasal dari buildMemo (mesin yang sama dengan tab Memo di Class Validity); file ini hanya menambah
 * butir Intermediate Survey dan butir khusus jenis kapal. Murni fungsi (tanpa React / Supabase).
 *
 * UNTUK REVIEW TIM SDP: redaksi butir khusus ada di SHIP_ITEMS / isItems di bawah.
 */
import { buildMemo, hasMachinery } from './memo';
import type { MemoCtx, MemoItem, MemoSection } from './memo';
import { bulkCarrierItems } from './classValidity/bulkCarrierScope';
import { oilTankerItems } from './classValidity/oilTankerScope';
import { gasCarrierItems, livestockItems } from './classValidity/otherTypesScope';
import { dryCargoItems } from './classValidity/dryCargoScope';
import type { Item, ShaftSys } from './classValidity/surveyRules';
import { TUG_TYPES, hasNoIntermediate, isNonPropelled } from './vesselTypes';

export type QuickMemoScope = 'IS' | 'SS1' | 'SS2' | 'SS3' | 'SS4';
export const MEMO_SCOPES: { key: QuickMemoScope; label: string }[] = [
  { key: 'IS', label: 'DS + IS' },
  { key: 'SS1', label: 'DS + SS 1' },
  { key: 'SS2', label: 'DS + SS 2' },
  { key: 'SS3', label: 'DS + SS 3' },
  { key: 'SS4', label: 'DS + SS 4' },
];

export const MEMO_SHIP_GROUPS: { label: string; types: string[] }[] = [
  { label: 'Tug / LCT', types: ['Tugboat', 'Anchor Handling Tug', 'LCT'] },
  { label: 'SPB & Barge', types: ['Self Propelled Barge', 'SPOB', 'Barge', 'Oil Barge'] },
  { label: 'Pontoon', types: ['Pontoon'] },
  { label: 'Section 4', types: ['Bulk Carrier', 'Oil Tanker', 'Chemical Tanker', 'Gas Carrier', 'General Cargo', 'Livestock Carrier'] },
  { label: 'Ro-Ro / Ferry', types: ['Ro-Ro Passenger Ship', 'Ro-Ro Cargo Ship', 'Passenger Ship'] },
];

export type QuickMemoInput = {
  vesselName: string;
  vType: string;
  scope: QuickMemoScope;
  age: number | null;
  shaft: boolean;
  doubleHull: boolean; // bulk carrier / oil tanker / chemical tanker
  notation: boolean; // notasi jangkar
  oreCarrier?: boolean; // bulk carrier double skin: close-up Tabel 4-I.14-2
  shaftSys?: ShaftSys; // default open loop
  propelled?: boolean; // default mengikuti jenis kapal
  machinery?: boolean; // kapal tanpa penggerak: ada permesinan / tidak
  shaftCount: number;
  shaftD: number | null;
  rudderD: [number | null, number | null];
  anchorO: number | null;
  chainO: number | null;
  chainLen: number | null;
};

/** Lingkup yang tersedia untuk suatu jenis kapal: pontoon tidak punya Intermediate Survey. Dok saja (DS) tidak dibuatkan memo. */
export const memoScopesFor = (vType: string) => MEMO_SCOPES.filter((s) => s.key !== 'IS' || !hasNoIntermediate(vType));

export const rnOf = (s: QuickMemoScope): number | null => (s.startsWith('SS') ? Number(s.slice(2)) : null);
/** Umur tipikal tiap SS bila umur kapal belum diisi (memengaruhi jumlah air pipe head). */
const DEFAULT_AGE: Record<QuickMemoScope, number | null> = { IS: null, SS1: 5, SS2: 10, SS3: 15, SS4: 20 };

export function quickMemoCtx(i: QuickMemoInput): MemoCtx {
  const propelled = i.propelled ?? !isNonPropelled(i.vType);
  const rn = rnOf(i.scope);
  const n = Math.max(1, i.shaftCount);
  return {
    vesselName: i.vesselName,
    vType: i.vType,
    age: i.age ?? DEFAULT_AGE[i.scope],
    rnNo: rn,
    renewal: rn !== null,
    docking: true,
    intermediate: i.scope === 'IS' && !hasNoIntermediate(i.vType),
    shaft: i.shaft && propelled,
    propelled,
    machinery: i.machinery,
    shaftSys: i.shaftSys ?? 'open',
    propConn: '',
    openCfg: '',
    shaftPlan: '',
    shaftD: Array<number | null>(n).fill(i.shaftD),
    shaftManual: Array<number | null>(n).fill(null),
    rudderD: i.rudderD,
    notation: i.notation,
    anchorO: i.anchorO,
    chainO: i.chainO,
    chainLen: i.chainLen,
  };
}

const item = (id: string, text: string): MemoItem => ({ id: `q-${id}`, text });

/** Data yang menentukan butir khusus jenis kapal. */
type ShipInput = Pick<QuickMemoInput, 'vType' | 'scope' | 'age' | 'doubleHull' | 'oreCarrier'>;

/** Teks tabel Rules (close-up, tank test) diambil dari modul Scope supaya tidak ada dua versi. */
const pick = (list: Item[], prefix: string) => list.find((x) => x.s.startsWith(prefix))?.t ?? '';

/** Tabel tanker memuat dua konstruksi dalam satu kalimat: ambil bagian yang sesuai. */
function hullPart(t: string, double: boolean): string {
  const re = double ? /Double (?:hull|skin): (.*?)(?: Single (?:hull|skin):|$)/ : /Single (?:hull|skin): (.*?)(?: Double (?:hull|skin):|$)/;
  return re.exec(t)?.[1] ?? t;
}
const lower = (t: string) => t.replace(/\.+$/, '');

function closeUp(i: ShipInput, rn: number): string {
  switch (i.vType) {
    case 'Bulk Carrier': {
      const t = pick(bulkCarrierItems('RN', i.age, rn, i.doubleHull), 'Close-up');
      const [bulk, ore] = t.split(' Ore carrier (Tabel 4-I.14-2): ');
      return i.doubleHull && i.oreCarrier && ore ? ore : bulk;
    }
    case 'Oil Tanker':
    case 'Chemical Tanker':
      return hullPart(pick(oilTankerItems('RN', i.age, rn, i.vType === 'Chemical Tanker'), 'Close-up'), i.doubleHull);
    case 'Gas Carrier':
      return pick(gasCarrierItems('RN', i.age, rn), 'Close-up');
    case 'General Cargo':
      return pick(dryCargoItems('RN', i.age, rn), 'Close-up');
    default:
      return '';
  }
}

const ESP_TYPES = ['Bulk Carrier', 'Oil Tanker', 'Chemical Tanker'];
export const HULL_CHOICE_TYPES = ESP_TYPES;
const RORO = ['Ro-Ro Passenger Ship', 'Ro-Ro Cargo Ship'];
const CARGO_TANKERS = ['Oil Tanker', 'Chemical Tanker', 'Gas Carrier'];

/** Tambahan Intermediate Section 4 menurut umur (BKI Sec. 4). Umur kosong: semua ketentuan umur dicantumkan dengan labelnya. */
function sec4Is(t: string, age: number | null, double: boolean): string[] {
  const rules: [(a: number) => boolean, string, string][] = [];
  const add = (when: (a: number) => boolean, label: string, text: string) => rules.push([when, label, text]);
  const mid = (a: number) => a >= 5 && a <= 10; // Sec. 3 B.1.2.2: semua ketentuan "di atas 10 tahun" mulai umur > 10
  if (t === 'Bulk Carrier') {
    add(mid, '5–10 tahun', double
      ? 'Seluruh palka agar disiapkan untuk overall survey; fore peak dan after peak termasuk tangki ballast yang diperiksa.'
      : 'Seluruh palka agar disiapkan untuk overall survey dan close-up minimum 25% frame di palka depan dan 1 palka lain; fore peak dan after peak termasuk tangki ballast yang diperiksa.');
    add((a) => a > 10, 'di atas 10 tahun', 'Lingkup Intermediate setara Renewal sebelumnya (close-up dan pengukuran ketebalan), tanpa pemeriksaan internal tangki bahan bakar dan uji tekan kecuali dianggap perlu; akses palka dan tangki agar disiapkan.');
  }
  if (t === 'Oil Tanker' || t === 'Chemical Tanker')
    add((a) => a > 10, 'di atas 10 tahun', 'Lingkup Intermediate setara Renewal sebelumnya (close-up dan pengukuran ketebalan), tanpa uji tekan tangki muatan dan ballast kecuali dianggap perlu; akses dan pembersihan tangki agar disiapkan.');
  if (t === 'Gas Carrier') {
    add((a) => a > 10, 'di atas 10 tahun', 'Seluruh tangki ballast agar disiapkan untuk overall survey sesuai Sec. 4-II.A.');
    add((a) => a > 10 && a <= 15, 'di atas 10 sampai 15 tahun', 'Close-up survey (Tabel 4-II.1) agar disiapkan: semua web frame dan kedua transverse bulkhead di 1 tangki ballast representatif; bagian atas 1 web frame di tangki ballast representatif lain; 1 transverse bulkhead di tangki ballast representatif lain.');
    add((a) => a > 15, 'di atas 15 tahun', 'Close-up survey (Tabel 4-II.1) agar disiapkan: semua web frame dan kedua transverse bulkhead di 2 tangki ballast representatif.');
  }
  if (t === 'General Cargo') {
    add(mid, '5–10 tahun', '1 palka depan dan 1 palka belakang beserta tween deck agar disiapkan untuk overall survey.');
    add((a) => a > 10 && a <= 15, 'di atas 10 sampai 15 tahun', 'Seluruh palka dan tween deck agar disiapkan untuk overall survey; pengukuran ketebalan bila diperlukan.');
    add((a) => a > 15, 'di atas 15 tahun', 'Lingkup Intermediate setara Renewal sebelumnya, kecuali pengukuran ketebalan setiap pelat alas; akses palka dan tangki agar disiapkan.');
  }
  return rules.filter(([when]) => age === null || when(age)).map(([, label, text]) => (age === null ? `Untuk kapal umur ${label}: ${text}` : text));
}

/** Butir khusus jenis kapal. `rn` null = Intermediate / dok antara. */
function shipItems(i: ShipInput): MemoItem[] {
  const t = i.vType;
  const rn = rnOf(i.scope);
  const ren = rn !== null;
  const age = i.age ?? DEFAULT_AGE[i.scope];
  const out: MemoItem[] = [];
  const add = (id: string, text: string) => out.push(item(id, text));

  if (TUG_TYPES.includes(t)) {
    add('tow', ren
      ? 'Emergency release towing winch agar diuji fungsi penuh (daya normal dan blackout); disiapkan bollard pull test atau strong point bersertifikat.'
      : 'Towing winch, towing hook dan perlengkapan tunda agar disiapkan untuk pemeriksaan visual dan konfirmasi pengoperasian emergency release.');
    add('push', 'Pushing arrangement (bila ada): titik sambung, area kontak, struktur penumpu dan locking device agar disiapkan untuk diperiksa.');
  }
  if (t === 'LCT') {
    add('ramp', 'Ramp door beserta engsel, pin, wire rope, winch / hidraulik dan pengunci agar dirawat dan disiapkan untuk pemeriksaan serta uji fungsi buka-tutup.');
    add('ramp-seal', 'Packing kekedapan ramp door dan drainase di belakang ramp agar diperiksa dan diperbaiki bila rusak.');
    add('deck', 'Geladak muatan agar dibersihkan dari muatan dan kotoran; deformasi serta keausan pelat agar ditandai untuk diperiksa.');
  }
  if (['Barge', 'Self Propelled Barge', 'Oil Barge', 'Pontoon', 'Crane Barge'].includes(t)) {
    add('deck', 'Geladak, side board / cargo rail (bila ada) dan penguatannya agar dibersihkan dari muatan sehingga dapat diperiksa.');
    if (t !== 'Self Propelled Barge') add('towbr', 'Towing bracket, smit bracket, towing bridle dan bollard beserta struktur penumpunya agar disiapkan untuk diperiksa.');
    add('void', 'Manhole tangki / kompartemen yang akan diperiksa agar dibuka dan diberi ventilasi; disiapkan pengukuran kadar gas sebelum dimasuki.');
  }
  if (t === 'Crane Barge') {
    // Pt.4 Vol.3 Sec.13.D, untuk crane bernotasi LA / Crane
    add('crane-doc', 'Crane (notasi LA / Crane): register book, sertifikat crane dan loose gear, rigging plan serta catatan perawatan dan rocking test agar tersedia di kapal.');
    add('crane', 'Crane beserta wire rope, sheave, hook, loose gear, slew ring dan pondasi agar dibersihkan, dilumasi dan siap diperiksa serta diuji fungsi.');
    if (ren) add('crane-load', 'Load test 5 tahunan crane (bila jatuh tempo) agar disiapkan dengan beban uji terkalibrasi, disaksikan Surveyor; didahului rocking test, analisis grease dan NDT baut slew ring sesuai umur crane.');
  }
  if (t === 'SPOB' || t === 'Oil Barge') {
    add('cargo-tank', 'Tangki muatan agar dikosongkan, dibersihkan dan di-free gas; sertifikat gas free disiapkan sebelum pemeriksaan dan pekerjaan panas.');
    add('cargo-pipe', 'Pipa muatan, pompa (bila ada), katup dan P/V valve agar diperiksa dan diuji pada tekanan kerja.');
  }

  if (CARGO_TANKERS.includes(t)) {
    add('gasfree', 'Tangki muatan, pump room dan ruang di area muatan agar dibersihkan dan di-free gas; sertifikat gas free disiapkan sebelum pemeriksaan dan pekerjaan panas.');
    add('deckpipe', 'Pipa muatan, bunker dan vent di geladak cuaca, serta pump room / compressor room (bulkhead dan seal penetrasi) agar disiapkan untuk diperiksa.');
  }
  if (t === 'Oil Tanker' || t === 'Chemical Tanker')
    add('openings', 'Gasket, tutup, coaming, flame screen bukaan tangki muatan dan P/V valve agar dirawat dan siap diperiksa.');
  if (t === 'Gas Carrier') {
    add('containment', ren
      ? 'Seluruh cargo tank agar disiapkan untuk pemeriksaan internal, NDT pada bagian bertegangan tinggi dan uji kebocoran; secondary barrier dan insulasi agar dapat diakses.'
      : 'Log book cargo containment dan handling system agar disiapkan; instrumentasi, alarm, gas detector dan ESD agar siap diuji.');
    add('relief', ren
      ? 'Relief valve cargo tank agar dibuka, diperiksa, di-adjust, diuji dan disegel; relief valve interbarrier dan hold space agar diuji.'
      : 'Sertifikat tekanan buka/tutup dan segel relief valve sistem venting agar tersedia di kapal.');
  }
  if (t === 'Bulk Carrier' || t === 'General Cargo') {
    add('hatch', 'Hatch cover dan coaming agar dibersihkan, dirawat dan diuji buka-tutup; seal, pengikat dan sistem hidraulik dalam kondisi baik.');
    add('holds', 'Palka, tween deck (bila ada) dan bilge well agar dikosongkan dan dibersihkan untuk pemeriksaan internal.');
    add('ingress', 'Water ingress detector dan alarm (bila dipersyaratkan) agar siap diuji.');
  }

  if (ESP_TYPES.includes(t)) {
    add('srf', 'Survey Report File (laporan survei struktur, Executive Hull Summary, laporan thickness) dan dokumen pendukungnya agar tersedia di kapal.');
    add('access', 'Sarana akses untuk overall dan close-up survey (staging, tangga, cherry picker atau rakit) agar disiapkan sesuai persetujuan Surveyor.');
    add('planning', ren ? 'Survey Programme agar diajukan dan planning meeting dilaksanakan sebelum survei dimulai.' : 'Planning document agar disiapkan dan planning meeting dilaksanakan sebelum survei dimulai.');
    if (age !== null && ren) add('memo-itst', 'Memorandum dari survei sebelumnya agar diselesaikan sebelum sertifikat di-endorse.');
  }

  if (rn !== null) {
    const cu = closeUp(i, rn);
    if (cu) add('closeup', `Agar dilaksanakan close-up survey sesuai Renewal No. ${rn} pada: ${lower(cu)}.`);
    if (ESP_TYPES.includes(t) || t === 'Gas Carrier')
      add('tanktest', t === 'Bulk Carrier'
        ? 'Uji tekan seluruh batas tangki ballast, deep tank dan palka ballast; tangki bahan bakar secara representatif.'
        : t === 'Gas Carrier'
          ? 'Uji tekan seluruh batas tangki ballast dan deep tank ballast di area muatan; tangki bahan bakar secara representatif.'
          : `Uji tekan seluruh batas tangki ballast dan ${rn === 1 ? 'batas tangki muatan yang menghadap tangki ballast, void, pipe tunnel, pump room atau cofferdam' : 'seluruh bulkhead tangki muatan'}.`);
  } else {
    sec4Is(t, i.age, i.doubleHull).forEach((x, n) => add(`is-age-${n}`, x));
  }

  if (t === 'Livestock Carrier') {
    // butir dari modul Scope (Sec. 4-II.D)
    livestockItems(ren ? 'RN' : 'AN').forEach((x, n) => add(`live-${n}`, `${x.s}: ${lower(x.t.replace(/ \(Sec\. [^)]*\)/, ''))}, agar disiapkan untuk diperiksa.`));
    add('holds', 'Ruang ternak dan hatch cover agar dikosongkan dan dibersihkan untuk pemeriksaan.');
  }

  if (t === 'Container Ship') {
    // Pt.1 Vol.I Sec.3: butir 12 (annual, ikut di intermediate) dan butir 17 (renewal); Vol.XVIII Sec.5 B.5.7 (loading guidance)
    add('hatch', 'Hatch cover beserta support, stopper dan coaming agar dibersihkan, dirawat dan siap diperiksa serta diuji buka-tutup.');
    add('holds', 'Palka dan bilge well agar dikosongkan dan dibersihkan untuk pemeriksaan internal.');
    add('lash-fixed', ren
      ? 'Fixed container securing fitting beserta struktur penumpunya (cell guide dan guide head, stanchion, rack, lashing bridge, fitting di inner bottom dan hatch cover) agar dibersihkan untuk diperiksa terhadap retak, deformasi dan penipisan.'
      : 'Fixed securing fitting di geladak terbuka, container stanchion dan lashing bridge agar dapat diakses untuk pemeriksaan acak.');
    if (ren) add('lash-guide', 'Guide rail dan rangka penumpunya beserta sambungan ke lambung agar disiapkan untuk diperiksa terhadap retak dan deformasi.');
    add('lash-loose', ren
      ? 'Loose lashing gear agar disiapkan untuk pemeriksaan acak; sertifikat produk (termasuk pengganti peralatan rusak) tersedia, dan peralatan yang tidak dipakai disimpan di bin.'
      : 'Asal / identitas fixed securing fitting dan loose lashing gear agar dapat diverifikasi terhadap Cargo Securing Manual yang disetujui di kapal.');
    add('lash-record', 'Buku catatan perawatan dan inspeksi securing fitting dan loose lashing gear serta Cargo Securing Manual agar tersedia di kapal.');
    add('lash-soft', ren
      ? 'Lashing software (bila ada): operation manual tersedia di kapal dan diverifikasi di hadapan Surveyor.'
      : 'Lashing software (bila ada): operation manual agar tersedia di kapal.');
    add('loading', ren
      ? 'Loading guidance information yang disetujui agar tersedia; loading instrument diuji dengan test loading condition di hadapan Surveyor.'
      : 'Loading guidance information yang disetujui agar tersedia di kapal.');
  }

  if (RORO.includes(t)) {
    add('door-doc', 'Operation and Maintenance Manual pintu yang disetujui, prosedur penguncian dan register inspeksi agar tersedia di kapal.');
    add('door', 'Pintu bow / inner / side shell / stern, engsel, bearing, securing dan locking device agar dibersihkan untuk pemeriksaan struktur dan pengukuran clearance.');
    add('door-test', ren
      ? 'Uji fungsi penuh, sistem indikator dan alarm di anjungan, deteksi kebocoran, CCTV serta hose test pintu agar disiapkan; NDT pada securing / locking device sesuai kebutuhan.'
      : 'Uji fungsi buka-tutup, sistem indikator dan alarm di anjungan, deteksi kebocoran dan CCTV agar siap diuji; packing dan drainase pintu agar diperiksa.');
    add('cardeck', 'Geladak kendaraan, ramp, ventilasi, deteksi dan pemadam kebakaran ruang kendaraan agar siap diperiksa dan diuji.');
  }
  if (t === 'Passenger Ship' || t === 'Ro-Ro Passenger Ship')
    add('wt', 'Pintu kedap air agar diuji secara lokal dan jarak jauh; jalur evakuasi dan pintu api agar dalam kondisi baik.');

  return out;
}

/** Butir Intermediate Survey (bersamaan dengan dok antara). */
function isItems(c: MemoCtx, doubleHull: boolean): { hull: MemoItem[]; mach: MemoItem[] } {
  const a = c.age;
  // Sec. 4 I.B.3.2: oil tanker selain double hull, umur 5–10 tahun, semua tangki ballast.
  const singleHullTanker = c.vType === 'Oil Tanker' && !doubleHull;
  const allBallast = 'Seluruh tangki ballast agar dibuka, dibersihkan dan di-free gas untuk pemeriksaan internal.';
  const ballast =
    singleHullTanker && (a === null || a >= 5)
      ? allBallast
      : a === null
      ? 'Tangki ballast agar dibuka, dibersihkan dan di-free gas untuk pemeriksaan internal: tangki representatif (umur 5–10 tahun) atau seluruh tangki ballast (umur di atas 10 tahun).'
      : a > 10
        ? allBallast
        : 'Tangki ballast representatif agar dibuka, dibersihkan dan di-free gas untuk pemeriksaan internal; diperluas bila coating rusak.';
  const hull = [
    item('is-ballast', ballast),
    item('is-suspect', 'Area suspect dan temuan survei sebelumnya agar disiapkan aksesnya; pengukuran ketebalan dilaksanakan bila ditemukan korosi.'),
    item('is-closing', 'Pintu, hatch, manhole, kepala pipa udara, ventilator dan bukaan lain di geladak cuaca agar dirawat dan dalam kondisi kedap.'),
    item('is-mooring', 'Peralatan jangkar dan tambat, spurling pipe serta penutup chain locker agar siap diperiksa.'),
    item('is-mark', 'Marka lambung timbul, sarat, nama kapal dan pelabuhan pendaftaran agar terlihat jelas.'),
  ];
  const mach = !hasMachinery(c) ? [] : [
    item('is-megger', `Agar dilaksanakan pengukuran tahanan isolasi generator, motor listrik, kabel dan switchgear dan dibuatkan laporan.`),
    ...(c.propelled ? [item('is-crank', 'Agar dilaksanakan pengukuran crankweb deflection mesin induk dan mesin bantu dan dibuatkan laporan.')] : []),
    item('is-emerg', `Emergency generator / switchboard, emergency bilge valve dan drain bejana udara agar siap diuji operasional.`),
    item('is-bilge', `Sistem bilga, ballast dan pompa-pompa agar siap diuji operasional.`),
    item('is-fire', `Pompa pemadam, hydrant, selang, APAR, sistem pemadam tetap, deteksi dan alarm kebakaran agar siap diperiksa dan diuji.`),
    ...(c.propelled ? [item('is-steer', 'Kemudi utama dan darurat, kontrol, alarm dan komunikasi anjungan–ruang kemudi agar siap diuji.')] : []),
  ];
  return { hull, mach };
}

export const buildQuickMemo = (i: QuickMemoInput): MemoSection[] => compose(quickMemoCtx(i), i);

/** Memo SS / IS untuk tab Memo di Class Validity: isi sama dengan Memo Cepat, memakai data kapal dari form. */
export const buildClassMemo = (c: MemoCtx, doubleHull: boolean): MemoSection[] => {
  const scope = (c.renewal ? `SS${Math.min(c.rnNo ?? 4, 4)}` : 'IS') as QuickMemoScope;
  return compose(c, { vType: c.vType, scope, age: c.age, doubleHull });
};

function compose(c: MemoCtx, i: ShipInput): MemoSection[] {
  const secs = buildMemo(c).map((s) => ({ ...s, items: [...s.items] }));
  const sec = (id: string) => secs.find((s) => s.id === id);
  if (c.intermediate) {
    const is = isItems(c, i.doubleHull);
    if (!sec('hull')) secs.unshift({ id: 'hull', title: 'LAMBUNG', items: [] }); // IS tanpa dok: bagian lambung belum dibuat
    const hull = sec('hull');
    hull?.items.splice(hull.items.some((x) => x.id === 'm-rec') ? hull.items.length - 1 : hull.items.length, 0, ...is.hull);
    const mach = sec('mach');
    if (mach) mach.items.splice(mach.items.length - 1, 0, ...is.mach); // sebelum "Rekomendasi tambahan"
    const docs = sec('docs');
    if (docs) {
      if (hasMachinery(c)) docs.items.push(item('d-megger', 'Laporan Megger Test'));
      if (c.propelled) docs.items.push(item('d-crank', 'Laporan Crankshaft Deflection'));
    }
  }
  const special = shipItems(i);
  // tug saat SS: butir emergency release yang lengkap (butir khusus) menggantikan butir pemeriksaan visual
  if (c.renewal && special.some((x) => x.id === 'q-tow')) {
    const mach = sec('mach');
    if (mach) mach.items = mach.items.filter((x) => x.id !== 'm-tow');
  }
  if (special.length) secs.splice(secs.findIndex((s) => s.id === 'docs'), 0, { id: 'type', title: `PERSYARATAN KHUSUS ${i.vType.toUpperCase()}`, items: special });
  return secs;
}
