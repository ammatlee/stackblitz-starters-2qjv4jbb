import { describe, it, expect, beforeEach } from 'vitest';
import { CHECKLIST_DRAFT_TTL_MS, clearChecklistDraft, hasEntries, loadChecklistDraft, loadMaterialKind, saveChecklistDraft, saveMaterialKind } from '../lib/checklistDraft';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    },
  };
});

const draft = { gid: 'CMn-400', ctx: { application: 'welded', t: '40' }, vals: { C: '0,21', Si: '', Rm: '430' } };

describe('draft isian checklist material di perangkat', () => {
  it('menyimpan dan membaca kembali, tanpa isian kosong', () => {
    expect(saveChecklistDraft('C-M18E|C-H03E', draft, 1000)).toBe(true);
    const d = loadChecklistDraft('C-M18E|C-H03E', 2000);
    expect(d?.gid).toBe('CMn-400');
    expect(d?.ctx).toEqual({ application: 'welded', t: '40' });
    expect(d?.vals).toEqual({ C: '0,21', Rm: '430' });
    expect(d?.savedAt).toBe(1000);
  });
  it('tiap konteks punya draft sendiri', () => {
    saveChecklistDraft('C-M18E|C-H03E', draft, 1000);
    expect(loadChecklistDraft('self|C-H03E', 1000)).toBeNull();
  });
  it('keadaan tanpa hasil terisi menghapus draft lama', () => {
    saveChecklistDraft('k', draft, 1000);
    saveChecklistDraft('k', { ...draft, vals: { C: '' } }, 1100);
    expect(loadChecklistDraft('k', 1200)).toBeNull();
    expect(mem.size).toBe(0);
  });
  it('draft lebih dari 7 hari dibuang saat dibaca', () => {
    saveChecklistDraft('k', draft, 1000);
    expect(loadChecklistDraft('k', 1000 + CHECKLIST_DRAFT_TTL_MS)).not.toBeNull();
    expect(loadChecklistDraft('k', 1001 + CHECKLIST_DRAFT_TTL_MS)).toBeNull();
    expect(mem.size).toBe(0);
  });
  it('data rusak atau bertipe salah diabaikan, nilai bukan string dibuang', () => {
    mem.set('checklist-draft:v1:a', '{oops');
    mem.set('checklist-draft:v1:b', JSON.stringify({ gid: 5, savedAt: 1, vals: { C: '1' } }));
    mem.set('checklist-draft:v1:c', JSON.stringify({ gid: 'x', savedAt: 1, vals: { C: 1, Si: '0,3' }, ctx: { t: 40, u: 'a' } }));
    expect(loadChecklistDraft('a', 2)).toBeNull();
    expect(loadChecklistDraft('b', 2)).toBeNull();
    const c = loadChecklistDraft('c', 2);
    expect(c?.vals).toEqual({ Si: '0,3' });
    expect(c?.ctx).toEqual({ u: 'a' });
  });
  it('tanpa localStorage: tidak melempar galat', () => {
    (globalThis as unknown as { window: unknown }).window = undefined;
    expect(saveChecklistDraft('k', draft)).toBe(false);
    expect(loadChecklistDraft('k')).toBeNull();
    expect(() => clearChecklistDraft('k')).not.toThrow();
  });
  it('hasEntries', () => {
    expect(hasEntries({})).toBe(false);
    expect(hasEntries({ a: '' })).toBe(false);
    expect(hasEntries({ a: '0' })).toBe(true);
  });
});

describe('pilihan material komponen di perangkat', () => {
  it('menyimpan dan membaca kembali per komponen', () => {
    saveMaterialKind('C-M18E', 'cast', 1000);
    expect(loadMaterialKind('C-M18E', 2000)).toBe('cast');
    expect(loadMaterialKind('C-M19E', 2000)).toBeNull();
  });
  it('memilih kosong menghapus, dan lebih dari 7 hari dibuang', () => {
    saveMaterialKind('C-M18E', 'bar', 1000);
    saveMaterialKind('C-M18E', '', 1100);
    expect(loadMaterialKind('C-M18E', 1200)).toBeNull();
    saveMaterialKind('C-M18E', 'bar', 1000);
    expect(loadMaterialKind('C-M18E', 1001 + CHECKLIST_DRAFT_TTL_MS)).toBeNull();
    expect(mem.size).toBe(0);
  });
  it('data rusak diabaikan; tanpa localStorage tidak melempar galat', () => {
    mem.set('checklist-draft:v1:kind|X', '{oops');
    expect(loadMaterialKind('X', 2)).toBeNull();
    (globalThis as unknown as { window: unknown }).window = undefined;
    expect(() => saveMaterialKind('X', 'cast')).not.toThrow();
    expect(loadMaterialKind('X')).toBeNull();
  });
});

