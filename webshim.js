// B Music on the iPhone (web app): what the Windows app does for the page, done in the browser.
// Library -> IndexedDB on the phone; Deezer -> JSONP (it has no CORS); other public APIs -> fetch;
// radio / free songs -> one <audio> player (+ the lock-screen controls); YouTube keeps its official player.
'use strict';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full */ } },
};

// ---- the library: IndexedDB (localStorage is too small for thousands of songs) -------------------------------
const bmDb = (() => {
  let db = null;
  const open = () => db || (db = new Promise((res, rej) => { const r = indexedDB.open('bmusic', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction('kv', mode), s = t.objectStore('kv'), q = fn(s); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { get: (k) => tx('readonly', (s) => s.get(k)), set: (k, v) => tx('readwrite', (s) => s.put(v, k)) };
})();

// ---- Deezer answers only JSONP to a browser ----------------------------------------------------------------
let jsonpN = 0;
function jsonp(url) {
  return new Promise((res, rej) => {
    const cb = `__bmj${++jsonpN}`, s = document.createElement('script');
    const done = () => { delete window[cb]; s.remove(); };
    const tm = setTimeout(() => { done(); rej(new Error('Deezer antwortet nicht')); }, 12000);
    window[cb] = (d) => { clearTimeout(tm); done(); res(d); };
    s.onerror = () => { clearTimeout(tm); done(); rej(new Error('offline')); };
    s.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${cb}`;
    document.head.append(s);
  });
}

// ---- the player for everything that is not YouTube (radio, Internet Archive, previews) ---------------------
const bmAudio = (() => {
  const a = new Audio();
  a.preload = 'auto';
  let q = [], i = -1, repeat = 'off', shuffle = false;
  const cur = () => q[i];
  const meta = () => {
    const x = cur();
    if (!x || !('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: x.title || '', artist: x.artist || '', artwork: x.art ? [{ src: x.art, sizes: '512x512' }] : [] });
  };
  let blob = '';
  const start = async () => {
    const x = cur(); if (!x) return;
    let src = x.url;
    try { const r = await (await caches.open('bm-offline')).match(x.url); if (r) { if (blob) URL.revokeObjectURL(blob); blob = src = URL.createObjectURL(await r.blob()); } } catch { /* no offline copy */ }
    if (cur() !== x) return;
    a.src = src; a.play().catch(() => {}); meta();
  };
  const step = (d) => {
    if (!q.length) return false;
    let n = shuffle && q.length > 1 ? Math.floor(Math.random() * q.length) : i + d;
    if (n >= q.length) { if (repeat === 'context') n = 0; else return false; }
    i = Math.max(0, n); start(); return true;
  };
  a.addEventListener('ended', () => { if (repeat === 'track') start(); else step(1); });
  if ('mediaSession' in navigator) {
    const ms = navigator.mediaSession;
    ms.setActionHandler('play', () => a.play());
    ms.setActionHandler('pause', () => a.pause());
    ms.setActionHandler('nexttrack', () => step(1));
    ms.setActionHandler('previoustrack', () => step(-1));
  }
  return {
    play(list, idx) { q = list; i = Math.max(0, Math.min(idx, q.length - 1)); start(); },
    cmd(o) {
      const k = o.action;
      if (k === 'toggle') { if (a.paused) a.play().catch(() => {}); else a.pause(); }
      else if (k === 'play') a.play().catch(() => {});
      else if (k === 'pause' || k === 'stop') a.pause();
      else if (k === 'next') step(1);
      else if (k === 'prev') { if (a.currentTime > 3) a.currentTime = 0; else step(-1); }
      else if (k === 'seek') a.currentTime = (o.pos || 0) / 1000;
      else if (k === 'skip') a.currentTime = Math.max(0, a.currentTime + (o.s || 0));
      else if (k === 'volume') a.volume = Math.max(0, Math.min(1, o.v));
      else if (k === 'rate') a.playbackRate = o.r || 1;
      else if (k === 'repeat') repeat = o.mode || 'off';
      else if (k === 'shuffle') shuffle = !!o.on;
      else if (k === 'index') { i = o.i; start(); }
    },
    state() {
      const x = cur();
      if (!x || !a.src) return { has: false, playing: false };
      return { has: true, playing: !a.paused, url: x.url, title: x.title, artist: x.artist || '', art: x.art || '', pos: a.currentTime || 0, dur: isFinite(a.duration) ? a.duration : 0,
        live: !!x.live || !isFinite(a.duration), volume: a.volume, rate: a.playbackRate, shuffle, repeat };
    },
    upnext() { return q.slice(i + 1, i + 30); },
  };
})();

// ---- host(): the page's single door to "the app" -------------------------------------------------------------
const WEB_KEYS = window.BM_WEB_KEYS || {};
async function host(cmd, data = {}) {
  if (cmd === 'fetch') {
    const u = data.url || '';
    if (/^https:\/\/api\.deezer\.com\//.test(u)) return { status: 200, text: JSON.stringify(await jsonp(u)) };
    const r = await fetch(u);
    return { status: r.status, text: await r.text() };
  }
  if (cmd === 'openExternal') { window.open(data.url, '_blank', 'noopener'); return { ok: true }; }
  if (cmd === 'lang') return { lang: (navigator.language || 'de').slice(0, 2) };
  if (cmd === 'setLang') { store.set('bm.lang', data.name); return { ok: true }; }
  if (cmd !== 'music') return { ok: true };
  const a = data.args;
  switch (a) {
    case 'appInfo': return { standalone: false, web: true, port: 0, keys: WEB_KEYS };
    case 'loadLib': { const l = await bmDb.get('lib'); return { lib: l || '' }; }
    case 'saveLib': await bmDb.set('lib', data.lib); return { ok: true };
    case 'library': return { items: [], folders: [] };
    case 'defaultDir': return { path: '' };
    case 'play': bmAudio.play(JSON.parse(data.list || '[]'), +data.index || 0); return { ok: true };
    case 'cmd': bmAudio.cmd(JSON.parse(data.json || '{}')); return { ok: true };
    case 'state': return bmAudio.state();
    case 'upnext': return { items: bmAudio.upnext() };
    case 'imgdata': return { src: data.url };
    case 'bands': return { b: new Array(24).fill(0) };
    case 'ytplayable': return { ok: true, status: 200 };
    case 'offlineList': try { return { urls: (await (await caches.open('bm-offline')).keys()).map((r) => r.url) }; } catch { return { urls: [] }; }
    case 'offline': {  // keeps a plain sound file (Internet Archive, free music) on the phone
      const c = await caches.open('bm-offline');
      if (!data.on) { await c.delete(data.url); return { ok: true }; }
      const r = await fetch(data.url, { mode: 'cors' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      await c.put(data.url, r);
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* fine */ }
      return { ok: true };
    }
    case 'ytsearch': case 'recognize': case 'spAuth': throw new Error('web');  // the page uses its web way for these
    default: return { ok: true };
  }
}
