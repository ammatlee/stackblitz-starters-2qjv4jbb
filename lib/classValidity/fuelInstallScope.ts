/** Survey berkala instalasi bahan bakar gas / low flash point pada kapal selain gas carrier
 *  (BKI Rules Pt.1 Vol.I Sec. 3.C; survey yang dimulai sejak 1 Januari 2018). ITS Part A: tidak ada instruksi khusus.
 *  Tidak mencakup proteksi kebakaran dan pemadam. */
import type { Item } from './surveyRules';

export function fuelInstallItems(list: 'AN' | 'IN' | 'RN' | 'DK'): Item[] {
  const out: Item[] = [];
  const add = (s: string, t: string) => out.push({ s, t, a: 'GAS / LOW FLASH POINT FUEL', n: 'BKI Sec. 3.C' });
  if (list === 'AN') {
    add('Fuel: Logbook & Manual', 'Logbook dan catatan operasi (gas detection, sistem fuel supply, boil-off, nitrogen untuk membrane); manual operasi dan perawatan ada di kapal.');
    add('Fuel: Kontrol, Monitoring & Safety', 'Gas/leak detection beserta indikator dan alarm berfungsi, kalibrasi ulang sesuai pabrikan; sistem kontrol dan automatic shutdown diverifikasi; uji shutdown ESD protected machinery space sejauh praktis.');
    add('Fuel: Piping, Mesin & Ventilasi', 'Pipa, hose, ESD valve, relief valve, mesin dan peralatan fuel storage/bunkering/supply, sarana inerting, serta berhentinya pompa dan kompresor saat ESD; ventilasi termasuk air lock dan ruang fuel (alarm differential pressure diuji).');
    add('Fuel: Drip Tray, Zona Berbahaya & Bonding', 'Drip tray dan insulasi pelindung struktur; peralatan listrik dan penetrasi bulkhead/deck di zona berbahaya; electrical bonding.');
    add('Fuel: Storage, Bunkering & Supply', 'Pemeriksaan eksternal tangki dan secondary barrier, hold space, tank connection space, relief valve, sistem monitoring tangki, bilge alarm dan drainase, uji penutupan remote/lokal (lanjutan lihat Sec. 3.C.3.2).');
  }
  if (list === 'RN') {
    add('Fuel: Piping (Renewal)', 'Semua pipa storage, bunkering dan supply diperiksa; insulasi dapat dibuka. Bila diragukan: uji hidrostatik 1,25 × MARVS; setelah dirakit, uji kebocoran seluruh pipa.');
    add('Fuel: Valve', 'ESD, check, block & bleed, master gas, remote operating dan isolating valve diperiksa dan dibuktikan berfungsi; sebagian valve acak dibuka.');
    add('Fuel: Pressure Relief Valve', 'PRV tangki, pipa supply dan bunkering dibuka, diperiksa, di-adjust dan diuji fungsi (membran non-metal diganti); PV valve, rupture disc untuk interbarrier dan hold space.');
    add('Fuel: Peralatan, Listrik & Safety System', 'Pompa, kompresor, bejana tekan, inert gas generator dan heat exchanger; kabel dan peralatan listrik zona berbahaya, uji alarm pressurized, de-energizing, tahanan isolasi; gas detector, sensor suhu/tekanan/level diuji dan dikalibrasi; respons fuel safety system terhadap kondisi gagal.');
    add('Fuel: Fuel Storage Tank', 'Diperiksa sesuai approved survey plan: insulasi dan penyangga tangki visual, NDT bila diragukan; tangki tipe C vacuum insulated tidak perlu internal, cukup monitoring vakum dan catatannya.');
  }
  return out;
}
