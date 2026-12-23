/* Aturan las dari BKI Rules for Welding, Pt.1 Seagoing Ships Vol.VI (edisi Juli 2026): Sec. 3 (welder), Sec. 4 (uji prosedur), Sec. 12 (lambung).
   Fungsi murni (tanpa React/Supabase). Angka disalin dari PDF; periksa ulang tanda ≤ dan < ke dokumen asli bila menambah baris.
   Ini acuan hitung cepat. Keputusan akhir mengikuti persetujuan BKI untuk welding shop, WPS, dan welder yang bersangkutan. */
   import { addM } from './classValidity/dateUtils';
   import type { CriteriaSet } from './newbuildingCriteria';
   
   export type Range = { lo: number; hi: number | null };
   
   /* ------------------------------------------------------------------ Welder (Sec. 3) */
   
   /** Rentang tebal yang terkualifikasi untuk welder, dari tebal deposit uji t (Tabel 3.10, hlm. 3-17). hi null = tanpa batas atas. */
   export function welderThickness(t: number | null): Range | null {
     if (t === null || !(t > 0)) return null;
     if (t < 3) return { lo: t, hi: 2 * t };
     if (t < 12) return { lo: 3, hi: 2 * t };
     return { lo: 3, hi: null };
   }
   
   /** Rentang diameter luar pipa yang terkualifikasi, dari D uji (Tabel 3.12, hlm. 3-17). */
   export function welderPipeDiameter(d: number | null): Range | null {
     if (d === null || !(d > 0)) return null;
     if (d <= 25) return { lo: d, hi: 2 * d };
     return { lo: Math.max(0.5 * d, 25), hi: null };
   }
   
   export type MandrelMat = 'steel' | 'yp47' | 'al5754' | 'alOther';
   /** Rasio diameter mandrel terhadap tebal (Tabel 3.1, hlm. 3-9). */
   export const MANDREL_RATIO: Record<MandrelMat, number> = { steel: 4, yp47: 5, al5754: 3, alOther: 6 };
   export const MANDREL_LABEL: Record<MandrelMat, string> = {
     steel: 'Baja struktural normal dan kekuatan tinggi',
     yp47: 'Baja YP47',
     al5754: 'Aluminium 5754',
     alOther: 'Aluminium 5083, 5086, 5456, 5454, 5059, 5383, 6082, 6061, 6106, 6005',
   };
   export const mandrelDiameter = (t: number | null, mat: MandrelMat): number | null => (t !== null && t > 0 ? t * MANDREL_RATIO[mat] : null);
   
   export type RevalOption = 1 | 2 | 3;
   export const REVAL_LABEL: Record<RevalOption, string> = {
     1: 'Uji ulang tiap 3 tahun',
     2: 'Tiap 2 tahun, dua las dari 6 bulan terakhir diuji RT/UT/destruktif',
     3: 'Berlaku selama ditandatangani, diverifikasi BKI paling lama tiap 3 tahun',
   };
   
   /**
    * Tanggal penting sertifikat welder (Sec. 3 F, hlm. 3-20 sampai 3-22).
    * Tanda tangan tiap 6 bulan sejak tanggal terbit. Opsi 1: habis 3 tahun. Opsi 2: habis 2 tahun, dua las diambil pada
    * 6 bulan terakhir periode itu. Opsi 3: tidak ada tanggal habis, tetapi verifikasi BKI paling lama 3 tahun.
    */
   export function welderDates(issue: Date | null, opt: RevalOption, today: Date) {
     if (!issue) return null;
     let k = 1;
     let nextSign = addM(issue, 6);
     while (nextSign < today && k < 1000) {
       k += 1;
       nextSign = addM(issue, 6 * k);
     }
     const expiry = opt === 1 ? addM(issue, 36) : opt === 2 ? addM(issue, 24) : null;
     return {
       nextSign,
       expiry,
       weldWindowFrom: opt === 2 && expiry ? addM(expiry, -6) : null,
       verifyBy: opt === 3 ? addM(issue, 36) : null,
     };
   }
   
   /* ------------------------------------------------------------------ WPS dan WPQR (Sec. 4, Sec. 12.F) */
   
   export type WeldMode = 'manual' | 'auto';
   /** Jenis test piece uji prosedur: butt (Fig. 12.1), T-joint fillet (Fig. 12.7), double-T atau cruciform (Fig. 12.8 dan 12.9). */
   export type TestJoint = 'butt' | 'tjoint' | 'cruciform';
   export const TEST_JOINT_LABEL: Record<TestJoint, string> = { butt: 'Butt', tjoint: 'T-joint (fillet)', cruciform: 'Cruciform (double-T)' };
   /** Ujung test piece yang dibuang di tiap sisi panjang (Fig. 12.1 dan 12.9). Panjang pakai = b dikurangi dua kali nilai ini. */
   export const DISCARD_MM = 50;
   export type TestPiece = {
     /** Butt: setengah lebar di tiap sisi las. T-joint: lebar pelat dasar dan tinggi web. Cruciform: lebar flens di tiap sisi web. */
     a: number;
     /** Lebar total pelat dasar. Butt: 2a. T-joint: a. Cruciform: 2a. */
     width: number;
     /** Panjang b minimum. */
     length: number;
     /** Panjang pakai setelah ujung dibuang; null bila gambar tidak menyebut ujung yang dibuang. */
     usable: number | null;
     /** Tinggi web minimum (T-joint dan cruciform); null untuk butt. */
     stem: number | null;
     /** true bila ukuran dihitung dari t; false bila angka tetap dari gambar. */
     fromT: boolean;
   };
   /**
    * Dimensi minimum test piece uji prosedur (12.F.4.2.1 dan 12.F.4.3.1, hlm. 12-9 dan 12-16).
    * Butt: lebar 2a, a = 3t min. 150 (manual/semi-otomatis) atau 4t min. 200 (otomatis); panjang 6t min. 350 atau ≥ 1000.
    * T-joint: lebar a = 3t min. 150 untuk semua jenis las (bukan 2a); panjang 6t min. 350 atau ≥ 1000; tinggi web a (Fig. 12.7).
    * Cruciform: angka tetap dari gambar. Manual: flens ≥ 150 tiap sisi, web ≥ 100, panjang ≥ 350 (Fig. 12.8).
    * Otomatis: flens ≥ 150 tiap sisi, web ≥ 150, panjang ≥ 1000, ujung 50 mm dibuang (Fig. 12.9).
    */
   export function wpsTestPiece(t: number | null, mode: WeldMode, joint: TestJoint = 'butt'): TestPiece | null {
     if (joint === 'cruciform') {
       const length = mode === 'manual' ? 350 : 1000;
       return { a: 150, width: 300, length, usable: mode === 'auto' ? length - 2 * DISCARD_MM : null, stem: mode === 'manual' ? 100 : 150, fromT: false };
     }
     if (t === null || !(t > 0)) return null;
     const length = mode === 'manual' ? Math.max(6 * t, 350) : 1000;
     if (joint === 'tjoint') {
       const a = Math.max(3 * t, 150);
       return { a, width: a, length, usable: null, stem: a, fromT: true };
     }
     const a = mode === 'manual' ? Math.max(3 * t, 150) : Math.max(4 * t, 200);
     return { a, width: 2 * a, length, usable: length - 2 * DISCARD_MM, stem: null, fromT: true };
   }
   export type RunKind = 'single' | 'multi';
   export type JointKind = 'butt' | 'fillet';
   
   /** Proses high heat input pada uji prosedur (catatan 2 dan 8 Tabel 12.6). */
   export type HhiKind = 'none' | 'noNotation' | 'notation';
   export const HHI_LABEL: Record<HhiKind, string> = { none: 'Bukan high heat input', noNotation: 'HHI, pelat tanpa notasi', notation: 'HHI, pelat bernotasi' };
   /**
    * Rentang tebal yang disetujui WPS untuk baja (Tabel 12.6, hlm. 12-31). Null bila di luar tabel (t ≤ 3, atau single-run t > 100).
    * High heat input (catatan 2): butt single-run menjadi 0,7t sampai 1,0t (pelat tanpa notasi) atau 0,7t sampai 1,2t (bernotasi).
    * Catatan 8: fillet single-run pada pelat tanpa notasi menjadi 0,7t sampai 1,0t.
    */
   function wpsRange(t: number | null, run: RunKind, joint: JointKind, hhi: HhiKind = 'none'): Range | null {
     if (t === null || !(t > 3)) return null;
     if (joint === 'fillet') {
       if (run === 'single' && hhi === 'noNotation') return { lo: 0.7 * t, hi: 1.0 * t };
       if (t < 30) return { lo: 3, hi: 2 * t };
       return { lo: 5, hi: null };
     }
     if (run === 'single') {
       if (t > 100) return null;
       if (hhi !== 'none') return { lo: 0.7 * t, hi: (hhi === 'notation' ? 1.2 : 1.0) * t };
       if (t <= 12) return { lo: Math.max(0.5 * t, 3), hi: 1.3 * t };
       if (t <= 40) return { lo: 0.5 * t, hi: 1.1 * t };
       return { lo: 0.7 * t, hi: 1.1 * t };
     }
     if (t <= 12) return { lo: 3, hi: 2 * t };
     if (t <= 100) return { lo: 0.5 * t, hi: 2 * t };
     return { lo: 50, hi: 2 * t };
   }

/** Tabel 12.6 catatan 5 dan 9: untuk las vertikal turun (PG), tebal test piece adalah batas atas. */
export function wpsThickness(t: number | null, run: RunKind, joint: JointKind, hhi: HhiKind = 'none', verticalDown = false): Range | null {
  const r = wpsRange(t, run, joint, hhi);
  return r && verticalDown ? { lo: r.lo, hi: t as number } : r;
}
   /**
    * Rentang throat fillet single-run untuk baja: 0,75a sampai 1,5a (12.F.9.5.2, hlm. 12-30). Multi-run: tanpa batas.
    * High heat input (catatan 8 Tabel 12.6): batas atas 1,0a (pelat tanpa notasi) atau 1,2a (bernotasi).
    */
   export const throatRangeSingle = (a: number | null, hhi: HhiKind = 'none'): Range | null =>
     a !== null && a > 0 ? { lo: 0.75 * a, hi: (hhi === 'noNotation' ? 1.0 : hhi === 'notation' ? 1.2 : 1.5) * a } : null;
   export type HeatCond = 'normal' | 'hs' | 'hsQT' | 'hs9';
   export const HEAT_COND_LABEL: Record<HeatCond, string> = {
     normal: 'Baja normal dan kekuatan tinggi (Sec.4.B)',
     hs: 'Baja kekuatan sangat tinggi (Sec.4.D)',
     hsQT: 'Baja kekuatan sangat tinggi, kondisi QT',
   hs9: 'Baja 890 dan 960 N/mm²',
   };
   
   /** High heat input: > 50 kJ/cm, atau > 35 kJ/cm untuk kondisi QT kekuatan ≥ 420 N/mm² (12.F.3.1.5, hlm. 12-8). */
   export const isHighHeatInput = (hi: number, cond: HeatCond): boolean => hi > 50 || (cond === 'hsQT' && hi > 35);
   
   /**
    * Rentang heat input yang disetujui (12.F.9.10, hlm. 12-33).
    * Batas atas: 25% di atas heat input uji atau 55 kJ/cm (38,5 untuk QT), mana yang lebih kecil. Untuk high heat input: 10% di atas.
    * Batas bawah (9.10.3): 25% di bawah heat input uji. Baja 890 dan 960 N/mm² (9.10.4): batas atas dan bawah masing-masing 10%.
    * Bila pelat punya notasi high heat input, nilainya tidak boleh melebihi notasi pelat yang dipakai di produksi (tidak dihitung di sini).
    * Proses high heat input tidak berlaku untuk baja 550 sampai 960 N/mm² (9.10.2 (ii)); lihat HHI_NOT_FOR_550_PLUS.
    */
   export function heatInputLimit(hi: number | null, cond: HeatCond) {
     if (hi === null || !(hi > 0)) return null;
     if (cond === 'hs9') return { limit: 1.1 * hi, lower: 0.9 * hi, high: isHighHeatInput(hi, 'hs'), by: 'ultra' as const };
     const high = isHighHeatInput(hi, cond);
     const lower = 0.75 * hi;
     if (high) return { limit: 1.1 * hi, lower, high, by: 'high' as const };
     const cap = cond === 'hsQT' ? 38.5 : 55;
     const pct = 1.25 * hi;
     return pct <= cap ? { limit: pct, lower, high, by: 'pct' as const } : { limit: cap, lower, high, by: 'cap' as const };
   }
   
   /** 9.10.2 (ii): proses high heat input tidak berlaku untuk baja kekuatan 550 sampai 960 N/mm². */
   export const HHI_NOT_FOR_550_PLUS = 'Proses high heat input tidak berlaku untuk baja 550 sampai 960 N/mm² (12.F.9.10.2 (ii)).';
   
   /**
    * Amendemen Rules for Welding (Tabel 12.6, definisi high heat input 3.1.5, 9.10, 9.5.2, 9.6.2, dll.) berlaku untuk
    * kapal yang dikontrak mulai tanggal ini (Rules Amendment Notice edisi Juli 2026). Sebelumnya berlaku edisi lama,
    * yang angkanya bisa berbeda.
    */
   export const WELDING_AMENDMENT_EFFECTIVE = '2027-01-01';
   export const WELDING_AMENDMENT_NOTE =
     'Angka Tabel 12.6, definisi high heat input, batas heat input, dan rentang throat mengikuti Rules for Welding edisi Juli 2026. Amendemennya berlaku untuk kapal yang dikontrak pada atau setelah 1 Januari 2027. Untuk kontrak sebelum tanggal itu, edisi Rules sebelumnya yang berlaku dan angkanya bisa berbeda.';
   
   /** Energi Charpy minimum untuk specimen berlebar kurang dari 10 mm (Tabel 12.3, hlm. 12-14). Lebar 10 = nilai penuh. */
   export function charpyReduced(required: number | null, width: 10 | 7.5 | 5): number | null {
     if (required === null || !(required > 0)) return null;
     return width === 10 ? required : width === 7.5 ? (required * 5) / 6 : (required * 2) / 3;
   }
   
   /** Kekerasan maksimum hasil uji prosedur butt (12.F.4.2.2.7 dan 4.3.3.5): 350 HV10 hanya untuk baja kekuatan tinggi, coran, dan tempa dengan ReH ≤ 400 N/mm² serta YP47; 380 HV10 untuk baja BCA. Baja high strength dan Q&T dengan ReH 420 sampai 960 N/mm² punya batas sendiri di 12.F.5.6: lihat hardnessLimitHS. */
   export const HARDNESS_MAX = { standard: 350, bca: 380 } as const;
   
   /**
    * Batas kekerasan hasil uji prosedur baja high strength dan quenched and tempered (12.F.5.6, hlm. 12-23):
    * ReH 420: 350 HV10 (sampai 380 HV10 untuk fillet single-pass dengan pertimbangan khusus BKI); 420 < ReH ≤ 690: 420 HV10;
    * 890 ≤ ReH ≤ 960: 450 HV10. Di luar itu (mis. 691 sampai 889) Rules tidak memberi angka: null.
    */
   export type JointType = 'A' | 'B' | 'C' | 'D';
   /** Tabel 12.8 (12.F.9.13): jenis sambungan butt uji dan jenis yang tercakup. A satu sisi dengan backing, B satu sisi tanpa backing, C dua sisi dengan gouging, D dua sisi tanpa gouging. */
   export const JOINT_APPROVAL: Record<JointType, { steel: JointType[]; al: JointType[] }> = {
     A: { steel: ['A', 'C'], al: ['A', 'C'] },
     B: { steel: ['A', 'B', 'C', 'D'], al: ['A', 'B', 'C', 'D'] },
     C: { steel: ['C'], al: ['C'] },
     D: { steel: ['C', 'D'], al: ['A', 'C', 'D'] },
   };
   
   export function hardnessLimitHS(reH: number): number | null {
     if (reH === 420) return 350;
     if (reH > 420 && reH <= 690) return 420;
     if (reH >= 890 && reH <= 960) return 450;
     return null;
   }
   
   /** Diameter mandrel bend test prosedur baja HS dan Q&T, kelipatan tebal specimen (12.F.5.4): 420 sampai 500 N/mm² → 5, di atas 500 sampai 690 → 6. */
   export function wpsBendMandrelHS(reH: number): number | null {
     if (reH >= 420 && reH <= 500) return 5;
     if (reH > 500 && reH <= 690) return 6;
     return null;
   }
   
   /* ------------------------------------------------------------------ Inspeksi (Sec. 12.I) */
   
   export type ShipKind = 'dry' | 'bulk' | 'container' | 'tanker1' | 'tanker2' | 'tanker2lb';
   export const SHIP_KIND_LABEL: Record<ShipKind, string> = {
     dry: 'Kapal kargo kering',
     bulk: 'Bulk carrier',
     container: 'Kapal kontainer',
     tanker1: 'Tanker lambung tunggal',
     tanker2: 'Tanker lambung ganda (kimia)',
     tanker2lb: 'Tanker lambung ganda dengan sekat memanjang tambahan',
   };
   /** Koefisien cB dan cH (12.I.6.3, hlm. 12-62). */
   export const SHIP_COEF: Record<ShipKind, { cB: number; cH: number }> = {
     dry: { cB: 1.3, cH: 0.5 },
     bulk: { cB: 1.3, cH: 1.3 },
     container: { cB: 1.5, cH: 1.3 },
     tanker1: { cB: 1.0, cH: 1.3 },
     tanker2: { cB: 1.5, cH: 1.3 },
     tanker2lb: { cB: 1.5, cH: 1.5 },
   };
   export type FrameKind = 'transverse' | 'mixed' | 'longitudinal';
   export const FRAME_LABEL: Record<FrameKind, string> = { transverse: 'Gading melintang', mixed: 'Campuran melintang dan memanjang', longitudinal: 'Gading memanjang' };
   export const FRAME_CP: Record<FrameKind, number> = { transverse: 1.5, mixed: 2.0, longitudinal: 2.3 };
   
   /**
    * Jumlah titik uji grade 1 (film radiografi 480 mm; bila UT, 1 m las per titik) menurut 12.I.6.3 (hlm. 12-61 dan 12-62):
    * A = 0,8 · AL · cp · (AB · cB + AH · cH), AL = L / (16 · a0), a0 = L/500 + 0,48 (maks. 1,5), AB = B/2,5, AH = H/2,5.
    * Dokumen menulis "H = length of ship" untuk L; dibaca sebagai panjang kapal L (m). H = depth.
    * reduce70: kapal tanpa bukti kekuatan memanjang khusus (umumnya < 65 m) boleh 70%, disepakati dengan BKI (6.6).
    */
   export function testPositions(i: { L: number | null; B: number | null; H: number | null; ship: ShipKind; frame: FrameKind; reduce70: boolean }) {
     const { L, B, H } = i;
     if (L === null || B === null || H === null || !(L > 0) || !(B > 0) || !(H > 0)) return null;
     const a0 = Math.min(L / 500 + 0.48, 1.5);
     const AL = L / (16 * a0);
     const { cB, cH } = SHIP_COEF[i.ship];
     const cp = FRAME_CP[i.frame];
     const full = 0.8 * AL * cp * ((B / 2.5) * cB + (H / 2.5) * cH);
     const A = i.reduce70 ? full * 0.7 : full;
     return { a0, AL, A, grade1: (A * 2) / 3, grade2: A / 3 };
   }
   
   /** Level ISO 5817 menurut grade mutu las (Tabel 12.10, hlm. 12-65). */
   export const ISO5817_LEVEL: Record<1 | 2 | 3, 'B' | 'C' | 'D'> = { 1: 'B', 2: 'C', 3: 'D' };
   
   /* ------------------------------------------------------------------ Kapal Domestik (Pt.8 Vol.I Bab 5) */
   
   export type DomesticJoint = 'plate' | 'pipe' | 'tjoint';
   export const DOMESTIC_JOINT_LABEL: Record<DomesticJoint, string> = { plate: 'Butt pelat', pipe: 'Butt pipa', tjoint: 'T-joint' };
   /** Dimensi minimum sampel uji prosedur (Gbr. 5.1 sampai 5.3, hlm. 5-2 dan 5-3). a = tiap sisi las. b tidak ada untuk pipa. */
   export const domesticTestPiece = (kind: DomesticJoint): { a: number; b: number | null } => ({ a: 150, b: kind === 'pipe' ? null : 250 });
   
   /** Rentang tebal material induk (Tabel 5.2, hlm. 5-5), butt, dari tebal sampel uji t. Baris 3 < t ≤ 12: 0,5t (minimal 3 mm) sampai 2t, mengikuti Rules for Welding Tabel 12.6. */
   export function domesticThickness(t: number | null): Range | null {
     if (t === null || !(t > 3) || t > 150) return null;
     if (t <= 12) return { lo: Math.max(0.5 * t, 3), hi: 2 * t };
     if (t <= 40) return { lo: 5, hi: 2 * t };
     return { lo: 5, hi: 200 };
   }
   
   /** Tebal deposit maksimum per proses (Tabel 5.2): 2s; bila s ≥ 20 mm pada t > 20: 2t (t ≤ 40), 200 (t ≤ 100), 300 (t ≤ 150). */
   export function domesticDepositMax(t: number | null, s: number | null): number | null {
     if (t === null || s === null || !(t > 3) || t > 150 || !(s > 0)) return null;
     if (t <= 20 || s < 20) return 2 * s;
     if (t <= 40) return 2 * t;
     return t <= 100 ? 200 : 300;
   }
   
   /** Jumlah minimum posisi uji NDT kapal domestik (Bab 5 B.3.1, hlm. 5-5 dan 5-6): A = L(B+H)/46,5. L = Lpp, H diukur pada L/2. 2/3 grade 1, 1/3 grade 2. */
   export function domesticTestPositions(L: number | null, B: number | null, H: number | null) {
     if (L === null || B === null || H === null || !(L > 0) || !(B > 0) || !(H > 0)) return null;
     const A = (L * (B + H)) / 46.5;
     return { A, grade1: (A * 2) / 3, grade2: A / 3 };
   }
   
   /* ------------------------------------------------------------------ Posisi las (Annex I, Tabel 3.13 dan 3.14) */
   export type PlatePos = 'PA' | 'PB' | 'PC' | 'PD' | 'PE' | 'PF' | 'PG';
   export type PosCode = PlatePos | 'PH' | 'PJ' | 'H-L045' | 'J-L045';
   /** Uraian posisi dan padanan ASME/AWS (Annex I, hlm. I-1). */
   export const WELD_POSITIONS: Record<PosCode, { name: string; desc: string; asme: string }> = {
     PA: { name: 'Flat', desc: 'Pelat datar, las dari atas. Pipa berputar, sumbu horizontal atau miring.', asme: '1G, 1F' },
     PB: { name: 'Horizontal vertical', desc: 'Fillet di sudut pelat datar dan tegak, las dari atas samping.', asme: '2F' },
     PC: { name: 'Horizontal', desc: 'Pelat tegak, kampuh mendatar. Pipa tetap, sumbu vertikal.', asme: '2G' },
     PD: { name: 'Horizontal overhead', desc: 'Fillet di sudut atas kepala, las dari bawah samping.', asme: '4F' },
     PE: { name: 'Overhead', desc: 'Pelat di atas kepala, las dari bawah.', asme: '4G' },
     PF: { name: 'Vertical up', desc: 'Kampuh tegak, las naik. Pipa tetap, sumbu horizontal.', asme: '3G, 3F, 5G, 5F' },
     PG: { name: 'Vertical down', desc: 'Kampuh tegak, las turun. Pipa tetap, sumbu horizontal.', asme: '3G, 3F, 5G, 5F (turun)' },
     PH: { name: 'Pipa, naik', desc: 'Pipa tetap, sumbu horizontal, las naik.', asme: '5G, 5F (naik)' },
     PJ: { name: 'Pipa, turun', desc: 'Pipa tetap, sumbu horizontal, las turun.', asme: '5G, 5F (turun)' },
     'H-L045': { name: 'Pipa miring 45°, naik', desc: 'Pipa tetap, sumbu miring, las naik.', asme: '6G' },
     'J-L045': { name: 'Pipa miring 45°, turun', desc: 'Pipa tetap, sumbu miring, las turun.', asme: '6G (turun)' },
   };
   export type PosTest = 'butt' | 'fillet';
   export const QUALIFIED_COLS: Record<PosTest, PosCode[]> = {
     butt: ['PA', 'PB', 'PC', 'PD', 'PE', 'PF', 'PG', 'PH', 'PJ'],
     fillet: ['PA', 'PB', 'PC', 'PD', 'PE', 'PF', 'PG'],
   };
   /** Rentang posisi welder baja (Tabel 3.13 butt, Tabel 3.14 fillet, hlm. 3-18). Baris = posisi uji, '1' = terkualifikasi. */
   const POS_TABLE: Record<PosTest, Partial<Record<PosCode, string>>> = {
     butt: { PA: '110000000', PC: '111000000', PE: '111110000', PF: '110001000', PH: '110111010', PG: '000000100', PJ: '110110101', 'H-L045': '111111010', 'J-L045': '111110101' },
     fillet: { PA: '1000000', PB: '1100000', PC: '1110000', PD: '1111100', PE: '1111100', PF: '1100010', PH: '1101110', PG: '0000001', PJ: '1101101' },
   };
   /** Posisi uji yang ada di tabel untuk jenis uji ini. */
   export const testPositionsFor = (kind: PosTest): PosCode[] => Object.keys(POS_TABLE[kind]) as PosCode[];
   /** Posisi yang terkualifikasi dari satu posisi uji welder. Null bila posisi uji tidak ada di tabel. */
   export function positionRange(kind: PosTest, test: PosCode): PosCode[] | null {
     const row = POS_TABLE[kind][test];
     if (!row) return null;
     return QUALIFIED_COLS[kind].filter((_, i) => row[i] === '1');
   }

   /* ------------------------------------------------------------------ Rentang posisi WPS baja (12.F.9.6) */
   export const WPS_TEST_POSITIONS: PlatePos[] = ['PA', 'PB', 'PC', 'PD', 'PE', 'PF', 'PG'];
   /**
    * Posisi yang disetujui WPS baja dari posisi uji PQR (12.F.9.6, hlm. 12-30).
    * Satu posisi hanya untuk posisi itu. PC juga mencakup PA bila heat input sesuai 9.10.
    * PF (heat input tertinggi) + PC (terendah) mencakup semua posisi kecuali PG. PG harus diuji tersendiri.
    */
   export function wpsPositionRange(tested: PlatePos[]): { covered: PlatePos[]; allButPG: boolean } {
     const set = new Set<PlatePos>(tested);
     const allButPG = set.has('PF') && set.has('PC');
     if (allButPG) (['PA', 'PB', 'PC', 'PD', 'PE', 'PF'] as PlatePos[]).forEach((p) => set.add(p));
     if (set.has('PC')) set.add('PA');
     return { covered: WPS_TEST_POSITIONS.filter((p) => set.has(p)), allButPG };
   }

   /* ------------------------------------------------------------------ Uji tarik cruciform (12.F.4.3.3.7, Tabel 12.4) */
   export type CruciformGrade = 'normal' | 'hs36' | 'hs40';
   export const CRUCIFORM_GRADE_LABEL: Record<CruciformGrade, string> = { normal: 'A sampai E', hs36: 'A32 sampai F36', hs40: 'A40 sampai F40' };
   /** Kuat tarik-geser minimum (N/mm²) per grade (Tabel 12.4, hlm. 12-21). */
   export const CRUCIFORM_MIN: Record<CruciformGrade, number> = { normal: 350, hs36: 430, hs40: 450 };
   /**
    * Kuat tarik-geser = F / (SB · lebar spesimen) (Fig. 12.13). SB = a1 + a2 atau a3 + a4 sesuai sisi patah.
    * F dalam kN, throat dan lebar dalam mm. Lebar spesimen sekitar 35 mm.
    */
   export function cruciformShear(fKN: number | null, sb: number | null, width: number | null, grade: CruciformGrade) {
     if (fKN === null || sb === null || width === null || !(fKN > 0) || !(sb > 0) || !(width > 0)) return null;
     const strength = (fKN * 1000) / (sb * width);
     const min = CRUCIFORM_MIN[grade];
     return { strength, min, ok: strength >= min };
   }

   /* ------------------------------------------------------------------ Tabel acuan (tanpa isian) */
   
   const SRC = 'bkiWelding' as const;
   
   const WELDER: CriteriaSet = {
     source: SRC,
     groups: [
       {
         title: 'Siapa yang diuji dan siapa yang menguji',
         columns: 'value',
         rows: [
           { param: 'Wajib uji kualifikasi', value: 'Welder yang mengelas manual atau semi-mekanis (SMAW, MIG/MAG, FCAW) dan mutunya bergantung pada keterampilan tangan. Operator mesin otomatis (SAW, MAG dengan auto-carriage) wajib bila ikut mengatur atau menyetel mesin.', ref: 'Welding Sec. 3 A.2.1 dan A.2.3, hlm. 3-1' },
           { param: 'Uji awal di welding shop', value: 'Dilakukan supervisor las di hadapan Surveyor. Formulir hasil diparaf Surveyor, lalu BKI Head Office menerbitkan sertifikat.', ref: 'Welding Sec. 3 B.1, hlm. 3-2' },
           { param: 'Uji ulang di welding shop', value: 'Welding engineer yang diakui BKI boleh menguji ulang sendiri. Perpanjangan dua tahun hanya boleh diizinkan BKI, dengan berkas lengkap (WPS, formulir uji, laporan).', ref: 'Welding Sec. 3 B.2, hlm. 3-2' },
           { param: 'Daftar dan simbol welder', value: 'Welding shop menyimpan daftar welder: jumlah, nama atau kode, lingkup uji, tanggal uji awal dan ulang. Tiap welder punya simbol tersendiri. BKI dapat meminta komponen atau las ditandai simbol welder.', ref: 'Welding Sec. 3 A.4, hlm. 3-2' },
         ],
       },
       {
         title: 'Test piece dan pengujian',
         columns: 'value',
         rows: [
           { param: 'WPS untuk uji', value: 'Welding shop membuat WPS atau pWPS terpisah untuk tiap pekerjaan las. Kondisi las uji harus sama dengan produksi.', ref: 'Welding Sec. 3 C.1, hlm. 3-2' },
           { param: 'Test piece butt plate', value: 'Panjang minimum 200 mm, lebar minimum 100 mm (baja dan aluminium).', ref: 'Welding Sec. 3 Fig. 3.1, hlm. 3-3' },
           { param: 'Penandaan', value: 'Sebelum las: cap spesimen KI (pipa tetap: tandai posisi jam 12). Sesudah las: kode atau nama welder, posisi las, grade material.', ref: 'Welding Sec. 3 C.3.2.1 dan C.3.2.2, hlm. 3-6' },
           { param: 'Stop dan restart', value: 'Minimal satu stop-restart di root run dan di capping run. Tandai area itu untuk radiografi.', ref: 'Welding Sec. 3 C.3.2.3, hlm. 3-6' },
           { param: 'Butt weld', value: 'Visual dan bend test. Boleh diganti radiografi, UT (baja ferritik tebal lebih dari 8 mm), atau fracture test, kecuali untuk proses gas-shielded dengan kawat solid atau metal cored.', ref: 'Welding Sec. 3 C.4.1, hlm. 3-7' },
           { param: 'Fillet weld', value: 'Visual dan fracture test. Dua macro section boleh menggantikan fracture test.', ref: 'Welding Sec. 3 C.4.1, hlm. 3-7' },
           { param: 'Visual', value: 'Tanpa retak atau cacat serius. ISO 5817 level B (ISO 10042 untuk aluminium), kecuali excess weld metal, excess penetration, excessive convexity, dan excessive throat thickness: level C.', ref: 'Welding Sec. 3 C.4.2, hlm. 3-7' },
           { param: 'Bend test baja', value: 'Dua face dan dua root bend untuk uji awal (satu face dan satu root untuk perpanjangan). Tebal 12 mm ke atas boleh empat side bend 10 mm. Dibengkokkan 180°. Tidak boleh ada cacat terbuka lebih dari 3 mm; jumlah cacat di atas 1 mm dan di bawah 3 mm paling banyak 10 mm per spesimen. Minimal satu spesimen memuat satu stop-restart.', ref: 'Welding Sec. 3 C.4.3, hlm. 3-7 sampai 3-9' },
           { param: 'Retest', value: 'Gagal sebagian: boleh langsung dilas satu test piece baru untuk tiap jenis sambungan dan posisi yang gagal, dengan spesimen ganda; semuanya harus lolos. Gagal seluruhnya atau gagal retest: welder wajib latihan tambahan.', ref: 'Welding Sec. 3 C.5.1, hlm. 3-12' },
         ],
       },
       {
         title: 'Rentang kualifikasi',
         columns: 'value',
         collapsed: true,
         rows: [
           { param: 'Proses las', value: 'Satu uji hanya untuk satu proses: M (111), S (131, 135, 136, 138), T (141). Pengecualian: 135 dan 138 saling mencakup; kualifikasi dip (short-circuit) mencakup mode transfer lain, tidak sebaliknya. Dua proses atau lebih boleh dengan satu test piece multi-proses.', ref: 'Welding Sec. 3 D.1, Tabel 3.3, hlm. 3-13' },
           { param: 'Jenis sambungan', value: 'Butt mencakup fillet, tidak sebaliknya. Sambungan T penetrasi penuh atau sebagian: welder harus lulus butt untuk proses dan posisi yang sama. Welder tack-only boleh diuji dengan Fig. 3.5 atau 3.6.', ref: 'Welding Sec. 3 D.3, hlm. 3-14 dan 3-15' },
           { param: 'Grup filler (baja)', value: 'FM1 dan FM2 saling mencakup. FM3 mencakup FM1 sampai FM3. FM4 mencakup FM1 sampai FM4. FM5 hanya FM5. FM6 mencakup FM5 dan FM6.', ref: 'Welding Sec. 3 D.4, Tabel 3.6, hlm. 3-15' },
           { param: 'Tipe elektroda SMAW', value: 'Tipe A, RA, RB, RC, RR, R hanya mencakup kelompoknya. Tipe B (basic: 15, 16, 18, 28, 45, 48) mencakup kelompok A dan B. Tipe C (10, 11) hanya C.', ref: 'Welding Sec. 3 D.5, Tabel 3.8, hlm. 3-16' },
           { param: 'Posisi las (baja)', value: 'Gunakan kalkulator posisi di atas (butt dan fillet). Aluminium: Tabel 3.15 dan 3.16.', ref: 'Welding Sec. 3 D.7, Tabel 3.13 dan 3.14, hlm. 3-18; Annex I' },
           { param: 'Tebal dan diameter', value: 'Hitung dengan kalkulator di atas.', ref: 'Welding Sec. 3 D.6, Tabel 3.10 sampai 3.12, hlm. 3-16 dan 3-17' },
         ],
       },
       {
         title: 'Sertifikat dan masa berlaku',
         columns: 'value',
         rows: [
           { param: 'Isi sertifikat', value: 'Rentang kualifikasi (grup material, proses, tipe filler, jenis sambungan, tebal, posisi), tanggal kedaluwarsa, nama, tanggal lahir, identitas dan foto welder, nama galangan atau pabrikan. Laporan uji dan catatan revalidasi diarsipkan sebagai lampiran sertifikat.', ref: 'Welding Sec. 3 E.2 dan E.3, hlm. 3-20' },
           { param: 'Tanda tangan tiap 6 bulan', value: 'Oleh personel galangan yang bertanggung jawab atas mutu las. Syarat: welder bekerja cukup kontinu dalam lingkup sertifikat (jeda maksimal 6 bulan), pekerjaannya sesuai kondisi uji, dan tidak ada alasan meragukan keterampilannya. Bila ada yang tidak terpenuhi, BKI diberi tahu dan sertifikat dibatalkan.', ref: 'Welding Sec. 3 F.1.2 dan F.1.3, hlm. 3-20 dan 3-21' },
           { param: 'Uji ulang wajib', value: 'Tidak menggunakan suatu proses lebih dari 6 bulan (uji ulang untuk proses itu), tidak mengelas sama sekali lebih dari 6 bulan, atau BKI meragukan keterampilannya.', ref: 'Welding Sec. 3 F.2, hlm. 3-21' },
           { param: 'Revalidasi (satu opsi, tertulis di sertifikat)', value: '(1) uji ulang tiap 3 tahun. (2) Tiap 2 tahun, dua las dari 6 bulan terakhir diuji RT, UT, atau destruktif dan dicatat; memperpanjang 2 tahun. (3) Tetap berlaku selama ditandatangani, dengan verifikasi BKI paling lama tiap 3 tahun dan sistem mutu welder di galangan.', ref: 'Welding Sec. 3 F.1.4 dan F.3.1, hlm. 3-21 dan 3-22' },
           { param: 'Bila syarat revalidasi tidak terpenuhi', value: 'Uji ulang dengan lingkup sama seperti uji awal. Bila lingkup uji ulang lebih sempit, rentang berikutnya mengikuti lingkup itu.', ref: 'Welding Sec. 3 F.3.3, hlm. 3-22' },
           { param: 'Pengecualian (perbaikan)', value: 'Surveyor boleh mengizinkan welder berpengalaman tanpa dokumen kualifikasi, dengan batas waktu dan batas struktur, asal mutu las dapat diverifikasi (mis. NDT).', ref: 'Welding Sec. 3 G.2, hlm. 3-22' },
           { param: 'Uji welder dalam uji prosedur', value: 'Boleh digabung dengan uji prosedur dan namanya masuk persetujuan WPS. Sertifikat welder hanya terbit bila seluruh ketentuan standar terpenuhi dan tercatat di formulir Annex C.', ref: 'Welding Sec. 3 G.3, hlm. 3-22' },
         ],
       },
     ],
     notes: ['Formulir uji welder ada di Annex C dan format WPS/WPQR di Annex D; keduanya belum dimuat di sini.', 'Laporan uji dan hasil per spesimen dicatat p (passed) atau np (not passed) di formulir Annex C.'],
   };
   
   const WPS: CriteriaSet = {
     source: SRC,
     groups: [
       {
         title: 'Pengajuan dan alur persetujuan',
         columns: 'value',
         rows: [
           { param: 'Kapan uji prosedur', value: 'Di works pengguna di bawah pengawasan BKI, sebelum fabrikasi dimulai. Kondisi workshop (pelindung cuaca, jig, welder, cold-forming, heat treatment) ikut diuji.', ref: 'Welding Sec. 4 A.1.1, hlm. 4-1' },
           { param: 'Alur pWPS ke WPS', value: 'Galangan menyusun pWPS, test piece dilas di bawah pengawasan Surveyor. Bila lolos, BKI dapat menyetujuinya sebagai WPS. Bila hasil kurang, pWPS direvisi dan test piece dilas ulang.', ref: 'Welding Sec. 12 F.2.1 sampai F.2.4, hlm. 12-7 dan 12-8' },
           { param: 'Berkas permohonan', value: 'Ke BKI Head Office dengan tembusan Surveyor lokal: lingkup (komponen, material, tebal, diameter), proses, posisi, peralatan dan parameter, bentuk las, consumable, persiapan sambungan, cold atau hot forming, shop primer, jig, preheat dan heat input, PWHT, welder, tanggal dan lokasi uji. Sertakan pWPS dan sertifikat material.', ref: 'Welding Sec. 12 F.2.2, hlm. 12-7' },
           { param: 'Welder dalam uji prosedur', value: 'Sebaiknya minimal dua welder atau dua tim operator. Tiap orang menyiapkan tack, menyetel alat, arus, dan feed rate sendiri.', ref: 'Welding Sec. 4 B.5.3, hlm. 4-4' },
           { param: 'Pengecualian (perbaikan)', value: 'Surveyor boleh mengizinkan proses tanpa uji prosedur, dengan batas waktu dan struktur, bila terbukti lewat uji lain (mis. NDT atau production test).', ref: 'Welding Sec. 4 A.1.4, hlm. 4-1' },
         ],
       },
       {
         title: 'Uji butt weld baja (ReH ≤ 400 N/mm² dan YP47)',
         columns: 'value',
         rows: [
           { param: 'Dimensi test piece', value: 'Gunakan kalkulator di atas.', ref: 'Welding Sec. 12 F.4.2.1, hlm. 12-9' },
           { param: 'NDT sebelum dipotong', value: 'Visual 100%, uji retak permukaan 100% (PT atau MT), RT atau UT 100%. Penilaian ISO 5817 level B, kecuali excess weld metal dan excess penetration level C.', ref: 'Welding Sec. 12 F.4.2.2, hlm. 12-10 dan 12-11' },
           { param: 'Spesimen', value: 'Tarik transversal 2, tarik longitudinal 1 (bila consumable belum disetujui BKI atau pengaruh pada weld metal besar), bend transversal 4 (tebal 12 mm ke atas boleh 4 side bend), Charpy V, makro 1, kekerasan.', ref: 'Welding Sec. 12 F.4.2.2, hlm. 12-10' },
           { param: 'Bend', value: 'Mandrel 4 kali tebal spesimen, sudut 180°. Pori kecil sampai 3 mm ditoleransi. Elongasi bend harus tercapai sebelum retak pertama muncul.', ref: 'Welding Sec. 12 F.4.2.2.4, hlm. 12-12' },
           { param: 'Charpy', value: 'Rata-rata tiga spesimen per lokasi notch (weld metal, fusion line, HAZ). Tebal di bawah 10 mm boleh specimen lebih kecil dengan energi direduksi: 10×7,5 menjadi 5/6, 10×5 menjadi 2/3. Tebal di bawah 5 mm umumnya tanpa Charpy.', ref: 'Welding Sec. 12 F.4.2.2.5, hlm. 12-12 dan 12-14' },
           { param: 'Kekerasan', value: 'Wajib untuk baja dengan ReH 355 N/mm² ke atas dan umumnya coran dan tempa. Vickers HV10, jarak antar indentasi 1 mm, dua baris uji. Tambahan: dua indentasi di GCHAZ (satu di atas dan satu di bawah baris uji); YP47 termasuk titik di tengah tebal. Maksimum 350 HV10 (baja kekuatan tinggi, coran, tempa ReH ≤ 400, YP47); 380 HV10 untuk baja BCA.', ref: 'Welding Sec. 12 F.4.2.2.7, hlm. 12-14 dan 12-15' },
           { param: 'Baja HS dan Q&T (ReH 420 sampai 960)', value: 'Uji prosedur mengikuti 12.F.5. Mandrel bend: 5 kali tebal untuk 420 sampai 500 N/mm², 6 kali untuk di atas 500 sampai 690. Kekerasan maks.: 350 HV10 (ReH 420; sampai 380 untuk fillet single-pass dengan pertimbangan khusus BKI), 420 HV10 (di atas 420 sampai 690), 450 HV10 (890 dan 960). Fillet pada ReH di atas 460: wajib uji cruciform terpisah; bila patah di las, kuat geser tarik rata-rata minimal 80% kekuatan tarik logam induk. Impak: sama dengan logam induk.', ref: 'Welding Sec. 12 F.5.4 sampai F.5.7, hlm. 12-23' },
           { param: 'Tambahan', value: 'CTOD dapat diminta untuk baja YP47 (ISO 15653, SENB). Satu set tiap lokasi notch: GCHAZ dan weld metal. Uji pada −10 °C atau suhu desain, mana yang lebih rendah. Nilai tunggal minimum 0,18 mm, rata-rata tiga spesimen minimum 0,20 mm.', ref: 'Welding Sec. 12 F.4.2.2.8, hlm. 12-15' },
         ],
       },
       {
         title: 'Uji fillet: T-joint dan cruciform (12.F.4.3)',
         columns: 'value',
         collapsed: true,
         rows: [
           { param: 'Kapan dipakai', value: 'Pelat ber-shop primer: T-joint atau cruciform wajib; untuk PA, PB, PD, PF cukup T-joint. Pelat tanpa shop primer di PA, PB, PD, PF boleh dinilai lewat uji butt dengan persetujuan BKI. Shop primer di uji harus sama jenis dan tebal keringnya dengan produksi.', ref: 'Welding Sec. 12 F.4.3 dan F.4.3.1, hlm. 12-16' },
           { param: 'Pengelasan', value: 'Root gap maks. 0,5 mm. Throat sesuai produksi, maks. 0,5 kali tebal pelat. Tack ikut dilas bila di produksi dilas-timpa. Single-run manual/semi-otomatis: satu stop-restart ditandai. T-joint dilas satu sisi, satu posisi per test piece.', ref: 'Welding Sec. 12 F.4.3 dan F.4.3.2, hlm. 12-16 dan 12-18' },
           { param: 'T-joint', value: 'Visual 100%, uji retak permukaan 100%, makro 2 spesimen, kekerasan, fracture test.', ref: 'Welding Sec. 12 F.4.3.3.1, hlm. 12-18' },
           { param: 'Cruciform (satu set)', value: 'Visual 100%, uji retak permukaan 100%, tarik cruciform 3 spesimen, makro 2, kekerasan, fracture test dari sisa test piece di sisi bergantian.', ref: 'Welding Sec. 12 F.4.3.3.2, hlm. 12-18' },
           { param: 'Penilaian fillet', value: 'ISO 5817 level B, kecuali excess convexity dan excess throat: level C. Makro: minimal 2 penampang (satu di stop-restart untuk single-run), difoto skala 1:1 sampai 1:3.', ref: 'Welding Sec. 12 F.4.3.3.3 dan F.4.3.3.4, hlm. 12-18 dan 12-19' },
           { param: 'Kekerasan fillet', value: 'Untuk ReH ≥ 355 N/mm², coran, dan tempa. HV10, dua baris, minimal 3 titik di weld metal, HAZ kedua sisi, dan logam induk, ditambah dua indentasi di GCHAZ (satu di atas dan satu di bawah baris uji), jarak 1 mm. Maks. 350 HV10 (ReH ≤ 400); fillet single-pass sampai 380 HV10 dengan pertimbangan khusus BKI.', ref: 'Welding Sec. 12 F.4.3.3.5, hlm. 12-19' },
           { param: 'Fracture test', value: 'Pelat tegak dilipat ke pelat dasar. Nilai retak, pori, inklusi, lack of fusion, dan penetrasi akar menurut ISO 5817 level B.', ref: 'Welding Sec. 12 F.4.3.3.6, hlm. 12-21' },
           { param: 'Tarik cruciform', value: 'Gunakan kalkulator di atas. Min. 350 (A sampai E), 430 (A32 sampai F36), 450 N/mm² (A40 sampai F40).', ref: 'Welding Sec. 12 F.4.3.3.7, Tabel 12.4, hlm. 12-21' },
         ],
       },
       {
         title: 'Persyaratan hasil uji prosedur (Tabel 12.2)',
         columns: 'value',
         rows: [
           { param: 'A, B, D, E (normal)', value: 'Yield ≥ 305, tarik ≥ 400 N/mm², elongasi ≥ 22%. Charpy 47 J (PA, PC, PE), 34 J (PF, PG dan las mekanis penuh). Suhu: A +20, B dan D 0, E −20 °C.', note: 'Grade A dan B: energi minimum 27 J di fusion line dan HAZ.', ref: 'Welding Sec. 12 Tabel 12.2, hlm. 12-11' },
           { param: 'A32 sampai F32', value: 'Yield ≥ 335, tarik ≥ 440 N/mm², elongasi ≥ 22%. Charpy 47 J / 34 J / 34 J. Suhu: A32 +20, D32 0, E32 −20, F32 −40 °C.', ref: 'Welding Sec. 12 Tabel 12.2, hlm. 12-11' },
           { param: 'A36 sampai F36', value: 'Yield ≥ 375, tarik ≥ 490 N/mm², elongasi ≥ 22%. Charpy 47 J / 34 J / 34 J. Suhu sama seperti A32 sampai F32.', ref: 'Welding Sec. 12 Tabel 12.2, hlm. 12-11' },
           { param: 'A40 sampai F40', value: 'Yield ≥ 400, tarik ≥ 510 N/mm², elongasi ≥ 22%. Charpy 47 J (PA, PC, PE), 39 J (PF, PG dan mekanis penuh). Suhu sama.', ref: 'Welding Sec. 12 Tabel 12.2, hlm. 12-11' },
           { param: 'E47', value: 'Yield ≥ 460, tarik ≥ 570 N/mm², elongasi ≥ 19%. Charpy 64 J di semua posisi pada −20 °C. Mandrel bend 5 kali tebal.', ref: 'Welding Sec. 12 Tabel 12.2, hlm. 12-11' },
         ],
       },
       {
         title: 'Retest dan pelaporan',
         columns: 'value',
         collapsed: true,
         rows: [
           { param: 'NDT gagal', value: 'Satu test piece baru dilas dan diperiksa sama. Gagal lagi: pWPS dianggap tidak mampu memenuhi syarat tanpa modifikasi.', ref: 'Welding Sec. 12 F.4.4, hlm. 12-21' },
           { param: 'Spesimen destruktif gagal karena cacat las', value: 'Dua spesimen pengganti untuk tiap yang gagal. Tarik gagal: dua tambahan, keduanya harus lolos. Kekerasan: satu nilai terlalu tinggi memicu uji tambahan, semuanya tidak boleh melebihi batas.', ref: 'Welding Sec. 12 F.4.4, hlm. 12-21 dan 12-22' },
           { param: 'Charpy gagal', value: 'Tiga spesimen tambahan; rata-rata enam harus memenuhi, hanya dua boleh di bawah rata-rata dan hanya satu di bawah 70% nilai syarat. Selain itu uji prosedur gagal.', ref: 'Welding Sec. 4 C.2.3, hlm. 4-6; Sec. 12 F.4.4, hlm. 12-22' },
           { param: 'WPQR dan laporan', value: 'Kondisi las dan hasil uji dicatat dalam WPQR (format Annex D), ditandatangani Surveyor penyaksi dan welding supervisor, dikirim ke BKI rangkap dua. Sisa test piece dan dokumen disimpan sampai persetujuan BKI terbit.', ref: 'Welding Sec. 12 F.4.5, hlm. 12-22; Sec. 4 C.3, hlm. 4-6' },
         ],
       },
       {
         title: 'Rentang persetujuan WPS',
         columns: 'value',
         rows: [
           { param: 'Tebal', value: 'Gunakan kalkulator di atas. Pelat berbeda tebal: tebal yang lebih kecil menentukan. Las vertikal turun (PG): tebal uji adalah batas atas.', ref: 'Welding Sec. 12 F.9.5, Tabel 12.6 dan 12.7, hlm. 12-30 sampai 12-32' },
           { param: 'Posisi', value: 'Uji di satu posisi hanya berlaku untuk posisi itu. Untuk rentang posisi, las di posisi heat input tertinggi (umumnya PF/3G naik) dan terendah (umumnya PC/2G): kombinasi 2G + 3G naik mencakup semua posisi kecuali vertikal turun (PG). PG diuji sendiri. Uji PC dapat mencakup PA dan PC bila heat input sesuai. Bila WPQR tidak mendukung rentang posisi WPS, perlu test piece tambahan (F.10.3.5). Aluminium: satu posisi mencakup semua.', ref: 'Welding Sec. 12 F.9.6 dan F.10.3.5, hlm. 12-30' },
           { param: 'Proses', value: 'Hanya untuk proses yang diuji. Multi-run ke single-run tidak boleh. Proses tunggal dari WPS multi-proses tidak boleh dipakai di produksi. Las mekanis dan otomatis diuji terpisah dari semi-otomatis. Gas pelindung terbatas pada komposisi nominal yang diuji.', ref: 'Welding Sec. 12 F.9.7, hlm. 12-32' },
           { param: 'Consumable', value: 'Heat input sampai 50 kJ/cm (35 kJ/cm untuk kekuatan 420 N/mm² ke atas kondisi QT): boleh ganti merk ke consumable BKI dengan grade mark sama, hidrogen sama atau lebih rendah, dan semua suffix Sec. 5.B sampai F sama. Baja 890 dan 960 N/mm²: merk tidak boleh diganti. Suhu desain di bawah −20 °C: ada syarat tambahan untuk SMAW dan FCAW (grade 3Y ke atas), lihat F.9.8.1 b). Di atas batas heat input itu (high heat input) merk juga tidak boleh diganti.', ref: 'Welding Sec. 12 F.9.8, hlm. 12-32' },
           { param: 'Jenis arus', value: 'Ganti jenis arus (AC, DC, pulsa) atau polaritas perlu kualifikasi baru. Proses 111 (SMAW): AC mencakup DC bila tanpa uji impact.', ref: 'Welding Sec. 12 F.9.9, hlm. 12-32' },
           { param: 'Heat input', value: 'Gunakan kalkulator di atas.', ref: 'Welding Sec. 12 F.9.10, hlm. 12-33' },
           { param: 'Baja Q&T dengan ReH di atas 400', value: 'Satu level kekuatan berlaku untuk level yang sama dan satu level di bawahnya per grade toughness; uji di 960 mencakup 960 dan 890, uji di 890 hanya 890. Grade toughness yang sama atau lebih rendah dari yang diuji. Approval baja Q&T tidak mencakup baja TM dan sebaliknya. High heat input: pelat tanpa notasi hanya untuk grade toughness dan level kekuatan yang diuji; tidak berlaku untuk 550 sampai 960 N/mm².', ref: 'Welding Sec. 12 F.9.4.3, hlm. 12-30' },
           { param: 'Jenis sambungan butt', value: 'Uji di satu sisi dengan backing (A): berlaku A dan C (baja dan aluminium). Satu sisi tanpa backing (B): A, B, C, D. Dua sisi dengan gouging (C): hanya C. Dua sisi tanpa gouging (D): baja C dan D; aluminium A, C, dan D. Butt mencakup sambungan penetrasi penuh dan sebagian termasuk T-joint (BKI dapat meminta uji T-joint tambahan). Butt tanpa shop primer yang dilas-timpa juga mencakup fillet dalam rentang tebal fillet (9.5.2).', ref: 'Welding Sec. 12 F.9.13, Tabel 12.8, hlm. 12-34' },
           { param: 'Grup aluminium', value: 'Grup A: 5754. Grup B: 5059, 5083, 5086, 5383, 5456. Grup C: 6005A, 6061, 6082. Uji satu paduan mencakup paduan grup yang sama dengan kekuatan tarik sama atau lebih rendah. Grup B mencakup grup A.', ref: 'Welding Sec. 12 F.9.4.6, hlm. 12-29 dan 12-30' },
         ],
       },
       {
         title: 'Masa berlaku dan production test',
         columns: 'value',
         rows: [
           { param: 'Berpindah works', value: 'Persetujuan prosedur umumnya tidak dapat dipindahkan. Cabang terdekat di bawah pengawasan tetap works induk bisa dikecualikan. Uji di workshop tidak otomatis berlaku untuk las di lapangan.', ref: 'Welding Sec. 4 D.1, hlm. 4-6 dan 4-7' },
           { param: 'Masa berlaku (lambung)', value: 'Umumnya tanpa batas waktu selama kondisi uji tidak berubah signifikan. Terikat pada persetujuan welding shop dan berakhir bersamanya. BKI memeriksa saat pembaruan tiga tahunan.', ref: 'Welding Sec. 4 D.3.1 sampai D.3.3 dan Tabel 4.1, hlm. 4-7 dan 4-8' },
           { param: 'Dicabut', value: 'BKI dapat mencabut sebagian atau seluruhnya dan meminta uji baru bila ragu proses diterapkan benar, atau ada cacat atau kerusakan las.', ref: 'Welding Sec. 4 D.3.4, hlm. 4-7' },
           { param: 'Production test', value: 'Dilakukan selama fabrikasi bila proses lama tidak dipakai di bawah pengawasan BKI, ada keraguan mutu, atau parameter, consumable, atau personel berubah. Lingkup ditentukan kasus per kasus.', ref: 'Welding Sec. 4 A.3.2 dan A.3.3, hlm. 4-2; Sec. 12 I.4, hlm. 12-61' },
         ],
       },
     ],
     notes: [
       'Ukuran test piece fillet dan cruciform ada di kalkulator di atas; syarat spesimen dan hasil uji fillet ada di grup Uji fillet. Belum dimuat: baja kekuatan sangat tinggi (12.F.5), aluminium (12.F.6), dan Annex D (format WPS dan WPQR).',
       'Persyaratan impact Tabel 12.2 berlaku untuk test piece dengan las tegak lurus arah rol pelat.',
     ],
   };
   
   const INSPECT: CriteriaSet = {
     source: SRC,
     groups: [
       {
         title: 'Grade mutu las (Tabel 12.10)',
         columns: 'value',
         rows: [
           { param: 'Grade 1: ISO 5817 level B', value: 'Tegangan statis berat atau terutama dinamis, dan atau esensial bagi keutuhan struktur. Contoh: sambungan transversal pada flens atas dan bawah dalam 0,5 L tengah kapal (kulit dasar termasuk bilge strake, strength deck termasuk sheer strake), girder dan stiffener longitudinal, hatch coaming longitudinal, rudder heel, kopling rudder, shaft strut, main girder engine bed. Inspeksi: visual, cek dimensi acak, NDT intensitas lebih besar, leak test bila perlu.', ref: 'Welding Sec. 12 Tabel 12.10, hlm. 12-64 dan 12-65' },
           { param: 'Grade 2: ISO 5817 level C', value: 'Tegangan sedang, atau kegagalan hanya menghilangkan fungsi komponen tanpa membahayakan struktur. Contoh: sekat longitudinal di daerah flens, sambungan transversal di luar 0,5 L, kulit lainnya dan double bottom, sekat transversal kedap air kapal kargo kering, web frame, tutup palka. NDT intensitas lebih ringan.', ref: 'Welding Sec. 12 Tabel 12.10, hlm. 12-64 dan 12-65' },
           { param: 'Grade 3: ISO 5817 level D', value: 'Tegangan kecil, komponen sekunder: geladak, sekat dan stiffener di luar struktur utama, geladak superstruktur dan rumah geladak, bulwark. Visual; NDT bila ragu.', ref: 'Welding Sec. 12 Tabel 12.10, hlm. 12-64 dan 12-65' },
           { param: 'Standar lain', value: 'Ketentuan sebanding dari standar lain boleh dipakai untuk penilaian dengan persetujuan BKI.', ref: 'Welding Sec. 12 Tabel 12.10 catatan 4, hlm. 12-65' },
         ],
       },
       {
         title: 'Lingkup NDT (12.I.6)',
         columns: 'value',
         rows: [
           { param: 'Jumlah titik uji grade 1 dan 2', value: 'Gunakan kalkulator di atas. Sekitar 2/3 pada grade 1 dan 1/3 pada grade 2. Kapal tanpa bukti kekuatan memanjang khusus (umumnya panjang di bawah 65 m) boleh 70%, disepakati dengan BKI dan dicatat di inspection schedule.', ref: 'Welding Sec. 12 I.6.3, I.6.4, I.6.6, hlm. 12-61 dan 12-62' },
           { param: 'Pengurangan lingkup', value: 'BKI Head Office dapat menyetujui bila kondisi produksi tetap (welder, proses, consumable sama, repetisi, atau las otomatis) dan terbukti hasil seragam baik dengan repair rate rendah.', ref: 'Welding Sec. 12 I.6.7, hlm. 12-62' },
           { param: 'Lokasi RT acak', value: 'Utamanya di persilangan las longitudinal dan transversal, sambungan seksi, serta sambungan sulit atau dilas di posisi tetap.', ref: 'Welding Sec. 12 I.6.8, hlm. 12-62 dan 12-63' },
           { param: 'RT atau UT', value: 'UT boleh menggantikan sebagian RT; untuk tebal 30 mm ke atas UT lebih dipilih. Satu titik RT adalah film 480 mm, satu titik UT adalah 1 m las.', ref: 'Welding Sec. 12 I.6.3 dan I.6.9, hlm. 12-61 dan 12-63' },
           { param: 'Uji retak permukaan', value: 'Umumnya setelah las seksi besar, coran dan tempa, las di bawah tegangan atau suhu rendah, bevel volume besar (tebal sekitar 30 mm ke atas), dan fillet tebal (mis. sternpost, pemasangan mast, stool sekat).', ref: 'Welding Sec. 12 I.6.11, hlm. 12-63' },
           { param: 'Komponen khusus', value: 'Deck stringer dan sheer strake dalam 0,5 L: grade 1, UT 100% bila perlu penetrasi penuh; di luar 0,5 L: grade 2, UT 10%. Kopling rudder horizontal ke badan rudder dan rudderstock ke kopling: grade 1, UT 100% dan uji retak permukaan 100%. T-joint bevel penetrasi penuh: grade 1 atau 2 menurut posisi, UT 100% atau 10%. Restart electroslag atau electrogas: RT atau UT 100% atau 10% menurut grade, UT dengan sensitivitas naik 12 dB.', ref: 'Welding Sec. 12 I.6.5, hlm. 12-62' },
         ],
       },
       {
         title: 'Specimen produksi dan leak test',
         columns: 'value',
         rows: [
           { param: 'Specimen produksi', value: 'Dapat diminta bila material, proses, atau beban memerlukan bukti sifat mekanis sambungan produksi. Dilas dan diuji seperti uji prosedur; lingkup ditentukan kasus per kasus.', ref: 'Welding Sec. 12 I.4, hlm. 12-61' },
           { param: 'Leak test las', value: 'Sesuai Rules for Hull, sebelum cat atau semen. Metode lain (udara bertekanan, vakum, deteksi gas) boleh dengan persetujuan BKI; BKI juga dapat meminta sebagai tambahan.', ref: 'Welding Sec. 12 I.5, hlm. 12-61' },
         ],
       },
     ],
     notes: [
       'Dokumen menulis "Table 12.9" di I.6.1 dan I.6.2, tetapi tabel grade mutu las bernomor 12.10 (hlm. 12-64).',
       'Rumus jumlah titik uji memuat koefisien untuk kapal kargo, bulk, kontainer, dan tanker. Tongkang dan ponton dengan daerah layar terbatas mengacu Peraturan Kapal Domestik (Pt.8 Vol.I) Bab 5: pilih rezim Domestik.',
       'Batas cacat visual dan geometri ISO 5817 (Annex F) ada di kalkulator Batas cacat las. Kriteria penerimaan NDT rinci (Sec. 10) belum dimuat.',
     ],
   };
   
   const DSRC = 'bkiDomestic' as const;
   
   const DOM_WPS: CriteriaSet = {
     source: DSRC,
     groups: [
       {
         title: 'Persetujuan dan prosedur',
         columns: 'value',
         rows: [
           { param: 'Welding shop', value: 'Galangan dan bengkel las perlu persetujuan BKI mengikuti Rules for Welding, kecuali welding supervisor: cukup punya pengetahuan las dan sertifikat kualifikasi setara welding inspector.', ref: 'Domestik Bab 5 B.1, hlm. 5-1' },
           { param: 'Uji prosedur', value: 'Untuk konstruksi lambung dan perpipaan mengikuti ISO 15614-1 Level 1 edisi terbaru, bukan Sec. 12.F. Sampel dilas sesuai pWPS; pengelasan dan pengujian disaksikan Surveyor.', ref: 'Domestik Bab 5 B.2 dan B.2.1, hlm. 5-1' },
           { param: 'Rentang kualifikasi selain tebal', value: 'Mengikuti Rules for Welding (Sec. 12.F.9). Tebal mengikuti Tabel 5.2.', ref: 'Domestik Bab 5 B.2.2.3.1, hlm. 5-5' },
           { param: 'Fillet', value: 'Sambungan butt dan fillet mengkualifikasi semua ukuran las fillet dan semua tebal material.', ref: 'Domestik Bab 5 B.2.2.3.2, hlm. 5-5' },
         ],
       },
       {
         title: 'Sampel uji dan pengujian',
         columns: 'value',
         rows: [
           { param: 'Dimensi sampel', value: 'Pelat butt: a minimal 150 mm di tiap sisi las, b minimal 250 mm. Pipa butt: a minimal 150 mm. T-joint: a minimal 150 mm, b minimal 250 mm. Gunakan kalkulator di atas.', ref: 'Domestik Bab 5 B.2.1, Gbr. 5.1 sampai 5.3, hlm. 5-2 dan 5-3' },
           { param: 'Butt penetrasi penuh', value: 'Pemeriksaan visual 100%, uji tarik melintang 2 spesimen, uji tekuk melintang 4 spesimen, uji makroskopik 1 spesimen, uji kekerasan.', ref: 'Domestik Bab 5 B.2.2.1, Tabel 5.1, hlm. 5-3' },
           { param: 'Fillet', value: 'Pemeriksaan visual 100%, pengecekan retak permukaan (surface crack detection) 100%, uji makroskopik 2 spesimen, uji kekerasan.', ref: 'Domestik Bab 5 B.2.2.1, Tabel 5.1, hlm. 5-3' },
           { param: 'Uji kekerasan', value: 'Hanya disyaratkan untuk baja dengan yield strength 355 N/mm² ke atas.', ref: 'Domestik Bab 5 Tabel 5.1 catatan 1, hlm. 5-3' },
           { param: 'Lokasi spesimen', value: 'Ujung pelat dibuang 25 mm. Butt pelat: area tarik, tekuk, dan makro menurut Gbr. 5.4. Butt pipa: Gbr. 5.5. Fillet: area makro menurut Gbr. 5.6.', ref: 'Domestik Bab 5 B.2.2.2, Gbr. 5.4 sampai 5.6, hlm. 5-4 dan 5-5' },
         ],
       },
       {
         title: 'Rentang tebal butt (Tabel 5.2)',
         columns: 'value',
         collapsed: true,
         rows: [
           { param: '3 < t ≤ 12', value: 'Material induk 0,5t (minimal 3 mm) sampai 2t. Deposit per proses maksimal 2s.', ref: 'Domestik Bab 5 Tabel 5.2, hlm. 5-5' },
           { param: '12 < t ≤ 20', value: 'Material induk 5 sampai 2t. Deposit maksimal 2s.', ref: 'Domestik Bab 5 Tabel 5.2, hlm. 5-5' },
           { param: '20 < t ≤ 40', value: 'Material induk 5 sampai 2t. Deposit maksimal 2s bila s < 20; maksimal 2t bila s ≥ 20.', ref: 'Domestik Bab 5 Tabel 5.2, hlm. 5-5' },
           { param: '40 < t ≤ 100', value: 'Material induk 5 sampai 200. Deposit maksimal 2s bila s < 20; maksimal 200 bila s ≥ 20.', ref: 'Domestik Bab 5 Tabel 5.2, hlm. 5-5' },
           { param: '100 < t ≤ 150', value: 'Material induk 5 sampai 200. Deposit maksimal 2s bila s < 20; maksimal 300 bila s ≥ 20.', ref: 'Domestik Bab 5 Tabel 5.2, hlm. 5-5' },
         ],
       },
     ],
     notes: [
       'Tabel 5.1 tidak memuat uji impact (Charpy) dan tidak memuat batas heat input. Bila material atau notasi mensyaratkannya, cek ke BKI.',
       'Satu s = tebal deposit las untuk masing-masing proses.',
     ],
   };
   
   const DOM_INSPECT: CriteriaSet = {
     source: DSRC,
     groups: [
       {
         title: 'Jumlah titik uji NDT',
         columns: 'value',
         rows: [
           { param: 'Rumus', value: 'A = L(B + H) / 46,5. A adalah jumlah minimum posisi uji NDT. L = panjang antara garis tegak lurus Lpp (m), B = lebar kapal (m), H = tinggi kapal diukur pada L/2 (m). Gunakan kalkulator di atas.', ref: 'Domestik Bab 5 B.3.1, hlm. 5-5 dan 5-6' },
           { param: 'Distribusi', value: '2/3 dari jumlah posisi uji pada sambungan grade kualitas 1, 1/3 sisanya pada grade 2. Pembagian grade mengikuti Rules for Welding Tabel 12.10.', ref: 'Domestik Bab 5 B.3.2, hlm. 5-6' },
           { param: 'Pengurangan', value: 'Dapat dipertimbangkan untuk las yang dibuat mesin las otomatis bila hasil pemeriksaan menunjukkan mutu las konsisten dan memuaskan.', ref: 'Domestik Bab 5 B.3.1, hlm. 5-6' },
           { param: 'Ketentuan inspeksi lain', value: 'Mengikuti Rules for Welding Sec. 12.I (grade mutu las, metode dan lingkup NDT lain).', ref: 'Domestik Bab 5 B.3.1, hlm. 5-5' },
         ],
       },
     ],
     notes: ['Ketentuan Sec. 12.I yang berlaku untuk domestik ada di acuan Seagoing di bawah, kecuali rumus jumlah titik uji, yang diganti rumus domestik di atas.'],
   };
   
   export const WELDING_CRITERIA = { welder: WELDER, wps: WPS, inspect: INSPECT, domWps: DOM_WPS, domInspect: DOM_INSPECT } as const;
   