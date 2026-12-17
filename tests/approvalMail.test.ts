import { describe, expect, it } from 'vitest';
import { buildApprovalMail, DEFAULT_APP_URL, loginUrl } from '../supabase/functions/_shared/approvalMail';

describe('loginUrl', () => {
  it('menambah /login dan membuang garis miring di ujung', () => {
    expect(loginUrl('https://rdk-class.pages.dev')).toBe('https://rdk-class.pages.dev/login');
    expect(loginUrl('https://rdk-class.pages.dev///')).toBe('https://rdk-class.pages.dev/login');
    expect(loginUrl('  https://contoh.id/app/  ')).toBe('https://contoh.id/app/login');
  });
  it('kosong atau bukan http(s): memakai alamat bawaan', () => {
    for (const v of [undefined, null, '', '   ', 'javascript:alert(1)', 'rdk-class.pages.dev', 'ftp://x.id']) expect(loginUrl(v)).toBe(DEFAULT_APP_URL + '/login');
  });
});

describe('buildApprovalMail', () => {
  const m = buildApprovalMail('budi@contoh.id', 'https://rdk-class.pages.dev');

  it('judul tetap dan isi menyebut akun serta tautan masuk', () => {
    expect(m.subject).toBe('Akun RDK Anda sudah disetujui');
    expect(m.text).toContain('budi@contoh.id');
    expect(m.text).toContain('https://rdk-class.pages.dev/login');
    expect(m.html).toContain('href="https://rdk-class.pages.dev/login"');
    expect(m.html).toContain('Masuk ke RDK');
  });

  it('tanpa kata sandi atau tautan masuk otomatis', () => {
    expect(m.text.toLowerCase()).not.toContain('password');
    expect(m.html.toLowerCase()).not.toContain('token');
  });

  it('email dan alamat di-escape di HTML', () => {
    const x = buildApprovalMail('a"<b>@x.id', 'https://contoh.id/?a=1&b="2"');
    expect(x.html).not.toContain('<b>@x.id');
    expect(x.html).toContain('a&quot;&lt;b&gt;@x.id');
    expect(x.html).toContain('&amp;');
    expect(x.html).not.toContain('b="2"');
  });
});
