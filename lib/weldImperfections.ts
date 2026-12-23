/* Batas cacat las baja menurut ISO 5817, dari BKI Rules for Welding Pt.1 Vol.VI Annex F (hlm. F-1 sampai F-8).
   Hanya cacat yang dapat diukur di lapangan (visual dan geometri). Fungsi murni.
   Baris 1.14 (level C, t > 3) dan 3.2 memakai nilai ISO 5817:2014, karena isian di Annex F tidak konsisten antar level. */

   export type Level = 'D' | 'C' | 'B';
   export const LEVELS: Level[] = ['D', 'C', 'B'];
   /** Grade mutu las lambung ke level ISO 5817 (Tabel 12.10). */
   export const LEVEL_GRADE: Record<Level, string> = { D: 'Grade 3', C: 'Grade 2', B: 'Grade 1' };
   
   /** Masukan ukuran: t tebal (yang lebih kecil untuk misalignment), a throat nominal, b lebar las, s tebal butt nominal. */
   export type Dim = 't' | 'a' | 'b' | 's';
   export type Dims = Partial<Record<Dim, number | null>>;
   
   export type Limit =
     | { kind: 'max'; value: number }
     | { kind: 'min'; value: number }
     | { kind: 'np' }
     | { kind: 'free' };
   
   type Row = Record<Level, (d: Required<Record<Dim, number>>) => Limit>;
   
   const max = (v: number, cap?: number): Limit => ({ kind: 'max', value: cap === undefined ? v : Math.min(v, cap) });
   const NP: Limit = { kind: 'np' };
   const FREE: Limit = { kind: 'free' };
   const min = (v: number): Limit => ({ kind: 'min', value: v });
   
   export type Imperfection = {
     key: string;
     no: string;
     name: string;
     iso: string;
     /** Ukuran yang perlu diisi selain nilai terukur. t selalu dipakai untuk memilih baris tebal. */
     needs: Dim[];
     /** Yang diukur: tinggi atau ukuran h (mm), atau sudut α (°). */
     measure: 'h' | 'angle' | 'none';
     hint: string;
     thin: Row | null;
     thick: Row;
   };
   
   /** Baris untuk t 0,5 sampai 3 mm (thin) dan t > 3 mm (thick). Bila thin null, baris thick berlaku untuk t ≥ 0,5. */
   export const IMPERFECTIONS: Imperfection[] = [
     {
       key: 'crack', no: '1.1, 1.2, 2.1', name: 'Retak (termasuk crater crack)', iso: '100, 104', needs: [], measure: 'none',
       hint: 'Tidak diizinkan di semua level.',
       thin: null, thick: { D: () => NP, C: () => NP, B: () => NP },
     },
     {
       key: 'porosSurf', no: '1.3', name: 'Pori permukaan (satu pori)', iso: '2017', needs: ['s'], measure: 'h',
       hint: 'Isi s = tebal las butt, atau a = throat untuk fillet. Ukur diameter pori terbesar.',
       thin: { D: (d) => max(0.3 * d.s), C: () => NP, B: () => NP },
       thick: { D: (d) => max(0.3 * d.s, 3), C: (d) => max(0.3 * d.s, 2), B: () => NP },
     },
     {
       key: 'undercut', no: '1.7', name: 'Undercut', iso: '5011, 5012', needs: [], measure: 'h',
       hint: 'Transisi harus halus. Ukur kedalaman h.',
       thin: { D: (d) => max(0.2 * d.t), C: (d) => max(0.1 * d.t), B: () => NP },
       thick: { D: (d) => max(0.2 * d.t, 1), C: (d) => max(0.1 * d.t, 0.5), B: (d) => max(0.05 * d.t, 0.5) },
     },
     {
       key: 'craterPipe', no: '1.4', name: 'End crater pipe', iso: '2025', needs: [], measure: 'h',
       hint: 'Ukur kedalaman h.',
       thin: { D: (d) => max(0.2 * d.t), C: () => NP, B: () => NP },
       thick: { D: (d) => max(0.2 * d.t, 2), C: (d) => max(0.2 * d.t, 1), B: () => NP },
     },
     {
       key: 'lackFusion', no: '1.5', name: 'Lack of fusion (tampak di permukaan)', iso: '401', needs: [], measure: 'none',
       hint: 'Tidak diizinkan.',
       thin: null, thick: { D: () => NP, C: () => NP, B: () => NP },
     },
     {
       key: 'rootPen', no: '1.6', name: 'Incomplete root penetration (butt satu sisi)', iso: '4021', needs: [], measure: 'h',
       hint: 'Hanya las butt satu sisi. Level D: cacat pendek saja.',
       thin: null, thick: { D: (d) => max(0.2 * d.t, 2), C: () => NP, B: () => NP },
     },
     {
       key: 'shrinkGroove', no: '1.8', name: 'Shrinkage groove', iso: '5013', needs: [], measure: 'h',
       hint: 'Transisi harus halus.',
       thin: { D: (d) => max(0.2 + 0.1 * d.t), C: (d) => max(0.1 * d.t), B: () => NP },
       thick: { D: (d) => max(0.2 * d.t, 2), C: (d) => max(0.1 * d.t, 1), B: (d) => max(0.05 * d.t, 0.5) },
     },
     {
       key: 'excessWeld', no: '1.9', name: 'Excess weld metal (butt)', iso: '502', needs: ['b'], measure: 'h',
       hint: 'b = lebar las. h = tinggi reinforcement di atas permukaan pelat.',
       thin: null,
       thick: { D: (d) => max(1 + 0.25 * d.b, 10), C: (d) => max(1 + 0.15 * d.b, 7), B: (d) => max(1 + 0.1 * d.b, 5) },
     },
     {
       key: 'convexity', no: '1.10', name: 'Excessive convexity (fillet)', iso: '503', needs: ['b'], measure: 'h',
       hint: 'b = lebar muka las fillet. h = cembung di atas garis lurus antar kaki.',
       thin: null,
       thick: { D: (d) => max(1 + 0.25 * d.b, 5), C: (d) => max(1 + 0.15 * d.b, 4), B: (d) => max(1 + 0.1 * d.b, 3) },
     },
     {
       key: 'excessPen', no: '1.11', name: 'Excess penetration', iso: '504', needs: ['b'], measure: 'h',
       hint: 'b = lebar penetrasi di sisi akar.',
       thin: { D: (d) => max(1 + 0.6 * d.b), C: (d) => max(1 + 0.3 * d.b), B: (d) => max(1 + 0.1 * d.b) },
       thick: { D: (d) => max(1 + 1.0 * d.b, 5), C: (d) => max(1 + 0.6 * d.b, 4), B: (d) => max(1 + 0.2 * d.b, 3) },
     },
     {
       key: 'toeButt', no: '1.12', name: 'Sudut kaki las (butt)', iso: '505', needs: [], measure: 'angle',
       hint: 'α = sudut antara permukaan pelat dan muka las di kaki las. Makin besar makin baik.',
       thin: null, thick: { D: () => min(90), C: () => min(100), B: () => min(150) },
     },
     {
       key: 'toeFillet', no: '1.12', name: 'Sudut kaki las (fillet)', iso: '505', needs: [], measure: 'angle',
       hint: 'α1 dan α2 di kedua kaki harus memenuhi. Masukkan yang terkecil.',
       thin: null, thick: { D: () => min(90), C: () => min(110), B: () => min(110) },
     },
     {
       key: 'overlap', no: '1.13', name: 'Overlap', iso: '506', needs: ['b'], measure: 'h',
       hint: 'b = lebar overlap. Hanya level D yang mengizinkan.',
       thin: null, thick: { D: (d) => max(0.2 * d.b), C: () => NP, B: () => NP },
     },
     {
       key: 'sagging', no: '1.14', name: 'Sagging / kampuh tidak penuh', iso: '509, 511', needs: [], measure: 'h',
       hint: 'Cacat pendek saja. Transisi harus halus.',
       thin: { D: (d) => max(0.25 * d.t), C: (d) => max(0.1 * d.t), B: () => NP },
       thick: { D: (d) => max(0.25 * d.t, 2), C: (d) => max(0.1 * d.t, 1), B: (d) => max(0.05 * d.t, 0.5) },
     },
     {
       key: 'burn', no: '1.15', name: 'Burn through', iso: '510', needs: [], measure: 'none',
       hint: 'Tidak diizinkan di semua level.',
       thin: null, thick: { D: () => NP, C: () => NP, B: () => NP },
     },
     {
       key: 'asym', no: '1.16', name: 'Kaki fillet tidak sama', iso: '512', needs: ['a'], measure: 'h',
       hint: 'Berlaku bila fillet asimetris tidak disyaratkan. h = selisih panjang kaki, a = throat nominal.',
       thin: null, thick: { D: (d) => max(2 + 0.2 * d.a), C: (d) => max(2 + 0.15 * d.a), B: (d) => max(1.5 + 0.15 * d.a) },
     },
     {
       key: 'rootConc', no: '1.17', name: 'Root concavity', iso: '515', needs: [], measure: 'h',
       hint: 'Cacat pendek saja. Transisi harus halus.',
       thin: { D: (d) => max(0.2 + 0.1 * d.t), C: (d) => max(0.1 * d.t), B: () => NP },
       thick: { D: (d) => max(0.2 * d.t, 2), C: (d) => max(0.1 * d.t, 1), B: (d) => max(0.05 * d.t, 0.5) },
     },
     {
       key: 'throatLow', no: '1.20', name: 'Throat kurang', iso: '5213', needs: ['a'], measure: 'h',
       hint: 'h = kekurangan throat terhadap a nominal. Cacat pendek saja; tidak berlaku bila penetrasi lebih dalam terbukti.',
       thin: { D: (d) => max(0.2 + 0.1 * d.a), C: () => max(0.2), B: () => NP },
       thick: { D: (d) => max(0.3 + 0.1 * d.a, 2), C: (d) => max(0.3 + 0.1 * d.a, 1), B: () => NP },
     },
     {
       key: 'throatHigh', no: '1.21', name: 'Throat berlebih', iso: '5214', needs: ['a'], measure: 'h',
       hint: 'h = kelebihan throat terhadap a nominal.',
       thin: null, thick: { D: () => FREE, C: (d) => max(1 + 0.2 * d.a, 4), B: (d) => max(1 + 0.15 * d.a, 3) },
     },
     {
       key: 'misalign', no: '3.1', name: 'Misalignment pelat (linear)', iso: '507', needs: [], measure: 'h',
       hint: 't = tebal yang lebih kecil. Pelat dan las memanjang; las melingkar pipa memakai batas lain.',
       thin: { D: (d) => max(0.2 + 0.25 * d.t), C: (d) => max(0.2 + 0.15 * d.t), B: (d) => max(0.2 + 0.1 * d.t) },
       thick: { D: (d) => max(0.25 * d.t, 5), C: (d) => max(0.15 * d.t, 4), B: (d) => max(0.1 * d.t, 3) },
     },
     {
       key: 'rootGap', no: '3.2', name: 'Celah akar fillet', iso: '617', needs: ['a'], measure: 'h',
       hint: 'h = celah antar bagian. Celah berlebih kadang dapat dikompensasi dengan menambah throat.',
       thin: { D: (d) => max(0.5 + 0.1 * d.a), C: (d) => max(0.3 + 0.1 * d.a), B: (d) => max(0.2 + 0.1 * d.a) },
       thick: { D: (d) => max(1 + 0.3 * d.a, 4), C: (d) => max(0.5 + 0.2 * d.a, 3), B: (d) => max(0.5 + 0.1 * d.a, 2) },
     },
   ];
   
   export const DIM_LABEL: Record<Dim, string> = { t: 'Tebal pelat t', a: 'Throat nominal a', b: 'Lebar las b', s: 'Tebal las s (atau a)' };
   
   export const findImperfection = (key: string) => IMPERFECTIONS.find((i) => i.key === key) ?? null;
   
   /** Batas satu cacat untuk tiap level. Null bila t di bawah 0,5 mm atau ukuran yang diperlukan belum diisi. */
   export function imperfectionLimits(item: Imperfection, dims: Dims): Record<Level, Limit> | null {
     const t = dims.t ?? null;
     if (t === null || !(t >= 0.5)) return null;
     for (const k of item.needs) {
       const v = dims[k];
       if (v === null || v === undefined || !(v > 0)) return null;
     }
     const row = t <= 3 && item.thin ? item.thin : item.thick;
     const d = { t, a: dims.a ?? 0, b: dims.b ?? 0, s: dims.s ?? 0 };
     return { D: row.D(d), C: row.C(d), B: row.B(d) };
   }
   
   /** Vonis nilai terukur terhadap satu batas. Null bila belum diukur. */
   export function judge(limit: Limit, measured: number | null): boolean | null {
     if (limit.kind === 'free') return true;
     if (limit.kind === 'np') return measured === null ? null : measured <= 0;
     if (measured === null) return null;
     return limit.kind === 'max' ? measured <= limit.value + 1e-9 : measured >= limit.value - 1e-9;
   }
   
   /** Teks batas untuk ditampilkan. */
   export function limitText(l: Limit, unit: 'mm' | '°'): string {
     if (l.kind === 'np') return 'Tidak diizinkan';
     if (l.kind === 'free') return 'Tanpa batas';
     const v = l.value.toLocaleString('id-ID', { maximumFractionDigits: 2 });
     return l.kind === 'max' ? `≤ ${v} ${unit}` : `≥ ${v}${unit}`;
   }
   