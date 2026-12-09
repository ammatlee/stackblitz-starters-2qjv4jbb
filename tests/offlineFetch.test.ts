import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearOfflineCache, makeOfflineFetch } from '../lib/offlineFetch';

/* IndexedDB tiruan di memori (cukup untuk yang dipakai offlineFetch: count/get/put/clear/openCursor).
   Dibuat sekali: modul menyimpan satu sambungan database selama hidupnya; antar tes dikosongkan lewat clearOfflineCache(). */
function makeIDB() {
  const stores = new Map<string, Map<string, unknown>>();
  type Req = { result: unknown; error: unknown; onsuccess: null | (() => void); onerror: null | (() => void) };
  const req = (fn: () => unknown): Req => {
    const r: Req = { result: undefined, error: null, onsuccess: null, onerror: null };
    setTimeout(() => {
      try {
        r.result = fn();
        r.onsuccess?.();
      } catch (e) {
        r.error = e;
        r.onerror?.();
      }
    }, 0);
    return r;
  };
  const objectStore = (name: string) => {
    const m = stores.get(name) as Map<string, unknown>;
    return {
      count: (k: string) => req(() => (m.has(k) ? 1 : 0)),
      get: (k: string) => req(() => m.get(k)),
      put: (v: unknown, k: string) => req(() => (m.set(k, v), k)),
      clear: () => req(() => (m.clear(), undefined)),
      openCursor: () => {
        const entries = Array.from(m.entries());
        let i = -1;
        const r: Req = { result: null, error: null, onsuccess: null, onerror: null };
        const step = () => {
          i += 1;
          r.result = i < entries.length ? { value: entries[i][1], delete: () => m.delete(entries[i][0]), continue: () => setTimeout(step, 0) } : null;
          r.onsuccess?.();
        };
        setTimeout(step, 0);
        return r;
      },
    };
  };
  const open = () => {
    const r = { result: { createObjectStore: (n: string) => stores.set(n, new Map()), transaction: (n: string) => ({ objectStore: () => objectStore(n) }) }, onupgradeneeded: null as null | (() => void), onsuccess: null as null | (() => void), onerror: null as null | (() => void), error: null };
    setTimeout(() => {
      if (stores.size === 0) r.onupgradeneeded?.();
      r.onsuccess?.();
    }, 0);
    return r;
  };
  return { open, stores };
}

const idb = makeIDB();
const PREFIX = 'https://abc.supabase.co/rest/v1/';
const URL1 = PREFIX + 'vessels?select=*';
const nav = { onLine: true };
const events: string[] = [];
let fetchCalls = 0;
let fetchImpl: (url: string, init?: RequestInit) => Promise<Response> = async () => new Response('[]', { status: 200 });

vi.stubGlobal('indexedDB', idb);
vi.stubGlobal('window', { dispatchEvent: (e: Event) => events.push(e.type) });
vi.stubGlobal('navigator', nav);
vi.stubGlobal('fetch', (input: unknown, init?: RequestInit) => {
  fetchCalls += 1;
  return fetchImpl(String(input), init);
});

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const saved = () => (idb.stores.get('reads')?.size ?? 0);
async function until(cond: () => boolean, label: string) {
  for (let i = 0; i < 100; i += 1) {
    if (cond()) return;
    await sleep(5);
  }
  throw new Error('menunggu terlalu lama: ' + label);
}
const jwt = (sub: string) => 'Bearer x.' + btoa(JSON.stringify({ sub })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_') + '.y';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const errOf = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as Error;
  }
  throw new Error('diharapkan galat, tetapi berhasil');
};

beforeEach(async () => {
  await clearOfflineCache();
  nav.onLine = true;
  events.length = 0;
  fetchCalls = 0;
  fetchImpl = async () => json([]);
});

describe('offlineFetch — bacaan', () => {
  it('bacaan yang berhasil disimpan; saat offline dijawab dari salinan, bertanda x-rdk-offline, dan memicu rdk-stale', async () => {
    const f = makeOfflineFetch(PREFIX);
    fetchImpl = async () => json([{ id: 1, name: 'KM A' }]);
    const live = await f(URL1, { headers: { authorization: jwt('u1') } });
    expect(live.headers.get('x-rdk-offline')).toBeNull();
    await until(() => saved() === 1, 'salinan tersimpan');

    nav.onLine = false;
    const before = fetchCalls;
    const off = await f(URL1, { headers: { authorization: jwt('u1') } });
    expect(off.headers.get('x-rdk-offline')).toBe('1');
    expect(await off.json()).toEqual([{ id: 1, name: 'KM A' }]);
    expect(fetchCalls).toBe(before); // tidak mencoba jaringan
    expect(events).toContain('rdk-stale');
  });

  it('offline dan belum pernah dimuat: pesan yang jelas, bukan galat mentah', async () => {
    nav.onLine = false;
    const e = await errOf(makeOfflineFetch(PREFIX)(URL1));
    expect(e.name).toBe('Tidak ada sinyal');
    expect(e.message).toContain('belum pernah dimuat');
  });

  it('salinan dipisah per akun: akun lain tidak bisa melihat data akun pertama saat offline', async () => {
    const f = makeOfflineFetch(PREFIX);
    fetchImpl = async () => json([{ id: 'rahasia-A' }]);
    await f(URL1, { headers: { authorization: jwt('akun-A') } });
    await until(() => saved() === 1, 'salinan akun A');

    nav.onLine = false;
    const ok = await f(URL1, { headers: { authorization: jwt('akun-A') } });
    expect(await ok.text()).toContain('rahasia-A');
    const e = await errOf(f(URL1, { headers: { authorization: jwt('akun-B') } }));
    expect(e.name).toBe('Tidak ada sinyal');
  });

  it('Range/Accept yang berbeda = salinan berbeda (halaman 1 tidak dipakai untuk halaman 2)', async () => {
    const f = makeOfflineFetch(PREFIX);
    fetchImpl = async () => json([{ page: 1 }]);
    await f(URL1, { headers: { authorization: jwt('u'), range: '0-999' } });
    await until(() => saved() === 1, 'halaman 1');
    nav.onLine = false;
    const e = await errOf(f(URL1, { headers: { authorization: jwt('u'), range: '1000-1999' } }));
    expect(e.name).toBe('Tidak ada sinyal');
  });

  it('jaringan terlalu lambat tetapi ada salinan: salinan dipakai setelah batas waktu', async () => {
    const f = makeOfflineFetch(PREFIX, { timeoutMs: 30 });
    fetchImpl = async () => json([{ v: 'lama' }]);
    await f(URL1, { headers: { authorization: jwt('u') } });
    await until(() => saved() === 1, 'salinan');

    fetchImpl = () => new Promise((res) => setTimeout(() => res(json([{ v: 'baru' }])), 300));
    const r = await f(URL1, { headers: { authorization: jwt('u') } });
    expect(r.headers.get('x-rdk-offline')).toBe('1');
    expect(await r.text()).toContain('lama');
    await sleep(350); // biarkan permintaan lambat selesai supaya tidak mengganggu tes berikutnya
  });

  it('jaringan gagal tersambung tetapi ada salinan: salinan dipakai', async () => {
    const f = makeOfflineFetch(PREFIX);
    fetchImpl = async () => json([{ v: 'tersimpan' }]);
    await f(URL1, { headers: { authorization: jwt('u') } });
    await until(() => saved() === 1, 'salinan');

    fetchImpl = async () => {
      throw new TypeError('Failed to fetch');
    };
    const r = await f(URL1, { headers: { authorization: jwt('u') } });
    expect(r.headers.get('x-rdk-offline')).toBe('1');
    expect(await r.text()).toContain('tersimpan');
  });

  it('jaringan gagal dan tidak ada salinan: pesan "periksa sinyal"', async () => {
    fetchImpl = async () => {
      throw new TypeError('Failed to fetch');
    };
    const e = await errOf(makeOfflineFetch(PREFIX)(URL1));
    expect(e.name).toBe('Tidak ada sinyal');
    expect(e.message).toContain('Periksa sinyal');
  });

  it('jawaban galat server (500) tidak disimpan dan tetap diteruskan apa adanya', async () => {
    fetchImpl = async () => json({ message: 'boom' }, 500);
    const r = await makeOfflineFetch(PREFIX)(URL1, { headers: { authorization: jwt('u') } });
    expect(r.status).toBe(500);
    await sleep(40);
    expect(saved()).toBe(0);
  });
});

describe('offlineFetch — menyimpan perubahan dan alamat lain', () => {
  it('menyimpan perubahan (POST) tidak diantrekan dan tidak disalin: gagal jaringan = pesan jelas', async () => {
    fetchImpl = async () => {
      throw new TypeError('Failed to fetch');
    };
    const e = await errOf(makeOfflineFetch(PREFIX)(PREFIX + 'vessels', { method: 'POST', body: '{}' }));
    expect(e.name).toBe('Tidak ada sinyal');
    expect(e.message).toContain('belum tersimpan');
  });

  it('POST yang berhasil diteruskan apa adanya dan tidak menyimpan salinan', async () => {
    fetchImpl = async () => json({ ok: true }, 201);
    const r = await makeOfflineFetch(PREFIX)(PREFIX + 'vessels', { method: 'POST', body: '{}' });
    expect(r.status).toBe(201);
    await sleep(40);
    expect(saved()).toBe(0);
  });

  it('login/file (alamat di luar /rest/v1/) tidak disentuh sama sekali', async () => {
    fetchImpl = async () => json({ token: 'x' });
    const r = await makeOfflineFetch(PREFIX)('https://abc.supabase.co/auth/v1/token?grant_type=password', { method: 'POST' });
    expect((await r.json()).token).toBe('x');
    await sleep(40);
    expect(saved()).toBe(0);
    nav.onLine = false;
    fetchImpl = async () => json({ token: 'y' });
    const r2 = await makeOfflineFetch(PREFIX)('https://abc.supabase.co/storage/v1/object/x.pdf');
    expect(r2.headers.get('x-rdk-offline')).toBeNull(); // tidak pernah dijawab dari salinan
  });

  it('keluar akun: clearOfflineCache mengosongkan semua salinan (aman di HP bersama)', async () => {
    fetchImpl = async () => json([{ id: 1 }]);
    await makeOfflineFetch(PREFIX)(URL1, { headers: { authorization: jwt('u') } });
    await until(() => saved() === 1, 'salinan');
    await clearOfflineCache();
    expect(saved()).toBe(0);
    nav.onLine = false;
    const e = await errOf(makeOfflineFetch(PREFIX)(URL1, { headers: { authorization: jwt('u') } }));
    expect(e.name).toBe('Tidak ada sinyal');
  });
});
