import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import EntryHero from '../components/bulletin/EntryHero';
import RelatedEntries from '../components/bulletin/RelatedEntries';
import ShareBar from '../components/bulletin/ShareBar';
import Body from '../components/bulletin/BodyText';
import type { Entry } from '../components/bulletin/shared';

const noop = () => {};
const entry = (o: Partial<Entry> = {}): Entry => ({
  id: 'e1',
  owner: 'u1',
  title: 'Capping Limits',
  kind: 'materi',
  category: 'Docking',
  tags: [],
  body: 'isi',
  summary: null,
  cover_url: null,
  attachments: null,
  visibility: 'public',
  remind_on: null,
  pinned: false,
  status: 'approved',
  review_note: null,
  created_at: '2026-11-12T00:00:00Z',
  updated_at: '2026-11-12T00:00:00Z',
  ...o,
});

describe('EntryHero', () => {
  it('dengan sampul: gambar penuh, judul, dan keterangan tampil', () => {
    const html = renderToStaticMarkup(<EntryHero cover="https://x/c.jpg" badges={<span>Materi</span>} title="Judul A" meta="6 menit baca" />);
    expect(html).toContain('src="https://x/c.jpg"');
    expect(html).toContain('Judul A');
    expect(html).toContain('6 menit baca');
    expect(html).toContain('<h1');
  });
  it('tanpa sampul: latar gradasi, tanpa tag gambar', () => {
    const html = renderToStaticMarkup(<EntryHero cover={null} badges={null} title="Judul B" />);
    expect(html).not.toContain('<img');
    expect(html).toContain('from-teal-700');
  });
  it('tanpa keterangan tidak menulis paragraf kosong', () => {
    expect(renderToStaticMarkup(<EntryHero cover={null} badges={null} title="J" />)).not.toContain('<p');
  });
});

describe('RelatedEntries', () => {
  it('kosong: tidak menampilkan apa-apa', () => {
    expect(renderToStaticMarkup(<RelatedEntries items={[]} onOpen={noop} />)).toBe('');
  });
  it('menampilkan judul tiap entri dan jenisnya', () => {
    const html = renderToStaticMarkup(<RelatedEntries items={[entry({ id: 'a', title: 'Satu' }), entry({ id: 'b', title: 'Dua', kind: 'catatan', cover_url: 'https://x/d.jpg' })]} onOpen={noop} />);
    expect(html).toContain('Entri terkait');
    expect(html).toContain('Satu');
    expect(html).toContain('Dua');
    expect(html).toContain('Materi');
    expect(html).toContain('src="https://x/d.jpg"');
  });
});

describe('ShareBar (render di server)', () => {
  it('Salin tautan dan WhatsApp selalu ada; menu bagikan bawaan baru muncul di browser yang mendukung', () => {
    const html = renderToStaticMarkup(<ShareBar id="abc" title="Judul & Isi" onCopy={noop} />);
    expect(html).toContain('aria-label="Salin tautan"');
    expect(html).toContain('aria-label="Kirim lewat WhatsApp"');
    expect(html).toContain('https://wa.me/?text=');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html.match(/<svg/g)?.length).toBe(2); // hanya ikon: tautan dan WhatsApp
    expect(html).not.toContain('Bagikan lewat aplikasi lain');
  });
});

describe('Body (teks lama) tetap dirender seperti sebelum dipecah', () => {
  it('judul, poin, dan teks tebal', () => {
    const html = renderToStaticMarkup(<Body text={'# Judul\n- satu\n- dua\n\nIni **penting**'} />);
    expect(html).toContain('<h3');
    expect(html).toContain('<li');
    expect(html).toContain('<b>penting</b>');
  });
  it('tabel dari baris | a | b |', () => {
    expect(renderToStaticMarkup(<Body text={'| A | B |\n| 1 | 2 |'} />)).toContain('<table');
  });
});
