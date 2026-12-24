'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { clearChecklistDraft, loadChecklistDraft, saveChecklistDraft } from '../../../lib/checklistDraft';
import { safeFileName } from '../../../lib/checklistReport';
import type { ChecklistReport } from '../../../lib/checklistReport';
import { fmtDraftTime } from '../../../lib/draft';
import { packDraft, unpackDraft } from '../../../lib/machineryReport';
import { todayIso } from '../../../lib/todayIso';

/** Pilihan L/TL ringkas di semua checklist: tinggi 40 px (batas ketuk minimum di globals.css), tanpa padding tambahan. */
export const STATUS_SELECT_CLS = 'h-10 w-full rounded border border-slate-300 bg-slate-50 px-1 py-0 text-xs';

/** Awalan kunci draft di tracker material (proyek dan item), supaya isian satu kapal tidak muncul di kapal lain. Kosong di halaman Rumus. */
export const DraftScope = createContext('');

/**
 * State checklist yang ikut tersimpan di perangkat (7 hari). Selama masih sama dengan isian awal, tidak ada yang disimpan.
 * Dibaca setelah tampil (bukan saat render awal) supaya sama dengan hasil render server.
 */
export function useDraftState<T>(name: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const key = useContext(DraftScope) + name;
  const [start] = useState(initial);
  const [value, setValue] = useState<T>(start);
  const [loaded, setLoaded] = useState('');
  useEffect(() => {
    let next = start;
    try {
      const saved = loadChecklistDraft(key)?.vals.json;
      if (saved) next = JSON.parse(saved) as T;
    } catch {
      /* draft rusak: mulai dari awal */
    }
    setValue(next);
    setLoaded(key);
  }, [key, start]);
  useEffect(() => {
    if (loaded !== key) return;
    const json = JSON.stringify(value);
    saveChecklistDraft(key, { gid: name, ctx: {}, vals: { json: json === JSON.stringify(start) ? '' : json } });
  }, [loaded, key, name, value, start]);
  const reset = () => {
    setValue(start);
    clearChecklistDraft(key);
  };
  return [value, setValue, reset];
}

/**
 * Draft isian checklist komponen mesin di perangkat (localStorage), dengan aturan yang sama seperti checklist material:
 * dibaca sekali setelah tampil, baru disimpan setelah pembacaan selesai untuk kunci yang sama (supaya berpindah prosedur
 * tidak menimpa draft prosedur lain), dibuang setelah 7 hari.
 */
export function useMachineryDraft(name: string, v: Record<string, string>, res: Record<string, string>, setV: (x: Record<string, string>) => void, setRes: (x: Record<string, string>) => void) {
  const key = useContext(DraftScope) + name;
  const [loaded, setLoaded] = useState('');
  const [restoredAt, setRestoredAt] = useState<number | null>(null);
  useEffect(() => {
    const d = loadChecklistDraft(key);
    if (d) {
      const u = unpackDraft(d.vals);
      setV(u.v);
      setRes(u.res);
      setRestoredAt(d.savedAt);
    } else {
      setV({});
      setRes({});
      setRestoredAt(null);
    }
    setLoaded(key);
  }, [key, setV, setRes]);
  useEffect(() => {
    if (loaded === key) saveChecklistDraft(key, { gid: key, ctx: {}, vals: packDraft(v, res) });
  }, [loaded, key, v, res]);
  const clearAll = () => {
    setV({});
    setRes({});
    clearChecklistDraft(key);
    setRestoredAt(null);
  };
  return { restoredAt, clearAll, hasData: Object.values(v).some((x) => x !== '') || Object.values(res).some((x) => x !== '') };
}

/** Keterangan singkat untuk checklist yang hanya tersimpan di perangkat. */
export function DeviceNote({ onClear }: { onClear: () => void }) {
  return (
    <p className="mt-1 text-[11px] text-slate-500">
      Isian tersimpan otomatis di perangkat ini, dibuang setelah 7 hari.{' '}
      <button type="button" className="font-semibold underline" onClick={onClear}>Kosongkan isian</button>
    </p>
  );
}

/** Keterangan draft, tombol kosongkan, dan tombol unduh Word. */
export function DraftBar({ restoredAt, hasData, onClear, report, fileBase }: { restoredAt: number | null; hasData: boolean; onClear: () => void; report: () => ChecklistReport; fileBase: string }) {
  const [exporting, setExporting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const download = async () => {
    setExporting(true);
    setMsg(null);
    try {
      const { checklistDocxBlob } = await import('../../../lib/checklistDocx');
      const dateIso = todayIso();
      const blob = await checklistDocxBlob(report(), { dateIso });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Checklist-${safeFileName(fileBase)}-${dateIso}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      setMsg(`Gagal membuat file Word: ${e instanceof Error ? e.message : 'galat tidak diketahui'}`);
    } finally {
      setExporting(false);
    }
  };
  return (
    <>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {(hasData || restoredAt !== null) && (
          <span>
            Isian tersimpan otomatis di perangkat ini{restoredAt !== null ? ` (dipulihkan, terakhir ${fmtDraftTime(restoredAt)})` : ''}, dibuang setelah 7 hari.{' '}
            <button type="button" className="font-semibold underline" onClick={onClear}>Kosongkan isian</button>
          </span>
        )}
        <button type="button" className="font-semibold text-teal-700 underline disabled:opacity-50" onClick={download} disabled={exporting}>
          {exporting ? 'Membuat file…' : 'Unduh Word'}
        </button>
      </div>
      {msg && <p className="mt-1 text-[11px] text-red-700">{msg}</p>}
    </>
  );
}
