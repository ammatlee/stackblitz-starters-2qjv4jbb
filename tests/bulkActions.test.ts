import { describe, expect, it } from 'vitest';
import {
  STRUCT_NONE_PATCH,
  chunk,
  countMandatory,
  extraText,
  failedText,
  mergeNote,
  normalizeReason,
  saveInWaves,
  saveUntilFailure,
  seaNaRow,
  seaNaTargets,
  stoppedText,
  structPendingOf,
  summaryText,
} from '../lib/bulkActions';
import { isMandatory, summarizeSeaTrial } from '../lib/newbuildingSeaTrial';
import type { SeaRow, SeaStatus } from '../lib/newbuildingSeaTrial';

const tick = () => new Promise<void>((r) => setTimeout(r, 1));
const row = (key: string, status: SeaStatus, extra: Partial<SeaRow> = {}): [string, SeaRow] => [key, { item_key: key, status, done_date: null, value: null, note: null, ...extra }];

describe('chunk', () => {
  it('membagi menjadi gelombang; sisa di gelombang terakhir', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([1, 2, 3], 6)).toEqual([[1, 2, 3]]);
  });
  it('daftar kosong menghasilkan tanpa gelombang; ukuran tidak valid dianggap 1', () => {
    expect(chunk([], 6)).toEqual([]);
    expect(chunk([1, 2], 0)).toEqual([[1], [2]]);
    expect(chunk([1, 2], -3)).toEqual([[1], [2]]);
  });
});

describe('saveInWaves (Dokumen: simpan bergelombang)', () => {
  it('semua berhasil: tidak ada yang gagal, urutan terjaga', async () => {
    const r = await saveInWaves([1, 2, 3, 4, 5], 2, async () => null);
    expect(r.ok).toEqual([1, 2, 3, 4, 5]);
    expect(r.failed).toEqual([]);
  });

  it('gagal di tengah jalan: butir lain tetap disimpan, gelombang berikutnya tetap jalan', async () => {
    const saved: number[] = [];
    const r = await saveInWaves([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      if (n === 2 || n === 5) return `ditolak ${n}`;
      saved.push(n);
      return null;
    });
    expect(saved.sort()).toEqual([1, 3, 4, 6, 7]);
    expect(r.ok).toEqual([1, 3, 4, 6, 7]);
    expect(r.failed).toEqual([{ item: 2, message: 'ditolak 2' }, { item: 5, message: 'ditolak 5' }]);
  });

  it('satu gelombang berjalan bersamaan (paling banyak `size`), gelombang berikutnya menunggu', async () => {
    let inflight = 0;
    let peak = 0;
    const started: number[] = [];
    await saveInWaves([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      started.push(n);
      inflight += 1;
      peak = Math.max(peak, inflight);
      await tick();
      inflight -= 1;
      return null;
    });
    expect(peak).toBe(3);
    expect(started).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('gelombang kedua baru mulai sesudah gelombang pertama selesai', async () => {
    const log: string[] = [];
    await saveInWaves(['a', 'b', 'c', 'd'], 2, async (x) => {
      log.push(`mulai ${x}`);
      await tick();
      log.push(`selesai ${x}`);
      return null;
    });
    expect(log.indexOf('mulai c')).toBeGreaterThan(log.indexOf('selesai a'));
    expect(log.indexOf('mulai c')).toBeGreaterThan(log.indexOf('selesai b'));
  });

  it('fungsi simpan yang melempar galat dihitung gagal, bukan membatalkan semuanya', async () => {
    const r = await saveInWaves([1, 2, 3], 3, async (n) => {
      if (n === 2) throw new Error('jaringan putus');
      return null;
    });
    expect(r.ok).toEqual([1, 3]);
    expect(r.failed).toEqual([{ item: 2, message: 'jaringan putus' }]);
  });

  it('pesan kosong tetap dihitung gagal (kosong bukan berhasil)', async () => {
    const r = await saveInWaves([1, 2], 2, async (n) => (n === 1 ? '' : null));
    expect(r.failed).toEqual([{ item: 1, message: '' }]);
    expect(r.ok).toEqual([2]);
  });

  it('daftar kosong: tidak memanggil fungsi simpan', async () => {
    let calls = 0;
    const r = await saveInWaves([], 6, async () => {
      calls += 1;
      return null;
    });
    expect(calls).toBe(0);
    expect(r).toEqual({ ok: [], failed: [] });
  });
});

describe('saveUntilFailure (Sea trial dan Uji tangki: berhenti di kegagalan pertama)', () => {
  it('semua berhasil', async () => {
    const r = await saveUntilFailure(['a', 'b', 'c'], async () => null);
    expect(r).toEqual({ done: 3, total: 3, stoppedAt: null, message: '' });
  });

  it('gagal di tengah jalan: yang sebelumnya tersimpan, yang sesudahnya TIDAK disentuh', async () => {
    const stored: string[] = [];
    const r = await saveUntilFailure(['a', 'b', 'c', 'd', 'e'], async (x) => {
      if (x === 'c') return 'versi sudah berubah';
      stored.push(x);
      return null;
    });
    expect(stored).toEqual(['a', 'b']);
    expect(r).toEqual({ done: 2, total: 5, stoppedAt: 'c', message: 'versi sudah berubah' });
  });

  it('gagal di butir pertama: done 0, tidak ada yang tersimpan', async () => {
    const calls: string[] = [];
    const r = await saveUntilFailure(['a', 'b'], async (x) => {
      calls.push(x);
      return 'gagal';
    });
    expect(calls).toEqual(['a']);
    expect(r.done).toBe(0);
    expect(r.stoppedAt).toBe('a');
  });

  it('gagal di butir terakhir', async () => {
    const r = await saveUntilFailure([1, 2, 3], async (n) => (n === 3 ? 'x' : null));
    expect(r).toMatchObject({ done: 2, total: 3, stoppedAt: 3 });
  });

  it('galat yang dilempar dihitung berhenti dengan pesannya', async () => {
    const r = await saveUntilFailure([1, 2, 3], async (n) => {
      if (n === 2) throw new Error('putus');
      return null;
    });
    expect(r).toMatchObject({ done: 1, stoppedAt: 2, message: 'putus' });
  });

  it('pesan kosong tetap berhenti (pemanggil sudah menulis galatnya sendiri)', async () => {
    const r = await saveUntilFailure([1, 2], async () => '');
    expect(r).toMatchObject({ done: 0, stoppedAt: 1, message: '' });
  });

  it('daftar kosong: selesai tanpa memanggil apa pun', async () => {
    const r = await saveUntilFailure([], async () => 'tidak boleh dipanggil');
    expect(r).toEqual({ done: 0, total: 0, stoppedAt: null, message: '' });
  });
});

describe('teks pesan', () => {
  it('berhenti di tengah jalan', () => {
    expect(stoppedText(3, 8, 'kompartemen', 'Data sudah diubah orang lain.')).toBe('Berhenti setelah 3 dari 8 kompartemen. Data sudah diubah orang lain.');
    expect(stoppedText(0, 4, 'item', '')).toBe('Berhenti setelah 0 dari 4 item.');
    expect(stoppedText(0, 4, 'item', '   ')).toBe('Berhenti setelah 0 dari 4 item.');
  });

  it('sebagian gagal: tiga nama pertama, sisanya dst.', () => {
    expect(failedText(['P.1', 'P.2'], 5)).toBe('2 dari 5 dokumen gagal disimpan (P.1, P.2). Tampilan dimuat ulang; ulangi untuk yang gagal.');
    expect(failedText(['a', 'b', 'c'], 9)).toContain('(a, b, c).');
    expect(failedText(['a', 'b', 'c', 'd', 'e'], 9)).toContain('(a, b, c, dst.).');
  });

  it('rincian tambahan: nol tidak ditulis', () => {
    expect(extraText([[0, 'dilewati'], [0, 'sudah sama']])).toBe('');
    expect(extraText([[2, 'dilewati'], [0, 'sudah sama']])).toBe('2 dilewati');
    expect(extraText([[2, 'dilewati'], [1, 'sudah sama']])).toBe('2 dilewati, 1 sudah sama');
    expect(summaryText('4 dokumen diubah menjadi Ada', '')).toBe('4 dokumen diubah menjadi Ada.');
    expect(summaryText('4 dokumen diubah menjadi Ada', '2 dilewati')).toBe('4 dokumen diubah menjadi Ada (2 dilewati).');
  });
});

describe('Sea trial: tandai N/A satu grup', () => {
  const sum = summarizeSeaTrial(new Map([row('anchor', 'selesai'), row('steering', 'tidak_ada')]));
  const group = sum.items.find((r) => r.item.key === 'anchor')!.item.group;

  it('target = item grup itu yang masih Belum; Selesai dan N/A tidak disentuh', () => {
    const t = seaNaTargets(sum.items, group);
    expect(t.length).toBeGreaterThan(0);
    expect(t.every((r) => r.item.group === group && r.status === 'belum')).toBe(true);
    expect(t.map((r) => r.item.key)).not.toContain('anchor');
  });

  it('grup tanpa item yang belum diisi menghasilkan daftar kosong', () => {
    expect(seaNaTargets(sum.items, 'grup-tidak-ada')).toEqual([]);
  });

  it('jumlah item wajib untuk kalimat konfirmasi', () => {
    const t = seaNaTargets(sum.items, group);
    expect(countMandatory(t, isMandatory)).toBe(t.filter((r) => isMandatory(r.item)).length);
  });

  it('alasan: dipangkas; kosong = dibatalkan', () => {
    expect(normalizeReason('  disetujui BKI  ')).toBe('disetujui BKI');
    expect(normalizeReason('   ')).toBeNull();
    expect(normalizeReason('')).toBeNull();
  });

  it('catatan lama dipertahankan, alasan ditambahkan di belakang', () => {
    expect(mergeNote(null, 'tidak ada sistem')).toBe('tidak ada sistem');
    expect(mergeNote('', 'tidak ada sistem')).toBe('tidak ada sistem');
    expect(mergeNote('   ', 'tidak ada sistem')).toBe('tidak ada sistem');
    expect(mergeNote('cek ulang', 'tidak ada sistem')).toBe('cek ulang; tidak ada sistem');
  });

  it('baris N/A: status tidak_ada, tanggal kosong, angka ukur lama dipertahankan', () => {
    const prev: SeaRow = { item_key: 'anchor', status: 'belum', done_date: '2026-11-01', value: 12, note: 'cek' };
    expect(seaNaRow({ key: 'anchor' }, prev, 'disetujui BKI')).toEqual({ item_key: 'anchor', status: 'tidak_ada', done_date: null, value: 12, note: 'cek; disetujui BKI' });
    expect(seaNaRow({ key: 'anchor' }, undefined, 'disetujui BKI')).toEqual({ item_key: 'anchor', status: 'tidak_ada', done_date: null, value: null, note: 'disetujui BKI' });
  });

  it('gagal di tengah jalan: item sebelum gagal sudah N/A dengan alasan, sisanya tetap Belum', async () => {
    const targets = seaNaTargets(sum.items, group);
    expect(targets.length).toBeGreaterThan(2);
    const db = new Map<string, SeaRow>();
    const failAt = targets[2].item.key;
    const r = await saveUntilFailure(targets, async (t) => {
      if (t.item.key === failAt) return 'Data diubah orang lain.';
      db.set(t.item.key, seaNaRow(t.item, undefined, 'disetujui BKI'));
      return null;
    });
    expect(r.done).toBe(2);
    expect(r.stoppedAt?.item.key).toBe(failAt);
    expect([...db.values()].every((x) => x.status === 'tidak_ada' && x.note === 'disetujui BKI')).toBe(true);
    expect(db.size).toBe(2);
    expect(stoppedText(r.done, r.total, 'item', r.message)).toBe(`Berhenti setelah 2 dari ${targets.length} item. Data diubah orang lain.`);
  });
});

describe('Uji tangki: structural test Tidak perlu', () => {
  const tanks = [
    { id: 'a', struct_status: 'belum' as const },
    { id: 'b', struct_status: 'lulus' as const },
    { id: 'c', struct_status: 'belum' as const },
    { id: 'd', struct_status: 'tidak_perlu' as const },
    { id: 'e', struct_status: 'tidak_lulus' as const },
  ];

  it('hanya yang masih Belum yang ditandai', () => {
    expect(structPendingOf(tanks).map((t) => t.id)).toEqual(['a', 'c']);
    expect(structPendingOf([])).toEqual([]);
  });

  it('perubahan mengosongkan rincian hasil uji', () => {
    expect(STRUCT_NONE_PATCH).toEqual({ struct_status: 'tidak_perlu', struct_date: null, struct_head: null, struct_leak: false, struct_deform: false });
  });

  it('gagal di tengah jalan: yang sebelumnya sudah Tidak perlu, sisanya tetap Belum', async () => {
    const list = structPendingOf([...tanks, { id: 'f', struct_status: 'belum' as const }, { id: 'g', struct_status: 'belum' as const }]);
    const state = new Map(list.map((t) => [t.id, t.struct_status as string]));
    const r = await saveUntilFailure(list, async (t) => {
      if (t.id === 'f') return '';
      state.set(t.id, STRUCT_NONE_PATCH.struct_status as string);
      return null;
    });
    expect(r.done).toBe(2);
    expect(Object.fromEntries(state)).toEqual({ a: 'tidak_perlu', c: 'tidak_perlu', f: 'belum', g: 'belum' });
  });
});
