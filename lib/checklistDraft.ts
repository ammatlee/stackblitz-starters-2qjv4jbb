// Isian hasil uji di checklist material yang disimpan di perangkat (localStorage), supaya tidak hilang saat
// pindah tab atau menutup halaman. Satu draft per prosedur per konteks (komponen yang memakainya, atau berdiri sendiri).
// Tidak masuk database dan tidak terikat kapal: draft lama dibuang otomatis setelah 7 hari tanpa perubahan.
// Semua akses dibungkus try/catch karena localStorage bisa kosong, penuh, atau diblokir (mode privat).
const PREFIX = 'checklist-draft:v1:';

export const CHECKLIST_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type ChecklistDraft = {
  gid: string;
  ctx: Record<string, string>;
  vals: Record<string, string>;
  savedAt: number;
};

function store(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Hanya pasangan kunci-nilai bertipe string; data rusak atau bertipe lain dibuang. */
function strings(o: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) if (typeof v === 'string') out[k] = v;
  }
  return out;
}

export const hasEntries = (vals: Record<string, string>): boolean => Object.values(vals).some((v) => v !== '');

/** Simpan draft. Bila tidak ada satu pun hasil yang terisi, draft lama dihapus (tidak menyimpan keadaan kosong). */
export function saveChecklistDraft(key: string, d: { gid: string; ctx: Record<string, string>; vals: Record<string, string> }, now = Date.now()): boolean {
  const s = store();
  if (!s) return false;
  try {
    if (!hasEntries(d.vals)) {
      s.removeItem(PREFIX + key);
      return true;
    }
    const vals = Object.fromEntries(Object.entries(d.vals).filter(([, v]) => v !== ''));
    const draft: ChecklistDraft = { gid: d.gid, ctx: strings(d.ctx), vals, savedAt: now };
    s.setItem(PREFIX + key, JSON.stringify(draft));
    return true;
  } catch {
    return false; // penyimpanan penuh atau diblokir
  }
}

export function loadChecklistDraft(key: string, now = Date.now()): ChecklistDraft | null {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(PREFIX + key);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<ChecklistDraft> | null;
    if (!d || typeof d.gid !== 'string' || typeof d.savedAt !== 'number') return null;
    if (now - d.savedAt > CHECKLIST_DRAFT_TTL_MS) {
      s.removeItem(PREFIX + key);
      return null;
    }
    const vals = strings(d.vals);
    if (!hasEntries(vals)) return null;
    return { gid: d.gid, ctx: strings(d.ctx), vals, savedAt: d.savedAt };
  } catch {
    return null;
  }
}

export function clearChecklistDraft(key: string): void {
  const s = store();
  if (!s) return;
  try {
    s.removeItem(PREFIX + key);
  } catch {
    /* abaikan */
  }
}

/** Pilihan material komponen (mis. Baja cor untuk stern tube) ikut diingat agar tab Checklist tampil sama seperti terakhir. */
const KIND_PREFIX = PREFIX + 'kind|';

export function saveMaterialKind(id: string, kind: string, now = Date.now()): void {
  const s = store();
  if (!s) return;
  try {
    if (kind === '') s.removeItem(KIND_PREFIX + id);
    else s.setItem(KIND_PREFIX + id, JSON.stringify({ kind, savedAt: now }));
  } catch {
    /* abaikan: penyimpanan penuh atau diblokir */
  }
}

export function loadMaterialKind(id: string, now = Date.now()): string | null {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(KIND_PREFIX + id);
    if (!raw) return null;
    const d = JSON.parse(raw) as { kind?: unknown; savedAt?: unknown } | null;
    if (!d || typeof d.kind !== 'string' || typeof d.savedAt !== 'number' || d.kind === '') return null;
    if (now - d.savedAt > CHECKLIST_DRAFT_TTL_MS) {
      s.removeItem(KIND_PREFIX + id);
      return null;
    }
    return d.kind;
  } catch {
    return null;
  }
}
