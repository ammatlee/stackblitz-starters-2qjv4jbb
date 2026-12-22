/**
 * Daftar baterai untuk layanan esensial dan darurat (Pt.1 Vol.IV edisi Juli 2026, Sec. 2 C.8).
 * Fungsi murni. Hanya pengingat: tidak mengubah status Tahapan.
 */

export type BatteryService = 'esensial' | 'darurat';
export type BatteryKind = 'vented' | 'vrla' | 'lain';

export const SERVICE_LABEL: Record<BatteryService, string> = { esensial: 'Esensial', darurat: 'Darurat' };
export const KIND_LABEL: Record<BatteryKind, string> = { vented: 'Vented', vrla: 'VRLA (sealed)', lain: 'Lainnya' };

/** Baris tabel nb_batteries. item_key dibuat di klien. */
export type BatteryRow = {
  item_key: string;
  type_name: string | null;
  service: BatteryService | null;
  kind: BatteryKind | null;
  voltage: number | null;
  capacity_ah: number | null;
  location: string | null;
  served: string | null;
  cycle_months: number | null;
  last_date: string | null;
  /** Baterai pengganti yang disimpan (cadangan). */
  is_spare: boolean;
  mfg_date: string | null;
  shelf_months: number | null;
  charge_kw: number | null;
  cells: number | null;
  charge_a: number | null;
  version?: number;
};

export const emptyBattery = (item_key: string): BatteryRow => ({
  item_key, type_name: null, service: null, kind: null, voltage: null, capacity_ah: null, location: null, served: null,
  cycle_months: null, last_date: null, is_spare: false, mfg_date: null, shelf_months: null, charge_kw: null, cells: null, charge_a: null,
});

/** Butir C.8.1 yang belum terisi. Cadangan memakai tanggal produksi dan shelf life, bukan siklus perawatan. */
export function missingFields(b: BatteryRow): string[] {
  const out: string[] = [];
  if (!b.type_name) out.push('tipe dan penunjukan pabrik');
  if (b.voltage === null) out.push('tegangan');
  if (b.capacity_ah === null) out.push('kapasitas Ah');
  if (!b.location) out.push('lokasi');
  if (!b.served) out.push('beban yang dilayani');
  if (b.is_spare) {
    if (!b.mfg_date) out.push('tanggal produksi');
    if (b.shelf_months === null) out.push('shelf life');
  } else {
    if (b.cycle_months === null) out.push('siklus perawatan/ganti');
    if (!b.last_date) out.push('tanggal perawatan/ganti terakhir');
  }
  return out;
}

/** Tambah bulan pada tanggal ISO; akhir bulan dijepit (31 Jan + 1 bulan = 28/29 Feb). */
export function addMonthsIso(iso: string, months: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

/** Jatuh tempo: perawatan/ganti berikutnya, atau habisnya shelf life untuk cadangan. */
export function dueDate(b: BatteryRow): string | null {
  const from = b.is_spare ? b.mfg_date : b.last_date;
  const months = b.is_spare ? b.shelf_months : b.cycle_months;
  return from && months !== null && months > 0 ? addMonthsIso(from, months) : null;
}

export type DueState = 'lewat' | 'dekat' | 'aman' | 'belum';
export const DUE_SOON_DAYS = 30;

export function dueState(b: BatteryRow, today: string): DueState {
  const due = dueDate(b);
  if (!due) return 'belum';
  if (due < today) return 'lewat';
  const days = (Date.parse(due) - Date.parse(today)) / 86400000;
  return days <= DUE_SOON_DAYS ? 'dekat' : 'aman';
}

export type Ventilation =
  | { status: 'tidak_berlaku' | 'kurang_data'; note: string }
  | { status: 'ok'; litersPerHour: number; note: string };

/**
 * Sec. 2 C.8.3: untuk daya pengisian di atas 2 kW, udara keluar minimal Q = 110 · I · n (liter/jam).
 * VRLA boleh 25 %. Standar industri lain (IEC 62485-2, IEC 62040-1) juga boleh dipakai.
 */
export function ventilation(b: BatteryRow): Ventilation {
  if (b.kind === null) return { status: 'kurang_data', note: 'Pilih jenis baterai.' };
  if (b.kind === 'lain') return { status: 'tidak_berlaku', note: 'Rumus C.8.3 hanya untuk vented dan VRLA.' };
  if (b.charge_kw === null) return { status: 'kurang_data', note: 'Isi daya pengisian (kW).' };
  if (b.charge_kw <= 2) return { status: 'tidak_berlaku', note: 'Daya pengisian tidak di atas 2 kW: rumus C.8.3 tidak diwajibkan, ventilasi tetap harus memadai.' };
  if (!b.cells || !b.charge_a) return { status: 'kurang_data', note: 'Isi jumlah sel seri dan arus pengisian.' };
  const q = 110 * b.charge_a * b.cells * (b.kind === 'vrla' ? 0.25 : 1);
  return { status: 'ok', litersPerHour: Math.round(q), note: b.kind === 'vrla' ? '25 % × 110 · I · n (VRLA)' : '110 · I · n (vented)' };
}

export function summarizeBatteries(rows: BatteryRow[], today: string): { total: number; incomplete: number; overdue: number; soon: number } {
  return {
    total: rows.length,
    incomplete: rows.filter((b) => missingFields(b).length > 0).length,
    overdue: rows.filter((b) => dueState(b, today) === 'lewat').length,
    soon: rows.filter((b) => dueState(b, today) === 'dekat').length,
  };
}
