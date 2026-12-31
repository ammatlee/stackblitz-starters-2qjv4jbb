import { describe, it, expect } from 'vitest';
import { addDaysIso, attentionItems } from '../lib/attention';
import type { AttentionInput } from '../lib/attention';

const base: AttentionInput = { today: '2026-12-04', reminders: [], openFindings: null, pendingAccounts: null, pendingBulletins: null };

describe('addDaysIso', () => {
  it('melewati akhir bulan dan tahun', () => {
    expect(addDaysIso('2026-12-04', 7)).toBe('2026-12-11');
    expect(addDaysIso('2026-12-28', 7)).toBe('2027-01-04');
    expect(addDaysIso('2026-12-04', -4)).toBe('2026-11-30');
  });
});

describe('attentionItems', () => {
  it('kosong bila tidak ada yang perlu dibuka', () => {
    expect(attentionItems(base)).toEqual([]);
    expect(attentionItems({ ...base, openFindings: { count: 0, projects: 0 }, pendingAccounts: 0, pendingBulletins: 0 })).toEqual([]);
  });
  it('pengingat: terlewat di atas, 7 hari ke depan ikut, lebih jauh diabaikan', () => {
    const r = attentionItems({
      ...base,
      reminders: [
        { id: 'c', title: 'Jauh', remind_on: '2026-12-12' },
        { id: 'b', title: 'Minggu ini', remind_on: '2026-12-11' },
        { id: 'a', title: 'Terlewat', remind_on: '2026-12-01' },
        { id: 'd', title: 'Tanpa tanggal', remind_on: null },
      ],
    });
    expect(r.map((x) => x.id)).toEqual(['rem-a', 'rem-b']);
    expect(r[0].level).toBe('high');
    expect(r[0].text).toBe('Pengingat 01/12/2026 — Terlewat');
    expect(r[0].href).toBe('/bulletin?e=a');
    expect(r[1].level).toBe('med');
  });
  it('pengingat lebih dari tiga diringkas', () => {
    const reminders = [1, 2, 3, 4, 5].map((n) => ({ id: 'r' + n, title: 'T' + n, remind_on: '2026-12-0' + n }));
    const r = attentionItems({ ...base, reminders });
    expect(r.filter((x) => x.id.startsWith('rem-r')).length).toBe(3);
    expect(r.find((x) => x.id === 'rem-more')?.text).toBe('2 pengingat lainnya');
  });

  it('temuan Open mengarah langsung ke proyek terkait bila rincian proyek tersedia', () => {
    const r = attentionItems({
      ...base,
      openFindings: { count: 5, projects: 2 },
      findingProjects: [
        { projectId: 'project-b', projectName: 'Proyek B', count: 2 },
        { projectId: 'project-a', projectName: 'Proyek A', count: 3 },
      ],
    });
    expect(r.map((x) => x.id)).toEqual(['nb-findings-project-a', 'nb-findings-project-b']);
    expect(r[0].href).toBe('/newbuilding?p=project-a&v=finding');
    expect(r[0].text).toBe('3 temuan Open · Proyek A');
  });

  it('temuan Open dan antrean admin', () => {
    const r = attentionItems({ ...base, openFindings: { count: 4, projects: 2 }, pendingBulletins: 3, pendingAccounts: 1 });
    expect(r.map((x) => x.id)).toEqual(['nb-findings', 'pending-bulletins', 'pending-accounts']);
    expect(r[0].text).toBe('4 temuan Open di 2 proyek Bangunan Baru');
    expect(r[1].href).toBe('/bulletin?tab=pending');
    expect(r[2].href).toBe('/admin');
  });
});
