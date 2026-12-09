/**
 * Pengirim email lewat SMTP (mis. Gmail) tanpa paket tambahan: hanya modul bawaan Node.
 * Dipakai oleh scripts/send-reminders.ts; TIDAK dipakai oleh aplikasi web.
 * Gmail: host smtp.gmail.com, port 465 (TLS langsung), kata sandi = App Password (bukan kata sandi Gmail biasa).
 */
import tls from 'node:tls';
import { randomBytes } from 'node:crypto';

export type SmtpConfig = {
  host: string;
  port: number;
  user: string;
  /** App Password; spasi di dalamnya diabaikan. */
  pass: string;
  /** Hanya untuk tes dengan server palsu: lewati pemeriksaan sertifikat. */
  insecure?: boolean;
};
export type MailInput = { from: string; to: string; subject: string; text: string; html: string };

const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64');
const wrap = (s: string) => (s.match(/.{1,76}/g) ?? ['']).join('\r\n');
/** Header berisi non-ASCII (mis. "—") dikodekan sesuai RFC 2047. */
const encHeader = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
/** Cegah penyisipan baris header baru lewat nilai yang mengandung CR/LF. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();
const addrOf = (s: string) => (s.match(/<([^<>]+)>/)?.[1] ?? s).trim();

/** Menyusun pesan MIME: teks + HTML, isi dikodekan base64 (aman untuk baris panjang, titik di awal baris, dan non-ASCII). */
export function buildMime(m: MailInput, now = new Date(), boundary = 'rdk_' + randomBytes(12).toString('hex')): string {
  const from = oneLine(m.from);
  const domain = addrOf(from).split('@')[1] || 'localhost';
  const fromHeader = from.includes('<') ? `${encHeader(from.slice(0, from.indexOf('<')).trim())} ${from.slice(from.indexOf('<'))}`.trim() : from;
  return [
    `From: ${fromHeader}`,
    `To: ${oneLine(m.to)}`,
    `Subject: ${encHeader(oneLine(m.subject))}`,
    `Date: ${now.toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${randomBytes(12).toString('hex')}@${domain}>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(b64(m.text)),
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap(b64(m.html)),
    `--${boundary}--`,
    '',
  ].join('\r\n');
}

/** Mengirim satu email. Melempar Error bila server menolak; kata sandi tidak pernah ikut di pesan galat. */
export function sendSmtp(cfg: SmtpConfig, m: MailInput, timeoutMs = 20000): Promise<void> {
  return new Promise((resolve, reject) => {
    const sock = tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host, rejectUnauthorized: !cfg.insecure });
    let buf = '';
    let waiter: ((r: { code: number; text: string }) => void) | null = null;
    const queue: { code: number; text: string }[] = [];
    let finished = false;
    const done = (err?: Error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      sock.destroy();
      if (err) reject(err);
      else resolve();
    };
    const timer = setTimeout(() => done(new Error('SMTP: waktu habis')), timeoutMs);

    const push = (r: { code: number; text: string }) => {
      if (waiter) {
        const w = waiter;
        waiter = null;
        w(r);
      } else queue.push(r);
    };
    sock.setEncoding('utf8');
    sock.on('data', (d: string) => {
      buf += d;
      let i: number;
      let acc = '';
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        acc += (acc ? '\n' : '') + line.slice(4);
        if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) {
          push({ code: Number(line.slice(0, 3)), text: acc });
          acc = '';
        }
      }
    });
    sock.on('error', (e) => done(new Error('SMTP: ' + e.message)));
    sock.on('close', () => done(new Error('SMTP: koneksi ditutup')));

    const next = () => new Promise<{ code: number; text: string }>((res) => (queue.length ? res(queue.shift()!) : (waiter = res)));
    const expect = async (ok: number[], what: string) => {
      const r = await next();
      if (!ok.includes(r.code)) throw new Error(`SMTP ${what}: ${r.code} ${r.text.slice(0, 160)}`);
    };
    const cmd = async (line: string, ok: number[], what: string) => {
      sock.write(line + '\r\n');
      await expect(ok, what);
    };

    (async () => {
      await expect([220], 'salam');
      await cmd('EHLO rdk-reminders', [250], 'EHLO');
      await cmd('AUTH PLAIN ' + b64(`\0${cfg.user}\0${cfg.pass.replace(/\s+/g, '')}`), [235], 'login (periksa App Password)');
      await cmd(`MAIL FROM:<${cfg.user}>`, [250], 'MAIL FROM');
      await cmd(`RCPT TO:<${addrOf(m.to)}>`, [250, 251], 'RCPT TO');
      await cmd('DATA', [354], 'DATA');
      sock.write(buildMime(m).replace(/^\./gm, '..') + '\r\n.\r\n');
      await expect([250], 'kirim pesan');
      sock.write('QUIT\r\n');
      done();
    })().catch((e) => done(e instanceof Error ? e : new Error(String(e))));
  });
}
