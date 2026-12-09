'use client';

import React, { useEffect, useState } from 'react';
import { entryPath, entryUrl, whatsappUrl } from '../../lib/bulletinMeta';
import { IconCheck, IconLink, IconShare, IconWhatsApp } from './icons';

const btn = 'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 transition hover:border-teal-500 hover:text-teal-700';

/** Bagikan entri publik: ikon Salin tautan, WhatsApp, dan menu bagikan bawaan perangkat (bila ada). */
export default function ShareBar({ id, title, onCopy }: { id: string; title: string; onCopy: () => void }) {
  const [origin, setOrigin] = useState('');
  const [canShare, setCanShare] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setOrigin(window.location.origin);
    setCanShare(typeof navigator.share === 'function');
  }, []);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  const url = origin ? entryUrl(origin, id) : entryPath(id);

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch {
      /* ditutup oleh pengguna atau tidak didukung: tidak perlu pesan */
    }
  };

  return (
    <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
      <p className="text-sm text-slate-600">Bermanfaat? Bagikan ke tim Anda.</p>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className={btn + (copied ? ' border-emerald-500 text-emerald-700' : '')}
          aria-label={copied ? 'Tautan disalin' : 'Salin tautan'}
          title={copied ? 'Tautan disalin' : 'Salin tautan'}
          onClick={() => {
            onCopy();
            setCopied(true);
          }}
        >
          {copied ? <IconCheck /> : <IconLink />}
        </button>
        <a className={btn + ' hover:border-emerald-500 hover:text-emerald-600'} href={whatsappUrl(url, title)} target="_blank" rel="noopener noreferrer" aria-label="Kirim lewat WhatsApp" title="Kirim lewat WhatsApp">
          <IconWhatsApp />
        </a>
        {canShare && (
          <button type="button" className={btn} onClick={nativeShare} aria-label="Bagikan lewat aplikasi lain" title="Bagikan lewat aplikasi lain">
            <IconShare />
          </button>
        )}
      </div>
    </div>
  );
}
