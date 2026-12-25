'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { supabase } from '../lib/supabase';
import { Button } from './Controls';

const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

const ICON: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9v11h13V9M9 20v-6h6v6',
  fleet: 'M3 18h18l-2-9H5l-2 9ZM7 9l1.5-5h7L17 9M8 13h.01M16 13h.01M6 18v2m12-2v2',
  shield: 'M12 3 20 6v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3ZM9 12l2 2 4-4',
  build: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6M9 10h.01M15 10h.01',
  calculator: 'M5 3h14v18H5zM8 7h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 4h2m4 0h2',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5ZM4 17a2.5 2.5 0 0 1 2.5-2.5H20M8 7h8M8 10h8',
  history: 'M3 12a9 9 0 1 0 2.6-6.4L3 8m0-5v5h5m4-1v5l3 2',
  admin: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m6-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-3v6m3-3h-6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
};

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[name] || ICON.home} /></svg>;
}

type NavItem = { href: string; label: string; short: string; icon: string; group: string; badge?: number };

export default function SiteHeader() {
  const { user, configured, approved, isAdmin, signOut } = useAuth();
  const path = usePathname();
  const [pending, setPending] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Read persisted preference after mount to avoid a server/client hydration mismatch.
  useEffect(() => {
    try {
      setSidebarCollapsed(window.localStorage.getItem('rdk-sidebar-collapsed') === 'true');
    } catch {
      setSidebarCollapsed(false);
    }
  }, []);

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      window.localStorage.setItem('rdk-sidebar-collapsed', String(next));
    } catch {
      // Keep the control usable when browser storage is unavailable.
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      if (!supabase || !isAdmin) {
        if (active) setPending(0);
        return;
      }
      const [acc, bul] = await Promise.all([
        supabase.from('profiles').select('user_id', { count: 'exact', head: true }).eq('approved', false),
        supabase.from('bulletins').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);
      if (active) setPending((acc.count ?? 0) + (bul.count ?? 0));
    })();
    return () => { active = false; };
  }, [isAdmin, path]);

  const nav: NavItem[] = [
    { href: '/', label: 'Dashboard', short: 'Home', icon: 'home', group: 'Workspace' },
    { href: '/fleet', label: 'Armada', short: 'Armada', icon: 'fleet', group: 'Survey Management' },
    { href: '/class-validity', label: 'Class Validity', short: 'Validity', icon: 'shield', group: 'Survey Management' },
    { href: '/newbuilding', label: 'Bangunan Baru', short: 'Baru', icon: 'build', group: 'Survey Management' },
    { href: '/rumus', label: 'Technical Tools', short: 'Tools', icon: 'calculator', group: 'Technical Resources' },
    { href: '/bulletin', label: 'Bulletin & Artikel', short: 'Bulletin', icon: 'book', group: 'Technical Resources' },
    { href: '/audit', label: 'Riwayat Aktivitas', short: 'Riwayat', icon: 'history', group: 'Administration' },
    ...(isAdmin ? [{ href: '/admin', label: pending > 0 ? `Persetujuan (${pending})` : 'Administrasi', short: 'Admin', icon: 'admin', group: 'Administration', badge: pending }] : []),
  ];
  const isOn = (href: string) => href === '/' ? path === '/' : path.startsWith(href);

  // Keep the mobile overflow menu in sync with navigation and keyboard use.
  useEffect(() => {
    setMoreOpen(false);
  }, [path]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreOpen]);

  const mobilePrimary = nav.filter((n) => ['/', '/fleet', '/class-validity', '/rumus'].includes(n.href));
  const mobileMore = nav.filter((n) => !mobilePrimary.some((p) => p.href === n.href));
  const grouped = ['Workspace', 'Survey Management', 'Technical Resources', 'Administration'];

  return (
    <>
      {/* Desktop enterprise sidebar */}
      <aside className={cx("rdk-sidebar print:hidden", sidebarCollapsed && "is-collapsed")} aria-label="Sidebar utama">
        <div className="rdk-sidebar-brand-row">
          <Link href="/" className="rdk-brand" aria-label="RDK-Class — Dashboard">
            <span className="rdk-brand-mark"><Icon name="fleet" size={23} /></span>
            <span className="rdk-brand-copy"><strong>RDK-CLASS</strong><small>CLASS &amp; TECHNICAL</small></span>
          </Link>
          <button type="button" className="rdk-sidebar-toggle" onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Perbesar sidebar' : 'Perkecil sidebar'}
            aria-pressed={sidebarCollapsed} title={sidebarCollapsed ? 'Perbesar sidebar' : 'Perkecil sidebar'}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {sidebarCollapsed ? <><path d="M9 5l7 7-7 7"/><path d="M4 5v14"/></> : <><path d="M15 5l-7 7 7 7"/><path d="M20 5v14"/></>}
            </svg>
          </button>
        </div>
        <div className="rdk-sidebar-caption">SURVEYOR WORKSPACE</div>
        <nav aria-label="Navigasi utama" className="rdk-side-nav">
          {grouped.map((group) => {
            const items = nav.filter((n) => n.group === group);
            if (!items.length) return null;
            return <section key={group} className="rdk-nav-group">
              <p className="rdk-nav-heading">{group}</p>
              {items.map((n) => <Link key={n.href} href={n.href} aria-current={isOn(n.href) ? 'page' : undefined} aria-label={n.label} title={sidebarCollapsed ? n.label : undefined} className={cx('rdk-nav-link', isOn(n.href) && 'is-active')}>
                <Icon name={n.icon} /><span className="rdk-nav-label">{n.label}</span>{n.badge ? <span className="rdk-nav-badge">{n.badge}</span> : null}
              </Link>)}
            </section>;
          })}
        </nav>
        <div className="rdk-sidebar-footer">
          {configured && user ? <>
            <div className="rdk-user-row"><span className="rdk-avatar" title={user.email || 'User'}>{(user.email || 'U').slice(0, 1).toUpperCase()}</span><span className="rdk-user-copy min-w-0"><strong>{user.email || 'User'}</strong><small>{isAdmin ? 'Administrator' : approved ? 'Surveyor workspace' : 'Menunggu persetujuan'}</small></span></div>
            <Button onClick={() => signOut()} size="sm" variant="secondary" className="rdk-logout-button w-full" title="Keluar dari akun">Keluar dari akun</Button>
          </> : <div className="rdk-demo-note" title="Mode demo / akses terbatas"><span className="rdk-status-dot" /><span className="rdk-demo-copy">Mode demo / akses terbatas</span></div>}
          {!user && <Link href="/login" className="rdk-login-link" title="Masuk ke RDK-Class"><span className="rdk-login-copy">Masuk ke RDK-Class</span><span>→</span></Link>}
          <p className="rdk-version">RDK-Class · Surveyor Assistant</p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="rdk-mobile-header print:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="rdk-brand-mark"><Icon name="fleet" size={21} /></span>
          <span><strong className="block text-sm tracking-wide text-slate-900">RDK-CLASS</strong><small className="block text-[9px] font-semibold tracking-[.16em] text-slate-500">CLASS &amp; TECHNICAL</small></span>
        </Link>
        <div className="flex items-center gap-2">
          {!configured && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">DEMO</span>}
          {user ? <button type="button" onClick={() => signOut()} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Keluar</button> : <Link href="/login" className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white">Masuk</Link>}
        </div>
      </header>

      {/* Mobile bottom navigation: primary destinations + expandable More */}
      <nav aria-label="Navigasi mobile" className="rdk-mobile-nav print:hidden">
        {mobilePrimary.map((n) => <Link key={n.href} href={n.href} aria-current={isOn(n.href) ? 'page' : undefined} className={cx('rdk-mobile-link', isOn(n.href) && 'is-active')}>
          <Icon name={n.icon} size={20} /><span>{n.short}</span>
        </Link>)}
        <button type="button" aria-expanded={moreOpen} aria-controls="rdk-mobile-more-menu" onClick={() => setMoreOpen((v) => !v)} className={cx('rdk-mobile-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700', (moreOpen || mobileMore.some((n) => isOn(n.href))) && 'is-active')}>
          <Icon name="more" size={20} /><span>Lainnya</span>
        </button>
      </nav>
      {moreOpen && <>
        <button type="button" aria-label="Tutup menu" className="fixed inset-0 z-40 bg-slate-950/20 md:hidden" onClick={() => setMoreOpen(false)} />
        <nav id="rdk-mobile-more-menu" aria-label="Menu lainnya" className="rdk-mobile-more print:hidden">
          {mobileMore.map((n) => <Link key={n.href} href={n.href} onClick={() => setMoreOpen(false)} aria-current={isOn(n.href) ? 'page' : undefined} className={cx('rdk-more-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal-700', isOn(n.href) && 'is-active')}><Icon name={n.icon} size={18}/><span>{n.label}</span>{n.badge ? <span className="rdk-nav-badge">{n.badge}</span> : null}</Link>)}
        </nav>
      </>}
    </>
  );
}
