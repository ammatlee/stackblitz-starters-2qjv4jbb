/*
 * Pustaka gambar untuk kartu Rec. 47 (IACS Rec. 47 Rev.10 Corr.1, Okt 2025).
 *
 * Gambar ini DIGAMBAR ULANG sebagai SVG skematis (bukan salinan atau trace gambar IACS).
 * Geometri, kondisi, dan simbol dimensi (a, t, t1/2, G, θ, h, D, s, sd, d, L) mengikuti tabel
 * yang dirujuk, supaya mudah dibandingkan dengan dokumen aslinya.
 *
 * Semua gambar berukuran viewBox 0 0 160 100 dan memakai warna inline, jadi tidak
 * bergantung pada kelas Tailwind. String SVG di sini statis dan dibuat sendiri (bukan input pengguna).
 */

export type FigKey =
  // Tabel 8.5 profil las
  | 'btoe' | 'bund' | 'fleg' | 'ftoe' | 'fund'
  // Tabel 7.1 - 7.3 alignment dan gap
  | 'abut' | 'afil1' | 'afil2' | 'aflange' | 'atbar' | 'apanel' | 'abracket' | 'alap' | 'abeam' | 'acut'
  // Tabel 8.1, 8.2, 8.6 persiapan tepi butt
  | 'bSq' | 'bSb' | 'bDb' | 'bDv' | 'bDvn' | 'bVeeBack' | 'bVee' | 'bSaw'
  // Tabel 8.3, 8.4 persiapan tepi tee
  | 'tTee' | 'tIncl' | 'tSbBack' | 'tSb' | 'tJ' | 'tDb' | 'tDbA' | 'tDj'
  // Tabel 8.7 jarak antar las
  | 'dScallop' | 'dButtFillet' | 'dCut'
  // Tabel 6.1, 6.2, 6.4 deformasi komponen
  | 'dBreadth' | 'dAngle' | 'dStraight' | 'dTilt' | 'dFace' | 'dPillar' | 'dCyl' | 'dTrip' | 'dOval'
  // Tabel 6.10, 6.11 fairness pelat
  | 'dFairBetween' | 'dFairWith'
  // Tabel 6.8 bentuk lambung; Tabel 6.6 dan 6.9 (Rec. 47 tanpa gambar: ilustrasi saja)
  | 'sKeel' | 'sBhd' | 'sFore' | 'sAft' | 'sFloor' | 'sMain' | 'sBlock' | 'sTwist'
  // Tabel 9.11 - 9.14 remedial
  | 'hSpigot' | 'hLap' | 'hInsert' | 'hSpatter' | 'hBead';

const S = '#475569';      // garis pelat
const PLATE = '#e2e8f0';  // isi pelat
const BACK = '#94a3b8';   // backing strip, flange
const DARK = '#0f172a';   // las
const DIM = '#be123c';    // garis ukur
const LBL = '#9f1239';    // label
const CLC = '#64748b';    // garis bantu dan centerline

const n = (v: number) => Math.round(v * 100) / 100;
const pts = (p: number[][]) => p.map((q) => `${n(q[0])},${n(q[1])}`).join(' ');

const poly = (p: number[][], fill = PLATE) =>
  `<polygon points="${pts(p)}" fill="${fill}" stroke="${S}" stroke-width="1" stroke-linejoin="round"/>`;
const rect = (x: number, y: number, w: number, h: number, fill = PLATE) =>
  poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill);
const path = (d: string, fill = PLATE, stroke = S) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1" stroke-linejoin="round"/>`;
const line = (x1: number, y1: number, x2: number, y2: number, c = S, w = 1, dash = '') =>
  `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const ext = (x1: number, y1: number, x2: number, y2: number) => line(x1, y1, x2, y2, CLC, 0.6, '2 1.5');
const cl = (x1: number, y1: number, x2: number, y2: number) => line(x1, y1, x2, y2, CLC, 0.8, '4 2');

/** Kepala panah dengan ujung di (x,y) menghadap sudut ang (radian). */
const ah = (x: number, y: number, ang: number) => {
  const bx = x - 4.4 * Math.cos(ang);
  const by = y - 4.4 * Math.sin(ang);
  const px = -Math.sin(ang) * 1.5;
  const py = Math.cos(ang) * 1.5;
  return `<polygon points="${pts([[x, y], [bx + px, by + py], [bx - px, by - py]])}" fill="${DIM}"/>`;
};

/** Garis ukur. out = panah di luar menunjuk ke dalam (untuk jarak pendek). */
const dim = (x1: number, y1: number, x2: number, y2: number, out = false) => {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  if (!out) {
    return line(x1, y1, x2, y2, DIM, 0.9) + ah(x1, y1, ang + Math.PI) + ah(x2, y2, ang);
  }
  const t = 7;
  return (
    line(x1 - ux * t, y1 - uy * t, x1, y1, DIM, 0.9) +
    line(x2, y2, x2 + ux * t, y2 + uy * t, DIM, 0.9) +
    ah(x1, y1, ang) + ah(x2, y2, ang + Math.PI)
  );
};

const txt = (x: number, y: number, s: string, anchor: 'start' | 'middle' | 'end' = 'middle', size = 9, fill = LBL) =>
  `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" font-family="Georgia,'Times New Roman',serif" font-style="italic" font-size="${size}" fill="${fill}">${s}</text>`;
/** Subskrip: a, b, sisa (mis. sb('t','1','/2') = t1/2). */
const sb = (a: string, b: string, rest = '') =>
  `${a}<tspan font-size="6.5" dy="2.2">${b}</tspan>${rest ? `<tspan dy="-2.2">${rest}</tspan>` : ''}`;

/** Busur sudut: pusat, radius, sudut awal dan akhir (derajat, konvensi SVG: 0 kanan, 90 bawah). */
const arc = (cx: number, cy: number, r: number, a1: number, a2: number) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x1, y1] = p(a1);
  const [x2, y2] = p(a2);
  return `<path d="M${n(x1)} ${n(y1)} A${r} ${r} 0 0 ${a2 > a1 ? 1 : 0} ${n(x2)} ${n(y2)}" fill="none" stroke="${DIM}" stroke-width="0.9"/>`;
};

const WHITE = '#ffffff';
const wrap = (...parts: string[]) => parts.join('');

/* ------------------------------------------------------------------ Tabel 8.5: profil las */

/** Butt weld dua sisi (bentuk X) pada pelat tebal 20, permukaan atas y=40. */
const buttBody = () =>
  rect(14, 40, 66, 20) + rect(80, 40, 66, 20) +
  `<path d="M60 40 Q80 28 100 40 Q86 50 100 60 Q80 72 60 60 Q74 50 60 40 Z" fill="${DARK}"/>`;

const tDimLeft = (y0: number, y1: number, x = 8) => dim(x, y0, x, y1) + txt(x - 3, (y0 + y1) / 2 + 3, 't', 'end');

const btoe = () =>
  wrap(
    buttBody(),
    // tangen di toe kiri (30° terhadap permukaan pelat) dan garis permukaan pelat
    line(60, 40, 86, 24.4, DARK, 0.9),
    line(60, 40, 94, 40, '#cbd5e1', 0.8, '2 1.5'),
    arc(60, 40, 20, 0, -31),
    txt(86, 22, 'θ°', 'start'),
    // reinforcement h
    ext(80, 34, 128, 34),
    dim(122, 34, 122, 40, true), txt(130, 40, 'h', 'start'),
    tDimLeft(40, 60),
  );

const bund = () =>
  wrap(
    buttBody(),
    poly([[100, 40], [104, 45.5], [108, 40]], WHITE),
    poly([[60, 40], [56, 45.5], [52, 40]], WHITE),
    ext(104, 45.5, 128, 45.5),
    dim(122, 40, 122, 45.5, true), txt(130, 47, 'D', 'start'),
    tDimLeft(40, 60),
  );

const fleg = () =>
  wrap(
    rect(12, 70, 136, 18), rect(30, 8, 16, 62),
    poly([[46, 70], [46, 38], [78, 70]], DARK),
    line(46, 70, 62, 54, DIM, 1.1), txt(70, 52, 'a', 'start'),
    arc(78, 70, 14, 180, 225), txt(86, 66, '45°', 'start', 8),
    ext(46, 70, 46, 82), ext(78, 70, 78, 82),
    dim(46, 78, 78, 78), txt(62, 87, 's', 'middle', 8),
  );

const ftoe = () =>
  wrap(
    rect(12, 70, 136, 18), rect(30, 8, 16, 62),
    `<path d="M46 70 L46 34 Q72 40 80 70 Z" fill="${DARK}"/>`,
    line(80, 70, 69.6, 31, DARK, 0.8, '3 2'),
    arc(80, 70, 16, 180, 255), txt(88, 52, 'θ°', 'start'),
  );

const fund = () =>
  wrap(
    rect(12, 70, 136, 18), rect(30, 8, 16, 62),
    poly([[46, 70], [46, 40], [78, 70]], DARK),
    poly([[46, 30], [41.5, 34], [46, 38]], WHITE),
    ext(41.5, 34, 41.5, 20), ext(46, 30, 46, 20),
    dim(41.5, 22, 46, 22, true), txt(56, 25, 'D', 'start'),
  );

/* ------------------------------------------------------------------ Tabel 7.1 - 7.3: alignment */

/** Butt weld offset a: dua kondisi seperti Tabel 7.1 (pelat bergeser ke bawah dan ke atas). */
const abut = () => {
  const one = (dy: number, off: number) => {
    const yb = 24 + dy;
    const yr = 24 + off + dy;
    return wrap(
      poly([[18, 8 + dy], [62, 8 + dy], [72, 16 + dy], [72, 24 + dy], [18, 24 + dy]]),
      poly([[90, 8 + off + dy], [80, 16 + off + dy], [80, 24 + off + dy], [148, 24 + off + dy], [148, 8 + off + dy]]),
      ext(72, yb, 118, yb),
      dim(112, Math.min(yb, yr), 112, Math.max(yb, yr), true), txt(120, (yb + yr) / 2 + 3, 'a', 'start'),
    );
  };
  return wrap(one(4, 6), one(54, -6), dim(10, 12, 10, 28), txt(7, 23, 't', 'end'), dim(10, 62, 10, 78), txt(7, 73, 't', 'end'));
};

/** Fillet: member berseberangan t1 dan t2 pada pelat t3, selisih garis tengah a. */
const afil1 = () =>
  wrap(
    rect(26, 26, 46, 12), rect(88, 46, 48, 18), rect(72, 16, 16, 80),
    cl(26, 32, 104, 32), cl(58, 55, 136, 55),
    dim(98, 32, 98, 55), txt(104, 47, 'a', 'start'),
    dim(72, 11, 88, 11, true), txt(80, 7, sb('t', '3'), 'middle', 8),
    dim(20, 26, 20, 32, true), dim(20, 32, 20, 38, true),
    txt(16, 31, sb('t', '1', '/2'), 'end', 7), txt(16, 40, sb('t', '1', '/2'), 'end', 7),
    dim(142, 46, 142, 55, true), dim(142, 55, 142, 64, true),
    txt(146, 53, sb('t', '2', '/2'), 'start', 7), txt(146, 66, sb('t', '2', '/2'), 'start', 7),
    txt(46, 97, sb('t', '1', ' < ') + sb('t', '2'), 'middle', 8),
  );

/** Fillet: member miring θ pada pelat t3 dengan member tegak t1 di bawahnya. */
const afil2 = () =>
  wrap(
    rect(14, 44, 122, 12), rect(50, 56, 12, 28),
    `<g transform="translate(82 50) rotate(-30)"><rect x="-6" y="-44" width="12" height="44" fill="${PLATE}" stroke="${S}" stroke-width="1"/></g>`,
    cl(56, 38, 56, 90), cl(82, 50, 61, 14), cl(14, 50, 136, 50),
    dim(56, 50, 82, 50), txt(69, 47, 'a', 'middle'),
    arc(78.5, 44, 22, 180, 240), txt(52, 30, 'θ°', 'middle'),
    dim(142, 44, 142, 56, true), txt(146, 53, sb('t', '3'), 'start', 8),
    dim(50, 88, 62, 88, true), txt(56, 97, sb('t', '1'), 'middle', 8),
    txt(92, 24, sb('t', '2'), 'start', 8),
  );

/** Alignment flange T-longitudinal (tampak atas): offset a, lebar flange b. */
const aflange = () =>
  wrap(
    rect(22, 28, 60, 32), rect(82, 34, 60, 32),
    cl(14, 44, 148, 44),
    ext(82, 60, 120, 60), dim(114, 60, 114, 66, true), txt(122, 68, 'a', 'start'),
    dim(14, 28, 14, 60), txt(10, 46, 'b', 'end'),
    txt(52, 80, 'b (mm)', 'middle', 8),
  );

/** Alignment tinggi T-bar / L-angle / bulb: selisih tinggi a, tebal t. */
const atbar = () =>
  wrap(
    rect(16, 38, 62, 46), rect(78, 46, 62, 38),
    rect(16, 30, 62, 8, BACK), rect(78, 38, 62, 8, BACK),
    ext(78, 30, 100, 30), dim(94, 30, 94, 38, true), txt(102, 37, 'a', 'start'),
    dim(148, 38, 148, 46, true), txt(150, 44, 't', 'start'),
  );

/** Panel stiffener: tegak lurus terhadap garis stiffener, simpangan d pada panjang L. */
const apanel = () =>
  wrap(
    `<rect x="20" y="6" width="120" height="78" fill="#f8fafc" stroke="${S}" stroke-width="0.8"/>`,
    line(20, 84, 140, 84, S, 2.5),
    `<polyline points="62,6 62,30 70,58 70,84" fill="none" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/>`,
    ext(62, 30, 40, 30), ext(70, 58, 40, 58),
    dim(44, 30, 44, 58), txt(38, 47, 'L', 'end'),
    ext(62, 58, 62, 94), ext(70, 84, 70, 94),
    dim(62, 92, 70, 92, true), txt(80, 97, 'd', 'start'),
  );

/** Gap bracket/intercostal ke stiffener. */
const abracket = () =>
  wrap(
    rect(14, 10, 132, 8),
    rect(52, 18, 6, 62), rect(40, 74, 18, 6, BACK),
    poly([[66, 18], [146, 18], [146, 88], [66, 60]]),
    dim(58, 34, 66, 34, true), txt(62, 28, 'a', 'middle'),
  );

/** Lap weld: dua kondisi (plat sejajar dan miring) dengan gap a. */
const alap = () => {
  const lower = (dy: number) => rect(60, 32 + dy, 86, 10);
  return wrap(
    rect(14, 14, 78, 10), lower(0),
    ext(92, 24, 112, 24), dim(106, 24, 106, 32, true), txt(114, 31, 'a', 'start'),
    `<g transform="translate(0 52) rotate(-4 14 19)"><rect x="14" y="14" width="78" height="10" fill="${PLATE}" stroke="${S}" stroke-width="1"/></g>`,
    lower(52),
    ext(92.2, 70.5, 112, 70.5), dim(106, 70.5, 106, 84, true), txt(114, 80, 'a', 'start'),
  );
};

/** Gap beam ke frame (Tabel 7.3). */
const abeam = () =>
  wrap(
    line(14, 12, 146, 12, DARK, 2.5),
    `<polyline points="60,12 60,36 46,36" fill="none" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/>`,
    poly([[76, 26], [82, 22], [82, 92], [76, 92]]),
    cl(79, 20, 79, 96),
    dim(60, 28, 76, 28, true), txt(68, 23, 'a', 'middle'),
  );

/** Panah gap kecil: dua panah menunjuk ke celah dari luar, ekor kedua panah bertemu di tengah (xm) bila ada. */
const gapArrows = (xa: number, xb: number, y: number, tailA: number, tailB: number) =>
  line(tailA, y, xa, y, DIM, 0.9) + ah(xa, y, 0) +
  line(xb, y, tailB, y, DIM, 0.9) + ah(xb, y, Math.PI);

/** Gap sekitar cut-out stiffener (Tabel 7.3): bentuk tulang anjing, flat bar (s di kedua sisi) dan angle bar (s di satu sisi). */
const acut = () =>
  wrap(
    `<rect x="6" y="10" width="70" height="68" fill="none" stroke="${CLC}" stroke-width="0.7" stroke-dasharray="3 2"/>`,
    `<rect x="84" y="10" width="70" height="68" fill="none" stroke="${CLC}" stroke-width="0.7" stroke-dasharray="3 2"/>`,
    // flat bar: cut-out dengan bulb atas, leher, dan kaki melebar
    `<path d="M26 78 Q26 70 33 70 L33 48 L30 48 Q22 48 22 38 Q22 26 34 26 L48 26 Q60 26 60 38 Q60 48 52 48 L49 48 L49 70 Q56 70 56 78 Z" fill="${WHITE}" stroke="${S}" stroke-width="1"/>`,
    rect(38, 33, 6, 45, BACK),
    // angle bar: sisi kiri terbuka lebar untuk flange, leher sempit di sisi web
    `<path d="M96 78 L96 36 Q96 26 108 26 L134 26 Q146 26 146 38 Q146 48 138 48 L134 48 L134 70 Q142 70 142 78 Z" fill="${WHITE}" stroke="${S}" stroke-width="1"/>`,
    rect(124, 34, 6, 44, BACK), rect(104, 34, 26, 6, BACK),
    // pelat dasar
    rect(6, 78, 148, 8),
    // garis bantu dan panah s
    ext(33, 86, 33, 96), ext(38, 86, 38, 96), ext(44, 86, 44, 96), ext(49, 86, 49, 96),
    gapArrows(33, 38, 93, 25, 41), gapArrows(44, 49, 93, 41, 57),
    txt(23, 98, 's', 'end', 8), txt(59, 98, 's', 'start', 8),
    ext(130, 86, 130, 96), ext(134, 86, 134, 96),
    gapArrows(130, 134, 93, 120, 144), txt(147, 98, 's', 'start', 8),
  );

/* ------------------------------------------------------------------ Tabel 8.1, 8.2, 8.6: persiapan tepi butt */

type Edge = [number, number][];
const EDGE: Record<string, Edge> = {
  sq: [[0, 0], [0, 1]],
  sb: [[0.6, 0], [0, 0.4], [0, 1]],
  db: [[0.6, 0], [0, 0.35], [0, 0.65], [0.6, 1]],
  dvn: [[0.8, 0], [0, 0.55], [0, 0.7], [0.3, 1]],
  svb: [[0.7, 0], [0, 1]],
  sv: [[0.6, 0], [0, 0.45], [0, 1]],
};

const buttPrep = (le: string, re: string, o: { y0?: number; t?: number; xl?: number; xr?: number; backing?: boolean; x0?: number; x1?: number } = {}) => {
  const { y0 = 30, t = 20, xl = 74, xr = 86, backing = false, x0 = 18, x1 = 146 } = o;
  const L = EDGE[le].map(([dx, fy]) => [xl - dx * t, y0 + fy * t]).concat([[x0, y0 + t], [x0, y0]]);
  const R = EDGE[re].map(([dx, fy]) => [xr + dx * t, y0 + fy * t]).concat([[x1, y0 + t], [x1, y0]]);
  const gy = y0 + t + (backing ? 6 : 0) + 9;
  return wrap(
    backing ? rect(xl - 7, y0 + t, xr - xl + 14, 6, BACK) : '',
    poly(L), poly(R),
    ext(xl, y0 + t, xl, gy + 3), ext(xr, y0 + t, xr, gy + 3),
    dim(xl, gy, xr, gy, true), txt(xr + 10, gy + 3.5, 'G', 'start', t < 18 ? 8 : 9),
    dim(x0 - 8, y0, x0 - 8, y0 + t), txt(x0 - 11, y0 + t / 2 + 3, 't', 'end', t < 18 ? 8 : 9),
  );
};

const bSaw = () =>
  wrap(
    buttPrep('sq', 'sq', { y0: 6, t: 14, xl: 77, xr: 83 }),
    buttPrep('sv', 'sv', { y0: 38, t: 14, xl: 77, xr: 83 }),
    buttPrep('db', 'db', { y0: 70, t: 14, xl: 77, xr: 83 }),
  );

/* ------------------------------------------------------------------ Tabel 8.3, 8.4: persiapan tepi tee */

const teeBase = () => rect(14, 70, 132, 16);
const teeDims = (yBottom: number) =>
  wrap(
    ext(82, yBottom, 52, yBottom),
    dim(58, yBottom, 58, 70, true), txt(50, (yBottom + 70) / 2 + 3, 'G', 'end'),
    dim(70, 9, 90, 9, true), txt(80, 6, 't', 'middle'),
  );

const tTee = () => wrap(teeBase(), poly([[70, 16], [90, 16], [90, 60], [70, 60]]), teeDims(60));
const tSb = () => wrap(teeBase(), poly([[70, 16], [90, 16], [90, 60], [80, 60], [70, 48]]), teeDims(60));
const tDb = () => wrap(teeBase(), poly([[70, 16], [90, 16], [90, 46], [82, 60], [78, 60], [70, 46]]), teeDims(60));
const tDbA = () => wrap(teeBase(), poly([[70, 16], [90, 16], [90, 52], [84, 60], [78, 60], [70, 42]]), teeDims(60));
const tJ = () => wrap(teeBase(), path('M70 16 L90 16 L90 60 L80 60 Q70 56 70 46 Z'), teeDims(60));
const tDj = () => wrap(teeBase(), path('M70 16 L90 16 L90 46 Q90 56 83 60 L77 60 Q70 56 70 46 Z'), teeDims(60));
const tSbBack = () =>
  wrap(
    teeBase(),
    poly([[70, 16], [90, 16], [90, 56], [86, 56], [86, 52], [70, 36]]),
    rect(90, 48, 8, 22, BACK),
    line(70, 36, 70, 58, CLC, 0.7, '2 1.5'),
    arc(70, 36, 16, 90, 45), txt(78, 62, 'θ°', 'start', 8),
    ext(86, 56, 52, 56), dim(58, 56, 58, 70, true), txt(50, 65, 'G', 'end'),
    dim(70, 9, 90, 9, true), txt(80, 6, 't', 'middle'),
  );
const tIncl = () =>
  wrap(
    teeBase(),
    `<g transform="rotate(35 78 58)"><rect x="68" y="8" width="20" height="50" fill="${PLATE}" stroke="${S}" stroke-width="1"/></g>`,
    ext(86.2, 63.7, 118, 63.7), dim(112, 63.7, 112, 70, true), txt(120, 69, 'G', 'start'),
  );

/* ------------------------------------------------------------------ Tabel 8.7: jarak antar las */

/** Scallop di atas weld seam (Tabel 8.7): d dari toe fillet di kaki scallop ke butt weld (seam) di dalam scallop. */
const dScallop = () =>
  wrap(
    `<rect x="14" y="8" width="132" height="62" fill="none" stroke="${CLC}" stroke-width="0.7" stroke-dasharray="3 2"/>`,
    rect(10, 70, 140, 8),
    // scallop setengah lingkaran radius r di atas pelat
    `<path d="M56 70 A28 28 0 0 1 112 70" fill="${WHITE}" stroke="${S}" stroke-width="1"/>`,
    line(84, 70, 103.8, 50.2, DIM, 0.9), ah(103.8, 50.2, -Math.PI / 4), txt(88, 56, 'r', 'end', 9),
    // fillet weld di kaki kiri scallop
    poly([[56, 70], [52, 70], [56, 63]], DARK),
    // butt weld (seam) pada pelat di dalam scallop
    `<ellipse cx="72" cy="70" rx="4.5" ry="3.6" fill="${DARK}"/>`,
    // d: toe fillet (kaki scallop) ke toe butt weld
    ext(56, 78, 56, 92), ext(67.5, 78, 67.5, 92),
    gapArrows(56, 67.5, 89, 46, 78), txt(62, 98, 'd', 'middle'),
  );

const dButtFillet = () =>
  wrap(
    rect(10, 66, 140, 12),
    `<path d="M44 66 Q50 61 56 66 Q50 72 44 66 Z" fill="${DARK}"/>`,
    `<path d="M44 78 Q50 83 56 78 Q50 72 44 78 Z" fill="${DARK}"/>`,
    rect(100, 14, 8, 52),
    poly([[92, 66], [100, 66], [100, 58]], DARK), poly([[108, 66], [116, 66], [108, 58]], DARK),
    ext(56, 78, 56, 92), ext(92, 78, 92, 92),
    dim(56, 90, 92, 90), txt(74, 98, 'd', 'middle'),
  );

const dCut = () =>
  wrap(
    rect(14, 8, 132, 78),
    line(14, 22, 146, 22, S, 1.6), line(36, 8, 36, 86, S, 1.6),
    `<rect x="72" y="40" width="26" height="40" rx="13" fill="${WHITE}" stroke="${S}" stroke-width="1"/>`,
    dim(85, 22, 85, 40), txt(91, 34, 'd', 'start'),
    dim(36, 62, 72, 62), txt(54, 58, 'd', 'middle'),
  );


/* ------------------------------------------------------------------ Tabel 6.1, 6.2, 6.4: deformasi komponen */

/** Tabel 6.1: lebar flange a dan tinggi web b dibanding ukuran benar. */
const dBreadth = () =>
  wrap(
    path('M56 92 V30 Q56 20 66 20 H132 V31 H68 V92 Z'),
    ext(56, 20, 56, 8), ext(132, 20, 132, 8),
    dim(56, 11, 132, 11), txt(94, 9, 'a', 'middle'),
    ext(56, 20, 38, 20), ext(56, 92, 38, 92),
    dim(42, 20, 42, 92), txt(36, 58, 'b', 'end'),
  );

/** Tabel 6.1: sudut flange-web dibanding template, simpangan per 100 mm lebar flange a. */
const dAngle = () =>
  wrap(
    rect(56, 26, 10, 66),
    poly([[56, 26], [132, 35], [132, 43], [66, 36]]),
    line(56, 26, 142, 26, CLC, 0.8, '4 2'),
    ext(56, 26, 56, 12), ext(132, 35, 132, 12),
    dim(56, 15, 132, 15), txt(94, 11, 'a', 'middle'),
    ext(132, 35, 150, 35), dim(146, 26, 146, 35, true), txt(150, 33, 'd', 'start'),
    txt(34, 96, 'template', 'middle', 7, CLC),
  );

/** Tabel 6.1 dan 6.2: lenturan dalam bidang flange (tampak atas), per 10 m. */
const dStraight = () =>
  wrap(
    path('M10 40 Q80 22 150 40 L150 52 Q80 34 10 52 Z'),
    line(10, 46, 150, 46, CLC, 0.8, '4 2'),
    dim(80, 37, 80, 46, true), txt(88, 58, 'd', 'start'),
    txt(80, 80, 'per 10 m', 'middle', 8),
  );

/** Tabel 6.2: kemiringan flange (face plate) terhadap web, per 100 mm lebar a. */
const dTilt = () =>
  wrap(
    rect(70, 52, 78, 8),
    `<g transform="rotate(14 68 56)"><rect x="62" y="26" width="12" height="60" fill="${PLATE}" stroke="${S}" stroke-width="1"/></g>`,
    cl(68, 14, 68, 96),
    ext(75.3, 27, 75.3, 12), dim(68, 16, 75.3, 16, true), txt(88, 19, 'd', 'start'),
    txt(52, 44, 'a', 'end'),
  );

/** Tabel 6.2: distorsi face plate d pada lebar a. */
const dFace = () =>
  wrap(
    rect(76, 46, 8, 46),
    poly([[16, 56], [80, 46], [144, 56], [144, 62], [80, 52], [16, 62]]),
    line(80, 46, 152, 46, CLC, 0.8, '4 2'),
    ext(80, 46, 80, 30), ext(144, 56, 144, 30),
    dim(80, 33, 144, 33), txt(112, 29, 'a', 'middle'),
    ext(144, 56, 152, 56), dim(150, 46, 150, 56, true), txt(154, 54, 'd', 'start', 8),
  );

/** Tabel 6.4: lengkung pillar antar geladak. */
const dPillar = () =>
  wrap(
    line(30, 8, 130, 8, S, 2.2), line(30, 92, 130, 92, S, 2.2),
    cl(80, 8, 80, 92),
    `<path d="M80 8 Q96 50 80 92" fill="none" stroke="${S}" stroke-width="6"/>`,
    `<path d="M80 8 Q96 50 80 92" fill="none" stroke="${PLATE}" stroke-width="4"/>`,
    dim(80, 50, 88, 50, true), txt(98, 53, 'd', 'start'),
  );

/** Tabel 6.4: diameter struktur silinder D. */
const dCyl = () =>
  wrap(
    `<circle cx="80" cy="50" r="32" fill="${PLATE}" stroke="${S}" stroke-width="1"/>`,
    dim(48, 50, 112, 50), txt(80, 44, 'D', 'middle', 10),
  );

/** Tabel 6.4: distorsi tepi bebas tripping bracket / small stiffener, a ≤ t/2. */
const dTrip = () =>
  wrap(
    `<path d="M24 18 Q88.5 39.4 136 88 L24 88 Z" fill="${PLATE}" stroke="${S}" stroke-width="1" stroke-linejoin="round"/>`,
    line(24, 18, 136, 88, CLC, 0.8, '4 2'),
    dim(84.25, 46.2, 80, 53, true), txt(92, 44, 'a', 'start'),
    rect(138, 20, 8, 24), dim(138, 14, 146, 14, true), txt(142, 10, 't', 'middle', 8),
  );

/** Tabel 6.4: ovality struktur silinder, dmax dan dmin. */
const dOval = () =>
  wrap(
    `<ellipse cx="80" cy="50" rx="38" ry="28" fill="${PLATE}" stroke="${S}" stroke-width="1"/>`,
    dim(42, 50, 118, 50), txt(60, 46, sb('d', 'max'), 'middle', 9),
    dim(80, 22, 80, 78), txt(86, 36, sb('d', 'min'), 'start', 9),
  );

/* ------------------------------------------------------------------ Tabel 6.10, 6.11: fairness pelat */

/** Tabel 6.10: lenturan pelat di antara frame (span s). */
const dFairBetween = () =>
  wrap(
    rect(27, 34, 6, 40, BACK), rect(127, 34, 6, 40, BACK),
    line(14, 34, 146, 34, CLC, 0.8, '4 2'),
    `<path d="M14 34 Q80 54 146 34" fill="none" stroke="${S}" stroke-width="3"/>`,
    dim(80, 34, 80, 44, true), txt(90, 42, 'δ', 'start', 9),
    ext(30, 74, 30, 88), ext(130, 74, 130, 88),
    dim(30, 85, 130, 85), txt(80, 96, 's', 'middle'),
  );

/** Tabel 6.11: fairness pelat dengan frame, diukur dengan penggaris pada satu transverse space (l). */
const dFairWith = () =>
  wrap(
    rect(27, 52, 6, 34, BACK), rect(77, 52, 6, 34, BACK), rect(127, 52, 6, 34, BACK),
    `<path d="M14 52 L30 52 Q55 66 80 52 Q105 38 130 52 L146 52" fill="none" stroke="${S}" stroke-width="3"/>`,
    rect(16, 40, 128, 4, BACK),
    dim(55, 45, 55, 59, true), txt(64, 55, 'δ', 'start', 9),
    ext(30, 86, 30, 94), ext(80, 86, 80, 94),
    dim(30, 91, 80, 91), txt(55, 99, 'l', 'middle'),
  );

/* ------------------------------------------------------------------ Tabel 6.8: bentuk lambung */

/** Tabel 6.8: deformasi seluruh panjang terhadap garis keel sighting. */
const sKeel = () =>
  wrap(
    path('M10 24 L134 24 L150 16 L142 44 Q138 58 126 60 L22 60 L14 52 L10 40 Z'),
    rect(4, 40, 6, 14, BACK),
    line(14, 60, 146, 60, CLC, 0.8, '4 2'),
    `<path d="M22 60 Q38 66 54 60 T86 60 T118 60" fill="none" stroke="${DARK}" stroke-width="1.6"/>`,
    dim(38, 60, 38, 66, true), txt(42, 76, 'δ', 'start'),
    dim(70, 60, 70, 54, true), txt(74, 52, 'δ', 'start'),
    txt(80, 90, 'garis keel sighting', 'middle', 7.5, CLC),
  );

/** Tabel 6.8: deformasi di antara dua sekat yang berdekatan. */
const sBhd = () =>
  wrap(
    rect(36, 18, 4, 54, BACK), rect(120, 18, 4, 54, BACK),
    line(40, 18, 120, 18, S, 1.6),
    line(40, 72, 120, 72, CLC, 0.8, '4 2'),
    `<path d="M40 72 Q80 88 120 72" fill="none" stroke="${S}" stroke-width="3"/>`,
    dim(80, 72, 80, 80, true), txt(86, 92, 'δ', 'start'),
  );

/** Tabel 6.8: cocking-up fore body, diukur dari garis desain. */
const sFore = () =>
  wrap(
    path('M10 20 L96 20 L116 12 L104 46 Q100 60 112 66 Q120 72 110 76 L10 76 Z'),
    line(60, 20, 60, 76, CLC, 0.8),
    line(10, 82, 150, 82, CLC, 0.8, '4 2'),
    `<path d="M60 76 L110 76" fill="none" stroke="${DARK}" stroke-width="1.2"/>`,
    dim(112, 76, 112, 82, true), txt(118, 92, 'δ', 'start'),
    txt(132, 80, 'desain', 'middle', 7, CLC),
  );

/** Tabel 6.8: cocking-up aft body. */
const sAft = () =>
  wrap(
    path('M150 18 L150 76 L58 76 Q50 70 54 62 Q62 54 56 44 L42 40 L40 30 L58 30 L58 18 Z'),
    line(10, 82, 150, 82, CLC, 0.8, '4 2'),
    dim(66, 76, 66, 82, true), txt(72, 92, 'δ', 'start'),
  );

/** Tabel 6.8: rise of floor amidships, dari CL ke bilga. */
const sFloor = () =>
  wrap(
    cl(30, 8, 30, 92), txt(30, 7, 'CL', 'middle', 8, CLC),
    line(30, 74, 124, 66, CLC, 0.8, '4 2'),
    `<path d="M30 74 L120 70 Q132 68 134 56 L134 14" fill="none" stroke="${S}" stroke-width="3"/>`,
    dim(124, 66, 124, 72, true), txt(130, 84, 'δ', 'start'),
  );

/* ------------------------------------------------------------------ Tabel 6.6 dan 6.9 (ilustrasi, Rec. 47 tanpa gambar) */

/** Tabel 6.9: B dan D pada penampang midship (L diukur antar perpendicular). */
const sMain = () =>
  wrap(
    path('M36 22 L124 22 L124 70 Q124 80 114 80 L46 80 Q36 80 36 70 Z'),
    cl(80, 16, 80, 86),
    dim(36, 12, 124, 12), txt(80, 9, 'B', 'middle'),
    ext(124, 22, 142, 22), ext(114, 80, 142, 80),
    dim(138, 22, 138, 80), txt(144, 54, 'D', 'start'),
  );

/** Tabel 6.6: panel datar, panjang L, lebar B, squareness dari selisih diagonal. */
const sBlock = () =>
  wrap(
    rect(28, 20, 100, 56),
    line(28, 20, 128, 76, CLC, 0.8, '4 2'), line(28, 76, 128, 20, CLC, 0.8, '4 2'),
    dim(28, 88, 128, 88), txt(78, 98, 'L', 'middle'),
    dim(140, 20, 140, 76), txt(146, 52, 'B', 'start'),
    txt(60, 44, sb('d', '1'), 'middle', 8), txt(98, 44, sb('d', '2'), 'middle', 8),
  );

/** Tabel 6.6: twist cubic assembly, satu sudut terangkat dari bidang referensi. */
const sTwist = () =>
  wrap(
    poly([[20, 56], [96, 44], [140, 60], [64, 74]]),
    poly([[20, 56], [20, 78], [64, 96], [64, 74]]),
    poly([[64, 74], [140, 60], [140, 82], [64, 96]]),
    line(96, 44, 96, 34, CLC, 0.8, '4 2'),
    poly([[20, 50], [96, 30], [140, 52], [64, 68]], 'none'),
    dim(140, 60, 140, 52, true), txt(146, 50, 'δ', 'start'),
  );

/* ------------------------------------------------------------------ Tabel 9.11 - 9.14: remedial */

/** Tabel 9.11: spigot piece dengan pelat cincin di bawah (t1, l), lubang D, gap G. */
const hSpigot = () =>
  wrap(
    poly([[14, 40], [52, 40], [58, 56], [14, 56]]), poly([[108, 40], [146, 40], [146, 56], [102, 56]]),
    rect(64, 40, 32, 16),
    poly([[52, 40], [64, 40], [64, 56], [58, 56]], DARK), poly([[96, 40], [108, 40], [102, 56], [96, 56]], DARK),
    rect(40, 56, 80, 6, BACK),
    poly([[34, 56], [40, 56], [40, 62]], DARK), poly([[120, 56], [126, 56], [120, 62]], DARK),
    tDimLeft(40, 56),
    dim(64, 30, 96, 30), txt(80, 26, 'D'),
    txt(48, 35, 'θ°', 'end', 8),
    dim(58, 70, 64, 70, true), txt(61, 80, 'G', 'middle', 8),
    dim(132, 56, 132, 62, true), txt(138, 62, sb('t', '1'), 'start', 8),
    ext(102, 62, 102, 92), ext(120, 62, 120, 92), dim(102, 88, 120, 88), txt(111, 98, 'l', 'middle', 8),
  );

/** Tabel 9.11: lap plate di atas lubang, t1 = t2, overlap L. */
const hLap = () =>
  wrap(
    rect(10, 50, 62, 8), rect(88, 50, 62, 8),
    rect(50, 42, 60, 8, BACK),
    poly([[44, 50], [50, 50], [50, 44]], DARK), poly([[110, 50], [116, 50], [110, 44]], DARK),
    poly([[66, 58], [72, 58], [72, 64]], DARK), poly([[88, 58], [94, 58], [88, 64]], DARK),
    dim(6, 50, 6, 58, true), txt(4, 70, sb('t', '1'), 'start', 8),
    dim(128, 42, 128, 50, true), txt(134, 40, sb('t', '2'), 'start', 8),
    ext(88, 64, 88, 84), ext(110, 50, 110, 84), dim(88, 80, 110, 80), txt(99, 92, 'L', 'middle', 8),
  );

/** Tabel 9.12: insert plate L × B, sudut R, urutan las (1) lalu (2). */
const hInsert = () =>
  wrap(
    rect(8, 12, 144, 76),
    path('M30 26 L126 26 L126 72 L46 72 Q30 72 30 56 Z', BACK),
    dim(30, 20, 126, 20), txt(78, 17, 'L', 'middle', 8),
    dim(138, 26, 138, 72), txt(144, 52, 'B', 'start', 8),
    txt(40, 64, 'R', 'start', 8),
    txt(78, 84, '(1)', 'middle', 8), txt(20, 52, '(2)', 'middle', 8), txt(130, 82, '(2)', 'middle', 8),
  );

/** Tabel 9.13: spatter tajam (kiri) dan sesudah sudutnya digerinda tumpul (kanan). */
const hSpatter = () =>
  wrap(
    rect(14, 50, 132, 16),
    `<path d="M38 50 Q36 36 46 36 Q56 36 54 50 Z" fill="${DARK}"/>`,
    `<path d="M100 50 Q112 40 124 50 Z" fill="${DARK}"/>`,
    txt(46, 80, 'sebelum', 'middle', 7.5, CLC), txt(112, 80, 'sesudah', 'middle', 7.5, CLC),
  );

/** Tabel 9.14: short bead pada goresan atau bead, panjang minimum L. */
const hBead = () =>
  wrap(
    rect(14, 48, 132, 18),
    `<rect x="48" y="42" width="64" height="6" rx="3" fill="${DARK}"/>`,
    ext(48, 42, 48, 28), ext(112, 42, 112, 28), dim(48, 32, 112, 32), txt(80, 28, 'L', 'middle', 8),
    txt(80, 82, 'preheat 100 ± 25 °C', 'middle', 7.5, CLC),
  );

export const FIGURES: Record<FigKey, string> = {
  btoe: btoe(), bund: bund(), fleg: fleg(), ftoe: ftoe(), fund: fund(),
  abut: abut(), afil1: afil1(), afil2: afil2(), aflange: aflange(), atbar: atbar(), apanel: apanel(),
  abracket: abracket(), alap: alap(), abeam: abeam(), acut: acut(),
  bSq: buttPrep('sq', 'sq'), bSb: buttPrep('sq', 'sb'), bDb: buttPrep('sq', 'db'),
  bDv: buttPrep('db', 'db'), bDvn: buttPrep('dvn', 'dvn'),
  bVeeBack: buttPrep('svb', 'svb', { backing: true }), bVee: buttPrep('sv', 'sv'), bSaw: bSaw(),
  tTee: tTee(), tIncl: tIncl(), tSbBack: tSbBack(), tSb: tSb(), tJ: tJ(), tDb: tDb(), tDbA: tDbA(), tDj: tDj(),
  dScallop: dScallop(), dButtFillet: dButtFillet(), dCut: dCut(),
  dBreadth: dBreadth(), dAngle: dAngle(), dStraight: dStraight(), dTilt: dTilt(), dFace: dFace(),
  dPillar: dPillar(), dCyl: dCyl(), dTrip: dTrip(), dOval: dOval(),
  dFairBetween: dFairBetween(), dFairWith: dFairWith(),
  sKeel: sKeel(), sBhd: sBhd(), sFore: sFore(), sAft: sAft(), sFloor: sFloor(),
  sMain: sMain(), sBlock: sBlock(), sTwist: sTwist(),
  hSpigot: hSpigot(), hLap: hLap(), hInsert: hInsert(), hSpatter: hSpatter(), hBead: hBead(),
};

export const isFigKey = (k: string): k is FigKey => k in FIGURES;
