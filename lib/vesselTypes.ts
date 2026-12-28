export const VESSEL_TYPES = [
  'Tugboat',
  'Anchor Handling Tug',
  'SPOB',
  'LCT',
  'Self Propelled Barge',
  'Barge',
  'Crane Barge',
  'Pontoon',
  'Oil Barge',
  'Accommodation Barge',
  'General Cargo',
  'Bulk Carrier',
  'Container Ship',
  'Passenger Ship',
  'Ro-Ro Passenger Ship',
  'Ro-Ro Cargo Ship',
  'Oil Tanker',
  'Chemical Tanker',
  'Gas Carrier',
  'Livestock Carrier',
  'Supply Vessel (PSV/OSV)',
  'Fishing Vessel',
  'Dredger',
  'FSO / FPSO',
];
/** Jenis kapal yang memiliki towing winch. */
export const TUG_TYPES = ['Tugboat', 'Anchor Handling Tug'];
/** Jenis kapal dengan palka/hatch cover (item hatch & palka tidak lagi otomatis N/A). */
export const HOLD_TYPES = ['General Cargo', 'Bulk Carrier', 'Container Ship', 'Oil Tanker', 'Chemical Tanker', 'Gas Carrier', 'Livestock Carrier'];
/** Jenis kapal dengan sistem kargo (item mesin kargo tidak lagi otomatis N/A). */
export const CARGO_SYSTEM_TYPES = ['Oil Tanker', 'Chemical Tanker', 'Gas Carrier'];
/** Kapal tanpa penggerak sendiri: tidak memiliki Propeller Shaft Survey. Jenis buatan sendiri yang memuat kata barge/pontoon/tongkang dianggap tanpa penggerak. */
export const NON_PROPELLED = ['Pontoon', 'Barge', 'Crane Barge', 'Oil Barge', 'Accommodation Barge'];
export const isNonPropelled = (t: string | null | undefined): boolean => {
  if (!t) return false;
  if (NON_PROPELLED.includes(t)) return true;
  if (/(non|un|not)[\s-]?(self[\s-]?)?propelled|tanpa penggerak|dumb/i.test(t)) return true;
  // jenis buatan sendiri yang jelas bermesin (mis. "Self Propelled Barge", "Motor Barge") tidak dianggap tanpa penggerak
  if (/self[\s-]?propelled|\bspob\b|\bsplb\b|bermesin|motor barge/i.test(t)) return false;
  return /barge|pontoon|tongkang/i.test(t);
};

/** Jenis kapal tanpa Intermediate Survey (Standard Pemeriksaan Laporan Survey BKI: Pontoon tidak punya kolom IS). */
export const hasNoIntermediate = (t: string | null | undefined): boolean => !!t && (t === 'Pontoon' || /pontoon/i.test(t));

/** Dugaan awal permesinan kapal tanpa penggerak (belum ditandai surveyor): oil / crane / accommodation barge umumnya bermesin; pontoon dan barge biasa tidak. */
export const defaultMachinery = (t: string | null | undefined): boolean => !!t && /oil|crane|accommodation/i.test(t) && !/pont/i.test(t);

/**
 * Baca permesinan dari notasi kelas kapal tanpa penggerak (BKI Pt.1 Vol.I Sec.1): "A-SM" = mesin & instalasi listrik berkelas.
 * null = teks belum cukup untuk disimpulkan (bukan notasi lengkap).
 */
export const machineryFromNotation = (s: string): boolean | null => {
  if (/(^|[^A-Za-z])(A\s*[-·•.]?\s*)?SM(?![A-Za-z])/i.test(s)) return true;
  return /A\s*(100|90)/i.test(s) ? false : null; // karakter lambung tertulis, tanpa simbol mesin
};
