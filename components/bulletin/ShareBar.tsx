'use client';

import React, { useEffect, useState } from 'react';
import { entryPath, entryUrl, whatsappUrl } from '../../lib/bulletinMeta';

const btn = 'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-500 hover:text-teal-800';

/** Bagikan entri publik: Salin tautan, WhatsApp, dan menu bagikan bawaan perangkat (bila ada). */
export default function ShareBar({ id, title, onCopy }: { id: string; title: string; onCopy: () => void }) {
  const [origin, setOrigin] = useState('');
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    setOrigin(window.location.origin);
    setCanShare(typeof navigator.share === 'function');
  }, []);
  const url = origin ? entryUrl(origin, id) : entryPath(id);

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      /* ditutup oleh pengguna atau tidak didukung: tidak perlu pesan */
    }
  };

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
      <p className="text-sm text-slate-600">Bermanfaat? Bagikan ke tim Anda.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={onCopy}>Salin tautan</button>
        <a className={btn} href={whatsappUrl(url, title)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        {canShare && <button type="button" className={btn} onClick={nativeShare}>Bagikan…</button>}
      </div>
    </div>
  );
}
