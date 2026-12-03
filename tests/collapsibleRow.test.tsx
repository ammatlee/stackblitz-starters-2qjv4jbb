import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CollapseButton, CompactRow, StatusDot, useRowCollapse } from '../components/newbuilding/CollapsibleRow';
import NbTabs, { NB_TABS } from '../components/newbuilding/NbTabs';
import { NB_VIEWS } from '../lib/newbuildingRoute';

const noop = () => {};

/** Pembungkus kecil untuk melihat keadaan awal useRowCollapse. */
function Probe({ eligible }: { eligible: boolean }) {
  const col = useRowCollapse(eligible);
  return <p>{`compact=${col.compact} canCollapse=${col.canCollapse}`}</p>;
}

describe('useRowCollapse (keadaan awal)', () => {
  it('baris yang boleh diringkas mulai dalam bentuk ringkas, tanpa tombol Ringkas', () => {
    expect(renderToStaticMarkup(<Probe eligible />)).toContain('compact=true canCollapse=false');
  });
  it('baris yang tidak boleh diringkas tetap penuh dan tanpa tombol Ringkas', () => {
    expect(renderToStaticMarkup(<Probe eligible={false} />)).toContain('compact=false canCollapse=false');
  });
});

describe('CompactRow', () => {
  const html = renderToStaticMarkup(<CompactRow onOpen={noop} lead={<StatusDot na={false} />} label="Fit up lambung" right="02/12/2026 · catatan" />);
  it('menampilkan label, keterangan, dan penanda selesai', () => {
    expect(html).toContain('Fit up lambung');
    expect(html).toContain('02/12/2026 · catatan');
    expect(html).toContain('✓');
  });
  it('bisa diketuk untuk membuka dan melaporkan keadaan tertutup', () => {
    expect(html).toContain('aria-expanded="false"');
  });
  it('N/A tampil dicoret dan memakai penanda –', () => {
    const na = renderToStaticMarkup(<CompactRow na onOpen={noop} lead={<StatusDot na />} label="Anchor test" right="N/A" />);
    expect(na).toContain('line-through');
    expect(na).toContain('–');
    expect(na).not.toContain('✓');
  });
});

describe('CollapseButton', () => {
  it('berlabel Ringkas dan melaporkan keadaan terbuka', () => {
    const html = renderToStaticMarkup(<CollapseButton onClick={noop} />);
    expect(html).toContain('▲ Ringkas');
    expect(html).toContain('aria-expanded="true"');
  });
  it('tidak ikut tercetak', () => {
    expect(renderToStaticMarkup(<CollapseButton onClick={noop} />)).toContain('print:hidden');
  });
});

describe('NbTabs', () => {
  it('memuat satu tab untuk setiap layar proyek', () => {
    expect(NB_TABS.map((t) => t.view).sort()).toEqual([...NB_VIEWS].sort());
  });
  it('menandai tab yang sedang dibuka', () => {
    const html = renderToStaticMarkup(<NbTabs current="tank" onGo={noop} />);
    expect(html.split('aria-current="page"').length - 1).toBe(1);
    expect(html).toMatch(/aria-current="page"[^>]*>Uji tangki</);
  });
  it('menampilkan semua nama tab', () => {
    const html = renderToStaticMarkup(<NbTabs current="stage" onGo={noop} />);
    for (const t of NB_TABS) expect(html).toContain(t.label);
  });
});
