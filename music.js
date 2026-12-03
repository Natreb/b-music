// B Music – the music app (BertoWallpaper.exe --music). The app (C++, music.cpp) plays his own songs with one
// central player that lives on while this page changes views; YouTube songs play in YouTube's own embedded
// player (allowed by YouTube – nothing is ripped). This page shows, steers and keeps his library: imported songs
// (any format, also dropped onto the window), playlists, liked songs, synced lyrics (LRCLIB + fallback), real
// covers and song infos (iTunes), artist pages (Deezer + Wikipedia), a weekly "music taste" home with mixes,
// radio, free music, themes, its own title bar and the look panel.
// Uses app.js's globals: host, t, el, LANG, I18N.
'use strict';

const BertoMusic = (() => {
  const mu = (args, data = {}) => host('music', { args, ...data });
  let SRV = 'http://127.0.0.1:47852';  // B Music's own app uses its own port (appInfo)
  let APP = { standalone: false, keys: {} };
  const ytKey = () => lib.settings.ytKey || APP.keys.ytKey || '';  // his field first, else the key that came with the app
  const acKey = () => (lib.settings.acoustidKey || APP.keys.acoustidKey || '').trim();
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const T = (s, v) => t(s, v);
  const fmt = (s) => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  const hrs = (s) => (s >= 3600 ? `${(s / 3600).toFixed(1).replace('.', ',')} h` : `${Math.round(s / 60)} min`);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const today = () => new Date().toISOString().slice(0, 10);
  const hue = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const weekKey = (d = new Date()) => {  // ISO week "2026-W48": the taste and the mixes change every Monday
    const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = x.getUTCDay() || 7;
    x.setUTCDate(x.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
    return `${x.getUTCFullYear()}-W${String(Math.ceil(((x - y0) / 864e5 + 1) / 7)).padStart(2, '0')}`;
  };
  const rng = (seed) => { let a = typeof seed === 'number' ? seed : hue(seed) * 7919 + seed.length; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
  const isFile = (u) => /^[a-z]:\\/i.test(u || '');
  const isYT = (u) => /^(youtube|ytq):/.test(u || '');
  const isWeb = (u) => /^(https?|audius|deezer|archive|youtube|ytq):/.test(u || '');
  const kindOf = (u) => (isFile(u) ? 'Datei' : isYT(u) ? 'YouTube' : /^https?:/.test(u || '') ? 'Web / Radio' : 'Web');
  const num = (n) => new Intl.NumberFormat(typeof LANG === 'string' ? LANG : 'de').format(n || 0);

  // ---- icons: crisp SVG on a 24-grid, centred (fonts and emoji looked blurry and off-centre) ----------
  const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
  const st = (d) => sv(d, 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"');
  const IC = {
    play: sv('<path d="M6.9 5.6v12.8c0 .9 1 1.4 1.7.9l10.1-6.4c.7-.4.7-1.4 0-1.8L8.6 4.7c-.7-.5-1.7 0-1.7.9z" fill="currentColor"/>'),
    pause: sv('<rect x="6.5" y="5" width="4" height="14" rx="1.4" fill="currentColor"/><rect x="13.5" y="5" width="4" height="14" rx="1.4" fill="currentColor"/>'),
    next: sv('<path d="M5.5 6.2v11.6c0 .8.9 1.2 1.5.8l8.3-5.8c.5-.4.5-1.2 0-1.6L7 5.4c-.6-.4-1.5 0-1.5.8z" fill="currentColor"/><rect x="16.4" y="5.5" width="2.6" height="13" rx="1.3" fill="currentColor"/>'),
    prev: sv('<path d="M18.5 6.2v11.6c0 .8-.9 1.2-1.5.8l-8.3-5.8c-.5-.4-.5-1.2 0-1.6L17 5.4c.6-.4 1.5 0 1.5.8z" fill="currentColor"/><rect x="5" y="5.5" width="2.6" height="13" rx="1.3" fill="currentColor"/>'),
    shuffle: st('<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
    repeat: st('<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>'),
    repeat1: st('<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10.2l1.4-.9v5.4" stroke-width="1.8"/>'),
    heart: sv('<path d="M12 20.3s-7.6-4.6-9.2-9.4C1.6 7.4 3.8 4 7.2 4c2 0 3.6 1.1 4.8 2.7C13.2 5.1 14.8 4 16.8 4c3.4 0 5.6 3.4 4.4 6.9-1.6 4.8-9.2 9.4-9.2 9.4z" fill="var(--hf, none)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    vol: sv('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path d="M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18 6.3a8 8 0 0 1 0 11.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
    mute: sv('<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
    lyrics: sv('<path d="M4.5 6.5h12M4.5 11h9M4.5 15.5h6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="16.5" cy="17" r="2.6" fill="currentColor"/><path d="M19.1 17V9.6l1.8.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'),
    big: st('<path d="M14.5 4.5h5v5M9.5 19.5h-5v-5M19.5 4.5l-6 6M4.5 19.5l6-6"/>'),
    small: st('<path d="M13.5 10.5h5M13.5 10.5v-5M10.5 13.5h-5M10.5 13.5v5M13.5 10.5l6-6M10.5 13.5l-6 6"/>'),
    queue: sv('<path d="M4 6.5h11M4 11h11M4 15.5h7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M15 14.5v5l4.2-2.5z" fill="currentColor"/>'),
    home: sv('<path d="M4 10.8 12 4.5l8 6.3V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" fill="currentColor"/>'),
    search: st('<circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 4.8 4.8"/>'),
    library: st('<path d="M5 4v16M9.5 4v16"/><path d="M14 4.6l4.6 15"/>'),
    note: sv('<path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="6.8" cy="17.5" r="2.4" fill="currentColor"/><circle cx="16.8" cy="15.5" r="2.4" fill="currentColor"/>'),
    clock: st('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'),
    spark: sv('<path d="M12 3.5l2.1 5.4 5.4 2.1-5.4 2.1L12 18.5l-2.1-5.4L4.5 11l5.4-2.1z" fill="currentColor"/>'),
    fire: sv('<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.4 2.6-5.3 3.6-8.4.4 1.9 1.6 3 2.6 3.4C11.9 6.5 13.5 4.2 15.6 3c-.4 2.9.9 4.7 2 6.3 1 1.4 1.9 3 1.9 5.6 0 3.5-2.6 6.1-7.5 6.1z" fill="currentColor"/>'),
    radio: sv('<circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
    free: st('<path d="M12 3.5 14.6 9l6 .7-4.4 4.1 1.2 5.9L12 16.8l-5.4 2.9 1.2-5.9-4.4-4.1 6-.7z"/>'),
    stats: sv('<rect x="4" y="12" width="3.6" height="8" rx="1.2" fill="currentColor"/><rect x="10.2" y="7" width="3.6" height="13" rx="1.2" fill="currentColor"/><rect x="16.4" y="3.5" width="3.6" height="16.5" rx="1.2" fill="currentColor"/>'),
    people: sv('<circle cx="9" cy="8.5" r="3.5" fill="currentColor"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5z" fill="currentColor"/><circle cx="17" cy="9.5" r="2.6" fill="currentColor" opacity=".6"/>'),
    gear: sv('<path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm8.2 4.7-1.9.4a6.9 6.9 0 0 1-.7 1.7l1.1 1.6-1.7 1.7-1.6-1.1a6.9 6.9 0 0 1-1.7.7l-.4 1.9h-2.4l-.4-1.9a6.9 6.9 0 0 1-1.7-.7l-1.6 1.1-1.7-1.7 1.1-1.6a6.9 6.9 0 0 1-.7-1.7l-1.9-.4v-2.4l1.9-.4a6.9 6.9 0 0 1 .7-1.7L5.2 7.2l1.7-1.7 1.6 1.1a6.9 6.9 0 0 1 1.7-.7l.4-1.9h2.4l.4 1.9a6.9 6.9 0 0 1 1.7.7l1.6-1.1 1.7 1.7-1.1 1.6a6.9 6.9 0 0 1 .7 1.7l1.9.4z" fill="currentColor"/>'),
    plus: st('<path d="M12 5v14M5 12h14"/>'),
    down: st('<path d="M12 4.5v11M7 11l5 5 5-5M5 19.5h14"/>'),
    undo: st('<path d="M9 7 4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12"/>'),
    redo: st('<path d="M15 7l4.5 4.5L15 16M19 11.5H9.5a5 5 0 0 0 0 10H12"/>'),
    x: st('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
    trash: st('<path d="M5 7h14M10 7V5h4v2M7 7l.8 12.2c.1.9.8 1.6 1.7 1.6h5c.9 0 1.6-.7 1.7-1.6L17 7"/>'),
    folder: sv('<path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4.2l1.8 2H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z" fill="currentColor"/>'),
    look: st('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    minus: st('<path d="M5.5 12h13"/>'),
    hide: st('<rect x="3" y="3" width="12.5" height="12.5" rx="2.8"/><path d="M10 10l6.2 6.2M16.6 12.2v4.4h-4.4"/><circle cx="19.2" cy="19.2" r="1.6" fill="currentColor" stroke="none"/>'),
    speed: st('<path d="M3.6 17.5a9 9 0 1 1 16.8 0"/><path d="M12 13.5l4.2-4.6"/><circle cx="12" cy="13.5" r="1.3" fill="currentColor" stroke="none"/>'),
    moon: sv('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor"/>'),
    yt: sv('<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="#ff0033"/><path d="M10.2 9.2v5.6l4.8-2.8z" fill="#fff"/>'),
    disc: st('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/>'),
    edit: st('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    info: st('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>'),
    check: st('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    chev: st('<path d="M7 10l5 5 5-5"/>'),
    drop: st('<path d="M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5"/><path d="M4 15.5V19a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-3.5"/>'),
    playnext: sv('<path d="M4 6.5h9M4 11h9M4 15.5h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M14.5 13v7l5.5-3.5z" fill="currentColor"/>'),
    user: sv('<circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4 20.5c.8-4 4-6.2 8-6.2s7.2 2.2 8 6.2z" fill="currentColor"/>'),
  };
  const LOGO = `<img class="bm-logoimg" src="bmusic-logo.svg" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'bm-logofb',innerHTML:'${IC.note.replace(/'/g, '&#39;').replace(/"/g, '&quot;')}'}))">`;

  // ---- his library (data\music_lib.json via the app) -----------------------------------------------------
  const THEMES = {
    wall: { name: 'B Live Wallpaper', bg: '#100d1e', acc: '#8b5cf6', text: '#ffffff', glass: 46, wall: true },
    dark: { name: 'Dark', bg: '#1c1c26', acc: '#8b5cf6', text: '#ffffff', glass: 85 },
    light: { name: 'Light', bg: '#eef0f6', acc: '#6d28d9', text: '#17151f', glass: 82, light: true },
    amoled: { name: 'AMOLED Black', bg: '#000000', acc: '#a78bfa', text: '#ffffff', glass: 92 },
    glass: { name: 'Transparent Glass', bg: '#0b0b14', acc: '#38bdf8', text: '#ffffff', glass: 10, wall: true },
    spotify: { name: 'Grün', bg: '#121212', acc: '#1ed760', text: '#ffffff', glass: 92 },
    apple: { name: 'Rot', bg: '#1e0e13', acc: '#fa2d48', text: '#ffffff', glass: 82 },
    satanic: { name: 'Satanic', bg: '#0a0000', acc: '#e01010', text: '#f3e3e3', glass: 70, art: 'satanic' },
    cyberpunk: { name: 'Cyberpunk', bg: '#0b0221', acc: '#ff2a6d', text: '#e8f9ff', glass: 62, art: 'cyber' },
    vaporwave: { name: 'Vaporwave', bg: '#1a0b2e', acc: '#ff71ce', text: '#fdf3ff', glass: 58, art: 'vapor' },
    ocean: { name: 'Ocean', bg: '#031a2b', acc: '#22d3ee', text: '#eafcff', glass: 60, art: 'ocean' },
    sakura: { name: 'Sakura', bg: '#1d0f1a', acc: '#ff8fb8', text: '#fff2f7', glass: 60, art: 'sakura' },
    gold: { name: 'Gold', bg: '#0c0a06', acc: '#e7b84a', text: '#fbf3df', glass: 72, art: 'gold' },
    matrix: { name: 'Matrix', bg: '#010b04', acc: '#22e36a', text: '#d9ffe6', glass: 66, art: 'matrix' },
    custom: { name: 'Eigenes Theme' },
  };
  const FONTS = ['Segoe UI', 'Bahnschrift', 'Segoe UI Variable Display', 'Trebuchet MS', 'Georgia', 'Consolas', 'Impact', 'Comic Sans MS'];
  const DEF = { v: 3, names: {}, artists: {}, playlists: [], likes: [], recent: [], hidden: [], deleted: [], added: {}, covers: {},
    saved: {}, stations: [], searches: [], navOrder: null, follow: [], lastPlayed: {}, ytmap: {}, ytbad: {}, ytalt: {}, ytcache: {}, ytuse: { day: '', units: 0 }, ev: [], rechist: {}, profile: null, songEq: {},
    meta: { artists: {}, songs: {}, recs: null },
    stats: { plays: {}, secs: {}, days: {}, wk: {} },
    settings: { theme: 'wall', wall: true, dim: 45, blur: 0, rate: 1, skip: 10, accent: '#8b5cf6', accentSet: false, motion: true, sort: 'az', sortDir: 1, compact: false,
      cBg: '#101018', cText: '#ffffff', cAcc: '#8b5cf6', glass: 46, uiBlur: 22, glow: 60, radius: 16, volume: 0.9, repeat: 'off', shuffle: false,
      barAlways: false, bgFx: 'off', bgFxSpeed: 100, bgFxAmount: 100, bgFxSize: 100, bgFxAlpha: 85, bgFxBeat: true, bgFxAcc: false, coverTheme: true, fxFly: true, fxTilt: true, fxPulse: true, fxEdge: false, bigFog: true, soundMode: 'normal', norm: true, sbSkip: true, altSources: true, smartShuffle: true, djVoice: false, smtc: true, lyrOverlay: false, tbLook: true, tbMin: true, tbBtnOff: true, ytFree: true, viz: true, vizStyle: 'bars', vizAmt: 100, vizGrad: true, autoCovers: true, autoInfo: true, autoLyrics: true, bgLyrics: true, lyricSize: 26, importDir: '', ytKey: '', userName: '', autoHide: false, ytVideo: false, autoRadio: true, eqOn: false, eqG: [0, 0, 0, 0, 0], eqPre: 'flat', genreEq: true, bigVideo: 'bg', recW: {},
      fx: { recs: true, radio: true, karaoke: true, wrapped: true, eq: true, spotify: true, remote: true, beat: true, dj: true, discord: true, recognize: true, rgb: true },
      party: false, remoteOn: false, beatOn: false, beatAmt: 0.6, xfade: 0, discordId: '', acoustidKey: '', rgbOn: false,
      tglow: true, tglowAmt: 45, tglowCol: '', tglowHeads: false, font: 'Segoe UI' } };
  let lib = JSON.parse(JSON.stringify(DEF));
  let files = [], folders = [];
  const undo = [], redo = [];
  let saveT = 0;
  let syncT = 0;
  let eqAuto = null;  // the equalizer this song gets from its genre (or what he remembered for it)
  const sync = { busy: false, dirty: false, etag: '', last: 0, err: '' };
  const persist = () => {
    clearTimeout(saveT); saveT = setTimeout(() => mu('saveLib', { lib: JSON.stringify(lib) }).catch(() => {}), 350);
    if (lib.settings.ghToken) { sync.dirty = true; clearTimeout(syncT); syncT = setTimeout(() => syncNow(), 15000); }  // a change goes to the other devices ~15 s later
  };
  const merge = (l) => {
    const m = { ...JSON.parse(JSON.stringify(DEF)), ...l };
    m.settings = { ...DEF.settings, ...(l.settings || {}) };
    m.stats = { ...DEF.stats, ...(l.stats || {}) };
    m.meta = { artists: {}, songs: {}, recs: null, ...(l.meta || {}) };
    return m;
  };
  // every change can be undone; by default nothing is redrawn (rows update in place – no "loading")
  function change(label, fn, { redraw = false } = {}) {
    undo.push({ label, snap: JSON.stringify(lib) });
    if (undo.length > 100) undo.shift();
    redo.length = 0;
    fn();
    persist();
    toast(label, true);
    renderSide();
    if (redraw) route(cur.view, cur.arg, true);
    refreshTools();
  }
  function step(from, to, msg) {
    const e = from.pop();
    if (!e) { toast(T('Nichts mehr da')); return; }
    to.push({ label: e.label, snap: JSON.stringify(lib) });
    lib = merge(JSON.parse(e.snap));
    persist();
    applySettings();
    renderSide();
    route(cur.view, cur.arg, true);
    toast(`${msg}: ${e.label}`);
  }
  const doUndo = () => step(undo, redo, T('Rückgängig'));
  const doRedo = () => step(redo, undo, T('Wiederholt'));
  const refreshTools = () => { $$('.bm-toolbar [data-act="undo"]', root).forEach((b) => { b.disabled = !undo.length; }); $$('.bm-toolbar [data-act="redo"]', root).forEach((b) => { b.disabled = !redo.length; }); };

  // a song as the page shows it: his own name / artist / cover; "Artist - Title" file names are split
  function song(f) {
    let title = lib.names[f.url] || f.title || '', artist = lib.artists[f.url] ?? f.artist ?? '';
    if (!lib.names[f.url] && !lib.artists[f.url] && (!artist || /vevo|topic|official|records/i.test(artist)) && / [-–] /.test(title)) {
      const [a, ...rest] = title.split(/ [-–] /);
      if (rest.length && a.length < 60) { if (!artist || /vevo|topic|official|records/i.test(artist)) artist = a.trim(); title = rest.join(' - ').trim(); }
    }
    title = title.replace(/\s*[([](official|offizielles?|lyrics?|music|audio|video|hd|4k|visualizer|clip)[^)\]]*[)\]]/gi, '').trim() || f.title || '';
    const meta = lib.meta.songs[f.url] || {};
    return { ...f, title, artist, album: f.album || meta.album || '', art: lib.covers[f.url] || f.art || meta.art || '', liked: lib.likes.includes(f.url) };
  }
  const hiddenSet = () => new Set(lib.hidden);
  const allSongs = () => {
    const hidden = hiddenSet();
    const list = files.filter((f) => !hidden.has(f.url)).map(song);
    const have = new Set(list.map((x) => x.url));
    for (const [url, x] of Object.entries(lib.saved)) if (!hidden.has(url) && !have.has(url) && !x.live && !/^(audius|deezer|archive):/.test(url)) list.push(song({ ...x, url }));
    return list;
  };
  const libSongs = () => allSongs().filter((x) => !(lib.saved[x.url] || {}).via);  // "Bibliothek": his files + what he added himself (not every liked / playlist song)
  const byUrl = (url) => {
    if (lib.hidden.includes(url)) return null;
    const f = files.find((x) => x.url === url) || (lib.saved[url] && { ...lib.saved[url], url });
    return f ? song(f) : null;
  };
  const coll = () => new Intl.Collator(typeof LANG === 'string' ? LANG : 'de', { sensitivity: 'base', numeric: true });
  function sorted(list, how = lib.settings.sort, dir = lib.settings.sortDir || 1) {
    const c = coll();
    const by = { az: (a, b) => c.compare(a.title, b.title), artist: (a, b) => c.compare(a.artist || '~', b.artist || '~') || c.compare(a.title, b.title),
      album: (a, b) => c.compare(a.album || '~', b.album || '~') || c.compare(a.title, b.title),
      new: (a, b) => (lib.added[b.url] || 0) - (lib.added[a.url] || 0), dur: (a, b) => (a.dur || 0) - (b.dur || 0),
      plays: (a, b) => (lib.stats.plays[b.url] || 0) - (lib.stats.plays[a.url] || 0), custom: () => 0 }[how] || (() => 0);
    return [...list].sort((a, b) => by(a, b) * dir);
  }

  // ---- the window -----------------------------------------------------------------------------------
  let root, mainEl, bar, cur = { view: 'home', arg: null }, state = null, wallKey = '', queue = [];
  function start() {
    document.body.classList.add('musicapp', 'bm-on');
    document.title = 'B Music';
    root = el('div', 'bm');
    root.innerHTML = `
      <div class="bm-wall"></div><div class="bm-artbg"></div><div class="bm-veil"></div>
      <header class="bm-title"></header>
      <aside class="bm-side"><nav class="bm-nav"></nav>
        <div class="bm-plhead"><span class="bm-plh"></span><button class="bm-iconbtn sm" data-act="newpl">${IC.plus}</button></div>
        <div class="bm-pls"></div></aside>
      <main class="bm-main"></main>
      <aside class="bm-panel" hidden></aside>
      <footer class="bm-player"></footer>
      <nav class="bm-tabs"></nav><div class="bm-scrim" data-act="drawer"></div>
      <div class="bm-big" hidden></div>
      <div class="bm-look" hidden></div>
      <div class="bm-selbar"></div>
      <div class="bm-yt" hidden><div class="bm-ytbar"><span class="bm-ytlogo">YouTube</span><b class="bm-yttitle"></b><button class="bm-iconbtn sm" data-act="ytclose">${IC.x}</button></div><div class="bm-ytframe"></div></div>
      <div class="bm-drop"><div><span>${IC.drop}</span><b></b><small></small></div></div>
      <div class="bm-toast"></div>`;
    document.body.append(root);
    mainEl = $('.bm-main', root);
    bar = $('.bm-player', root);
    buildChrome();
    buildPlayer();
    root.addEventListener('click', onClick);
    root.addEventListener('pointermove', tiltMove);
    root.addEventListener('pointerleave', tiltOff);
    root.addEventListener('contextmenu', (e) => {
      if (!e.target.closest('.bm-song, input, textarea')) e.preventDefault();
      const t = e.target.closest('[data-go="playlist"][data-id]');  // right-click on a playlist (sidebar, tiles): its menu, like the "…"
      if (t && !e.target.closest('.bm-song')) { const p = lib.playlists.find((x) => x.id === t.dataset.id); if (p) { e.stopPropagation(); plMenu(e, p); } }
    });
    root.addEventListener('dblclick', (e) => {  // double-click on a playlist / Lieblingssongs / Bibliothek / a mix: it plays
      if (e.target.closest('.bm-song, .bm-list, input, textarea, [data-act]')) return;
      const t = e.target.closest('[data-go]');
      if (!t || !['playlist', 'likes', 'songs', 'mix', 'album'].includes(t.dataset.go)) return;
      const list = listOf(t.dataset.go, t.dataset.id || null);
      if (list.length) { playCtx = { go: t.dataset.go, id: t.dataset.id || '' }; playList(list, 0); }
    });
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', (e) => { if (menuEl && !e.target.closest('.bm-menu, .bm-select')) closeMenu(); if (popEl && !e.target.closest('.bm-pop, [data-act="rate"]')) closePop(); });
    setupDrop();
    new MutationObserver(() => $$('select', root).forEach(fancySelect)).observe(root, { childList: true, subtree: true });  // B Music's own dropdowns
    load();
    setInterval(poll, 400);
    setInterval(() => { if (lib.settings.wall && (THEMES[lib.settings.theme] || {}).wall) setWall(); }, 4000);
    setInterval(lyricsIdle, 3500);
  }
  async function load() {
    try { const ai = await mu('appInfo'); APP = { standalone: !!ai.standalone, web: !!ai.web, keys: ai.keys || {} }; SRV = `http://127.0.0.1:${ai.port || 47852}`; } catch { /* older app */ }
    root.classList.toggle('bm-standalone', APP.standalone);
    root.classList.toggle('bm-web', !!APP.web);
    if (APP.standalone) { const tl = STABS.find((s2) => s2[0] === 'tools'); if (tl) tl[1] = 'B Music'; }
    try { const r = await mu('loadLib'); if (r.lib) lib = merge(JSON.parse(r.lib)); } catch { /* first start */ }
    lib.hidden = [...new Set(lib.hidden)];
    if (!lib.settings.m212) { lib.settings.m212 = 1; lib.settings.autoHide = false; persist(); }  // 2.1.2: clicking away no longer hides it (his wish)
    for (const k of Object.keys(lib.saved)) if (/^(audius|deezer|archive):/.test(k)) delete lib.saved[k];  // the old catalog is gone
    if (!lib.settings.importDir) { try { lib.settings.importDir = (await mu('defaultDir')).path || ''; } catch { /* outside the app */ } }
    applySettings();
    buildChrome();
    renderSide();
    route('home');
    mu('cmd', { json: JSON.stringify({ action: 'volume', v: lib.settings.volume ?? 0.9 }) }).catch(() => {});
    mu('cmd', { json: JSON.stringify({ action: 'repeat', mode: lib.settings.repeat || 'off' }) }).catch(() => {});
    mu('autohide', { on: lib.settings.autoHide !== false }).catch(() => {});
    eqSend();
    extrasSend();
    fxApply();
    bgfxStart();
    if (APP.web) spWebReturn();  // the phone: back from Spotify's sign-in page (after the library has loaded)
    if (lib.settings.ghToken) setTimeout(() => syncNow(), 1500);  // PC ⇄ iPhone
    if (APP.web) { swipeInit(); offLoad(); }
    ytApi().catch(() => {});  // YouTube's player is ready before the first song
    await rescan();
  }
  async function rescan() {
    try {
      const r = await mu('library');
      files = r.items || [];
      folders = r.folders || [];
      let n = 0;
      for (const f of files) if (!lib.added[f.url]) lib.added[f.url] = Date.now() - 1e9 + (n++);
      persist();
      if (['home', 'songs', 'likes', 'playlist', 'artist', 'mix'].includes(cur.view)) route(cur.view, cur.arg, true);
      enrichIdle();
    } catch (e) { toast(e.message); }
  }

  // ---- the title bar (own, like Spotify's: no Windows buttons) -----------------------------------------
  function buildChrome() {
    const tb = $('.bm-title', root);
    tb.innerHTML = `<button class="bm-tb ic bm-menubtn" data-act="drawer" title="${esc(T('Playlists'))}">${IC.library}</button><div class="bm-brand">${LOGO}<span>B Music</span></div>
      <canvas class="bm-viz" aria-hidden="true"></canvas>
      <label class="bm-tsearch">${IC.search}<input type="search" placeholder="${esc(T('Was möchtest du hören?'))}"></label>
      <div class="bm-tbtns">
        <button class="bm-tb" data-act="look" title="${esc(T('Look anpassen'))}">${IC.look}<span>${esc(T('Look'))}</span></button>
        <button class="bm-tb ic" data-act="minimize" title="${esc(T('Minimieren'))}">${IC.minus}</button>
        <button class="bm-tb ic red" data-act="btnoff" title="${esc(T('Schwebenden Knopf ausblenden (unten rechts holst du ihn zurück)'))}">${IC.hide}</button>
        <button class="bm-tb ic close" data-act="closewin" title="${esc(T('Schließen'))}">${IC.x}</button>
      </div>`;
    tb.addEventListener('mousedown', (e) => {  // drag the window by its title bar
      if (e.button !== 0 || e.target.closest('button, input, label')) return;
      mu('drag').catch(() => {});
    });
    const inp = $('.bm-tsearch input', tb);
    let tm = 0;
    inp.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { if (cur.view !== 'search') route('search'); const f = $('.bm-view .bm-filter', mainEl); if (f) { f.value = inp.value; f.dispatchEvent(new Event('input')); } }, 250); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(tm); if (cur.view !== 'search') route('search'); const f = $('.bm-view .bm-filter', mainEl); if (f) { f.value = inp.value; f.dispatchEvent(new Event('input')); } } });
    $('.bm-plh', root).textContent = T('Deine Playlists');
    $('[data-act="newpl"]', root).title = T('Neue Playlist');
  }

  // ---- themes + look ------------------------------------------------------------------------------------
  const KEEP_CLS = new Set(['bm-playing', 'bm-haswall', 'bm-panelon', 'bm-ytmode', 'bm-standalone', 'bm-web', 'bm-noplay', 'bm-drawer', 'fx-pulse', 'fx-edge', 'viz-off', 'tbh-look', 'tbh-min', 'tbh-off']);
  function applySettings() {
    const s = lib.settings;
    const th = s.theme === 'custom' ? { bg: s.cBg, text: s.cText, acc: s.cAcc, wall: s.wall } : THEMES[s.theme] || THEMES.wall;
    const acc = s.theme === 'custom' ? s.cAcc : s.accentSet ? s.accent : th.acc;
    const rs = root.style;
    rs.setProperty('--bm-acc', acc);
    root.classList.toggle('tbh-look', s.tbLook === false);  // the title bar buttons he switched off
    root.classList.toggle('tbh-min', s.tbMin === false);
    root.classList.toggle('tbh-off', s.tbBtnOff === false);
    rs.setProperty('--bm-bg', th.bg);
    rs.setProperty('--bm-text', s.theme === 'custom' ? s.cText : th.text);
    rs.setProperty('--glass', s.theme === 'glass' ? `rgba(255,255,255,${s.glass / 100 * 0.8})` : `color-mix(in srgb, ${th.bg} ${s.glass}%, transparent)`);
    rs.setProperty('--bm-dim', String(s.dim / 100));
    rs.setProperty('--bm-blur', `${s.blur}px`);
    rs.setProperty('--ui-blur', `${s.uiBlur}px`);
    rs.setProperty('--glow', String(s.glow / 100));
    rs.setProperty('--rad', `${s.radius}px`);
    rs.setProperty('--lyr', `${s.lyricSize}px`);
    rs.setProperty('--tglow', `${s.tglowAmt / 100}`);
    rs.setProperty('--tglowc', s.tglowCol || acc);
    rs.setProperty('--font', `'${s.font || 'Segoe UI'}', 'Segoe UI', system-ui, sans-serif`);
    root.className = 'bm' + (th.light ? ' bm-light' : '') + (s.motion ? '' : ' bm-still') + (s.compact ? ' bm-compact' : '') + (s.tglow ? ' bm-tglow' : '') + (s.tglowHeads ? ' bm-tglowh' : '') +
      (th.art ? ` art-${th.art}` : '') + [...root.classList].filter((c) => KEEP_CLS.has(c)).map((c) => ` ${c}`).join('');
    if (bar) { const b = $('[data-act="back"]', bar), f = $('[data-act="fwd"]', bar); if (b) b.textContent = `−${s.skip}s`; if (f) f.textContent = `+${s.skip}s`; }
    if (th.wall && s.wall) setWall(); else clearWall();
  }
  // in the button / minimized: the wallpaper stream stops (its last frame stays as a still picture), so a hidden
  // B Music costs almost nothing; back on screen it moves again without a flash
  let pageAsleep = false;
  window.bmHidden = (on) => {
    pageAsleep = !!on;
    root.classList.toggle('bm-asleep', pageAsleep);
    const m = $('.bm-wall .bm-wallmedia', root);
    if (!m || !/stream\.mjpg/.test(wallKey)) return;
    if (pageAsleep) {
      try {
        const cv = el('canvas', 'bm-wallmedia on bm-wallstill');
        cv.width = m.naturalWidth || 960; cv.height = m.naturalHeight || 540;
        cv.getContext('2d').drawImage(m, 0, 0, cv.width, cv.height);
        m.after(cv);
      } catch { /* no still picture: the stream just stops */ }
      m.dataset.src = m.src;
      m.removeAttribute('src');
    } else if (m.dataset.src) {
      const still = $('.bm-wallstill', root);
      m.addEventListener('load', () => { if (still) setTimeout(() => still.remove(), 120); }, { once: true });
      setTimeout(() => { if (still && still.isConnected) still.remove(); }, 1500);
      m.src = m.dataset.src;
    }
  };
  function clearWall() { const box = $('.bm-wall', root); if (box) box.replaceChildren(); wallKey = ''; root.classList.remove('bm-haswall'); }
  async function setWall() {  // the live wallpaper (MJPEG stream from B Live Wallpaper) behind everything
    if (APP.web) return;
    const box = $('.bm-wall', root);
    try {
      const sw = await (await fetch(`${SRV}/spotify/state`, { cache: 'no-store' })).json();
      const url = sw.kind === 'video' ? `${SRV}/spotify/stream.mjpg?fps=20&v=${encodeURIComponent(sw.v)}` : sw.kind === 'picture' ? `${SRV}/spotify/picture?v=${encodeURIComponent(sw.v)}` : '';
      if (pageAsleep) return;
      if (!url) { clearWall(); return; }
      if (url === wallKey) return;
      wallKey = url;
      const m = Object.assign(el('img'), { alt: '', src: url });
      m.className = 'bm-wallmedia';
      m.addEventListener('load', () => m.classList.add('on'), { once: true });
      if (sw.kind === 'video') setTimeout(() => m.classList.add('on'), 700);
      box.replaceChildren(m);
      root.classList.add('bm-haswall');
    } catch { /* the wallpaper app is not running */ }
  }

  // ---- sidebar: hold an entry ~0.5 s and drag it up / down to sort (playlists too) -----------------------
  const NAV = { home: ['Start', 'home'], search: ['Suchen', 'search'], songs: ['Bibliothek', 'library'], likes: ['Lieblingssongs', 'heart'], radio: ['Radio', 'radio'], free: ['Freie Musik', 'free'], settings: ['Einstellungen', 'gear'] };
  const NAV_MAIN = ['home', 'songs', 'likes', 'settings'];  // the 4 main entries are always there
  const navOrder = () => { const o = [...new Set((lib.navOrder || []).filter((k) => NAV[k]))]; for (const k of Object.keys(NAV)) if (!o.includes(k)) o.push(k); const off = lib.settings.navOff || []; return o.filter((k) => NAV_MAIN.includes(k) || !off.includes(k)); };
  function renderSide() {
    if (!root) return;
    window.dispatchEvent(new PointerEvent('pointerup'));  // a drag in progress ends before the list is drawn anew
    $('.bm-tabs', root).innerHTML = [['home', 'Start', 'home'], ['search', 'Suchen', 'search'], ['songs', 'Bibliothek', 'library'], ['likes', 'Lieblingssongs', 'heart']]
      .map(([k, l, ic]) => `<button class="bm-tab${cur.view === k ? ' on' : ''}" data-go="${k}"><span class="bm-ic">${IC[ic]}</span><small>${esc(T(l))}</small></button>`).join('')
      + `<button class="bm-tab" data-act="drawer"><span class="bm-ic">${IC.queue}</span><small>${esc(T('Playlists'))}</small></button>`;
    const plh = $('.bm-plhead', root);
    if (plh && APP.web && lib.syncPcRemote && !$('.bm-pcbtn', root)) plh.insertAdjacentHTML('beforebegin', `<button class="bm-navbtn bm-pcbtn" data-act="pcremote"><span class="bm-ic">${IC.radio}</span><span>${esc(T('PC steuern'))}</span></button>`);
    $('.bm-nav', root).innerHTML = navOrder().map((k) => `<button class="bm-navbtn${cur.view === k ? ' on' : ''}" data-go="${k}" data-key="${k}"><span class="bm-ic">${IC[NAV[k][1]]}</span><span>${esc(T(NAV[k][0]))}</span></button>`).join('');
    $('.bm-pls', root).innerHTML = lib.playlists.map((p) => `<button class="bm-plbtn${cur.view === 'playlist' && cur.arg === p.id ? ' on' : ''}" data-go="playlist" data-id="${p.id}" data-key="${p.id}">
      <span class="bm-plart" style="--h:${hue(p.name)}">${p.cover ? `<img src="${esc(p.cover)}" alt="">` : coverCollage(plItems(p), 2)}</span><span class="bm-pltx"><b>${esc(p.name)}</b><small>${esc(T('Playlist'))} · ${p.items.length} ${esc(T('Songs'))}</small></span><span class="bm-plplay" data-act="playview" data-go="playlist" data-id="${p.id}" title="${esc(T('Abspielen'))}">${IC.play}</span></button>`).join('')
      || `<p class="bm-hint">${esc(T('Noch keine Playlist – „＋“ macht eine.'))}</p>`;
    sortable($('.bm-nav', root), '.bm-navbtn', (keys) => { lib.navOrder = keys; persist(); });
    sortable($('.bm-pls', root), '.bm-plbtn', (keys) => { lib.playlists.sort((a, b) => keys.indexOf(a.id) - keys.indexOf(b.id)); persist(); });
  }
  function sortable(box, sel, done) {  // hold ~0.35 s or pull straight up / down; the others glide out of the way
    if (box._sortable) return;
    box._sortable = true;
    let timer = 0, drag = null, items = [], tops = [], from = 0, to = 0, slot = 0, y0 = 0, minDy = 0, maxDy = 0, raf = 0, lastY = 0;
    const place = () => {
      raf = 0;
      if (!drag) return;
      const dy = Math.max(minDy, Math.min(maxDy, lastY - y0));
      drag.style.transform = `translateY(${dy}px) scale(1.03)`;
      const mid = tops[from] + dy + slot / 2;
      let t = 0;
      for (let k = 0; k < items.length; k++) if (k !== from && tops[k] + slot / 2 < mid) t++;
      to = t;
      items.forEach((x, k) => {
        if (x === drag) return;
        const shift = from < to && k > from && k <= to ? -slot : from > to && k >= to && k < from ? slot : 0;
        x.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };
    const move = (e) => {
      if (!drag) return;
      if (!(e.buttons & 1) || !drag.isConnected) { end(); return; }  // button let go / the list was drawn anew
      e.preventDefault();
      lastY = e.clientY;
      if (!raf) raf = requestAnimationFrame(place);
    };
    const end = () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
      if (!drag) return;
      const d = drag, moved = to !== from;
      drag = null;
      cancelAnimationFrame(raf); raf = 0;
      box.classList.remove('bm-sorting');
      document.body.classList.remove('bm-grabbing');
      d.dataset.nogo = '1';  // the click that ends a hold is not a click on the entry
      setTimeout(() => { delete d.dataset.nogo; }, 80);
      if (moved && d.isConnected) {  // the real order changes once – without any jump
        const order = items.filter((x) => x !== d);
        order.splice(to, 0, d);
        items.forEach((x) => { x.style.transition = 'none'; x.style.transform = ''; });
        order.forEach((x) => box.append(x));
        void box.offsetHeight;
        items.forEach((x) => { x.style.transition = ''; });
        d.classList.remove('bm-lift');
        done([...new Set(order.map((x) => x.dataset.key))]);
        toast(T('Reihenfolge gespeichert'));
      } else {
        items.forEach((x) => { x.style.transform = ''; });
        d.classList.remove('bm-lift');
      }
    };
    box.addEventListener('pointerdown', (e) => {
      const it = e.target.closest(sel);
      if (!it || e.button !== 0 || e.target.closest('button button, [data-act]:not(' + sel + ')')) return;
      const startY = e.clientY;
      clearTimeout(timer);
      const lift = () => {
        cleanup();
        if (!it.isConnected) return;
        drag = it;
        items = $$(sel, box);
        tops = items.map((x) => x.offsetTop);
        from = to = items.indexOf(it);
        slot = items.length > 1 ? Math.abs(tops[Math.min(items.length - 1, from + 1)] - tops[Math.max(0, from === items.length - 1 ? from - 1 : from)]) || it.offsetHeight : it.offsetHeight;
        y0 = startY;
        lastY = startY;
        minDy = tops[0] - tops[from];
        maxDy = tops[items.length - 1] - tops[from];
        it.classList.add('bm-lift');
        box.classList.add('bm-sorting');
        document.body.classList.add('bm-grabbing');
        window.addEventListener('pointermove', move, true);
        window.addEventListener('pointerup', end, true);
        window.addEventListener('pointercancel', end, true);
      };
      // held still for a moment OR pulled straight up / down: both pick the entry up (a plain click stays a click)
      const early = (ev) => { if (Math.abs(ev.clientY - startY) > 8 && !drag) { lift(); move(ev); } };
      const cleanup = () => { clearTimeout(timer); window.removeEventListener('pointermove', early, true); window.removeEventListener('pointerup', cleanup, true); };
      window.addEventListener('pointermove', early, true);
      window.addEventListener('pointerup', cleanup, true);
      timer = setTimeout(lift, 350);
    });
    box.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest(sel) && !e.target.closest('.bm-song')) e.preventDefault(); });
    // songs dropped on a playlist land in it
    box.addEventListener('dragover', (e) => { const p = e.target.closest('.bm-plbtn'); if (p && e.dataTransfer.types.includes('text/bm-songs')) { e.preventDefault(); p.classList.add('drop'); } });
    box.addEventListener('dragleave', (e) => { const p = e.target.closest('.bm-plbtn'); if (p) p.classList.remove('drop'); });
    box.addEventListener('drop', (e) => {
      const p = e.target.closest('.bm-plbtn');
      if (!p) return;
      e.preventDefault();
      p.classList.remove('drop');
      try { const urls = JSON.parse(e.dataTransfer.getData('text/bm-songs')); const pl = lib.playlists.find((x) => x.id === p.dataset.id); if (pl) addTo(pl, urls.map(byUrl).filter(Boolean)); } catch { /* not ours */ }
    });
  }
  function coverCollage(list, n = 4) {
    const arts = [...new Set(list.map((x) => x.art).filter(Boolean))].slice(0, n);
    if (!arts.length) return '';
    if (arts.length < 4) return `<img src="${esc(arts[0])}" alt="">`;
    return `<span class="bm-collage">${arts.map((a) => `<img src="${esc(a)}" alt="" loading="lazy">`).join('')}</span>`;
  }

  // ---- views ----------------------------------------------------------------------------------------------
  function route(view, arg = null, keep = false) {
    const same = cur.view === view && cur.arg === arg;
    cur = { view, arg };
    clearSel();
    renderSide();
    const top = keep && same ? mainEl.scrollTop : 0;
    const v = el('div', 'bm-view');
    const fn = { home: viewHome, search: viewSearch, songs: viewSongs, likes: viewLikes, playlist: viewPlaylist, radio: viewRadio, free: viewFree,
      settings: viewSettings, artist: viewArtist, album: viewAlbum, mix: viewMix, list: viewNamedList, wrapped: viewWrapped }[view] || viewHome;
    fn(v, arg);
    if (!keep || !same) v.classList.add('enter');
    mainEl.replaceChildren(v);
    mainEl.scrollTop = top;
  }
  const header = (v, title, sub, cls = '') => { const h = el('div', `bm-head ${cls}`); h.innerHTML = `<h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}`; v.append(h); return h; };
  function playButtons(go, id) {
    const w = el('div', 'bm-playrow');
    w.innerHTML = `<button class="bm-bigplay" data-act="playview" data-go="${go}" ${id ? `data-id="${esc(id)}"` : ''} title="${esc(T('Abspielen'))}">${IC.play}</button>
      <button class="bm-iconbtn" data-act="shuffleview" data-go="${go}" ${id ? `data-id="${esc(id)}"` : ''} title="${esc(T('Zufällig abspielen'))}">${IC.shuffle}</button>`;
    return w;
  }
  const h2 = (v, text, more) => { const h = el('div', 'bm-h2row'); h.innerHTML = `<h2 class="bm-h2">${esc(text)}</h2>${more ? `<button class="bm-linkbtn" ${more}>${esc(T('Alle anzeigen'))}</button>` : ''}`; v.append(h); return h; };

  // ---- the music taste: what he listens to this week (all on his PC) -------------------------------------
  const MIXCOLORS = ['#22d3ee', '#facc15', '#f87171', '#a78bfa', '#34d399', '#fb923c', '#f472b6', '#60a5fa'];
  function weekListening() {
    const wk = weekKey(), prev = weekKey(new Date(Date.now() - 7 * 864e5));
    const a = lib.stats.wk[wk] || {}, b = lib.stats.wk[prev] || {};
    const secs = {};
    for (const [u, x] of Object.entries(a)) secs[u] = (secs[u] || 0) + x;
    for (const [u, x] of Object.entries(b)) secs[u] = (secs[u] || 0) + x * 0.5;
    return secs;
  }
  function taste() {
    const all = allSongs(), secs = weekListening(), score = {}, total = Object.values(secs).reduce((x, y) => x + y, 0);
    for (const x of all) {
      if (!x.artist) continue;
      const s0 = (secs[x.url] || 0) + (lib.stats.plays[x.url] || 0) * 15 + (x.liked ? 120 : 0) + (lib.follow.includes(x.artist) ? 200 : 0);
      score[x.artist] = (score[x.artist] || 0) + s0;
    }
    const artists = Object.entries(score).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([a]) => a);
    const genres = {};
    for (const a of artists.slice(0, 30)) { const g = (lib.meta.artists[a.toLowerCase()] || {}).genre; if (g) genres[g] = (genres[g] || 0) + score[a]; }
    const gsum = Object.values(genres).reduce((x, y) => x + y, 0) || 1;
    return { artists, score, total, genres: Object.entries(genres).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([g, v]) => [g, v / gsum]) };
  }
  function weightedPick(list, n, seed, weight) {
    const r = rng(seed), pool = list.map((x) => ({ x, k: Math.pow(r(), 1 / Math.max(0.05, weight(x))) }));
    return pool.sort((a, b) => b.k - a.k).slice(0, n).map((p) => p.x);
  }
  let mixCache = null, weekWant = false;
  // ~30 recommended songs he has NOT heard yet (from his taste: his artists, similar ones, his genres) + a few of
  // his favourites in between; without recommendations yet: his library, and they are fetched for next time
  function weekMixSongs(all, wk, w) {
    const C = lib.meta.cand;
    if (!C || !(C.items || []).length || C.wk !== wk) {
      if (!weekWant && fx('recs')) { weekWant = true; candidates().then(() => { mixCache = null; if (cur.view === 'home' || (cur.view === 'mix' && cur.arg === 'week')) route(cur.view, cur.arg, true); }).catch(() => {}); }
      if (!C || !(C.items || []).length) return all.length ? weightedPick(all, 40, wk, w) : [];
    }
    let P = null;
    try { P = profile(); } catch { /* no taste yet */ }
    const mine = new Set(all.map((x) => `${norm(x.artist)}|${tnorm(x.title)}`));
    const heard = (x) => (P && (P.song[x.url] || 0) > 0) || mine.has(`${norm(x.artist)}|${tnorm(x.title)}`) || lib.stats.plays[x.url];
    const fresh = rank(C.items).filter((x) => !heard(x));
    const recs = seedShuffle(fresh.slice(0, 70), `${wk}week`).slice(0, 32);
    const favs = weightedPick(all.filter((x) => x.liked || lib.stats.plays[x.url]), 6, `${wk}fav`, w);
    const out = [];
    recs.forEach((x, k) => { out.push(x); if (k % 5 === 4 && favs.length) out.push(favs.shift()); });
    return localize(out.length ? out : weightedPick(all, 40, wk, w));
  }
  function weeklyMixes() {
    const wk = weekKey();
    const all = allSongs();
    const C0 = lib.meta.cand;
    const sig = `${wk}|${all.length}|${lib.likes.length}|${C0 ? C0.at : 0}`;
    if (mixCache && mixCache.sig === sig) return mixCache.mixes;
    const tt = taste(), mixes = [];
    const w = (x) => 1 + (x.liked ? 3 : 0) + Math.min(4, (lib.stats.plays[x.url] || 0) / 2) + (weekListening()[x.url] ? 2 : 0);
    const week = weekMixSongs(all, wk, w);
    if (week.length) mixes.push({ id: 'week', name: T('Dein Mix der Woche'), songs: week, sub: T('Neu jeden Montag – Songs, die zu dir passen') });
    const genreOf = (a) => (lib.meta.artists[(a || '').toLowerCase()] || {}).genre || '';
    tt.artists.slice(0, 3).forEach((a, i) => {
      const g = genreOf(a);
      const pool = all.filter((x) => x.artist === a || (g && genreOf(x.artist) === g));
      if (pool.length >= 3) {
        const others = [...new Set(pool.map((x) => x.artist).filter((x) => x && x !== a))].slice(0, 2);
        mixes.push({ id: `art${i}`, name: T('{g}-Mix', { g: a }), songs: weightedPick(pool, 30, `${wk}${a}`, w), sub: [a, ...others].join(', ') + (others.length ? ` ${T('und mehr')}` : '') });
      }
    });
    tt.genres.slice(0, 3).forEach(([g]) => {
      const pool = all.filter((x) => genreOf(x.artist) === g);
      if (pool.length >= 4) mixes.push({ id: `g:${g}`, name: T('{g}-Mix', { g }), songs: weightedPick(pool, 30, `${wk}${g}`, w), sub: [...new Set(pool.map((x) => x.artist))].slice(0, 3).join(', ') });
    });
    const old = all.filter((x) => (x.liked || lib.stats.plays[x.url]) && Date.now() - (lib.lastPlayed[x.url] || 0) > 14 * 864e5);
    if (old.length >= 3) mixes.push({ id: 'again', name: T('Wiederentdecken'), songs: weightedPick(old, 30, `${wk}again`, w), sub: T('Lange nicht gehört, aber gemocht') });
    mixes.forEach((m, i) => { m.color = MIXCOLORS[i % MIXCOLORS.length]; });
    mixCache = { sig, mixes };
    return mixes;
  }
  // ---- recommendations of the week: from his taste, Deezer's similar artists and their hits (free); the songs
  // play through YouTube's official player when he presses play
  let recBusy = null;
  const seedShuffle = (list, seed) => { const r = rng(seed); return list.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]); };
  const dedupe = (list) => { const seen = new Set(); return list.filter((x) => { const k = norm(`${x.artist}${cleanT(x.title)}`); if (seen.has(k)) return false; seen.add(k); return true; }); };
  function recsNow() { return lib.meta.recs && lib.meta.recs.wk === weekKey() ? lib.meta.recs : null; }
  function buildRecs() {
    const wk = weekKey(), seeds = taste().artists.slice(0, 6);
    if (!seeds.length) return Promise.resolve(null);
    const have = recsNow();
    if (have && seeds.every((a) => have.seeds.includes(a))) return Promise.resolve(have);
    if (recBusy) return recBusy;
    recBusy = (async () => {
      const mineArtists = new Set(allSongs().map((x) => (x.artist || '').toLowerCase()));
      const tapes = [], radios = [], fresh = [];
      for (const [i, a] of seeds.entries()) {
        const info = await artistInfo(a);
        if (!info || !info.id) continue;
        let top = [], rel = [], rad = [];
        try { top = (await getJson(`https://api.deezer.com/artist/${info.id}/top?limit=12`)).data || []; } catch { /* offline */ }
        try { rel = (await getJson(`https://api.deezer.com/artist/${info.id}/related?limit=8`)).data || []; } catch { /* offline */ }
        const pool = top.slice(0, 8).map(deezerSong), relNames = [];
        for (const ra of rel.slice(0, 4)) {
          try { pool.push(...((await getJson(`https://api.deezer.com/artist/${ra.id}/top?limit=6`)).data || []).map(deezerSong)); relNames.push(ra.name); } catch { /* offline */ }
          if (!mineArtists.has(ra.name.toLowerCase()) && !fresh.some((f) => f.name === ra.name)) fresh.push({ name: ra.name, img: ra.picture_big || ra.picture_medium || '', fans: ra.nb_fan || 0, because: a });
        }
        const mine = allSongs().filter((x) => x.artist === a || relNames.includes(x.artist));
        const songs = dedupe(seedShuffle([...seedShuffle(mine, `${wk}${a}m`).slice(0, 12), ...pool], `${wk}${a}`)).slice(0, 40);
        if (songs.length >= 5) tapes.push({ id: `tape${i}`, name: T('Dein Mixtape {n}', { n: tapes.length + 1 }), sub: `${[a, ...relNames.slice(0, 2)].join(', ')} ${T('und mehr')}`, img: info.img || '', songs, kind: 'tape' });
        try { rad = (await getJson(`https://api.deezer.com/artist/${info.id}/radio?limit=30`)).data || []; } catch { /* offline */ }
        if (rad.length >= 5) radios.push({ id: `radio${i}`, name: T('{a} Radio', { a }), sub: `${[...new Set(rad.map((x) => x.artist.name))].filter((n) => n !== a).slice(0, 3).join(', ')} ${T('und mehr')}`, img: info.img || '', songs: dedupe(rad.map(deezerSong)), kind: 'radio' });
      }
      lib.meta.recs = { wk, seeds, at: Date.now(), tapes, radios, fresh: fresh.slice(0, 14) };
      mixCache = null;
      persist();
      recBusy = null;
      return lib.meta.recs;
    })();
    return recBusy;
  }
  const allMixes = () => { const r = recsNow(); return [...weeklyMixes(), ...(r ? [...r.tapes, ...r.radios] : []), ...Object.values(dynMixes)]; };
  function mixTile(m, i) {  // a cover like on Spotify: picture + coloured name band; "Mix der Woche" has its own graphic
    const c = m.color || MIXCOLORS[i % MIXCOLORS.length];
    const art = m.id === 'week' ? `<span class="bm-weekart"><b>${esc(T('Dein Mix der Woche'))}</b><i></i><i></i><i></i></span>`
      : m.img ? `<img src="${esc(m.img)}" alt="" loading="lazy">` : coverCollage(m.songs) || `<i style="--h:${hue(m.name)}"></i>`;
    return `<button class="bm-mix" data-go="mix" data-id="${esc(m.id)}" style="--mc:${c}">
      <span class="bm-mixart">${art}<span class="bm-mixlogo">${LOGO}</span>${m.id === 'week' ? '' : `<span class="bm-mixband">${esc(m.name)}</span>`}
        <span class="bm-tileplay" data-act="playview" data-go="mix" data-id="${esc(m.id)}">${IC.play}</span></span>
      <span class="bm-mixsub">${esc(m.sub || '')}</span></button>`;
  }
  const mixCard = (m) => mixTile(m, 0);
  function skeletonRow(n = 5) { return `<div class="bm-mixrow">${Array.from({ length: n }, () => '<span class="bm-mix sk"><span class="bm-mixart"></span><span class="bm-mixsub"></span></span>').join('')}</div>`; }
  function viewHome(v) {
    const hr = new Date().getHours(), name = lib.settings.userName;
    const hello = T(hr < 5 ? 'Gute Nacht' : hr < 11 ? 'Guten Morgen' : hr < 18 ? 'Hallo' : 'Guten Abend');
    header(v, name ? `${hello}, ${name}` : hello, T('Was möchtest du hören?'), 'big');
    const all = allSongs();
    if (!all.length) {
      const c = el('div', 'bm-empty bm-welcome');
      c.innerHTML = `<b>${esc(T('Willkommen bei B Music'))}</b><p>${esc(T('Zieh Musik- oder Videodateien einfach ins Fenster, importiere sie oder füge einen YouTube-Link ein. Danach lernt B Music deinen Geschmack und baut dir jede Woche neue Mixe.'))}</p>
        <div class="bm-row"><button class="bm-btn acc" data-act="importfiles">${IC.down}<span>${esc(T('Importieren'))}</span></button><button class="bm-btn" data-act="import">${IC.plus}<span>${esc(T('Link einfügen'))}</span></button><button class="bm-btn" data-go="search">${IC.search}<span>${esc(T('Suchen'))}</span></button></div>`;
      const hid = files.filter((f) => lib.hidden.includes(f.url)).length;
      if (hid) c.insertAdjacentHTML('beforeend', `<p class="bm-hint">${esc(T('{n} Songs in deinen Ordnern sind ausgeblendet.', { n: hid }))} <button class="bm-linkbtn" data-act="unhide">${esc(T('Alle wieder einblenden'))}</button></p>`);
      v.append(c);
      return;
    }
    // quick tiles (his favourites, playlists, mixes) – like the top of Spotify's home
    const quick = el('div', 'bm-quick');
    v.append(quick);
    const drawQuick = () => {
      const t = [];
      if (lib.likes.length) t.push({ go: 'likes', name: T('Lieblingssongs'), art: `<span class="bm-qheart">${IC.heart}</span>` });
      lib.playlists.slice(0, 5).forEach((p) => t.push({ go: 'playlist', id: p.id, name: p.name, art: p.cover ? `<img src="${esc(p.cover)}" alt="">` : coverCollage(plItems(p)) || `<i style="--h:${hue(p.name)}"></i>` }));
      for (const m of allMixes()) { if (t.length >= 8) break; t.push({ go: 'mix', id: m.id, name: m.name, art: m.img ? `<img src="${esc(m.img)}" alt="">` : coverCollage(m.songs) || `<i style="--h:${hue(m.name)}"></i>` }); }
      quick.innerHTML = t.slice(0, 8).map((x) => `<button class="bm-qtile" data-go="${x.go}"${x.id ? ` data-id="${esc(x.id)}"` : ''}><span class="bm-qart">${x.art}</span><b>${esc(x.name)}</b><span class="bm-tileplay" data-act="playview" data-go="${x.go}"${x.id ? ` data-id="${esc(x.id)}"` : ''}>${IC.play}</span></button>`).join('');
    };
    drawQuick();
    // "For <name>": the mix of the week + the mixtapes
    const forHead = el('div', 'bm-forhead');
    forHead.innerHTML = name ? `<small>${esc(T('Für'))}</small><h2 class="bm-h2">${esc(name)}</h2>` : `<h2 class="bm-h2">${esc(T('Für dich'))}</h2>`;  // no name: one line, not "Für" over "dich"
    v.append(forHead);
    const forRow = el('div');
    v.append(forRow);
    const topHead = el('div'), topRow = el('div'), freshBox = el('div');
    v.append(topHead, topRow, freshBox);
    const drawRecs = (r) => {
      const own = weeklyMixes();
      forRow.innerHTML = `<div class="bm-mixrow">${[...own.filter((m) => m.id === 'week'), ...(r ? r.tapes : []), ...own.filter((m) => m.id !== 'week')].map(mixTile).join('')}</div>`;
      if (r && r.radios.length) { topHead.innerHTML = `<h2 class="bm-h2">${esc(T('Deine Top-Mixtapes'))}</h2>`; topRow.innerHTML = `<div class="bm-mixrow">${r.radios.map((m, i) => mixTile(m, i + 2)).join('')}</div>`; }
      if (r && r.fresh.length) {
        freshBox.innerHTML = `<h2 class="bm-h2">${esc(T('Neue Künstler für dich'))}</h2><div class="bm-artrow">${r.fresh.map((a) => `<button class="bm-artist" data-go="artist" data-id="${esc(a.name)}"><span class="bm-artistpic" style="--h:${hue(a.name)}">${a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy">` : `<i>${esc(a.name.slice(0, 1))}</i>`}</span><b>${esc(a.name)}</b><small>${esc(T('Weil du {a} hörst', { a: a.because }))}</small></button>`).join('')}</div>`;
      }
      drawQuick();
    };
    const r0 = recsNow();
    drawRecs(r0);
    if (!r0) { forRow.insertAdjacentHTML('beforeend', skeletonRow(4)); buildRecs().then((r) => { if (forRow.isConnected) drawRecs(r); }).catch(() => {}); }
    else buildRecs().then((r) => { if (r !== r0 && forRow.isConnected) drawRecs(r); }).catch(() => {});
    homeEngine(v);
    if (fx('wrapped') && (lib.ev || []).length + Object.keys(lib.stats.plays || {}).length > 5) {
      const wb = el('button', 'bm-wbanner');
      wb.dataset.go = 'wrapped';
      wb.innerHTML = `<span>${IC.spark}</span><div><b>${esc(T('Dein Jahr {y}', { y: new Date().getFullYear() }))}</b><small>${esc(T('Dein Rückblick: Minuten, Top-Songs, Top-Künstler, dein Hörer-Typ'))}</small></div>${IC.next}`;
      v.append(wb);
    }
    const tt = taste();
    const card = el('div', 'bm-taste');
    v.append(card);
    const drawTaste = () => {
      const t2 = taste(), top = t2.artists.slice(0, 3);
      const gtxt = t2.genres.length ? t2.genres.slice(0, 2).map(([g]) => g).join(` ${T('und')} `) : '';
      const sentence = !top.length ? T('Hör ein paar Songs – dann sagt dir B Music, was deinen Geschmack ausmacht.')
        : gtxt ? T('Diese Woche hörst du vor allem {g}. Ganz vorne: {a}.', { g: gtxt, a: top.join(', ') }) : T('Ganz vorne bei dir diese Woche: {a}.', { a: top.join(', ') });
      card.innerHTML = `<div class="bm-tastehead"><span class="bm-ai">${IC.spark}</span><div><b>${esc(T('Dein Musikgeschmack'))}</b><small>${esc(T('Diese Woche · KI-Auswertung auf deinem PC'))} · ${esc(weekKey())}</small></div></div>
        <p>${esc(sentence)}</p>
        <div class="bm-gbars">${t2.genres.map(([g, f], i) => `<div><span>${esc(g)}</span><i style="--v:${f};--c:${MIXCOLORS[i % MIXCOLORS.length]}"></i><small>${Math.round(f * 100)} %</small></div>`).join('')}</div>
        <div class="bm-tastefoot"><span>${IC.clock}<b>${hrs(t2.total)}</b> ${esc(T('diese Woche'))}</span><span>${IC.people}<b>${t2.artists.length}</b> ${esc(T('Künstler'))}</span><span>${IC.note}<b>${all.length}</b> ${esc(T('Songs'))}</span></div>`;
    };
    drawTaste();
    // the artists he loves + one in the spotlight (picture + biography from the internet)
    const arts = tt.artists.slice(0, 10);
    if (arts.length) {
      h2(v, T('Künstler, die du gerade hörst'));
      const row = el('div', 'bm-artrow');
      row.innerHTML = arts.map((a) => `<button class="bm-artist" data-go="artist" data-id="${esc(a)}"><span class="bm-artistpic" data-artpic="${esc(a)}" style="--h:${hue(a)}"><i>${esc(a.slice(0, 1).toUpperCase())}</i></span><b>${esc(a)}</b><small>${esc(T('Künstler'))}</small></button>`).join('');
      v.append(row);
      const spot = el('div', 'bm-spot');
      v.append(spot);
      (async () => {
        for (const a of arts) { await artistInfo(a); paintArtistPics(row); }
        drawTaste();
        mixCache = null;
        const a = arts[0], info = await artistInfo(a), bio = await artistBio(a);
        if (!spot.isConnected) return;
        spot.innerHTML = `<div class="bm-spotimg" style="--h:${hue(a)}">${info && info.img ? `<img src="${esc(info.img)}" alt="">` : ''}</div>
          <div class="bm-spottx"><small>${esc(T('Im Rampenlicht'))}</small><h3>${esc(a)}</h3>${info && info.fans ? `<span class="bm-fans">${num(info.fans)} ${esc(T('Fans'))}${info.genre ? ` · ${esc(info.genre)}` : ''}</span>` : ''}
          <p>${esc(bio ? bio.text : T('Noch keine Biografie gefunden.'))}</p><button class="bm-btn" data-go="artist" data-id="${esc(a)}">${IC.user}<span>${esc(T('Zum Künstler'))}</span></button></div>`;
      })();
    }
    const rec = lib.recent.map(byUrl).filter(Boolean).slice(0, 8);
    if (rec.length) { h2(v, T('Zuletzt gespielt'), `data-go="list" data-id="recent"`); v.append(songList(rec, { from: 'recent' })); }
  }
  function paintArtistPics(box) {
    $$('[data-artpic]', box).forEach((p) => {
      const m = lib.meta.artists[p.dataset.artpic.toLowerCase()];
      if (m && m.img && !p.querySelector('img')) { p.innerHTML = `<img src="${esc(m.img)}" alt="" loading="lazy">`; }
    });
  }
  function viewMix(v, id) {
    const m = allMixes().find((x) => x.id === id);
    if (!m) { viewHome(v); return; }
    const h = header(v, m.name, `${m.sub || ''} · ${m.songs.length} ${T('Songs')}`, 'mixhead');
    h.style.setProperty('--mc', m.color || MIXCOLORS[0]);
    const art = m.id === 'week' ? `<span class="bm-weekart"><b>${esc(T('Dein Mix der Woche'))}</b><i></i><i></i><i></i></span>` : m.img ? `<img src="${esc(m.img)}" alt="">` : coverCollage(m.songs);
    h.insertAdjacentHTML('afterbegin', `<span class="bm-headart">${art}</span>`);
    h.append(playButtons('mix', id));
    if (/^ytpl:/.test(id)) {  // a YouTube playlist from the search: keep it as his own playlist
      const sb = el('button', 'bm-btn'); sb.innerHTML = `${IC.plus}<span>${esc(T('Als Playlist speichern'))}</span>`;
      sb.addEventListener('click', (e) => {
        e.stopPropagation();
        const src = `youtube:${id.slice(5)}`;
        if (lib.playlists.some((x) => x.src === src)) { toast(T('Schon in deinen Playlists')); return; }
        change(T('„{n}“ gespeichert', { n: m.name }), () => { m.songs.forEach((x) => remember(x, 'pl')); lib.playlists.push({ id: uid(), name: m.name, items: m.songs.map((x) => x.url), src, cover: m.img || '' }); }, { redraw: true });
        renderSide();
      });
      $('.bm-playrow', h).append(sb);
    }
    v.append(songList(m.songs, { from: 'mix' }));
  }

  // ---- artists: picture, fans, genre (Deezer + iTunes), biography (Wikipedia), their songs and albums -----
  const getJson = async (url) => JSON.parse((await host('fetch', { url })).text);
  const pending = {};
  async function artistInfo(name) {
    if (!name) return null;
    const k = name.toLowerCase(), m = lib.meta.artists[k];
    if (m && Date.now() - (m.at || 0) < 14 * 864e5) return m;
    if (pending[k]) return pending[k];
    pending[k] = (async () => {
      const out = { at: Date.now(), name };
      try {
        const d = (await getJson(`https://api.deezer.com/search/artist?${new URLSearchParams({ q: name, limit: '3' })}`)).data || [];
        const hit = d.find((x) => x.name.toLowerCase() === k) || d[0];
        if (hit) Object.assign(out, { id: hit.id, img: hit.picture_xl || hit.picture_big || '', fans: hit.nb_fan || 0, dname: hit.name });
      } catch { /* offline */ }
      try {
        const it = (await getJson(`https://itunes.apple.com/search?${new URLSearchParams({ term: name, entity: 'musicArtist', limit: '1' })}`)).results || [];
        if (it[0] && it[0].primaryGenreName) out.genre = it[0].primaryGenreName;
      } catch { /* offline */ }
      if (!out.id) out.at = Date.now() - 13 * 864e5;  // nothing found (offline?): try again tomorrow, not in 14 days
      lib.meta.artists[k] = out;
      persist();
      delete pending[k];
      return out;
    })();
    return pending[k];
  }
  const bioCache = {};
  async function artistBio(name) {
    const lang = ['de', 'en', 'tr', 'es', 'fr', 'ru'].includes(LANG) ? LANG : 'de';
    const key = `${lang}:${name}`;
    if (key in bioCache) return bioCache[key];
    const music = /(rapper|singer|musician|band|dj|producer|songwriter|group|duo|composer|sänger|musiker|produzent|komponist|şarkıcı|müzisyen|grup|cantante|músico|chanteur|musicien|groupe|певец|певица|рэпер|музыкант|группа|исполнитель)/i;
    for (const l of [...new Set([lang, 'en'])]) {
      for (const title of [name, `${name} (rapper)`, `${name} (musician)`, `${name} (band)`, `${name} (singer)`, `${name} (Rapper)`, `${name} (Musiker)`]) {
        try {
          const d = await getJson(`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
          if (d && d.extract && d.type !== 'disambiguation' && music.test(`${d.description || ''} ${d.extract.slice(0, 300)}`)) {
            return (bioCache[key] = { text: d.extract, url: d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page, lang: l });
          }
        } catch { /* not there */ }
      }
    }
    return (bioCache[key] = null);
  }
  function viewArtist(v, name) {
    const mine = allSongs().filter((x) => (x.artist || '').toLowerCase() === (name || '').toLowerCase());
    const h = el('div', 'bm-ahero');
    h.style.setProperty('--h', hue(name));
    h.innerHTML = `<div class="bm-aherobg"></div><div class="bm-aheropic"><i>${esc(name.slice(0, 1).toUpperCase())}</i></div>
      <div class="bm-aherotx"><small>${esc(T('Künstler'))}</small><h1>${esc(name)}</h1><span class="bm-fans"></span>
        <div class="bm-playrow"><button class="bm-bigplay" data-act="playartist" data-id="${esc(name)}">${IC.play}</button>
        <button class="bm-btn" data-act="follow" data-id="${esc(name)}">${esc(lib.follow.includes(name) ? T('Folgst du') : T('Folgen'))}</button></div></div>`;
    v.append(h);
    const bio = el('div', 'bm-bio');
    v.append(bio);
    if (mine.length) { h2(v, T('Deine Songs von {a}', { a: name })); v.append(songList(mine, { from: 'artist' })); }
    const pop = el('div'), albums = el('div'), rel = el('div');
    v.append(pop, albums, rel);
    (async () => {
      const info = await artistInfo(name);
      if (!h.isConnected) return;
      if (info && info.img) { $('.bm-aheropic', h).innerHTML = `<img src="${esc(info.img)}" alt="">`; $('.bm-aherobg', h).style.backgroundImage = `url("${info.img.replace(/"/g, '%22')}")`; }
      $('.bm-fans', h).textContent = info && info.fans ? `${num(info.fans)} ${T('Fans')}${info.genre ? ` · ${info.genre}` : ''}` : info && info.genre ? info.genre : '';
      const b = await artistBio(name);
      bio.innerHTML = b ? `<h2 class="bm-h2">${esc(T('Über {a}', { a: name }))}</h2><p class="bm-biotx">${esc(b.text)}</p><small class="bm-src">${esc(T('Quelle: Wikipedia'))}</small>` : '';
      if (!info || !info.id) return;
      try {
        const top = (await getJson(`https://api.deezer.com/artist/${info.id}/top?limit=10`)).data || [];
        if (top.length && pop.isConnected) {
          h2(pop, T('Beliebt'));
          pop.append(songList(top.map((x) => ({ url: `ytq:${x.artist.name} - ${x.title}`, title: x.title, artist: x.artist.name, art: x.album && (x.album.cover_xl || x.album.cover_big), dur: x.duration, via: 'yt' })), { from: 'web' }));
        }
        const al = (await getJson(`https://api.deezer.com/artist/${info.id}/albums?limit=24`)).data || [];
        if (al.length && albums.isConnected) {
          h2(albums, T('Alben und Singles'));
          const g = el('div', 'bm-albums');
          g.innerHTML = al.map((a) => `<button class="bm-album" data-go="album" data-id="${a.id}"><span class="bm-albumart"><img src="${esc(a.cover_big || a.cover_medium)}" alt="" loading="lazy"></span><b>${esc(a.title)}</b><small>${esc((a.release_date || '').slice(0, 4))} · ${esc(T(a.record_type === 'single' ? 'Single' : a.record_type === 'ep' ? 'EP' : 'Album'))}</small></button>`).join('');
          albums.append(g);
        }
        const rl = (await getJson(`https://api.deezer.com/artist/${info.id}/related?limit=12`)).data || [];
        if (rl.length && rel.isConnected) {
          h2(rel, T('Ähnliche Künstler'));
          const row = el('div', 'bm-artrow');
          row.innerHTML = rl.map((a) => `<button class="bm-artist" data-go="artist" data-id="${esc(a.name)}"><span class="bm-artistpic" style="--h:${hue(a.name)}"><img src="${esc(a.picture_big || a.picture_medium)}" alt="" loading="lazy"></span><b>${esc(a.name)}</b><small>${num(a.nb_fan)} ${esc(T('Fans'))}</small></button>`).join('');
          rel.append(row);
        }
      } catch { /* offline */ }
    })();
  }
  function viewAlbum(v, id) {
    const h = header(v, T('Album'), '', 'pl');
    (async () => {
      try {
        const a = await getJson(`https://api.deezer.com/album/${encodeURIComponent(id)}`);
        if (!h.isConnected) return;
        $('h1', h).textContent = a.title;
        $('p', h) || h.append(el('p'));
        $('p', h).innerHTML = `<a class="bm-alink" data-go="artist" data-id="${esc(a.artist.name)}">${esc(a.artist.name)}</a> · ${esc((a.release_date || '').slice(0, 4))} · ${a.nb_tracks} ${esc(T('Songs'))}`;
        h.insertAdjacentHTML('afterbegin', `<span class="bm-headart"><img src="${esc(a.cover_xl || a.cover_big)}" alt=""></span>`);
        const tracks = ((a.tracks && a.tracks.data) || []).map((x) => ({ url: `ytq:${x.artist.name} - ${x.title}`, title: x.title, artist: x.artist.name, art: a.cover_xl || a.cover_big, dur: x.duration, via: 'yt', alb: a.title }));
        albumCache[id] = tracks;
        h.append(playButtons('album', id));
        v.append(songList(tracks, { from: 'web' }));
      } catch (e) { v.append(Object.assign(el('p', 'bm-hint'), { textContent: e.message })); }
    })();
  }
  const albumCache = {};
  const deezerSong = (x) => ({ url: `ytq:${x.artist.name} - ${x.title}`, title: x.title, artist: x.artist.name, art: (x.album && (x.album.cover_xl || x.album.cover_big || x.album.cover_medium)) || '', dur: x.duration, via: 'yt', ...(x.album && x.album.title ? { alb: x.album.title } : {}) });

  // ---- search: his songs, artists, YouTube (with his free key), radio ------------------------------------
  function viewSearch(v) {
    header(v, T('Suchen'), T('Deine Songs, Künstler, YouTube und Radio'));
    const tb = el('div', 'bm-toolbar');
    tb.innerHTML = `<label class="bm-filterwrap big">${IC.search}<input class="bm-filter" type="search" autocomplete="off" placeholder="${esc(T('Song, Künstler oder Stimmung …'))}"></label>
      <div class="bm-smode">${[['songs', 'Songs'], ['pl', 'Playlists']].map(([k, l]) => `<button class="bm-chip2${(lib.settings.searchMode || 'songs') === k ? ' on' : ''}" data-smode="${k}">${esc(T(l))}</button>`).join('')}</div>
      <button class="bm-btn" data-act="import">${IC.yt}<span>${esc(T('YouTube-Link einfügen'))}</span></button>${fx('recognize') ? `<button class="bm-btn acc" data-act="recognize">${IC.spark}<span>${esc(T('Song erkennen'))}</span></button>` : ''}`;
    v.append(tb);
    const holder = el('div');
    v.append(holder);
    const ytReady = () => lib.settings.ytFree !== false || !!ytKey();  // YouTube's own search needs no key
    let introGen = 0;
    const intro = () => {
      const my = ++introGen;
      holder.innerHTML = (lib.searches.length ? `<div class="bm-recent"><small>${esc(T('Zuletzt gesucht'))}</small><div class="bm-chips">${lib.searches.slice(0, 12).map((q) => `<span class="bm-qchip"><a data-q="${esc(q)}">${IC.clock}<span>${esc(q)}</span></a><button data-delq="${esc(q)}" title="${esc(T('Entfernen'))}">${IC.x}</button></span>`).join('')}</div>${lib.searches.length > 1 ? `<button class="bm-linkbtn" data-delq="*">${esc(T('Verlauf leeren'))}</button>` : ''}</div>` : '') + (ytReady() ? '' : ytConnectCard());
      const box = el('div', 'bm-sintro');
      holder.append(box);
      const fill = () => {
        if (my !== introGen) return;  // (the page is built before it is shown: no isConnected check here)
        const parts = [];
        const recs = searchRecs(14);
        if (recs.length) parts.push(`<section class="bm-ssec"><div class="bm-h2row"><h2 class="bm-h2">${esc(T('Empfohlen für dich'))}</h2><button class="bm-linkbtn" data-srec="all">${esc(T('Alle abspielen'))}</button></div><div class="bm-srecs"></div></section>`);
        let P = null;
        try { P = profile(); } catch { /* no taste yet */ }
        const arts = P ? P.topArtists.slice(0, 10).map(displayArtist) : [];
        if (arts.length) parts.push(`<section class="bm-ssec"><h2 class="bm-h2">${esc(T('Deine Künstler'))}</h2><div class="bm-artrow">${arts.map((a) => { const m = lib.meta.artists[a.toLowerCase()] || {}; return `<button class="bm-artist" data-go="artist" data-id="${esc(a)}"><span class="bm-artistpic" style="--h:${hue(a)}">${m.img ? `<img src="${esc(m.img)}" alt="" loading="lazy">` : `<i>${esc(a.slice(0, 1))}</i>`}</span><b>${esc(a)}</b><small>${esc(T('Künstler'))}</small></button>`; }).join('')}</div></section>`);
        parts.push(`<section class="bm-ssec"><h2 class="bm-h2">${esc(T('Stöbern'))}</h2><div class="bm-browse">${BROWSE.map(([q, l], k) => `<button class="bm-btile" data-q="${esc(q)}" style="--h:${(k * 47 + 280) % 360}"><b>${esc(T(l))}</b></button>`).join('')}</div></section>`);
        box.innerHTML = parts.join('');
        const rb = $('.bm-srecs', box);
        if (rb) { rb.append(songList(recs, { from: 'web', add: true })); $('[data-srec]', box).addEventListener('click', (e) => { e.stopPropagation(); playList(recs, 0); }); }
      };
      fill();
      if (!searchRecs(1).length && fx('recs')) candidates().then(fill).catch(() => {});  // no recommendations yet: fetched once, then shown
    };
    intro();
    const forget = (q) => { lib.searches = q === '*' ? [] : lib.searches.filter((x) => x !== q); persist(); };
    tb.addEventListener('click', (e) => {  // Songs / Playlists
      const m = e.target.closest('[data-smode]');
      if (!m) return;
      e.stopPropagation();
      lib.settings.searchMode = m.dataset.smode; persist();
      $$('[data-smode]', tb).forEach((x) => x.classList.toggle('on', x === m));
      draw(true);
    });
    holder.addEventListener('click', async (e) => {
      const yp = e.target.closest('[data-ytplplay], [data-ytpl]');
      if (yp) {
        e.stopPropagation();
        const id = yp.dataset.ytplplay || yp.dataset.ytpl, sec2 = yp.closest('.bm-ssec'), p = ((sec2 && sec2._pls) || []).find((x) => x.id === id);
        if (!p) return;
        const card = yp.closest('.bm-ytpl'); card.classList.add('busy');
        const m = await openYtPlaylist(p);
        card.classList.remove('busy');
        if (!m || !m.songs.length) { toast(T('Diese Playlist ist leer oder privat.')); return; }
        if (yp.dataset.ytplplay) { playCtx = { go: 'mix', id: m.id }; playList(m.songs, 0); } else route('mix', m.id);
        return;
      }
      const d = e.target.closest('[data-delq]');
      if (d) { e.stopPropagation(); forget(d.dataset.delq); const chip = d.closest('.bm-qchip'); if (chip && d.dataset.delq !== '*') { chip.classList.add('out'); setTimeout(intro, 180); } else intro(); return; }
      const a = e.target.closest('[data-q]'); if (a) { $('.bm-filter', tb).value = a.dataset.q; draw(true); }
    });
    // the history under the field while it is empty and focused: our own list (X removes one)
    const inp = $('.bm-filter', tb);
    const showHist = () => {
      if (inp.value.trim() || !lib.searches.length) { closePop(); return; }
      const p = popover(inp, `<small>${esc(T('Zuletzt gesucht'))}</small><div class="bm-hist">${lib.searches.slice(0, 8).map((q) => `<div class="bm-histrow"><button class="bm-histq" data-hq="${esc(q)}">${IC.clock}<span>${esc(q)}</span></button><button class="bm-histx" data-hx="${esc(q)}" title="${esc(T('Entfernen'))}">${IC.x}</button></div>`).join('')}</div>`, 'hist');
      const r = inp.getBoundingClientRect();
      p.style.left = `${r.left}px`; p.style.top = `${r.bottom + 8}px`; p.style.width = `${Math.min(r.width, 460)}px`;
      p.addEventListener('pointerdown', (ev) => ev.preventDefault());  // the field keeps the focus
      p.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const x = ev.target.closest('[data-hx]');
        if (x) { forget(x.dataset.hx); x.closest('.bm-histrow').remove(); if (!lib.searches.length) closePop(); intro(); return; }
        const q = ev.target.closest('[data-hq]');
        if (q) { inp.value = q.dataset.hq; closePop(); draw(true); }
      });
    };
    inp.addEventListener('click', showHist);  // on his click (the field gets the focus by itself when the page opens)
    inp.addEventListener('blur', () => setTimeout(() => { if (popEl && popEl.classList.contains('hist')) closePop(); }, 120));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(tm); closePop(); draw(true); } if (e.key === 'Escape') closePop(); });
    let tm = 0, gen = 0;
    const fuzzy = (hay, q) => { if (hay.includes(q)) return true; if (q.length < 4) return false; let i = 0; for (const ch of hay) if (ch === q[i]) i++; return i >= q.length - 1; };
    let keepT = 0;
    const keep = (q) => { lib.searches = [q, ...lib.searches.filter((x) => x !== q && !q.toLowerCase().startsWith(x.toLowerCase()))].slice(0, 20); persist(); };
    const draw = async (now = false) => {
      const q = $('.bm-filter', tb).value.trim(), my = ++gen;
      clearTimeout(keepT);
      if (!q) { intro(); showHist(); return; }
      closePop();
      const ql = q.toLowerCase();
      if (now === true) keep(q); else keepT = setTimeout(() => keep(q), 2500);
      holder.replaceChildren();
      if (lib.settings.searchMode === 'pl') {  // playlist mode: YouTube's playlists for the search
        const ld = el('div', 'bm-loading'); ld.innerHTML = '<i></i><i></i><i></i>'; holder.append(ld);
        let pls = [];
        try { pls = await ytPlaylistSearch(q); } catch { /* offline */ }
        if (my !== gen) return;
        ld.remove();
        if (!pls.length) { holder.append(Object.assign(el('p', 'bm-hint'), { textContent: T('Nichts gefunden.') })); return; }
        const s2 = el('section', 'bm-ssec'); s2.innerHTML = `<h2 class="bm-h2">${esc(T('Playlists auf YouTube'))}</h2><div class="bm-plgrid">${pls.map((p) => `<button class="bm-ytpl" data-ytpl="${esc(p.id)}"><span class="bm-ytplart"><img src="${esc(p.img)}" alt="" loading="lazy"><em>${esc(p.count)}</em><span class="bm-tileplay" data-ytplplay="${esc(p.id)}">${IC.play}</span></span><b>${esc(p.title)}</b><small>${esc(p.ch)}</small></button>`).join('')}</div>`;
        holder.append(s2);
        s2._pls = pls;
        return;
      }
      const sec = (title, node) => { if (my !== gen) return; const s = el('section', 'bm-ssec'); s.append(Object.assign(el('h2', 'bm-h2'), { textContent: title }), node); holder.append(s); };
      const mine = allSongs().filter((x) => fuzzy(`${x.title} ${x.artist} ${x.album || ''}`.toLowerCase(), ql)).slice(0, 30);
      const pls = lib.playlists.filter((p) => p.name.toLowerCase().includes(ql));
      if (pls.length) { const r = el('div', 'bm-row'); r.innerHTML = pls.map((p) => `<button class="bm-btn" data-go="playlist" data-id="${p.id}">${IC.note}<span>${esc(p.name)}</span></button>`).join(''); sec(T('Playlists'), r); }
      if (mine.length) sec(T('Deine Songs'), songList(mine, { from: 'songs' }));
      const loading = el('div', 'bm-loading');
      loading.innerHTML = '<i></i><i></i><i></i>';
      holder.append(loading);
      const [arts, tracks, radio] = await Promise.allSettled([
        getJson(`https://api.deezer.com/search/artist?${new URLSearchParams({ q, limit: '8' })}`),
        getJson(`https://api.deezer.com/search?${new URLSearchParams({ q, limit: '25' })}`),
        radioList(q),
      ]);
      if (my !== gen) return;
      loading.remove();
      if (arts.status === 'fulfilled' && (arts.value.data || []).length) {
        const row = el('div', 'bm-artrow');
        row.innerHTML = arts.value.data.map((a) => `<button class="bm-artist" data-go="artist" data-id="${esc(a.name)}"><span class="bm-artistpic" style="--h:${hue(a.name)}"><img src="${esc(a.picture_big || a.picture_medium)}" alt="" loading="lazy"></span><b>${esc(a.name)}</b><small>${num(a.nb_fan)} ${esc(T('Fans'))}</small></button>`).join('');
        sec(T('Künstler'), row);
      }
      const found = tracks.status === 'fulfilled' ? (tracks.value.data || []).map(deezerSong) : [];
      if (found.length) sec(T('Songs'), songList(found, { from: 'web', add: true }));
      if (!ytReady()) { const c = el('div'); c.innerHTML = ytConnectCard(); sec('YouTube', c); }
      else {  // videos straight from YouTube (its own search: free; with the API only on request – that costs the daily limit)
        const box = el('div');
        const cached = lib.ytcache[`v|${q}|25`.toLowerCase()];
        const showVids = async () => {
          box.innerHTML = '<div class="bm-loading"><i></i><i></i><i></i></div>';
          try { const l = await youtubeList(q); box.replaceChildren(l.length ? songList(l, { from: 'web', add: true }) : Object.assign(el('p', 'bm-hint'), { textContent: T('Nichts gefunden.') })); }
          catch (e) { box.replaceChildren(Object.assign(el('p', 'bm-hint'), { textContent: e.message === 'nokey' ? T('Kein YouTube-Schlüssel') : e.message })); }
        };
        if (cached || !found.length || lib.settings.ytFree !== false) showVids();
        else {
          box.innerHTML = `<button class="bm-btn" data-ytsearch="1">${IC.yt}<span>${esc(T('Videos auf YouTube suchen'))}</span></button><small class="bm-hint">${esc(T('Noch {n} YouTube-Suchen heute', { n: Math.floor(ytLeft() / 100) }))}</small>`;
          $('[data-ytsearch]', box).addEventListener('click', showVids);
        }
        sec('YouTube', box);
      }
      if (radio.status === 'fulfilled' && radio.value.length) sec(T('Radio'), songList(radio.value.slice(0, 8), { from: 'web' }));
      if (!holder.children.length) holder.append(Object.assign(el('p', 'bm-hint'), { textContent: T('Nichts gefunden.') }));
    };
    $('.bm-filter', tb).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 380); });
    const tq = $('.bm-tsearch input', root);
    holder.addEventListener('pointerdown', () => { const q = inp.value.trim(); if (q) { clearTimeout(keepT); keep(q); } });
    if (tq && tq.value) { $('.bm-filter', tb).value = tq.value; draw(); }
    setTimeout(() => $('.bm-filter', tb).focus(), 50);
  }
  // songs he has not heard yet that fit his taste (the recommendation engine's candidates, best first)
  const BROWSE = [['pop hits', 'Pop'], ['hip hop', 'Hip-Hop'], ['deutschrap', 'Deutschrap'], ['rock', 'Rock'], ['chill', 'Chill'], ['party', 'Party'], ['workout', 'Workout'],
    ['lofi', 'Lo-Fi'], ['anime songs', 'Anime'], ['gaming music', 'Gaming'], ['rnb', 'R&B'], ['electronic', 'Electronic'], ['80s hits', '80er'], ['türkçe pop', 'Türkisch'], ['sad songs', 'Traurig'], ['classical', 'Klassik']];
  function searchRecs(n) {
    const C = lib.meta.cand;
    if (!C || !(C.items || []).length) return [];
    let P = null;
    try { P = profile(); } catch { /* no taste yet */ }
    const mine = new Set(allSongs().map((x) => `${norm(x.artist)}|${tnorm(x.title)}`));
    const fresh = rank(C.items).filter((x) => !((P && (P.song[x.url] || 0) > 0) || mine.has(`${norm(x.artist)}|${tnorm(x.title)}`) || lib.stats.plays[x.url]));
    return localize(seedShuffle(fresh.slice(0, 40), `${today()}srch`).slice(0, n));  // a new mix of the best ones every day
  }
  // YouTube playlists: search (YouTube's own web search, no limit) and their songs (playlistItems, 1 unit per 50 songs)
  async function ytPlaylistSearch(q) {
    let r;
    try { r = await mu('ytsearch', { q, kind: 'playlist' }); } catch {
      const d2 = await ytGet('search', { part: 'snippet', type: 'playlist', q, maxResults: '25' }, 100);
      return (d2.items || []).filter((x) => x.id && x.id.playlistId).map((x) => ({ id: x.id.playlistId, title: unent(x.snippet.title), ch: unent(x.snippet.channelTitle), count: '', img: ((x.snippet.thumbnails || {}).high || (x.snippet.thumbnails || {}).medium || {}).url || '' }));
    }
    const d = JSON.parse(r.text || '{}'), out = [];
    const walk = (o) => {
      if (!o || typeof o !== 'object' || out.length >= 30) return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      const v = o.lockupViewModel;
      if (v && v.contentId && /PLAYLIST/.test(v.contentType || 'PLAYLIST')) {
        const md = ((v.metadata || {}).lockupMetadataViewModel) || {}, rows = ((((md.metadata || {}).contentMetadataViewModel) || {}).metadataRows) || [];
        const tn = ((((v.contentImage || {}).collectionThumbnailViewModel || {}).primaryThumbnail || {}).thumbnailViewModel) || {};
        const srcs = ((tn.image || {}).sources) || [], badge = JSON.stringify(tn.overlays || []).match(/"text":"([^"]*\d[^"]*)"/);
        out.push({ id: v.contentId, title: (md.title || {}).content || '', ch: ((((rows[0] || {}).metadataParts || [])[0] || {}).text || {}).content || '', count: badge ? badge[1] : '', img: (srcs[srcs.length - 1] || {}).url || '' });
        return;
      }
      const p = o.playlistRenderer;
      if (p && p.playlistId) { out.push({ id: p.playlistId, title: ytText(p.title), ch: ytText(p.shortBylineText || p.longBylineText), count: `${p.videoCount || ''} Videos`, img: ((((p.thumbnails || [])[0] || {}).thumbnails || []).slice(-1)[0] || {}).url || '' }); return; }
      Object.values(o).forEach(walk);
    };
    walk(d.contents || d);
    return out;
  }
  const ytplCache = {};
  async function openYtPlaylist(p) {
    const mid = `ytpl:${p.id}`;
    if (!ytplCache[p.id]) {
      const songs = [];
      let pt = '';
      try {
        do {
          const d = await ytGet('playlistItems', { part: 'snippet', playlistId: p.id, maxResults: '50', ...(pt ? { pageToken: pt } : {}) }, 1);
          for (const it of d.items || []) { const v = (it.snippet.resourceId || {}).videoId; if (v && !/^(Private|Deleted) video$/.test(it.snippet.title)) songs.push({ url: `youtube:${v}`, title: unent(it.snippet.title), artist: unent(it.snippet.videoOwnerChannelTitle || '').replace(/ - Topic$/, ''), art: ((it.snippet.thumbnails || {}).high || (it.snippet.thumbnails || {}).medium || {}).url || '' }); }
          pt = d.nextPageToken || '';
        } while (pt && songs.length < 500);
      } catch (e) { toast(e.message === 'nokey' ? T('Kein YouTube-Schlüssel') : e.message); }
      ytplCache[p.id] = songs;
    }
    return dynMix(mid, p.title, p.ch, ytplCache[p.id].map((x) => ({ ...x })), p.img);
  }
  function ytConnectCard() {
    return `<div class="bm-empty bm-ytcard"><div class="bm-row" style="align-items:center;margin:0">${IC.yt}<b>${esc(T('YouTube verbinden'))}</b></div>
      <p>${esc(T('Für die YouTube-Suche braucht B Music deinen eigenen kostenlosen Schlüssel von Google (2 Minuten, einmalig). Links funktionieren auch ohne.'))}</p>
      <ol class="bm-steps"><li>${esc(T('„Schlüssel holen“ öffnet Google Cloud – mit deinem Google-Konto anmelden.'))}</li><li>${esc(T('„YouTube Data API v3“ aktivieren, dann Anmeldedaten → API-Schlüssel erstellen.'))}</li><li>${esc(T('Den Schlüssel hier einfügen.'))}</li></ol>
      <div class="bm-row"><input class="bm-keyin" type="password" placeholder="AIza…" data-ytkeyin><button class="bm-btn acc" data-act="ytkeysave">${esc(T('Speichern'))}</button><button class="bm-btn" data-act="ytkeyhelp">${esc(T('Schlüssel holen'))}</button></div></div>`;
  }

  // ---- library views ----------------------------------------------------------------------------------
  function toolbar(v, { importTo } = {}) {
    const tb = el('div', 'bm-toolbar');
    tb.innerHTML = `<label class="bm-filterwrap">${IC.search}<input class="bm-filter" type="search" placeholder="${esc(T('In dieser Liste suchen …'))}"></label>
      <select class="bm-sort" title="${esc(T('Sortieren'))}">${[['custom', 'Eigene Reihenfolge'], ['az', 'Titel A–Z'], ['artist', 'Interpret A–Z'], ['album', 'Album A–Z'], ['new', 'Neu hinzugefügt'], ['plays', 'Am meisten gehört'], ['dur', 'Länge']]
        .map(([k, l]) => `<option value="${k}" ${lib.settings.sort === k ? 'selected' : ''}>${esc(T(l))}</option>`).join('')}</select>
      <button class="bm-iconbtn" data-act="sortdir" title="${esc(T('Richtung umdrehen'))}">${lib.settings.sortDir === -1 ? '↑' : '↓'}</button>
      <button class="bm-btn" data-act="importfiles" ${importTo ? `data-id="${importTo}"` : ''}>${IC.down}<span>${esc(T('Importieren'))}</span></button>
      <button class="bm-btn" data-act="import" ${importTo ? `data-id="${importTo}"` : ''}>${IC.plus}<span>${esc(T('Link einfügen'))}</span></button>
      <button class="bm-iconbtn" data-act="undo" title="${esc(T('Rückgängig'))} (Strg+Z)" ${undo.length ? '' : 'disabled'}>${IC.undo}</button>
      <button class="bm-iconbtn" data-act="redo" title="${esc(T('Wiederholen'))} (Strg+Y)" ${redo.length ? '' : 'disabled'}>${IC.redo}</button>`;
    v.append(tb);
    return tb;
  }
  function listView(v, getList, opts = {}) {
    const tb = toolbar(v, opts);
    const holder = el('div');
    v.append(holder);
    const draw = () => {
      const q = $('.bm-filter', tb).value.trim().toLowerCase();
      let list = getList();
      if (opts.sort !== false && lib.settings.sort !== 'custom') list = sorted(list);
      if (q) list = list.filter((x) => `${x.title} ${x.artist} ${x.album || ''}`.toLowerCase().includes(q));
      holder.replaceChildren(list.length ? songList(list, { ...opts, sortable: opts.sort !== false, onSort: draw }) : Object.assign(el('p', 'bm-hint'), { textContent: q ? T('Nichts gefunden.') : T('Hier ist noch nichts. Zieh Songs ins Fenster oder importiere sie.') }));
    };
    $('.bm-filter', tb).addEventListener('input', draw);
    $('.bm-sort', tb).addEventListener('change', (e) => { lib.settings.sort = e.target.value; persist(); draw(); });
    tb.addEventListener('click', (e) => { if (e.target.closest('[data-act="sortdir"]')) { e.stopPropagation(); lib.settings.sortDir = -(lib.settings.sortDir || 1); e.target.closest('button').textContent = lib.settings.sortDir === -1 ? '↑' : '↓'; persist(); draw(); } });
    tb._draw = draw;
    draw();
  }
  function viewSongs(v) { header(v, T('Bibliothek'), `${libSongs().length} ${T('Songs')} · ${T('Zieh Dateien ins Fenster, um sie hinzuzufügen')}`).append(playButtons('songs'), cleanBtn()); listView(v, libSongs, { from: 'songs' }); }
  function viewLikes(v) { header(v, T('Lieblingssongs'), `${lib.likes.length} ${T('Songs')} · ${T('Herz gedrückt halten (1 s) = Lieblingssong')}`, 'likes').append(playButtons('likes')); listView(v, () => lib.likes.map(byUrl).filter(Boolean), { from: 'likes' }); }
  function viewNamedList(v, which) {  // lists that now live in the settings (recent / new / most played)
    const def = { recent: ['Zuletzt gespielt', () => lib.recent.map(byUrl).filter(Boolean)], new: ['Neu hinzugefügt', () => sorted(allSongs(), 'new', 1).slice(0, 300)],
      top: ['Häufig gespielt', () => sorted(allSongs().filter((x) => lib.stats.plays[x.url]), 'plays', 1).slice(0, 200)] }[which] || ['', () => []];
    header(v, T(def[0])).append(playButtons('list', which));
    listView(v, def[1], { from: which, sort: false, plays: which === 'top' });
  }
  function viewPlaylist(v, id) {
    const p = lib.playlists.find((x) => x.id === id);
    if (!p) { viewHome(v); return; }
    const items = () => plItems(p);
    const h = header(v, p.name, `${p.rules ? T('Automatisch') : T('Playlist')} · ${items().length} ${T('Songs')} · ${fmt(items().reduce((a, x) => a + (x.dur || 0), 0))}${p.desc ? ` · ${p.desc}` : ''}`, 'pl');
    h.style.setProperty('--h', hue(p.name));
    h.insertAdjacentHTML('afterbegin', `<span class="bm-headart">${p.cover ? `<img src="${esc(p.cover)}" alt="">` : coverCollage(items())}</span>`);
    const h1 = $('h1', h);
    h1.classList.add('bm-editable');
    h1.title = T('Zum Umbenennen klicken');
    h1.addEventListener('click', () => renamePlaylist(p));
    const pb = playButtons('playlist', id);
    pb.insertAdjacentHTML('beforeend', `<button class="bm-iconbtn" data-act="plmenu" data-id="${id}" title="${esc(T('Mehr'))}">⋯</button>`);
    if (p.rules) pb.insertAdjacentHTML('beforeend', `<button class="bm-btn sm" data-act="plrules" data-id="${id}">${IC.spark}<span>${esc(T('Regeln'))}</span></button>`);
    h.append(pb);
    listView(v, items, p.rules ? { from: 'playlist' } : { from: 'playlist', pl: p, importTo: p.id, reorder: true });
  }

  // ---- the song list: click = select (Ctrl / Shift for several), double click = play, right click = menu,
  // hold 1 s = like / unlike, drag = into a playlist (or reorder inside one), column titles sort ----------
  let sel = new Set(), selList = null, anchor = -1;
  function songList(list, opts = {}) {
    const box = el('div', 'bm-list');
    const playing = state && state.url;
    const sortHead = (k, label) => opts.sortable ? `<button class="bm-colsort${lib.settings.sort === k ? ' on' : ''}" data-sortby="${k}">${esc(label)}${lib.settings.sort === k ? (lib.settings.sortDir === -1 ? ' ↑' : ' ↓') : ''}</button>` : `<span>${esc(label)}</span>`;
    box.innerHTML = `<div class="bm-lhead"><span>#</span>${sortHead('az', T('Titel'))}${sortHead('artist', T('Interpret'))}${sortHead('dur', '⏱')}<span></span></div>` + list.map((x, i) => `
      <div class="bm-song${x.url === playing ? ' now' : ''}" data-i="${i}" data-url="${esc(x.url)}" style="--i:${Math.min(i, 24)}" draggable="true">
        <span class="bm-num"><i>${opts.plays ? lib.stats.plays[x.url] || 0 : i + 1}</i><b data-act="playat" data-i="${i}">${IC.play}</b></span>
        <span class="bm-st"><span class="bm-art" style="--h:${hue(x.artist || x.title)}">${x.art ? `<img src="${esc(x.art)}" alt="" loading="lazy" onerror="this.remove()">` : IC.note}</span><span class="bm-tx"><span class="bm-tt">${esc(x.title)}${tags(x)}</span><span class="bm-sub nw">${artistLink(x.artist)}</span></span></span>
        <span class="bm-ar">${artistLink(x.artist)}</span>
        <span class="bm-du">${x.live ? '' : x.dur ? fmt(x.dur) : ''}</span>
        <span class="bm-acts">${opts.add && !lib.saved[x.url] ? `<span class="bm-addb" data-act="addlib" data-i="${i}" title="${esc(T('Zur Bibliothek hinzufügen'))}">${IC.plus}</span>` : ''}<span class="bm-lk${x.liked ? ' on' : ''}" data-act="like" data-i="${i}" title="${esc(T('Lieblingssong (oder Zeile 1 s gedrückt halten)'))}">${IC.heart}<svg class="bm-ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/></svg></span></span>
      </div>`).join('');
    box._list = list;
    box._opts = opts;
    let press = 0, pressRow = null, pressed = false, px = 0, py = 0;
    box.addEventListener('pointerdown', (e) => {  // hold 1 s anywhere on a row = like / unlike
      const r = e.target.closest('.bm-song');
      if (!r || e.button !== 0 || e.target.closest('[data-act], a')) return;
      pressed = false;
      pressRow = r;
      px = e.clientX; py = e.clientY;
      r.classList.add('pressing');
      press = setTimeout(() => {
        pressed = true;
        r.classList.remove('pressing');
        const x = list[+r.dataset.i];
        if (x) toggleLike(x, $('.bm-lk', r));
      }, 1000);
    });
    const cancel = () => { clearTimeout(press); if (pressRow) pressRow.classList.remove('pressing'); pressRow = null; };
    box.addEventListener('pointermove', (e) => { if (pressRow && Math.hypot(e.clientX - px, e.clientY - py) > 6) cancel(); });
    box.addEventListener('pointerup', cancel);
    box.addEventListener('pointerleave', cancel);
    box.addEventListener('click', (e) => {
      const sb = e.target.closest('[data-sortby]');
      if (sb) { e.stopPropagation(); const k = sb.dataset.sortby; if (lib.settings.sort === k) lib.settings.sortDir = -(lib.settings.sortDir || 1); else { lib.settings.sort = k; lib.settings.sortDir = 1; } persist(); const tb = box.closest('.bm-view') && $('.bm-toolbar', box.closest('.bm-view')); if (tb && tb._draw) { const s2 = $('.bm-sort', tb); if (s2) s2.value = lib.settings.sort; tb._draw(); } return; }
      const r = e.target.closest('.bm-song');
      if (!r || e.target.closest('[data-act], a')) return;
      e.stopPropagation();
      if (pressed) { pressed = false; return; }
      select(box, +r.dataset.i, e.ctrlKey || e.metaKey, e.shiftKey);
    });
    box.addEventListener('dblclick', (e) => {
      const r = e.target.closest('.bm-song');
      if (!r || e.target.closest('[data-act], a') || pressed) return;
      const x = list[+r.dataset.i];
      if (x && state && state.has && state.url === x.url) { if (!state.playing) togglePlay(); return; }  // the song that plays: keeps playing (it paused before)
      playList(list, +r.dataset.i);
    });
    box.addEventListener('contextmenu', (e) => {
      const r = e.target.closest('.bm-song');
      if (!r) return;
      e.preventDefault();
      cancel();
      const i = +r.dataset.i;
      if (!(selList === box && sel.has(i))) select(box, i, false, false);
      if (sel.size > 1) selMenu(e); else songMenu(e, list[i], opts);
    });
    let from = -1;
    box.addEventListener('dragstart', (e) => {
      cancel();
      const r = e.target.closest('.bm-song');
      if (!r) return;
      from = +r.dataset.i;
      const urls = selList === box && sel.has(from) ? selected().map((x) => x.url) : [list[from].url];
      e.dataTransfer.setData('text/bm-songs', JSON.stringify(urls));
      e.dataTransfer.effectAllowed = 'copyMove';
      r.classList.add('drag');
    });
    box.addEventListener('dragend', () => $$('.drag, .over', box).forEach((x) => x.classList.remove('drag', 'over')));
    if (opts.reorder && opts.pl) {
      box.addEventListener('dragover', (e) => { if (from < 0) return; e.preventDefault(); $$('.over', box).forEach((x) => x.classList.remove('over')); const r = e.target.closest('.bm-song'); if (r) r.classList.add('over'); });
      box.addEventListener('drop', (e) => {
        const r = e.target.closest('.bm-song');
        if (!r || from < 0) return;
        e.preventDefault();
        const to = +r.dataset.i;
        if (to !== from) { const urls = list.map((x) => x.url); change(T('Reihenfolge geändert'), () => { const [m] = urls.splice(from, 1); urls.splice(to, 0, m); opts.pl.items = urls; lib.settings.sort = 'custom'; }, { redraw: true }); }
        from = -1;
      });
    }
    queueCovers(list);
    return box;
  }
  const tags = (x) => `${x.smart ? ' <em class="smart">✦ NEU</em>' : ''}${x.live ? ' <em>LIVE</em>' : ''}${isYT(x.url) ? ' <em class="yt">YOUTUBE</em>' : ''}`;
  const artistLink = (a) => (a ? `<a class="bm-alink" data-go="artist" data-id="${esc(a)}">${esc(a)}</a>` : '');
  function updateRows(urls) {  // a rename / new cover shows at once – no reload
    for (const u of urls) {
      const x = byUrl(u);
      if (!x) continue;
      $$(`.bm-song[data-url="${CSS.escape(u)}"]`, root).forEach((r) => {
        const tt = $('.bm-tt', r);
        if (tt) tt.innerHTML = esc(x.title) + tags(x);
        $$('.bm-ar, .bm-sub', r).forEach((a) => { a.innerHTML = artistLink(x.artist); });
        const art = $('.bm-art', r);
        if (art && x.art) art.innerHTML = `<img src="${esc(x.art)}" alt="">`;
        const list = r.closest('.bm-list');
        if (list && list._list) list._list[+r.dataset.i] = x;
      });
    }
    if (state && urls.includes(state.url)) lastUrl = '';
  }
  function select(box, i, toggle, range) {
    closeMenu();
    if (selList !== box) { clearSel(); selList = box; }
    if (range && anchor >= 0) { const [a, b] = [Math.min(anchor, i), Math.max(anchor, i)]; if (!toggle) sel.clear(); for (let k = a; k <= b; k++) sel.add(k); }
    else if (toggle) { if (sel.has(i)) sel.delete(i); else sel.add(i); anchor = i; }
    else { sel.clear(); sel.add(i); anchor = i; }
    $$('.bm-song', box).forEach((r) => r.classList.toggle('sel', sel.has(+r.dataset.i)));
    selBar();
  }
  function clearSel() { if (selList) $$('.bm-song.sel', selList).forEach((r) => r.classList.remove('sel')); sel = new Set(); selList = null; anchor = -1; selBar(); }
  const selected = () => (selList ? [...sel].sort((a, b) => a - b).map((i) => selList._list[i]).filter(Boolean) : []);
  function selBar() {
    const b = root && $('.bm-selbar', root);
    if (!b) return;
    const n = sel.size;
    b.classList.toggle('show', n > 1);
    if (n > 1) b.innerHTML = `<b>${n} ${esc(T('ausgewählt'))}</b>
      <button class="bm-btn acc" data-act="selplay">${IC.play}<span>${esc(T('Abspielen'))}</span></button>
      <button class="bm-btn" data-act="selmenu">${IC.plus}<span>${esc(T('In Playlist'))}</span></button>
      <button class="bm-btn" data-act="sellike">${IC.heart}<span>${esc(T('Lieblingssongs'))}</span></button>
      <button class="bm-btn danger" data-act="seldel">${IC.trash}<span>${esc(T('Löschen'))}</span></button>
      <button class="bm-iconbtn" data-act="selclear" title="${esc(T('Abwählen'))}">${IC.x}</button>`;
  }

  // ---- covers + song infos (iTunes): his own picture, the file's cover, or the real album cover ----------
  const coverQ = [];
  let coverBusy = false;
  function queueCovers(list) {
    if (!lib.settings.autoCovers) return;
    for (const x of list) if (!x.art && !x.live && x.title && isFile(x.url) && !(x.url in lib.covers) && !coverQ.includes(x.url)) coverQ.push(x.url);
    pumpCovers();
  }
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9äöüßçğışéèáàñ]/g, '');
  async function itunesSong(x) {
    const term = [x.artist, x.title].filter(Boolean).join(' ').replace(/\(.*?\)|\[.*?\]|official|video|audio|lyrics/gi, ' ').trim();
    const d = await getJson(`https://itunes.apple.com/search?${new URLSearchParams({ term, entity: 'song', limit: '10' })}`);
    const plain = (r) => (/remix|live|karaoke|instrumental|cover|sped up|slowed/i.test(`${r.trackName} ${r.collectionName}`) && !/remix|live/i.test(x.title) ? 1 : 0);
    return (d.results || []).sort((a, b) => plain(a) - plain(b)).find((r) => norm(r.trackName) && (norm(x.title).includes(norm(r.trackName)) || norm(r.trackName).includes(norm(x.title))) &&
      (!x.artist || norm(r.artistName).includes(norm(x.artist).slice(0, 6)) || norm(x.artist).includes(norm(r.artistName).slice(0, 6))));
  }
  async function pumpCovers() {
    if (coverBusy) return;
    coverBusy = true;
    while (coverQ.length) {
      const url = coverQ.shift();
      const x = byUrl(url);
      if (!x || url in lib.covers) continue;
      let art = '';
      try {
        const hit = await itunesSong(x);
        if (hit) {
          if (hit.artworkUrl100) art = hit.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.');
          if (lib.settings.autoInfo) { lib.meta.songs[url] = { album: hit.collectionName || '', genre: hit.primaryGenreName || '' }; if (!x.artist && hit.artistName) lib.artists[url] = hit.artistName; }
        }
      } catch { await sleep(1500); }
      lib.covers[url] = art;
      if (art) updateRows([url]);
      persist();
      await sleep(300);
    }
    coverBusy = false;
  }
  let enrichT = 0;
  function enrichIdle() {  // song infos + artist pictures in the background, a few per minute
    clearTimeout(enrichT);
    enrichT = setTimeout(async () => {
      queueCovers(allSongs().filter((x) => isFile(x.url)).slice(0, 400));
      const arts = [...new Set(allSongs().map((x) => x.artist).filter(Boolean))].filter((a) => !lib.meta.artists[a.toLowerCase()]).slice(0, 6);
      for (const a of arts) { await artistInfo(a); await sleep(800); }
    }, 2500);
  }
  function pickCover(x) {
    const inp = Object.assign(el('input'), { type: 'file', accept: 'image/*' });
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const img = await createImageBitmap(f);
      const side = Math.min(img.width, img.height), c = Object.assign(document.createElement('canvas'), { width: 600, height: 600 });
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 600, 600);
      const data = c.toDataURL('image/jpeg', 0.9);
      change(T('Cover geändert'), () => { lib.covers[x.url] = data; });
      updateRows([x.url]);
    };
    inp.click();
  }

  // ---- radio + free music ---------------------------------------------------------------------------------
  const RB = 'https://de1.api.radio-browser.info/json';
  async function radioList(q) {
    let d = q ? await getJson(`${RB}/stations/search?name=${encodeURIComponent(q)}&limit=80&hidebroken=true&order=clickcount&reverse=true`) : await getJson(`${RB}/stations/topclick/80?hidebroken=true`);
    if (q && !d.length) d = await getJson(`${RB}/stations/search?tag=${encodeURIComponent(q)}&limit=80&hidebroken=true&order=clickcount&reverse=true`);
    if (q && !d.length) d = await getJson(`${RB}/stations/search?country=${encodeURIComponent(q)}&limit=80&hidebroken=true&order=clickcount&reverse=true`);
    return d.filter((x) => /^https?:\/\//.test(x.url_resolved || x.url)).map((x) => song({
      url: x.url_resolved || x.url, title: x.name.trim(), artist: [x.country, (x.tags || '').split(',').slice(0, 3).join(', ')].filter(Boolean).join(' · '),
      art: /^https:\/\//.test(x.favicon || '') ? x.favicon : '', live: true }));
  }
  async function freeList(q) {
    const p = new URLSearchParams({ f: 'json', limit: '60', sort: q ? 'rank' : 'date' });
    if (q) p.set('search', q); else p.set('tags', 'editorial_pick');
    const d = await getJson(`https://ccmixter.org/api/query?${p}`);
    return d.map((u) => { const f = (u.files || []).find((x) => /\.mp3$/i.test(x.download_url || '')) || {}; const [m, s] = String((f.file_format_info || {}).ps || '0:0').split(':').map(Number);
      return song({ url: f.download_url || '', title: u.upload_name, artist: u.user_name, art: '', dur: (m || 0) * 60 + (s || 0) }); }).filter((x) => /^https:\/\//.test(x.url));
  }
  function webView(v, title, sub, fetcher, ph) {
    header(v, title, sub);
    const tb = el('div', 'bm-toolbar');
    tb.innerHTML = `<label class="bm-filterwrap">${IC.search}<input class="bm-filter" type="search" placeholder="${esc(ph)}"></label>`;
    v.append(tb);
    const holder = el('div');
    v.append(holder);
    let tm = 0;
    const draw = async () => {
      holder.innerHTML = `<div class="bm-loading"><i></i><i></i><i></i></div>`;
      try {
        let list = await fetcher($('.bm-filter', tb).value.trim());
        if (fetcher === radioList && !$('.bm-filter', tb).value.trim()) list = [...lib.stations.map(song), ...list.filter((x) => !lib.stations.some((y) => y.url === x.url))];
        holder.replaceChildren(list.length ? songList(list, { from: 'web' }) : Object.assign(el('p', 'bm-hint'), { textContent: T('Nichts gefunden.') }));
      } catch (e) { holder.innerHTML = `<div class="bm-empty"><b>${esc(T('Keine Verbindung'))}</b><p>${esc(e.message)}</p></div>`; }
    };
    $('.bm-filter', tb).addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 380); });
    draw();
  }
  const viewRadio = (v) => webView(v, T('Radio'), T('Zehntausende Live-Sender – ohne Konto'), radioList, T('Sender, Genre oder Land …'));
  const viewFree = (v) => webView(v, T('Freie Musik'), T('Songs, die man frei hören darf (Creative Commons)'), freeList, T('z. B. piano, lofi, rock …'));

  // ---- listening stats ---------------------------------------------------------------------------------
  function statsInto(v) {
    const sx = lib.stats, total = Object.values(sx.secs).reduce((a, b) => a + b, 0), plays = Object.values(sx.plays).reduce((a, b) => a + b, 0);
    const top = Object.entries(sx.plays).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([u]) => byUrl(u)).filter(Boolean);
    const arts = {};
    for (const [u, secs] of Object.entries(sx.secs)) { const x = byUrl(u); if (x && x.artist) arts[x.artist] = (arts[x.artist] || 0) + secs; }
    const topA = Object.entries(arts).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const days = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return [d, sx.days[d] || 0]; });
    const maxD = Math.max(60, ...days.map((d) => d[1]));
    const cards = el('div', 'bm-statcards');
    cards.innerHTML = `<div><small>${esc(T('Gesamte Hörzeit'))}</small><b>${hrs(total)}</b></div><div><small>${esc(T('Gespielte Songs'))}</small><b>${plays}</b></div>
      <div><small>${esc(T('Verschiedene Songs'))}</small><b>${Object.keys(sx.plays).length}</b></div><div><small>${esc(T('Ø pro Tag (14 Tage)'))}</small><b>${hrs(days.reduce((a, d) => a + d[1], 0) / 14)}</b></div>`;
    v.append(cards);
    const chart = el('div', 'bm-chart');
    chart.innerHTML = days.map(([d, s], i) => `<div class="bm-barcol" title="${d}: ${hrs(s)}"><i style="--v:${s / maxD};--i:${i}"></i><small>${d.slice(8)}.</small></div>`).join('');
    v.append(el('h2', 'bm-h2', T('Letzte 14 Tage')), chart);
    if (top.length) { v.append(el('h2', 'bm-h2', T('Top 10 Songs'))); v.append(songList(top, { from: 'top', plays: true })); }
    if (topA.length) {
      v.append(el('h2', 'bm-h2', T('Meistgehörte Künstler')));
      const ul = el('div', 'bm-topa');
      ul.innerHTML = topA.map(([a, secs], i) => `<button data-go="artist" data-id="${esc(a)}"><span>${i + 1}</span><b>${esc(a)}</b><small>${hrs(secs)}</small><i style="--v:${secs / topA[0][1]}"></i></button>`).join('');
      v.append(ul);
    }
    const row = el('div', 'bm-row');
    row.innerHTML = `<button class="bm-btn" data-act="statsexport">${IC.down}<span>${esc(T('Exportieren'))}</span></button><button class="bm-btn danger" data-act="statsreset">${IC.trash}<span>${esc(T('Zurücksetzen'))}</span></button>`;
    v.append(row);
  }
  let lastTick = 0, lastCountUrl = '', lastStatSave = Date.now();
  function countListening(s) {  // seconds per song, per day and per week; a play counts after 30 s (or half)
    const now = Date.now();
    const dt = lastTick ? Math.min(2, (now - lastTick) / 1000) : 0;
    lastTick = now;
    if (!s || !s.has || !s.playing || s.live) return;
    const sx = lib.stats, wk = weekKey();
    sx.secs[s.url] = (sx.secs[s.url] || 0) + dt;
    sx.days[today()] = (sx.days[today()] || 0) + dt;
    sx.wk[wk] = sx.wk[wk] || {};
    sx.wk[wk][s.url] = (sx.wk[wk][s.url] || 0) + dt;
    lib.lastPlayed[s.url] = now;
    if (lastCountUrl !== s.url && s.pos > Math.min(30, (s.dur || 60) / 2)) {
      lastCountUrl = s.url;
      sx.plays[s.url] = (sx.plays[s.url] || 0) + 1;
      const keys = Object.keys(sx.wk).sort();
      while (keys.length > 10) delete sx.wk[keys.shift()];
      persist();
    } else if (now - lastStatSave > 30000) { lastStatSave = now; persist(); }
  }

  // ---- settings: tabs, the lists that moved here, and what the app can do -----------------------------
  const STABS = [['general', 'Allgemein', 'gear'], ['analyze', 'Analyze', 'spark'], ['extras', 'Extras', 'radio'], ['library', 'Bibliothek', 'library'], ['stats', 'Statistik', 'stats'], ['play', 'Wiedergabe & Ton', 'vol'],
    ['lyrics', 'Lyrics & Infos', 'lyrics'], ['youtube', 'YouTube', 'yt'], ['window', 'Fenster & Knopf', 'hide'], ['lang', 'Sprache', 'info'], ['features', 'Funktionen', 'spark'], ['tools', 'B Tools', 'folder']];
  let stab = 'general';
  function viewSettings(v, tab) {
    if (tab) stab = tab;
    header(v, T('Einstellungen'), T('Das Aussehen stellst du oben rechts unter „Look“ ein.'));
    const tabs = el('div', 'bm-stabs');
    tabs.innerHTML = STABS.filter(([k]) => !(APP.web && ['window', 'tools', 'extras'].includes(k))).map(([k, l, ic]) => `<button class="bm-stab${stab === k ? ' on' : ''}" data-stab="${k}"><span class="bm-ic">${IC[ic]}</span>${esc(T(l))}</button>`).join('');
    v.append(tabs);
    tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-stab]'); if (b) { e.stopPropagation(); stab = b.dataset.stab; route('settings', null, true); } });
    const s = lib.settings;
    const sec = (title, html) => { const c = el('section', 'bm-set'); c.innerHTML = (title ? `<h3>${esc(title)}</h3>` : '') + html; v.append(c); return c; };
    const sw = (k, label, sub) => `<label class="bm-sw"><span><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`;
    const rg = (k, label, min, max, stepv, unit) => `<label class="bm-rg"><span><b>${esc(label)}</b><output>${k === 'volume' ? Math.round(s[k] * 100) + '%' : s[k] + unit}</output></span><input type="range" data-set="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${stepv}" value="${s[k]}"></label>`;
    if (stab === 'analyze') analyzeInto(v, sec);
    else if (stab === 'extras') { extrasInto(v, sec, sw); recogRgbInto(sec, sw); }
    else if (stab === 'general') {
      const az = sec('', `<div class="bm-azcta"><span class="bm-ai">${IC.spark}</span><div><b>Analyze</b><small>${esc(T('Hol deine Playlists und Lieblingssongs von Spotify, Apple Music, YouTube Music, Deezer und allen anderen – gleiche Songs, gleiche Reihenfolge.'))}</small></div><button class="bm-btn acc" data-stab="analyze">Analyze</button></div>`);
      syncCard(sec);
      cleanupCard(sec);
      az.addEventListener('click', (e) => { if (e.target.closest('[data-stab]')) { e.stopPropagation(); stab = 'analyze'; route('settings', null, true); } });
      const off = lib.settings.navOff || [];
      const navSec = sec(T('Seitenleiste'), `<p class="bm-hint">${esc(T('Start, Bibliothek, Lieblingssongs und Einstellungen sind immer da. Alles andere kannst du ausblenden.'))}</p>
        ${Object.keys(NAV).map((k) => `<label class="bm-sw"><span><b>${esc(T(NAV[k][0]))}</b>${NAV_MAIN.includes(k) ? `<small>${esc(T('Immer an'))}</small>` : ''}</span><input type="checkbox" data-navkey="${k}" ${NAV_MAIN.includes(k) ? 'checked disabled' : off.includes(k) ? '' : 'checked'}><i></i></label>`).join('')}`);
      navSec.addEventListener('change', (e) => {
        const k = e.target.dataset.navkey;
        if (!k || NAV_MAIN.includes(k)) return;
        const o = new Set(lib.settings.navOff || []);
        if (e.target.checked) o.delete(k); else o.add(k);
        lib.settings.navOff = [...o];
        persist();
        renderSide();
      });
      sec(T('Du'), `<label class="bm-sw"><span><b>${esc(T('Dein Name'))}</b><small>${esc(T('Für die Begrüßung und „Für …“ auf der Startseite.'))}</small></span><input class="bm-keyin" type="text" data-set="userName" value="${esc(s.userName || '')}"></label>`);
      sec(T('Musik-Ordner'), `<p class="bm-hint">${esc(T('Importierte und hineingezogene Songs landen hier:'))}<br><b>${esc(s.importDir || '…')}</b></p>
        <div class="bm-row"><button class="bm-btn acc" data-act="openimport">${IC.folder}<span>${esc(T('Musik-Ordner öffnen'))}</span></button><button class="bm-btn" data-act="pickimport">${esc(T('Ordner ändern'))}</button><button class="bm-btn" data-act="importfiles">${IC.down}<span>${esc(T('Songs importieren'))}</span></button></div>
        <p class="bm-hint">${esc(T('Diese Ordner liest B Music außerdem ein:'))}</p>
        <div class="bm-folders">${folders.map((f, i) => `<span class="bm-chip" title="${esc(f)}">${esc(f.split('\\').pop() || f)}${i ? `<b data-act="rmfolder" data-f="${esc(f)}">${IC.x}</b>` : ''}</span>`).join('')}</div>
        <div class="bm-row"><button class="bm-btn" data-act="addfolder">${IC.folder}<span>${esc(T('Ordner hinzufügen'))}</span></button><button class="bm-btn" data-act="rescan">${esc(T('Neu einlesen'))}</button></div>`);
      sec(T('Formate'), `<p class="bm-hint">${esc(T('MP3, M4A, AAC, FLAC, WAV, WMA und ALAC spielen direkt. OGG, OPUS, AIFF, APE, WV und Videos (MP4, MKV, MOV, WEBM …) wandelt B Music beim Import automatisch um – nur der Ton, in bester Qualität.'))}</p>`);
    } else if (stab === 'library') {
      const det = (title, n, open, fill) => { const d = el('details', 'bm-det'); d.open = open; d.innerHTML = `<summary><b>${esc(title)}</b><small>${n}</small></summary>`; const body = el('div'); d.append(body); d.addEventListener('toggle', () => { if (d.open && !body.childElementCount) fill(body); }); if (open) fill(body); v.append(d); };
      det(T('Zuletzt gespielt'), lib.recent.length, true, (b) => b.append(songList(lib.recent.map(byUrl).filter(Boolean).slice(0, 60), { from: 'recent' })));
      det(T('Neu hinzugefügt'), Math.min(100, allSongs().length), false, (b) => b.append(songList(sorted(allSongs(), 'new', 1).slice(0, 100), { from: 'new' })));
      det(T('Häufig gespielt'), Object.keys(lib.stats.plays).length, false, (b) => b.append(songList(sorted(allSongs().filter((x) => lib.stats.plays[x.url]), 'plays', 1).slice(0, 100), { from: 'top', plays: true })));
      const byArt = {};
      for (const x of allSongs()) if (x.artist) (byArt[x.artist] = byArt[x.artist] || []).push(x);
      det(T('Künstler'), Object.keys(byArt).length, false, (b) => {
        const g = el('div', 'bm-artrow wrap');
        g.innerHTML = Object.entries(byArt).sort((a, b2) => b2[1].length - a[1].length).map(([a, l]) => `<button class="bm-artist" data-go="artist" data-id="${esc(a)}"><span class="bm-artistpic" data-artpic="${esc(a)}" style="--h:${hue(a)}"><i>${esc(a.slice(0, 1).toUpperCase())}</i></span><b>${esc(a)}</b><small>${l.length} ${esc(T('Songs'))}</small></button>`).join('');
        b.append(g);
        paintArtistPics(g);
      });
      det(T('Zuletzt gelöscht'), (lib.deleted || []).length, false, (b) => {
        b.innerHTML = (lib.deleted || []).length
          ? `<p class="bm-hint">${esc(T('Nur die Namen – die Lieder selbst sind weg. So weißt du, was du wieder importieren kannst.'))}</p>
             <div class="bm-dellist">${lib.deleted.slice(0, 150).map((x) => `<div><b>${esc(x.title)}</b><span>${esc(x.artist || '')}</span><small>${esc(T(x.kind))} · ${new Date(x.at).toLocaleDateString()}</small></div>`).join('')}</div>
             <div class="bm-row"><button class="bm-btn acc" data-act="importfiles">${IC.down}<span>${esc(T('Wieder importieren …'))}</span></button><button class="bm-btn" data-act="clearDeleted">${esc(T('Liste leeren'))}</button></div>`
          : `<p class="bm-hint">${esc(T('Noch nichts gelöscht. Gelöschte Songs erscheinen hier mit Namen, damit du sie wieder findest.'))}</p>`;
      });
      if (lib.hidden.length) det(T('Versteckte Songs'), lib.hidden.length, false, (b) => { b.innerHTML = `<button class="bm-btn" data-act="unhide">${esc(T('Alle wieder einblenden'))}</button>`; });
    } else if (stab === 'stats') {
      if (fx('wrapped')) { const wb = el('button', 'bm-wbanner'); wb.dataset.go = 'wrapped'; wb.innerHTML = `<span>${IC.spark}</span><div><b>${esc(T('Dein Jahr {y}', { y: new Date().getFullYear() }))}</b><small>${esc(T('Dein Rückblick ansehen'))}</small></div>${IC.next}`; v.append(wb); }
      statsInto(v);
    }
    else if (stab === 'play') {
      sec(T('Ton'), rg('volume', T('Lautstärke'), 0, 1, 0.01, '') + rg('rate', T('Tempo'), 0.5, 2, 0.05, '×') + rg('skip', T('Sprung zurück / vor'), 5, 30, 5, ' s')
        + `<p class="bm-hint">${esc(T('Gespielt wird immer in der Originalqualität der Datei, über deinen Windows-Standardlautsprecher – wechselst du ihn in Windows, folgt B Music beim nächsten Lied.'))}</p>`);
      if (fx('radio')) sec(T('Endlos-Radio'), sw('autoRadio', T('Nach der Liste ähnliche Songs spielen'), T('Statt Stille: Songs wie der letzte, aus deinem Geschmack. Gilt, wenn Wiederholen aus ist.')));
      if (fx('eq')) eqInto(sec);
      sec(T('Am Ende'), `<label class="bm-sw"><span><b>${esc(T('Wenn die Liste zu Ende ist'))}</b><small>${esc(T('Wiederholen-Knopf: aus = stoppen, ein = von vorne, 1 = ein Lied.'))}</small></span><select class="bm-sort" data-set="repeat">${[['off', 'Stoppen'], ['context', 'Von vorne'], ['track', 'Lied wiederholen']].map(([k, l]) => `<option value="${k}" ${s.repeat === k ? 'selected' : ''}>${esc(T(l))}</option>`).join('')}</select></label>`);
      sec(T('Einschlaf-Timer'), `<div class="bm-row">${[0, 15, 30, 45, 60, 90].map((m) => `<button class="bm-chip2${sleepMin === m ? ' on' : ''}" data-sleep="${m}">${m ? `${m} min` : esc(T('Aus'))}</button>`).join('')}</div><p class="bm-hint">${sleepAt ? esc(T('Pausiert um {t}', { t: new Date(sleepAt).toLocaleTimeString().slice(0, 5) })) : ''}</p>`);
    } else if (stab === 'lyrics') {
      sec(T('Lyrics'), sw('autoLyrics', T('Lyrics automatisch laden'), T('Synchron von LRCLIB; sonst sucht B Music sie im Internet (lyrics.ovh).')) + sw('bgLyrics', T('Im Hintergrund vorladen'), T('Holt die Lyrics deiner Bibliothek nach und nach, damit sie sofort da sind.')) + rg('lyricSize', T('Schriftgröße der Lyrics'), 16, 44, 1, 'px')
        + `<p class="bm-hint">${esc(T('KI-Transkription aus dem Ton gibt es (noch) nicht – sie würde einen großen Sprach-Erkenner auf deinem PC brauchen. B Music erfindet keine Texte.'))}</p>`);
      sec(T('Cover und Song-Infos'), sw('autoCovers', T('Echte Albumcover suchen'), T('Über die iTunes-Suche – nur passende, nie zufällige Bilder')) + sw('autoInfo', T('Song-Infos ergänzen'), T('Album, Genre und fehlender Interpret aus dem Internet')));
    } else if (stab === 'youtube') {
      sec('YouTube', `<p class="bm-hint">${esc(T('YouTube-Songs laufen in YouTubes eigenem Player (erlaubt, kein Download, kein Rippen). Links gehen immer. Für die Suche, Künstler-Hits und Alben braucht YouTube deinen eigenen kostenlosen Schlüssel.'))}</p>
        <label class="bm-sw"><span><b>${esc(T('YouTube-Schlüssel (API-Key)'))}</b><small>${esc(T('Bleibt nur auf deinem PC.'))}</small></span><input class="bm-keyin" type="password" data-set="ytKey" value="${esc(s.ytKey || '')}" placeholder="AIza…"></label>
        <div class="bm-row"><button class="bm-btn" data-act="ytkeyhelp">${esc(T('Schlüssel holen (Google)'))}</button><button class="bm-btn" data-act="yttest">${esc(T('Schlüssel testen'))}</button></div>
        <ol class="bm-steps"><li>${esc(T('„Schlüssel holen“ öffnet Google Cloud – mit deinem Google-Konto anmelden.'))}</li><li>${esc(T('„YouTube Data API v3“ aktivieren, dann Anmeldedaten → API-Schlüssel erstellen.'))}</li><li>${esc(T('Den Schlüssel hier einfügen.'))}</li></ol>`);
      sec(T('Nur Musik'), sw('ytVideo', T('YouTube-Video zeigen'), T('Aus = du hörst nur den Song, kein Video-Fenster. An = das kleine YouTube-Fenster unten rechts.')));
      const left = ytLeft(), used = 10000 - left;
      sec(T('Tageslimit von YouTube'), `<div class="bm-quota"><i style="--v:${Math.min(1, used / 10000)}"></i></div>
        <p class="bm-hint">${esc(T('Heute verbraucht: {u} von 10 000 – noch etwa {n} neue Songs oder Suchen. Neu ab 9 Uhr morgens.', { u: num(used), n: Math.floor(left / 100) }))}</p>
        <p class="bm-hint">${esc(T('Google gibt jedem kostenlosen Schlüssel 10 000 Einheiten pro Tag – unbegrenzt geht nicht. B Music spart: Songs-Suche über Deezer (kostet nichts), jeder gefundene Song wird für immer gemerkt ({k} schon), ganze Alben mit einer Suche. Mehr gibt es nur, wenn Google es auf Antrag erlaubt.', { k: num(Object.keys(lib.ytmap).length) }))}</p>`);
    } else if (stab === 'window') {
      sec(T('Fenster'), sw('autoHide', T('Beim Wegklicken in den Knopf verschwinden'), T('Aus (Standard): B Music bleibt offen, wenn du woanders hinklickst. An: es schrumpft dann in den schwebenden Knopf.')));
      sec(T('Knöpfe oben'), sw('tbLook', T('Look'), '') + sw('tbMin', T('Minimieren (–)'), '') + sw('tbBtnOff', T('Knopf ausblenden (rot)'), '')
        + `<div class="bm-row"><button class="bm-btn" data-act="look">${esc(T('Look öffnen'))}</button></div>`);
      sec(T('Schwebender Knopf'), `<p class="bm-hint">${esc(T('Der Knopf ist nur da, solange B Music offen ist. Klick = B Music in den Knopf / zurück. Halten = Song erkennen. Der Mini-Player am Knopf kommt nur, wenn B Music im Knopf ist. Aussehen: Look → Knopf.'))}</p>
        <div class="bm-row"><button class="bm-btn acc" data-act="lookknopf">${esc(T('Knopf-Look öffnen'))}</button><button class="bm-btn" data-act="btnshow">${esc(T('Knopf anzeigen'))}</button></div>`);
    } else if (stab === 'lang') {
      sec(T('Sprache der App'), `<p class="bm-hint">${esc(T('Ändert nur die Texte von B Music – nie Songs, Künstler oder deine Namen.'))}</p>
        <div class="bm-langs">${[['auto', 'Automatisch (Windows)'], ['de', 'Deutsch'], ['en', 'English'], ['tr', 'Türkçe'], ['es', 'Español'], ['fr', 'Français'], ['ru', 'Русский']]
          .map(([k, l]) => `<button class="bm-chip2${(k === 'auto' ? langAuto : !langAuto && LANG === k) ? ' on' : ''}" data-lang="${k}">${esc(l)}</button>`).join('')}</div>`);
    } else if (stab === 'features') {
      const F = [['spark', 'Dein Musikgeschmack', 'Jede Woche neue Mixe aus dem, was du wirklich hörst – ausgewertet auf deinem PC.'],
        ['user', 'Künstlerseiten', 'Klick auf einen Namen: Bild, Fans, Biografie, beliebte Songs, Alben und ähnliche Künstler.'],
        ['yt', 'YouTube', 'Suchen und abspielen im offiziellen YouTube-Player, Links einfügen, Songs zur Bibliothek.'],
        ['drop', 'Alles reinziehen', 'Musik- und Videodateien ins Fenster ziehen – jedes Format, automatisch umgewandelt.'],
        ['lyrics', 'Synchrone Lyrics', 'Laufen mit, Zeile anklicken springt hin, eine Zeile immer unter dem Titel; Suche im Hintergrund.'],
        ['hide', 'Verschwinden in den Knopf', 'Wegklicken oder „In den Knopf“ – B Music schrumpft weich in den schwebenden Knopf.'],
        ['look', 'Look-Panel', 'Themes wie Satanic, Cyberpunk, Vaporwave, Leuchtschrift, Glas, Live-Wallpaper als Hintergrund.'],
        ['heart', 'Gedrückt halten', '1 Sekunde auf einen Song = Lieblingssong. Einträge links gedrückt halten und ziehen = sortieren.'],
        ['library', 'Ordnung', 'Spalten anklicken zum Sortieren (A–Z), Filter, Playlists mit Cover, Songs auf Playlists ziehen.'],
        ['queue', 'Warteschlange', 'Als Nächstes spielen, ans Ende, Lieder aus der Warteschlange entfernen.'],
        ['speed', 'Tempo und Sprünge', '0,5× bis 2×, ±5–30 s, Einschlaf-Timer, Lied wiederholen oder stoppen am Ende.'],
        ['stats', 'Statistik', 'Hörzeit, Top-Songs und Top-Künstler, 14-Tage-Verlauf, Export.'],
        ['undo', 'Rückgängig', 'Jede Änderung mit Strg+Z zurück, mit Strg+Y wieder her.'],
        ['trash', 'Zuletzt gelöscht', 'Gelöschte Songs bleiben als Namen in den Einstellungen, damit du sie wieder findest.'],
        ['radio', 'Radio und freie Musik', 'Zehntausende Sender und Creative-Commons-Songs ohne Konto.'],
        ['info', '6 Sprachen', 'Deutsch, English, Türkçe, Español, Français, Русский – live umschaltbar.']];
      const FXL = [['recs', 'Empfehlungen', 'Für dich gemacht, Discover Weekly, Hidden Gems, Stimmungen, Kürzlich entdeckt – aus deinem Hören gelernt.'],
        ['radio', 'Endlos-Radio', 'Ist eine Liste zu Ende, kommen automatisch ähnliche Songs.'],
        ['karaoke', 'Karaoke', 'Im großen Player: Zeile füllt sich Wort für Wort, mit Übersetzung.'],
        ['wrapped', 'Jahresrückblick', 'Deine Minuten, Top-Songs, Top-Künstler und dein Hörer-Typ.'],
        ['eq', 'Equalizer', 'Bass, Höhen und fertige Klang-Profile für deine eigenen Songs.'],
        ['spotify', 'Spotify mit 1 Klick', 'Analyze liest deine Spotify-Bibliothek direkt aus deinem Spotify (B-Look).'],
        ['remote', 'Handy, Party & Mithören', 'Fernbedienung, Wunschliste und Mithören übers WLAN – QR-Code scannen.'],
        ['beat', 'Beat-Wallpaper', 'Dein Live-Wallpaper pulsiert im Bass.'],
        ['dj', 'DJ-Übergänge', 'Weiches Überblenden zwischen deinen Songs.'],
        ['discord', 'Discord-Status', 'Discord zeigt, was du hörst.'],
        ['recognize', 'Song-Erkennung', '„Welcher Song ist das?“ – über PC-Ton oder Mikrofon.'],
        ['rgb', 'RGB-Licht', 'Corsair-Geräte leuchten in der Cover-Farbe und pulsieren im Bass.']];
      const fxs = sec(T('Funktionen an / aus'), FXL.map(([k, l, d]) => `<label class="bm-sw"><span><b>${esc(T(l))}</b><small>${esc(T(d))}</small></span><input type="checkbox" data-fxk="${k}" ${fx(k) ? 'checked' : ''}><i></i></label>`).join(''));
      fxs.addEventListener('change', (e) => { const k = e.target.dataset.fxk; if (!k) return; e.stopPropagation(); lib.settings.fx = { ...(lib.settings.fx || {}), [k]: e.target.checked }; if (k === 'eq') eqSend(); persist(); });
      if (fx('recs')) {
        const W = recW();
        const ws = sec(T('Empfehlungen feinstellen'), `<p class="bm-hint">${esc(T('Wie stark zählt was? Die Empfehlungen ändern sich sofort.'))}</p>${[['artist', 'Deine Künstler'], ['short', 'Was du gerade hörst'], ['genre', 'Deine Genres'], ['discovery', 'Neues entdecken'], ['pop', 'Beliebte Hits'], ['repeat', 'Wiederholungen vermeiden']].map(([k, l]) => `<label class="bm-rg"><span><b>${esc(T(l))}</b><output>${Math.round(W[k] * 100)}%</output></span><input type="range" min="0" max="2" step="0.05" value="${W[k]}" data-recw="${k}"></label>`).join('')}
          <div class="bm-row"><button class="bm-btn" data-act="retaste">${esc(T('Geschmack neu einrichten'))}</button><button class="bm-btn danger" data-act="forgettaste">${esc(T('Geschmacksprofil löschen'))}</button></div>
          <p class="bm-hint">${esc(T('B Music merkt sich {n} Hör-Ereignisse – nur auf deinem PC.', { n: num((lib.ev || []).length) }))}</p>`);
        ws.addEventListener('input', (e) => { const k = e.target.dataset.recw; if (!k) return; e.stopPropagation(); lib.settings.recW = { ...(lib.settings.recW || {}), [k]: +e.target.value }; e.target.previousElementSibling.querySelector('output').textContent = `${Math.round(e.target.value * 100)}%`; persist(); });
      }
      sec(T('Was B Music kann'), `<div class="bm-feats">${F.map(([ic, a, b]) => `<div><span>${IC[ic]}</span><b>${esc(T(a))}</b><small>${esc(T(b))}</small></div>`).join('')}</div>`);
    } else if (stab === 'tools') {
      if (APP.standalone) sec(T('B Music'), `<p class="bm-hint">${esc(T('B Music ist eine eigene App. Entfernen geht hier oder unter Windows → Apps.'))}</p>
        <div class="bm-row"><button class="bm-btn" data-act="quitapp">${esc(T('B Music beenden'))}</button><button class="bm-btn danger" data-act="uninstallapp">${IC.trash}<span>${esc(T('B Music deinstallieren'))}</span></button></div>`);
      else sec(T('B Tools'), `<p class="bm-hint">${esc(T('Installieren, reparieren, stoppen oder entfernen – für B Music und die anderen B-Tools.'))}</p>
        <div class="bm-row"><button class="bm-btn" data-act="opentools">${esc(T('B Tools öffnen'))}</button><button class="bm-btn danger" data-act="uninstallself">${IC.trash}<span>${esc(T('B Music deinstallieren'))}</span></button></div>`);
    }
    v.addEventListener('input', (e) => onSetting(e));
    v.addEventListener('change', (e) => { if (e.target.dataset.set && (e.target.tagName === 'SELECT' || e.target.type === 'text' || e.target.type === 'password')) onSetting(e); });
    v.addEventListener('click', (e) => {
      const l = e.target.closest('[data-lang]');
      if (l) { e.stopPropagation(); setLanguage(l.dataset.lang); return; }
      const sl = e.target.closest('[data-sleep]');
      if (sl) { e.stopPropagation(); setSleep(+sl.dataset.sleep); route('settings', null, true); }
    });
  }
  // ---- Analyze: his music from other apps – Spotify, Apple Music, YouTube Music, Deezer, SoundCloud, Tidal, Amazon …
  // Links, a copied song list or the apps' own export files; the same playlists in the same order with the same songs.
  // Songs that are on his PC stay his files, the others play through YouTube's official player (found when played).
  const AZ = { lists: [], busy: false, note: [] };
  const azPlat = [
    ['Spotify', '#1ed760', T('Playlist öffnen, in die Songliste klicken, Strg+A und Strg+C – dann hier Strg+V. Alles auf einmal: Spotify → Konto → Datenschutz → „Deine Daten herunterladen“, die Dateien YourLibrary.json und Playlist1.json hier hineinziehen.')],
    ['YouTube Music', '#ff0033', T('Link einer Playlist oder von Videos einfügen. Alles auf einmal: Google Takeout → YouTube → Playlists, die CSV-Dateien hier hineinziehen.')],
    ['Apple Music', '#fa2d48', T('In der Musik-App: Datei → Mediathek → Playlist exportieren (Text oder XML) und die Datei hier hineinziehen. Song- und Album-Links gehen auch.')],
    ['Deezer', '#a238ff', T('Link einer Playlist, eines Albums oder eines Songs einfügen.')],
    [T('Alle anderen'), '#8b5cf6', T('SoundCloud, Tidal, Amazon Music & Co.: mit einem Export-Dienst (z. B. TuneMyMusic oder Soundiiz) als CSV speichern und hineinziehen – oder einfach eine Liste „Künstler - Titel“ einfügen. M3U, XSPF und PLS gehen auch.')],
  ];

  // ---- Spotify, fully automatic (Analyze): his own sign-in (PKCE, no secret), then B Music reads his playlists,
  // liked songs and artists and builds playlists, "Lieblingssongs" and the taste (start, mixes) from them
  const spRedirect = () => (APP.web ? `${location.origin}${location.pathname}` : 'http://127.0.0.1:47863/callback');
  const spId = () => (lib.settings.spClientId || APP.keys.spClientId || '').trim();
  const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function spToken(body) {
    const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.access_token) throw new Error(d.error === 'invalid_client' ? 'client' : d.error_description || d.error || 'token');
    return d;
  }
  async function spLogin() {
    const verifier = b64u(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const state = b64u(crypto.getRandomValues(new Uint8Array(12)));
    const url = `https://accounts.spotify.com/authorize?${new URLSearchParams({ client_id: spId(), response_type: 'code', redirect_uri: spRedirect(), code_challenge_method: 'S256', code_challenge: challenge, state,
      scope: 'user-library-read playlist-read-private playlist-read-collaborative user-top-read user-follow-read' })}`;
    if (APP.web) { sessionStorage.setItem('bm.sp', JSON.stringify({ verifier, state })); location.href = url; return new Promise(() => {}); }
    const r = await mu('spAuth', { url });
    if (r.error) throw new Error(r.error);
    if (r.state !== state) throw new Error('state');
    const t = await spToken({ grant_type: 'authorization_code', code: r.code, redirect_uri: spRedirect(), client_id: spId(), code_verifier: verifier });
    lib.sp = { ...(lib.sp || {}), refresh: t.refresh_token, cid: spId() };
    persist();
    return t.access_token;
  }
  async function spAccess() {  // signed in before: quietly with the saved refresh token
    if (lib.sp && lib.sp.refresh && lib.sp.cid === spId()) {
      try { const t = await spToken({ grant_type: 'refresh_token', refresh_token: lib.sp.refresh, client_id: spId() }); if (t.refresh_token) lib.sp.refresh = t.refresh_token; persist(); return t.access_token; } catch { /* sign in again */ }
    }
    return spLogin();
  }
  async function spGet(tok, url) {
    for (let k = 0; k < 5; k++) {
      const r = await fetch(/^https:/.test(url) ? url : `https://api.spotify.com/v1${url}`, { headers: { Authorization: `Bearer ${tok}` } });
      if (r.status === 429) { await sleep(Math.min(10, +r.headers.get('Retry-After') || 2) * 1000); continue; }
      if (!r.ok) throw new Error(`sp${r.status}`);
      return r.json();
    }
    throw new Error('sp429');
  }
  async function spAll(tok, url, max) { const out = []; let next = url; while (next && out.length < max) { const d = await spGet(tok, next); out.push(...(d.items || [])); next = d.next; } return out.slice(0, max); }
  const spSong = (t) => {
    if (!t || !t.name || t.is_local) return null;
    const ar = (t.artists || []).map((a) => a.name).filter(Boolean), im = (t.album || {}).images || [];
    return { url: `ytq:${ar[0] || ''} - ${t.name}`, title: t.name, artist: ar[0] || '', art: (im[1] || im[0] || {}).url || '', dur: (t.duration_ms || 0) / 1000 };
  };
  async function spEmbed(id) {  // a public playlist's songs from Spotify's embed page (title + artists, no sign-in)
    try {
      const html = (await host('fetch', { url: `https://open.spotify.com/embed/playlist/${id}` })).text || '';
      const m = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
      const e = m ? JSON.parse(m[1]).props.pageProps.state.data.entity : null;
      return ((e && e.trackList) || []).map((t) => { const ar = String(t.subtitle || '').split(/,\s*/)[0].trim(); return t.title ? { url: `ytq:${ar} - ${t.title}`, title: t.title, artist: ar, art: '', dur: (t.duration || 0) / 1000 } : null; }).filter(Boolean);
    } catch { return []; }
  }
  async function spWebReturn() {  // the phone: Spotify sent us back with ?code=…
    const q = new URLSearchParams(location.search), code = q.get('code'), st = q.get('state');
    let p = null;
    try { p = JSON.parse(sessionStorage.getItem('bm.sp') || 'null'); } catch { /* none */ }
    if (!code && !q.get('error')) return;
    history.replaceState(null, '', location.pathname);
    sessionStorage.removeItem('bm.sp');
    if (!code || !p || p.state !== st) { toast(T('Abgebrochen.')); return; }
    try {
      const t2 = await spToken({ grant_type: 'authorization_code', code, redirect_uri: spRedirect(), client_id: spId(), code_verifier: p.verifier });
      lib.sp = { ...(lib.sp || {}), refresh: t2.refresh_token, cid: spId() };
      persist();
      toast(T('Verbunden – lese dein Spotify …'), false, true);
      const n = await spImport((m) => toast(m, false, true));
      toast(T('Spotify übernommen: {p} Playlists, {l} Lieblingssongs', { p: n.pl, l: n.liked }));
      route('home');
    } catch (e) { toast(`${T('Hat nicht geklappt')}: ${e.message}`); }
  }
  async function spImport(say) {
    const tok = await spAccess();
    say(T('Verbunden – lese dein Spotify …'));
    const me = await spGet(tok, '/me');
    const pls = await spAll(tok, '/me/playlists?limit=50', 300);
    say(T('Lieblingssongs …'));
    const liked = (await spAll(tok, '/me/tracks?limit=50', 3000)).map((i) => spSong(i.track)).filter(Boolean);
    let top = [], fol = [];
    try { top = (await spGet(tok, '/me/top/artists?limit=40&time_range=medium_term')).items || []; } catch { /* fine */ }
    try { fol = ((await spGet(tok, '/me/following?type=artist&limit=50')).artists || {}).items || []; } catch { /* fine */ }
    let nPl = 0, nSongs = 0;
    for (const p of pls) {
      if (!p || !p.id || !((p.items || p.tracks || {}).total)) continue;  // Spotify renamed "tracks" to "items" (2026)
      say(T('Playlist „{n}“ …', { n: p.name }));
      let songs = [];
      try { songs = (await spAll(tok, `/playlists/${p.id}/items?limit=100`, 3000)).map((i) => spSong(i.item || i.track)).filter(Boolean); }  // his own playlists
      catch { songs = await spEmbed(p.id); }  // playlists he follows: Spotify closes them to apps – its public embed page lists them
      if (!songs.length) continue;
      songs.forEach((x) => remember(x, 'pl'));
      let mine = lib.playlists.find((q) => q.sp === p.id);
      if (!mine) { mine = { id: uid(), name: p.name, items: [], sp: p.id }; lib.playlists.push(mine); }
      mine.name = p.name;
      mine.items = [...new Set(songs.map((x) => x.url))];  // same songs, same order as in Spotify
      const img = ((p.images || [])[0] || {}).url;
      if (img && (!mine.cover || /^https:/.test(mine.cover))) mine.cover = img;
      nPl++; nSongs += songs.length;
    }
    for (const x of liked) { remember(x, 'like'); if (!lib.likes.includes(x.url)) lib.likes.push(x.url); }
    // his taste: top artists first, then the artists of his liked songs, then the ones he follows
    const arts = [...top, ...fol];
    for (const a of arts) { const k = a.name.toLowerCase(), m = lib.meta.artists[k] || {}; if (!m.img && (a.images || []).length) m.img = (a.images[1] || a.images[0]).url; if (!m.genre && (a.genres || [])[0]) m.genre = a.genres[0]; lib.meta.artists[k] = m; }
    const gc = {}, la = {};
    arts.forEach((a) => (a.genres || []).forEach((g) => { gc[g] = (gc[g] || 0) + 1; }));
    liked.forEach((x) => { if (x.artist) la[x.artist] = (la[x.artist] || 0) + 1; });
    const names = [...new Set([...top.map((a) => a.name), ...Object.entries(la).sort((a, b) => b[1] - a[1]).map(([a]) => a), ...fol.map((a) => a.name)])].slice(0, 30);
    lib.profile = { ...(lib.profile || {}), artists: names, genres: Object.entries(gc).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([g]) => g), moods: (lib.profile || {}).moods || [], at: Date.now(), src: 'spotify' };
    for (const a of fol) if (!lib.follow.includes(a.name)) lib.follow.push(a.name);
    profCache = null; lib.meta.cand = null; mixCache = null;
    lib.sp = { ...(lib.sp || {}), user: me.display_name || me.id, last: Date.now(), counts: { pl: nPl, songs: nSongs, liked: liked.length, artists: names.length } };
    persist();
    renderSide();
    return lib.sp.counts;
  }
  function importPlaylists(src, lists, likes, say) {  // shared: lists -> B Music playlists (same order), likes -> Lieblingssongs, artists -> taste
    let nPl = 0, nSongs = 0;
    const ac = {};
    for (const L of lists) {
      if (!L.songs.length) continue;
      L.songs.forEach((x) => { remember(x, 'pl'); if (x.artist) ac[x.artist] = (ac[x.artist] || 0) + 1; });
      let mine = lib.playlists.find((q) => q.src === `${src}:${L.id}`);
      if (!mine) { mine = { id: uid(), name: L.name, items: [], src: `${src}:${L.id}` }; lib.playlists.push(mine); }
      mine.name = L.name;
      mine.items = [...new Set(L.songs.map((x) => x.url))];
      if (L.img && (!mine.cover || /^https:/.test(mine.cover))) mine.cover = L.img;
      nPl++; nSongs += L.songs.length;
    }
    for (const x of likes) { remember(x, 'like'); if (!lib.likes.includes(x.url)) lib.likes.push(x.url); if (x.artist) ac[x.artist] = (ac[x.artist] || 0) + 2; }
    const names = Object.entries(ac).sort((a, b) => b[1] - a[1]).map(([a]) => a).slice(0, 20);
    const old = (lib.profile || {}).artists || [];
    lib.profile = { ...(lib.profile || {}), artists: [...new Set([...old, ...names])].slice(0, 40), genres: (lib.profile || {}).genres || [], moods: (lib.profile || {}).moods || [], at: Date.now() };
    profCache = null; lib.meta.cand = null; mixCache = null;
    lib.imports = { ...(lib.imports || {}), [src]: { at: Date.now(), pl: nPl, songs: nSongs, liked: likes.length } };
    persist();
    renderSide();
    return lib.imports[src];
  }
  async function ytImport(link, say) {  // a YouTube / YouTube Music channel: all its public playlists
    let cid = (/channel\/(UC[\w-]{22})/.exec(link) || [])[1];
    const handle = (/@([\w.-]+)/.exec(link) || [])[1];
    if (!cid && handle) cid = (((await ytGet('channels', { part: 'id', forHandle: `@${handle}` }, 1)).items || [])[0] || {}).id;
    if (!cid) throw new Error(T('Diesen YouTube-Kanal finde ich nicht – kopiere den Link deines Kanals (youtube.com/@name).'));
    const lists = [];
    let page = '';
    do {
      const d = await ytGet('playlists', { part: 'snippet', channelId: cid, maxResults: '50', ...(page ? { pageToken: page } : {}) }, 1);
      for (const p of d.items || []) lists.push({ id: p.id, name: unent(p.snippet.title), img: ((p.snippet.thumbnails || {}).high || {}).url || '', songs: [] });
      page = d.nextPageToken || '';
    } while (page && lists.length < 200);
    for (const L of lists) {
      say(T('Playlist „{n}“ …', { n: L.name }));
      let pt = '';
      do {
        const d = await ytGet('playlistItems', { part: 'snippet', playlistId: L.id, maxResults: '50', ...(pt ? { pageToken: pt } : {}) }, 1);
        for (const it of d.items || []) { const v = (it.snippet.resourceId || {}).videoId; if (v && it.snippet.title !== 'Private video' && it.snippet.title !== 'Deleted video') L.songs.push({ url: `youtube:${v}`, title: unent(it.snippet.title), artist: unent(it.snippet.videoOwnerChannelTitle || '').replace(/ - Topic$/, ''), art: ((it.snippet.thumbnails || {}).high || {}).url || '' }); }
        pt = d.nextPageToken || '';
      } while (pt && L.songs.length < 2000);
    }
    return importPlaylists('youtube', lists, [], say);
  }
  async function dzImport(link, say) {  // a Deezer profile: all public playlists + favourite songs
    const uidz = (/profile\/(\d+)/.exec(link) || /^\s*(\d{3,})\s*$/.exec(link) || [])[1];
    if (!uidz) throw new Error(T('Kopiere den Link deines Deezer-Profils (deezer.com/…/profile/123…).'));
    const dz = (x) => ({ ...deezerSong(x), alb: '' });
    const pls = ((await getJson(`https://api.deezer.com/user/${uidz}/playlists?limit=200`)).data || []).filter((p) => !p.is_loved_track);
    const lists = [];
    for (const p of pls) {
      say(T('Playlist „{n}“ …', { n: p.title }));
      let songs = [];
      try { songs = ((await getJson(`https://api.deezer.com/playlist/${p.id}/tracks?limit=1000`)).data || []).map(dz); } catch { /* private */ }
      lists.push({ id: p.id, name: p.title, img: p.picture_xl || p.picture_big || '', songs });
    }
    let likes = [];
    try { likes = ((await getJson(`https://api.deezer.com/user/${uidz}/tracks?limit=2000`)).data || []).map(dz); } catch { /* private */ }
    return importPlaylists('deezer', lists, likes, say);
  }
  function otherAppsCard(sec) {
    const I = lib.imports || {};
    const box = sec(T('YouTube & Deezer – alles automatisch'), `<p class="bm-hint">${esc(T('Link deines YouTube-Kanals (youtube.com/@name) oder deines Deezer-Profils einfügen – B Music holt alle deine Playlists (und bei Deezer deine Lieblingssongs) und baut sie hier nach.'))}</p>
      <div class="bm-row"><input class="bm-keyin bm-oalink" type="text" placeholder="youtube.com/@… · deezer.com/profile/…"><button class="bm-btn acc" data-oa="go">${IC.spark}<span>${esc(T('Alles übernehmen'))}</span></button></div>
      <p class="bm-hint bm-oastat">${['youtube', 'deezer'].filter((k) => I[k]).map((k) => esc(T('{s}: {p} Playlists ({n} Songs), {l} Lieblingssongs', { s: k === 'youtube' ? 'YouTube' : 'Deezer', p: I[k].pl, n: I[k].songs, l: I[k].liked }))).join(' · ')}</p>
      <p class="bm-hint">${esc(T('Apple Music, SoundCloud, TIDAL & Co. lassen keine Apps an deine Bibliothek – dafür unten bei Analyze Links oder Export-Dateien einfügen.'))}</p>`);
    let busy = false;
    box.addEventListener('click', async (e) => {
      if (!e.target.closest('[data-oa]') || busy) return;
      e.stopPropagation();
      const link = $('.bm-oalink', box).value.trim(), st = $('.bm-oastat', box);
      const say = (m) => { st.textContent = m; };
      busy = true;
      try {
        const yt = /youtu|@/.test(link) && !/deezer/.test(link);
        const n = yt ? await ytImport(link, say) : await dzImport(link, say);
        toast(T('Übernommen: {p} Playlists, {l} Lieblingssongs', { p: n.pl, l: n.liked }));
        route('home');
      } catch (err) { say(err.message === 'nokey' ? T('Kein YouTube-Schlüssel') : err.message); }
      busy = false;
    });
  }

  // ---- PC ⇄ iPhone: one private GitHub Gist holds his library; every device merges it with its own (3-way, with the
  // state of the last sync as the base: what one side deleted stays deleted, what one side added comes over)
  const LOOK_KEYS = ['theme', 'wall', 'dim', 'blur', 'accent', 'accentSet', 'cBg', 'cText', 'cAcc', 'glass', 'uiBlur', 'glow', 'radius', 'tglow', 'tglowAmt', 'tglowCol', 'tglowHeads', 'font', 'motion', 'compact',
    'viz', 'vizStyle', 'vizAmt', 'vizGrad', 'coverTheme', 'fxFly', 'fxTilt', 'fxPulse', 'fxEdge', 'bigFog', 'bigVideo', 'bgFx', 'bgFxSpeed', 'bgFxAmount', 'bgFxSize', 'bgFxAlpha', 'bgFxBeat', 'bgFxAcc', 'soundMode', 'smartShuffle', 'sbSkip', 'userName'];
  const ghTok = () => (lib.settings.ghToken || '').trim();
  const plHash = (p) => `${p.name}|${p.cover ? p.cover.length : 0}|${p.items.join(',')}|${p.rules ? JSON.stringify(p.rules) : ''}`;
  const lookOf = () => Object.fromEntries(LOOK_KEYS.filter((k) => k in lib.settings).map((k) => [k, lib.settings[k]]));
  async function gh(path, opt = {}) {
    const r = await fetch(`https://api.github.com${path}`, { ...opt, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${ghTok()}`, ...(opt.headers || {}) } });
    if (r.status === 401) throw new Error(T('Der GitHub-Schlüssel stimmt nicht.'));
    return r;
  }
  async function syncPayload() {
    const urls = new Set([...lib.likes, ...lib.playlists.flatMap((p) => p.items)]);
    const saved = {};
    for (const u of urls) if (lib.saved[u]) saved[u] = lib.saved[u];
    let pcRemote = '';
    if (!APP.web && lib.settings.remoteOn) { try { pcRemote = (await mu('remote', { on: true })).url || ''; } catch { /* off */ } }
    return { v: 1, at: Date.now(), from: APP.web ? 'iphone' : 'pc', likes: lib.likes, follow: lib.follow,
      playlists: lib.playlists.map(({ id, name, items, cover, desc, src, sp, rules }) => ({ id, name, items, cover, desc, src, sp, rules })), saved,
      profile: lib.profile, ev: (lib.ev || []).slice(-4000), plays: lib.stats.plays || {}, look: lookOf(), pcRemote: pcRemote || (lib.syncPcRemote || '') };
  }
  function merge3(base, mine, theirs) {  // lists of strings
    const b = new Set(base || []), m = new Set(mine), t = new Set(theirs || []);
    const out = [...mine];
    for (const x of theirs || []) if (!m.has(x) && !b.has(x)) out.push(x);  // new over there
    return out.filter((x) => !(b.has(x) && (!m.has(x) || !t.has(x))));    // deleted on either side
  }
  function applyRemote(R) {
    const B = lib.syncBase || {};
    lib.likes = merge3(B.likes, lib.likes, R.likes);
    lib.follow = merge3(B.follow, lib.follow, R.follow);
    for (const [u, x] of Object.entries(R.saved || {})) if (!lib.saved[u]) lib.saved[u] = x;
    // playlists: by id; the side that changed it since the last sync wins (both changed: this device)
    const bh = B.plh || {}, rmap = new Map((R.playlists || []).map((p) => [p.id, p]));
    const ids = merge3(B.pl, lib.playlists.map((p) => p.id), (R.playlists || []).map((p) => p.id));
    const lmap = new Map(lib.playlists.map((p) => [p.id, p]));
    lib.playlists = ids.map((id) => {
      const l = lmap.get(id), r = rmap.get(id);
      if (!l) return { ...r };
      if (!r) return l;
      return plHash(l) === bh[id] && plHash(r) !== bh[id] ? { ...l, ...r } : l;
    });
    if (R.profile && (!lib.profile || (R.profile.at || 0) > (lib.profile.at || 0))) lib.profile = R.profile;
    const seen = new Set((lib.ev || []).map((e) => `${e.t}|${e.u}|${e.k}`));
    lib.ev = [...(lib.ev || []), ...(R.ev || []).filter((e) => !seen.has(`${e.t}|${e.u}|${e.k}`))].sort((a, b) => a.t - b.t).slice(-4000);
    for (const [u, n] of Object.entries(R.plays || {})) lib.stats.plays[u] = Math.max(lib.stats.plays[u] || 0, n);
    if (R.look && JSON.stringify(lookOf()) === (B.look || '')) Object.assign(lib.settings, R.look);  // only if the look here did not change
    if (R.pcRemote && R.from === 'pc') lib.syncPcRemote = R.pcRemote;
  }
  function rememberBase() {
    lib.syncBase = { likes: [...lib.likes], follow: [...lib.follow], pl: lib.playlists.map((p) => p.id), plh: Object.fromEntries(lib.playlists.map((p) => [p.id, plHash(p)])), look: JSON.stringify(lookOf()) };
  }
  async function syncNow(manual = false) {
    if (!ghTok() || sync.busy) return;
    sync.busy = true; sync.err = '';
    try {
      let id = lib.settings.ghGist || '';
      if (!id) {  // the first time: find the gist (made by the other device) or make it
        const r = await gh('/gists?per_page=100');
        const g = (await r.json()).find((x) => x.description === 'B Music Sync' && x.files && x.files['bmusic.json']);
        if (g) id = g.id;
      }
      let R = null, changed = true;
      if (id) {
        const r = await gh(`/gists/${id}`, { headers: sync.etag && !manual ? { 'If-None-Match': sync.etag } : {} });
        if (r.status === 304) changed = false;
        else if (r.ok) {
          sync.etag = r.headers.get('ETag') || '';
          const f = (await r.json()).files['bmusic.json'];
          R = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
        } else if (r.status === 404) id = '';
      }
      if (R && changed) { applyRemote(R); mixCache = null; profCache = null; lib.meta.cand = null; }
      const P = await syncPayload();
      const same = (x) => JSON.stringify({ ...x, at: 0, from: '' });  // only send when something really differs (no PC ⇄ iPhone ping-pong)
      const key = same(P);
      if (!id || key !== (R ? same(R) : sync.sent)) {
        const body = JSON.stringify({ description: 'B Music Sync', public: false, files: { 'bmusic.json': { content: JSON.stringify(P) } } });
        const r = await gh(id ? `/gists/${id}` : '/gists', { method: id ? 'PATCH' : 'POST', body, headers: { 'Content-Type': 'application/json' } });
        if (!r.ok) throw new Error(`GitHub ${r.status}`);
        const g = await r.json();
        id = g.id; sync.etag = '';
      }
      sync.sent = key;
      lib.settings.ghGist = id;
      rememberBase();
      sync.dirty = false; sync.last = Date.now();
      lib.syncAt = sync.last;
      mu('saveLib', { lib: JSON.stringify(lib) }).catch(() => {});
      if (R && changed) { applySettings(); renderSide(); if (['home', 'likes', 'playlist', 'songs'].includes(cur.view)) route(cur.view, cur.arg, true); }
      if (manual) toast(T('Abgeglichen'));
    } catch (e) { sync.err = e.message; if (manual) toast(`${T('Abgleich ging nicht')}: ${e.message}`); }
    sync.busy = false;
    const st = root && $('.bm-syncstat', root); if (st) st.textContent = syncText();
  }
  const syncText = () => (sync.err ? `${T('Fehler')}: ${sync.err}` : lib.syncAt ? T('Zuletzt abgeglichen: {d}', { d: new Date(lib.syncAt).toLocaleString() }) : '');
  setInterval(() => { if (ghTok() && !document.hidden) syncNow(); }, 90000);  // every 1½ min (unchanged = a tiny "nothing new" answer)
  document.addEventListener('visibilitychange', () => { if (document.hidden && sync.dirty) syncNow(); else if (!document.hidden) syncNow(); });
  function syncCard(sec) {
    const box = sec(T('PC ⇄ iPhone'), `<p class="bm-hint">${esc(T('Lieblingssongs, Playlists, dein Geschmack und der Look auf allen Geräten gleich – über einen privaten Speicher in deinem GitHub-Konto (nur du siehst ihn).'))}</p>
      ${ghTok() ? '' : `<ol class="bm-steps"><li>${esc(T('„Schlüssel holen“ öffnet GitHub – dort ganz unten „Generate token“ (nur das Häkchen „gist“ ist gesetzt).'))}</li><li>${esc(T('Den Schlüssel (ghp_…) kopieren und hier einfügen – am PC und am iPhone.'))}</li></ol>`}
      <label class="bm-sw"><span><b>${esc(T('GitHub-Schlüssel'))}</b></span><input class="bm-keyin" type="password" data-set="ghToken" value="${esc(lib.settings.ghToken || '')}" placeholder="ghp_…"></label>
      <div class="bm-row"><button class="bm-btn acc" data-sy="now">${esc(T('Jetzt abgleichen'))}</button><button class="bm-btn" data-sy="tok">${esc(T('Schlüssel holen'))}</button>${APP.web && lib.syncPcRemote ? `<button class="bm-btn" data-sy="pc">${IC.radio}<span>${esc(T('PC steuern'))}</span></button>` : ''}</div>
      <p class="bm-hint bm-syncstat">${esc(syncText())}</p>`);
    box.addEventListener('change', (e) => { if (e.target.dataset.set === 'ghToken') setTimeout(() => syncNow(true), 300); });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sy]'); if (!b) return; e.stopPropagation();
      if (b.dataset.sy === 'tok') host('openExternal', { url: 'https://github.com/settings/tokens/new?scopes=gist&description=B%20Music%20Sync' }).catch(() => {});
      else if (b.dataset.sy === 'pc') openPcRemote();
      else syncNow(true);
    });
  }
  function openPcRemote() {  // the phone remote the PC serves (same WLAN, PC on, "Handy-Fernbedienung" on)
    if (!lib.syncPcRemote) { toast(T('Am PC unter Extras die Handy-Fernbedienung einschalten und einmal abgleichen.')); return; }
    window.open(lib.syncPcRemote, '_blank');
  }

  // ---- 2.6: automatic playlists – rules instead of a fixed list, always up to date --------------------------
  const plItems = (p) => (p.rules ? ruleSongs(p.rules) : p.items.map(byUrl).filter(Boolean));
  function ruleSongs(r) {
    const now = Date.now(), day = 864e5;
    let pool = r.src === 'likes' ? lib.likes.map(byUrl).filter(Boolean) : r.src === 'lib' ? libSongs() : r.src === 'files' ? allSongs().filter((x) => isFile(x.url)) : allSongs();
    const arts = String(r.artist || '').split(',').map(norm).filter(Boolean), words = String(r.title || '').split(',').map(norm).filter(Boolean);
    pool = pool.filter((x) => !x.live && (!arts.length || arts.some((a) => norm(x.artist).includes(a))) && (!words.length || words.some((w) => norm(x.title).includes(w)))
      && (lib.stats.plays[x.url] || 0) >= (+r.minPlays || 0) && (!+r.days || now - (lib.added[x.url] || 0) < r.days * day)
      && (!+r.unplayed || now - (lib.lastPlayed[x.url] || 0) > r.unplayed * day));
    const seed = new Date().toDateString();
    const hs = (u) => { let h = 7; for (const c of seed + u) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
    const by = { plays: (a, b) => (lib.stats.plays[b.url] || 0) - (lib.stats.plays[a.url] || 0), new: (a, b) => (lib.added[b.url] || 0) - (lib.added[a.url] || 0),
      old: (a, b) => (lib.lastPlayed[a.url] || 0) - (lib.lastPlayed[b.url] || 0), az: (a, b) => a.title.localeCompare(b.title), mix: (a, b) => hs(a.url) - hs(b.url) }[r.sort] || ((a, b) => (lib.stats.plays[b.url] || 0) - (lib.stats.plays[a.url] || 0));
    return pool.sort(by).slice(0, Math.max(1, +r.limit || 100));
  }
  const RULE_PRE = [['Meistgehört', { src: 'all', minPlays: 1, sort: 'plays', limit: 50 }], ['Neu diesen Monat', { src: 'all', days: 30, sort: 'new', limit: 100 }],
    ['Lange nicht gehört', { src: 'likes', unplayed: 30, sort: 'old', limit: 50 }], ['Täglich neu gemischt', { src: 'likes', sort: 'mix', limit: 40 }]];
  function ruleDialog(p) {
    const r = { src: 'all', artist: '', title: '', minPlays: 0, days: 0, unplayed: 0, sort: 'plays', limit: 50, ...((p && p.rules) || {}) };
    const d = el('div', 'bm-dialog');
    const opt = (k, list) => `<select class="bm-sort" data-r="${k}">${list.map(([v, l]) => `<option value="${v}"${String(r[k]) === v ? ' selected' : ''}>${esc(T(l))}</option>`).join('')}</select>`;
    const num = (k, max) => `<input class="bm-keyin bm-rnum" type="number" inputmode="numeric" min="0" max="${max}" data-r="${k}" value="${+r[k] || 0}">`;
    const txt = (k, ph) => `<input class="bm-keyin" type="text" data-r="${k}" value="${esc(r[k] || '')}" placeholder="${esc(ph)}">`;
    const line = (label, sub, ctl) => `<label class="bm-sw"><span><b>${esc(T(label))}</b>${sub ? `<small>${esc(T(sub))}</small>` : ''}</span>${ctl}</label>`;
    d.innerHTML = `<div class="bm-card bm-rules"><h3>${esc(T(p ? 'Regeln ändern' : 'Automatische Playlist'))}</h3>
      <p class="bm-hint">${esc(T('Füllt sich von selbst mit allen Songs, die zu den Regeln passen – immer aktuell.'))}</p>
      ${p ? '' : `<div class="bm-moods">${RULE_PRE.map(([l], i) => `<button class="bm-chip2" data-rp="${i}">${esc(T(l))}</button>`).join('')}</div>`}
      ${line('Name', '', `<input class="bm-keyin" type="text" data-r="name" value="${esc(p ? p.name : T('Automatische Playlist'))}">`)}
      ${line('Songs aus', '', opt('src', [['all', 'Allen Songs'], ['likes', 'Lieblingssongs'], ['lib', 'Bibliothek'], ['files', 'Deinen Dateien']]))}
      ${line('Künstler', 'Mehrere mit Komma – leer = alle', txt('artist', 'Drake, Apache 207'))}
      ${line('Titel enthält', 'Mehrere mit Komma – leer = alle', txt('title', 'remix, live'))}
      ${line('Mindestens so oft gehört', '', num('minPlays', 9999))}
      ${line('Neu in den letzten … Tagen', '0 = egal', num('days', 3650))}
      ${line('Nicht gehört seit … Tagen', '0 = egal', num('unplayed', 3650))}
      ${line('Reihenfolge', '', opt('sort', [['plays', 'Meistgehört zuerst'], ['new', 'Neueste zuerst'], ['old', 'Am längsten nicht gehört'], ['mix', 'Jeden Tag neu gemischt'], ['az', 'A–Z']]))}
      ${line('Höchstens so viele Songs', '', num('limit', 5000))}
      <p class="bm-hint bm-rcount"></p>
      <div class="bm-row end"><button class="bm-btn" data-x="0">${esc(T('Abbrechen'))}</button><button class="bm-btn acc" data-x="1">${esc(T(p ? 'Speichern' : 'Erstellen'))}</button></div></div>`;
    root.append(d);
    const read = () => { const o = {}; $$('[data-r]', d).forEach((i) => { o[i.dataset.r] = i.type === 'number' ? Math.max(0, +i.value || 0) : i.value.trim(); }); return o; };
    const count = () => { const o = read(); $('.bm-rcount', d).textContent = T('{n} Songs passen gerade', { n: ruleSongs(o).length }); };
    const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 180); };
    d.addEventListener('input', count);
    d.addEventListener('change', count);
    d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
    d.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === d) { close(); return; }
      const pr = e.target.closest('[data-rp]');
      if (pr) { const [l, v] = RULE_PRE[+pr.dataset.rp]; const all = { src: 'all', artist: '', title: '', minPlays: 0, days: 0, unplayed: 0, sort: 'plays', limit: 50, ...v }; $$('[data-r]', d).forEach((i) => { i.value = i.dataset.r === 'name' ? T(l) : all[i.dataset.r] ?? ''; }); count(); return; }
      const x = e.target.closest('[data-x]');
      if (!x) return;
      if (x.dataset.x === '0') { close(); return; }
      const { name, ...rules } = read();
      close();
      if (p) change(T('Regeln gespeichert'), () => { p.name = name || p.name; p.rules = rules; p.items = []; }, { redraw: true });
      else { const np = { id: uid(), name: name || T('Automatische Playlist'), items: [], rules }; change(T('Playlist erstellt'), () => { lib.playlists.push(np); }); route('playlist', np.id); }
    });
    count();
  }

  // ---- 2.6: moving cover – the music video itself (the playing YouTube player, so always in sync) as the
  // big player's background or in place of the cover; moved by CSS only (moving the iframe would reload it)
  function bigVid() {
    const box = root && $('.bm-yt', root), b = root && $('.bm-big', root);
    if (!box || !b) return;
    const mode = lib.settings.bigVideo || 'bg';
    const on = bigOpen && ytActive() && mode !== 'off' && !box.hidden;
    box.classList.toggle('bm-ytbig', on);
    box.classList.toggle('bm-ytcov', on && mode === 'cover');
    b.classList.toggle('vbg', on && mode === 'bg');
    if (!on) { box.style.cssText = ''; return; }
    let r = { left: 0, top: 0, width: innerWidth, height: innerHeight };
    if (mode === 'cover') { const c = $('.bm-bigcover', b); if (!c) return; r = c.getBoundingClientRect(); }
    const W = Math.max(r.width, r.height * 16 / 9);
    box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;--vw:${W}px;--vh:${W * 9 / 16}px`;
  }
  addEventListener('resize', () => { if (typeof bigOpen !== 'undefined' && bigOpen) bigVid(); });

  // ---- 2.6: sound that fits the genre (his own songs – YouTube plays in YouTube's player, no EQ there) ------
  const GENRE_EQ = [[/hip.?hop|rap|trap|drill|reggaeton|r&b|rnb|soul|funk|afro/i, 'bass'], [/dance|electr|house|techno|edm|trance|dubstep|drum|bass music/i, 'electro'],
    [/rock|metal|punk|grunge|alternative|indie/i, 'rock'], [/podcast|hörbuch|audiobook|spoken|comedy|talk/i, 'vocal'],
    [/jazz|classical|klassik|acoustic|folk|singer|country|blues|ambient|piano|soundtrack/i, 'treble'], [/pop|schlager|latin|türk|turk|arab/i, 'pop']];
  async function genreEq(s) {
    const off = APP.web || !fx('eq') || lib.settings.genreEq === false || !s || !s.url || ytActive();
    if (off) { if (eqAuto) { eqAuto = null; eqSend(); } genreEqPaint(); return; }
    const url = s.url, x = byUrl(url) || { url, title: s.title || '', artist: s.artist || '' };
    let pre = (lib.songEq || {})[url] || '', genre = (lib.meta.songs[url] || {}).genre || '';
    if (!pre && !genre && x.title && !(lib.meta.songs[url] || {}).tried) {
      try { const hit = await itunesSong(x); genre = (hit && hit.primaryGenreName) || ''; lib.meta.songs[url] = { ...(lib.meta.songs[url] || {}), album: (lib.meta.songs[url] || {}).album || (hit && hit.collectionName) || '', genre, tried: 1 }; persist(); } catch { /* offline */ }
    }
    if (!state || state.url !== url) return;
    const mine = !!pre;
    if (!pre) { const m = GENRE_EQ.find(([re]) => re.test(genre)); pre = m ? m[1] : ''; }
    eqAuto = pre ? { url, pre, genre, mine } : null;
    eqSend();
    genreEqPaint();
  }
  function genreEqPaint() { const row = root && $('.bm-geq', root); if (row) genreEqRow(row.parentNode); }
  function genreEqRow(box) {
    let row = $('.bm-geq', box);
    if (!row) {
      box.insertAdjacentHTML('beforeend', '<div class="bm-geq"></div>');
      row = $('.bm-geq', box);
      row.addEventListener('change', (e) => { if (!e.target.matches('[data-geq]')) return; e.stopPropagation(); lib.settings.genreEq = e.target.checked; persist(); genreEq(state); });
      row.addEventListener('click', (e) => {
        const b = e.target.closest('[data-geqp]'); if (!b || !state) return; e.stopPropagation();
        lib.songEq = { ...(lib.songEq || {}) };
        if (b.dataset.geqp) lib.songEq[state.url] = b.dataset.geqp; else delete lib.songEq[state.url];
        persist(); toast(b.dataset.geqp ? T('Klang für diesen Song gemerkt') : T('Vergessen')); genreEq(state);
      });
    }
    const s = lib.settings, x = state && state.has && !ytActive() && !APP.web ? (byUrl(state.url) || state) : null, mine = x && (lib.songEq || {})[x.url];
    const a = x && eqAuto && eqAuto.url === x.url ? eqAuto : null;
    row.innerHTML = `<label class="bm-sw"><span><b>${esc(T('Klang passend zum Genre'))}</b><small>${esc(T('Rap mehr Bass, Rock mehr Biss, Podcasts mehr Stimme – automatisch für jeden deiner eigenen Songs.'))}</small></span><input type="checkbox" data-geq ${s.genreEq !== false ? 'checked' : ''}><i></i></label>`
      + (x ? `<p class="bm-hint">${IC.note} <b>${esc(x.title || '')}</b>${a ? ` · ${esc(a.genre || T('Genre unbekannt'))} → ${esc(T(EQ_NAMES[a.pre] || a.pre))}${a.mine ? ` (${esc(T('gemerkt'))})` : ''}` : ''}</p>
        <div class="bm-moods"><small>${esc(T('Für diesen Song merken:'))}</small>${Object.keys(EQ_NAMES).map((k) => `<button class="bm-chip2${mine === k ? ' on' : ''}" data-geqp="${k}">${esc(T(EQ_NAMES[k]))}</button>`).join('')}${mine ? `<button class="bm-chip2" data-geqp="">${esc(T('Vergessen'))}</button>` : ''}</div>`
        : `<p class="bm-hint">${esc(T('Spiel einen deiner eigenen Songs, um ihm einen eigenen Klang zu geben.'))}</p>`);
  }

  // ---- 2.6: tidy up the library – doubles, broken entries, blocked YouTube songs, missing covers -------------
  const dupKey = (x) => `${norm(x.artist)}|${norm(String(x.title || '').replace(/\s*[([](feat|ft|with|prod|remaster|explicit|clean)[^)\]]*[)\]]/gi, '').replace(/\s+(feat|ft)\.?\s.*$/i, ''))}`;
  function cleanScan() {
    const all = allSongs(), groups = new Map();
    for (const x of all) { if (x.live || !norm(x.title) || !norm(x.artist)) continue; const k = dupKey(x); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
    const score = (x) => (isFile(x.url) ? 1e7 : 0) + (x.liked ? 1e6 : 0) + (lib.stats.plays[x.url] || 0) * 10 + lib.playlists.filter((p) => p.items.includes(x.url)).length;
    const dups = [...groups.values()].filter((g) => g.length > 1).map((g) => g.sort((a, b) => score(b) - score(a)));
    const broken = [...new Set([...lib.likes, ...lib.playlists.flatMap((p) => p.items)])].filter((u) => !byUrl(u));
    const blocked = all.filter((x) => { const v = ytId(x.url); return v && lib.ytbad[v] && !lib.ytalt[v]; });
    const covers = all.filter((x) => !x.live && x.title && !(x.url in lib.covers) && (!x.art || /i\.ytimg\.com/.test(x.art)));
    return { dups, broken, blocked, covers };
  }
  let cleanBusy = false;
  function cleanupInto(box) {
    const S = cleanScan(), nd = S.dups.reduce((a, g) => a + g.length - 1, 0);
    const row = (k, n, label, sub, btn) => `<div class="bm-clrow"><span><b>${n}</b> ${esc(T(label))}<small>${esc(sub)}</small></span>${n ? `<button class="bm-btn sm" data-cl="${k}">${esc(T(btn))}</button>` : '<em>✓</em>'}</div>`;
    box.innerHTML = row('dups', nd, 'doppelte Songs', S.dups.slice(0, 3).map((g) => `${g[0].artist} – ${g[0].title}`).join(' · ') || T('Keine'), 'Zusammenführen')
      + row('broken', S.broken.length, 'kaputte Einträge', T('In Playlists oder Lieblingssongs, aber der Song ist weg'), 'Entfernen')
      + (APP.web ? '' : row('blocked', S.blocked.length, 'gesperrte YouTube-Songs', T('Sucht eine Version, die in B Music laufen darf'), 'Reparieren'))
      + row('covers', S.covers.length, 'ohne echtes Cover', T('Video-Standbild oder gar kein Bild – sucht das Albumcover'), 'Cover suchen')
      + `<div class="bm-row"><button class="bm-btn acc" data-cl="all" ${nd + S.broken.length + S.blocked.length + S.covers.length ? '' : 'disabled'}>${IC.spark}<span>${esc(T('Alles aufräumen'))}</span></button></div><p class="bm-hint bm-clst"></p>`;
    box.onclick = async (e) => {
      const b = e.target.closest('[data-cl]'); if (!b || cleanBusy) return; e.stopPropagation();
      const k = b.dataset.cl, st = $('.bm-clst', box), say = (t) => { if (st) st.textContent = t; };
      cleanBusy = true;
      try {
        const T0 = cleanScan();
        if (k === 'dups' || k === 'all') {
          change(T('Doppelte zusammengeführt'), () => {
            for (const [keep, ...rest] of T0.dups) for (const x of rest) {
              for (const p of lib.playlists) if (p.items.includes(x.url)) p.items = [...new Set(p.items.map((u) => (u === x.url ? keep.url : u)))];
              if (lib.likes.includes(x.url)) lib.likes = [...new Set(lib.likes.map((u) => (u === x.url ? keep.url : u)))];
              lib.stats.plays[keep.url] = (lib.stats.plays[keep.url] || 0) + (lib.stats.plays[x.url] || 0);
              if (isFile(x.url)) { if (!lib.hidden.includes(x.url)) lib.hidden.push(x.url); } else { delete lib.saved[x.url]; delete lib.added[x.url]; }
            }
          });
        }
        if (k === 'broken' || k === 'all') {
          const bad = new Set(cleanScan().broken);
          if (bad.size) change(T('Kaputte Einträge entfernt'), () => { lib.likes = lib.likes.filter((u) => !bad.has(u)); for (const p of lib.playlists) p.items = p.items.filter((u) => !bad.has(u)); });
        }
        if ((k === 'blocked' || k === 'all') && !APP.web) {
          const list = T0.blocked.slice(0, 40); let n = 0;
          for (const [i, x] of list.entries()) { say(T('Repariere {i} von {n} …', { i: i + 1, n: list.length })); const v = ytId(x.url); try { const alt = await ytAlt(x, v); if (alt) { lib.ytalt[v] = alt; n++; } } catch { /* none */ } }
          persist(); toast(T('{n} Songs repariert', { n }));
        }
        if (k === 'covers' || k === 'all') {
          const list = T0.covers.slice(0, 300); let n = 0;
          for (const [i, x] of list.entries()) {
            say(T('Suche Cover {i} von {n} …', { i: i + 1, n: list.length }));
            let art = '', ok = false;
            try { const hit = await itunesSong(x); ok = true; if (hit && hit.artworkUrl100) art = hit.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.'); } catch { await sleep(1500); }
            if (ok) lib.covers[x.url] = art;  // '' = looked, no real cover (not tried again); a failed request is tried again next time
            if (art) { n++; updateRows([x.url]); }
            if (i % 20 === 19) persist();
            await sleep(250);
          }
          persist(); toast(T('{n} echte Cover gefunden', { n }));
        }
      } finally { cleanBusy = false; }
      cleanupInto(box);
      const st2 = $('.bm-clst', box); if (st2) st2.textContent = T('Fertig');
      if (['songs', 'likes', 'playlist', 'home'].includes(cur.view)) route(cur.view, cur.arg, true);
    };
  }
  function cleanupCard(sec) { const b = sec(T('Bibliothek aufräumen'), '<div class="bm-clbox"></div>'); cleanupInto($('.bm-clbox', b)); }
  function cleanupDialog() {
    const d = el('div', 'bm-dialog');
    d.innerHTML = `<div class="bm-card bm-rules"><h3>${esc(T('Bibliothek aufräumen'))}</h3><div class="bm-clbox"></div><div class="bm-row end"><button class="bm-btn" data-x="0">${esc(T('Schließen'))}</button></div></div>`;
    root.append(d);
    cleanupInto($('.bm-clbox', d));
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-x]')) { d.classList.add('out'); setTimeout(() => d.remove(), 180); } });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') d.remove(); });
  }
  const cleanBtn = () => { const b = el('button', 'bm-btn sm bm-cleanbtn'); b.innerHTML = `${IC.spark}<span>${esc(T('Aufräumen'))}</span>`; b.onclick = (e) => { e.stopPropagation(); cleanupDialog(); }; return b; };

  // ---- 2.6 iPhone: swipe a song right = like, left = queue; songs that are a plain sound file can be kept offline
  function swipeInit() {
    let row = null, sx = 0, sy = 0, dx = 0, lock = 0;
    const reset = (r) => { r.style.transition = 'transform .25s cubic-bezier(.2,1.4,.4,1)'; r.style.transform = ''; setTimeout(() => { r.style.transition = ''; r.classList.remove('sw-like', 'sw-queue'); }, 260); };
    root.addEventListener('touchstart', (e) => { const r = e.target.closest('.bm-list .bm-song'); if (!r || e.touches.length > 1) { row = null; return; } row = r; sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; lock = 0; }, { passive: true });
    root.addEventListener('touchmove', (e) => {
      if (!row) return;
      const t = e.touches[0], mx = t.clientX - sx, my = t.clientY - sy;
      if (!lock) { if (Math.abs(mx) > 14 && Math.abs(mx) > Math.abs(my) * 1.6) lock = 1; else if (Math.abs(my) > 10) lock = -1; }
      if (lock !== 1) return;
      dx = Math.max(-130, Math.min(130, mx));
      row.style.transform = `translateX(${dx}px)`;
      row.classList.toggle('sw-like', dx > 70);
      row.classList.toggle('sw-queue', dx < -70);
    }, { passive: true });
    const end = () => {
      if (!row) return;
      const r = row; row = null; reset(r);
      if (lock !== 1) return;
      const box = r.closest('.bm-list'), x = box && box._list && box._list[+r.dataset.i];
      if (!x) return;
      if (dx > 70) toggleLike(x, $('.bm-lk', r));
      else if (dx < -70) queueSong(x, 'enqueue');
    };
    root.addEventListener('touchend', end);
    root.addEventListener('touchcancel', () => { if (row) { reset(row); row = null; } });
  }
  let offSet = new Set();
  const offOk = (x) => APP.web && !x.live && /^https:\/\//.test(x.url || '');
  async function offLoad() { try { offSet = new Set((await host('offlineList')).urls || []); } catch { /* no storage */ } }
  async function offToggle(x) {
    const on = !offSet.has(x.url);
    if (on) toast(T('Wird gespeichert …'));
    try {
      await host('offline', { url: x.url, on });
      if (on) offSet.add(x.url); else offSet.delete(x.url);
      toast(on ? T('Offline gespeichert – läuft jetzt auch ohne Internet') : T('Offline-Kopie gelöscht'));
    } catch { toast(T('Dieser Song lässt sich nicht offline speichern.')); }
  }
  function spotifyCard(sec) {
    const c = lib.sp && lib.sp.counts;
    const box = sec(T('Spotify – alles automatisch'), `<p class="bm-hint">${esc(T('B Music meldet sich mit deinem Spotify an, liest deine Playlists, Lieblingssongs und Künstler und baut daraus deine Playlists, Lieblingssongs, Start und Mixe – du musst nichts von Hand machen.'))}</p>
      ${spId() ? '' : `<ol class="bm-steps"><li>${esc(T('Einmalig: Developer-Dashboard öffnen, mit Spotify anmelden, „Create app“.'))}</li>
        <li>${esc(T('Name „B Music“, Redirect URI genau so eintragen, „Web API“ anhaken, speichern:'))} <code class="bm-code">${spRedirect()}</code> <button class="bm-linkbtn" data-sp="copy">${esc(T('Kopieren'))}</button></li>
        <li>${esc(T('Die „Client ID“ kopieren und hier einfügen.'))}</li>
        <li>${esc(T('Für deinen Bruder: im Dashboard unter „User Management“ seine Spotify-E-Mail eintragen.'))}</li></ol>`}
      <label class="bm-sw"><span><b>Client ID</b></span><input class="bm-keyin" type="password" data-set="spClientId" value="${esc(lib.settings.spClientId || '')}" placeholder="${esc(APP.keys.spClientId ? T('ist schon eingebaut') : 'abc123…')}"></label>
      <div class="bm-row"><button class="bm-btn spot" data-sp="go"><i></i><span>${esc(c ? T('Neu abgleichen') : T('Mit Spotify verbinden'))}</span></button><button class="bm-btn" data-sp="dash">${esc(T('Developer-Dashboard'))}</button></div>
      <p class="bm-hint bm-spstat">${c ? esc(T('Verbunden als {u}: {p} Playlists ({s} Songs), {l} Lieblingssongs, {a} Künstler – zuletzt {d}.', { u: lib.sp.user || '?', p: c.pl, s: c.songs, l: c.liked, a: c.artists, d: new Date(lib.sp.last).toLocaleString() })) : ''}</p>`);
    let busy = false;
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-sp]');
      if (!b) return;
      e.stopPropagation();
      const k = b.dataset.sp, st = $('.bm-spstat', box);
      if (k === 'copy') { navigator.clipboard.writeText(spRedirect()).then(() => toast(T('Kopiert'))).catch(() => {}); return; }
      if (k === 'dash') { host('openExternal', { url: 'https://developer.spotify.com/dashboard' }).catch(() => {}); return; }
      if (busy) return;
      if (!spId()) { st.textContent = T('Erst die Client ID einfügen (Schritte oben).'); return; }
      busy = true;
      st.textContent = T('Spotify öffnet sich im Browser – dort „Zustimmen“ klicken …');
      try {
        const n = await spImport((m) => { st.textContent = m; });
        toast(T('Spotify übernommen: {p} Playlists, {l} Lieblingssongs', { p: n.pl, l: n.liked }));
        busy = false;
        route('home');
      } catch (err) {
        busy = false;
        const m = err.message;
        st.textContent = m === 'timeout' ? T('Keine Anmeldung in 5 Minuten. Steht die Redirect URI genau so im Dashboard?') : m === 'port' ? T('Port 47863 ist belegt – B Music neu starten.')
          : m === 'client' ? T('Die Client ID stimmt nicht.') : m === 'sp403' ? T('Spotify lässt dieses Konto noch nicht zu: im Dashboard unter „User Management“ eintragen.')
          : m === 'access_denied' || m === 'denied' ? T('Abgebrochen.') : `${T('Hat nicht geklappt')}: ${m}`;
      }
    });
  }
  function analyzeInto(v, sec) {
    spotifyCard(sec);
    otherAppsCard(sec);
    const box = sec('Analyze', `<p class="bm-hint">${esc(T('B Music liest deine Listen und baut sie hier eins zu eins nach. Songs, die auf deinem PC liegen, bleiben deine Dateien – die anderen spielt YouTube ab.'))}</p>
      <div class="bm-azplat">${azPlat.map(([n, c, how]) => `<details class="bm-azp" style="--pc:${c}"><summary><i></i><b>${esc(n)}</b><span>${esc(T('So geht\u2019s'))}</span></summary><p>${esc(how)}</p></details>`).join('')}</div>
      <div class="bm-azin"><textarea class="bm-aztext" spellcheck="false" placeholder="${esc(T('Links, eine kopierte Songliste oder „Künstler - Titel“ pro Zeile …'))}"></textarea>
        <div class="bm-azdrop">${IC.drop}<span>${esc(T('Export-Dateien hier hineinziehen'))}</span><small>CSV · JSON · TXT · XML · M3U · XSPF · PLS</small></div></div>
      ${fx('spotify') && !APP.standalone ? `<div class="bm-row"><button class="bm-btn spot" data-az="spotify"><i></i><span>${esc(T('Spotify mit 1 Klick'))}</span></button><small class="bm-hint">${esc(T('Liest deine Bibliothek direkt aus deinem offenen Spotify (B-Look).'))}</small></div>` : ''}
      <div class="bm-row"><button class="bm-btn acc" data-az="go">${IC.spark}<span>Analyze</span></button><button class="bm-btn" data-az="file">${IC.folder}<span>${esc(T('Dateien wählen'))}</span></button><input type="file" class="bm-azfile" multiple hidden accept=".csv,.json,.txt,.xml,.m3u,.m3u8,.xspf,.jspf,.pls"></div>
      <div class="bm-azout"></div>`);
    const ta = $('.bm-aztext', box), out = $('.bm-azout', box), fileIn = $('.bm-azfile', box), drop = $('.bm-azdrop', box);
    const files = [];
    AZ.box = box;
    AZ.drop = (list) => { files.push(...list); showFiles(); };
    const showFiles = () => { $('span', drop).textContent = files.length ? files.map((f) => f.name).join(', ') : T('Export-Dateien hier hineinziehen'); drop.classList.toggle('has', !!files.length); };
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-az]');
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.az === 'file') fileIn.click();
      if (b.dataset.az === 'go') azRun(ta.value, files, out);
      if (b.dataset.az === 'apply') azApply(out);
      if (b.dataset.az === 'spotify') spotifyPick(out);
    });
    fileIn.addEventListener('change', () => { files.push(...fileIn.files); fileIn.value = ''; showFiles(); });
    for (const t of [drop, ta]) {
      t.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.stopPropagation(); drop.classList.add('over'); } });
      t.addEventListener('dragleave', () => drop.classList.remove('over'));
      t.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); e.stopPropagation(); drop.classList.remove('over'); files.push(...e.dataTransfer.files); showFiles(); });
    }
    if (AZ.lists.length) azShow(out);
  }
  // one line "Artist - Title" / "Title by Artist" / "Title<Tab>Artist"
  function azLine(line) {
    line = line.replace(/^\s*\d+[.)]\s+/, '').trim();
    if (!line || line.startsWith('#')) return null;
    let m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(line);
    if (m) return { artist: m[1].trim(), title: m[2].trim() };
    m = /^(.+?)\s+(?:by|von)\s+(.+)$/i.exec(line);
    if (m) return { artist: m[2].trim(), title: m[1].trim() };
    const t = line.split('\t');
    if (t.length > 1) return { title: t[0].trim(), artist: t[1].trim() };
    return { title: line, artist: '' };
  }
  function azCsv(text) {  // a real CSV reader (quotes, commas or semicolons or tabs)
    const first = text.split(/\r?\n/, 1)[0];
    const sep = (first.match(/\t/g) || []).length > 0 ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const rows = [];
    let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
      if (c === '"') q = true;
      else if (c === sep) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }
  function azTable(rows, name) {  // a table with a header: find title / artist / album / YouTube id columns
    if (rows.length < 2) return null;
    const h = rows[0].map((x) => x.trim().toLowerCase());
    const col = (re) => h.findIndex((x) => re.test(x));
    const ti = col(/^(track name|track|title|song|song name|name|titel|songtitel|track title)$/), ar = col(/^(artist name\(s\)|artist names?|artist|artists|interpret|künstler|creator|album artist)$/);
    const al = col(/^(album name|album|albumtitel)$/), vid = col(/^(video id|video-id|videoid|video_id)$/);
    if (ti < 0 && vid < 0) return null;
    const items = rows.slice(1).map((r) => vid >= 0 && /^[\w-]{11}$/.test((r[vid] || '').trim()) ? { url: `youtube:${r[vid].trim()}`, title: ti >= 0 ? r[ti] : '', artist: ar >= 0 ? r[ar] : '' }
      : { title: (r[ti] || '').trim(), artist: ((ar >= 0 ? r[ar] : '') || '').split(/[,;]\s*(?![^()]*\))/)[0].trim(), album: al >= 0 ? (r[al] || '').trim() : '' }).filter((x) => x.url || x.title);
    return items.length ? { name, items } : null;
  }
  async function azFile(f) {  // one export file -> lists
    const buf = new Uint8Array(await f.arrayBuffer());
    const enc = buf[0] === 0xff && buf[1] === 0xfe ? 'utf-16le' : buf[0] === 0xfe && buf[1] === 0xff ? 'utf-16be' : 'utf-8';
    const text = new TextDecoder(enc).decode(buf).replace(/^\uFEFF/, '');
    const base = f.name.replace(/\.[^.]+$/, '').replace(/-videos$/i, '');
    const ext = (/\.([^.]+)$/.exec(f.name) || [])[1] || '';
    if (/^json|jspf$/i.test(ext)) {
      let j; try { j = JSON.parse(text); } catch { return []; }
      const lists = [];
      if (Array.isArray(j.tracks)) lists.push({ name: T('Lieblingssongs'), liked: true, items: j.tracks.map((x) => ({ title: x.track || x.trackName || x.name, artist: x.artist || x.artistName, album: x.album || x.albumName })) });  // Spotify YourLibrary.json
      if (Array.isArray(j.playlists)) for (const pl of j.playlists) lists.push({ name: pl.name, items: (pl.items || []).map((it) => it.track || it.episode || it).filter((x) => x && (x.trackName || x.title)).map((x) => ({ title: x.trackName || x.title, artist: x.artistName || x.artist || x.creator, album: x.albumName || x.album })) });  // Spotify Playlist1.json
      if (j.playlist && Array.isArray(j.playlist.track)) lists.push({ name: j.playlist.title || base, items: j.playlist.track.map((x) => ({ title: x.title, artist: x.creator })) });  // JSPF
      return lists.filter((l) => l.items.length);
    }
    if (/^xml|xspf$/i.test(ext)) {
      const d = new DOMParser().parseFromString(text, 'text/xml');
      if (d.querySelector('trackList')) return [{ name: (d.querySelector('playlist > title') || {}).textContent || base, items: [...d.querySelectorAll('track')].map((t) => ({ title: (t.querySelector('title') || {}).textContent || '', artist: (t.querySelector('creator') || {}).textContent || '' })).filter((x) => x.title) }];
      const dictOf = (el2) => { const o = {}; const kids = [...el2.children]; for (let i = 0; i < kids.length - 1; i += 2) o[kids[i].textContent] = kids[i + 1]; return o; };
      const top = d.querySelector('plist > dict');
      if (!top) return [];
      const td = dictOf(top);
      const tracks = {};
      if (td.Tracks) for (const [, v2] of Object.entries(dictOf(td.Tracks))) { const t = dictOf(v2); const id = t['Track ID'] && t['Track ID'].textContent; if (id) tracks[id] = { title: t.Name ? t.Name.textContent : '', artist: t.Artist ? t.Artist.textContent : '', album: t.Album ? t.Album.textContent : '' }; }
      const lists = [];
      if (td.Playlists) for (const pd of td.Playlists.children) {
        const pl = dictOf(pd);
        if (pl.Master || pl['Distinguished Kind'] || !pl['Playlist Items']) continue;
        const items = [...pl['Playlist Items'].children].map((x) => tracks[(dictOf(x)['Track ID'] || {}).textContent]).filter(Boolean);
        if (items.length) lists.push({ name: pl.Name ? pl.Name.textContent : base, items });
      }
      if (!lists.length && Object.keys(tracks).length) lists.push({ name: base, items: Object.values(tracks) });
      return lists;
    }
    if (/^m3u8?$/i.test(ext)) {
      const items = [];
      let name = base;
      for (const line of text.split(/\r?\n/)) {
        const pl = /^#PLAYLIST:(.+)/.exec(line); if (pl) name = pl[1].trim();
        const m = /^#EXTINF:[^,]*,(.+)/.exec(line); if (m) { const it = azLine(m[1]); if (it) items.push(it); }
      }
      return items.length ? [{ name, items }] : [];
    }
    if (/^pls$/i.test(ext)) { const items = [...text.matchAll(/^Title\d+=(.+)$/gm)].map((m) => azLine(m[1])).filter(Boolean); return items.length ? [{ name: base, items }] : []; }
    const t = azTable(azCsv(text), base);  // CSV / Apple Music's text export (tabs)
    if (t) return [t];
    const items = text.split(/\r?\n/).map(azLine).filter(Boolean);
    return items.length ? [{ name: base, items }] : [];
  }
  async function azLinks(text, lists, note) {  // links of the platforms in a pasted text
    const loose = { name: '', items: [] };
    const ytVids = [];
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      const u = (/(https?:\/\/\S+|spotify:(?:track|album|playlist):\w+)/.exec(line) || [])[1];
      if (!u) { const it = azLine(line); if (it) loose.items.push(it); continue; }
      try {
        let m;
        if ((m = /(?:open\.spotify\.com\/(?:intl-\w+\/)?|spotify:)(track|album|playlist)[/:](\w+)/.exec(u))) {
          const o = await getJson(`https://open.spotify.com/oembed?${new URLSearchParams({ url: `https://open.spotify.com/${m[1]}/${m[2]}` })}`);
          if (m[1] === 'track') loose.items.push({ title: o.title || '', artist: '', art: o.thumbnail_url || '', guess: true });
          else if (!loose.name) loose.name = o.title || 'Spotify';
        } else if ((m = /[?&]list=([\w-]+)/.exec(u)) && /youtu/.test(u)) {
          lists.push(await azYtPlaylist(m[1]));
        } else if ((m = /(?:youtu\.be\/|[?&]v=|\/shorts\/)([\w-]{11})/.exec(u))) {
          ytVids.push(m[1]);
        } else if ((m = /deezer\.com\/(?:\w+\/)?(playlist|album|track)\/(\d+)/.exec(u))) {
          const d = await getJson(`https://api.deezer.com/${m[1]}/${m[2]}`);
          if (m[1] === 'track') loose.items.push(deezerSong(d));
          else {
            let tracks = (d.tracks && d.tracks.data) || [];
            for (let i = tracks.length; m[1] === 'playlist' && i < Math.min(d.nb_tracks || 0, 2000); i += 100) tracks = tracks.concat((await getJson(`https://api.deezer.com/playlist/${m[2]}/tracks?index=${i}&limit=100`)).data || []);
            lists.push({ name: d.title, items: tracks.map((x) => deezerSong(m[1] === 'album' ? { ...x, album: { title: d.title, cover_big: d.cover_big } } : x)) });
          }
        } else if ((m = /music\.apple\.com\/[^?]*?\/(?:album|song)\/[^?]*?\/?(\d+)(?:\?i=(\d+))?/.exec(u)) || (m = /itunes\.apple\.com\/[^?]*\/id(\d+)(?:\?i=(\d+))?/.exec(u))) {
          if (m[2] || /\/song\//.test(u)) { const r = (await getJson(`https://itunes.apple.com/lookup?id=${m[2] || m[1]}`)).results || []; if (r[0]) loose.items.push({ title: r[0].trackName, artist: r[0].artistName, album: r[0].collectionName, art: (r[0].artworkUrl100 || '').replace('100x100', '600x600') }); }
          else { const r = ((await getJson(`https://itunes.apple.com/lookup?id=${m[1]}&entity=song`)).results || []).filter((x) => x.wrapperType === 'track'); if (r.length) lists.push({ name: r[0].collectionName, items: r.map((x) => ({ title: x.trackName, artist: x.artistName, album: x.collectionName, art: (x.artworkUrl100 || '').replace('100x100', '600x600') })) }); }
        } else note.push(T('Diesen Link kennt B Music nicht: {u}', { u: u.slice(0, 80) }));
      } catch (e) { note.push(`${u.slice(0, 60)}: ${e.message === 'nokey' ? T('Kein YouTube-Schlüssel') : e.message}`); }
    }
    if (loose.name && !loose.items.length) note.push(T('Spotify zeigt die Songs einer Playlist nicht öffentlich: öffne „{n}“ in Spotify, Strg+A, Strg+C und füge die Songs hier ein.', { n: loose.name }));
    if (ytVids.length) {
      for (let i = 0; i < ytVids.length; i += 50) {
        try {
          const d = await ytGet('videos', { part: 'snippet', id: ytVids.slice(i, i + 50).join(',') }, 1);
          for (const x of d.items || []) loose.items.push({ ...song({ url: `youtube:${x.id}`, title: unent(x.snippet.title), artist: unent(x.snippet.channelTitle).replace(/ - Topic$/, ''), art: ((x.snippet.thumbnails || {}).high || {}).url || '' }) });
        } catch (e) { note.push(e.message === 'nokey' ? T('Kein YouTube-Schlüssel') : e.message); }
      }
    }
    if (loose.items.length) lists.unshift({ name: loose.name || T('Analyze {d}', { d: new Date().toLocaleDateString() }), items: loose.items });
  }
  async function azYtPlaylist(id) {  // a YouTube / YouTube Music playlist: 1 unit per 50 songs
    const info = await ytGet('playlists', { part: 'snippet', id }, 1);
    const name = ((info.items || [])[0] || { snippet: {} }).snippet.title || 'YouTube';
    const items = [];
    let page = '';
    for (let n = 0; n < 40; n++) {
      const d = await ytGet('playlistItems', { part: 'snippet', playlistId: id, maxResults: '50', ...(page ? { pageToken: page } : {}) }, 1);
      for (const it of d.items || []) {
        const vid = (it.snippet.resourceId || {}).videoId;
        if (!vid || /^(Deleted|Private) video$/i.test(it.snippet.title)) continue;
        const ch = (it.snippet.videoOwnerChannelTitle || '').replace(/ - Topic$/, '');
        const x = song({ url: `youtube:${vid}`, title: unent(it.snippet.title), artist: ch, art: ((it.snippet.thumbnails || {}).high || {}).url || '' });
        items.push(x);
      }
      page = d.nextPageToken;
      if (!page) break;
    }
    return { name, items };
  }
  async function azRun(text, files, out) {
    if (AZ.busy) return;
    AZ.busy = true;
    AZ.lists = [];
    AZ.note = [];
    out.innerHTML = `<div class="bm-azprog"><b>${esc(T('Lese deine Listen …'))}</b><div class="bm-quota"><i style="--v:0.05"></i></div></div>`;
    try {
      for (const f of files) { try { AZ.lists.push(...await azFile(f)); } catch (e) { AZ.note.push(`${f.name}: ${e.message}`); } }
      if (text.trim()) {
        const tb = azTable(azCsv(text), T('Eingefügt'));  // a pasted table (e.g. from a spreadsheet)
        if (tb && /[\t,;]/.test(text.split('\n', 1)[0]) && tb.items.length > 1) AZ.lists.push(tb); else await azLinks(text, AZ.lists, AZ.note);
      }
      AZ.lists = AZ.lists.filter((l) => l.items.length);
      await azMatch(out);
    } finally { AZ.busy = false; }
    azShow(out);
  }
  // every song: his own file if he has it, else the real song (name, cover) from Deezer, played through YouTube
  async function azMatch(out) {
    const mine = allSongs();
    const key = (a, t) => `${norm(a)}|${tnorm(t)}`;
    const local = new Map(mine.map((x) => [key(x.artist, x.title), x]));
    const todo = [];
    for (const l of AZ.lists) for (const it of l.items) {
      it.title = String(it.title || '').trim(); it.artist = String(it.artist || '').trim();
      const own = local.get(key(it.artist, it.title));
      if (own) { Object.assign(it, { url: own.url, art: own.art, own: true }); continue; }
      if (!it.url || it.guess) todo.push(it);
    }
    let done = 0;
    const bar = $('.bm-quota i', out), lbl = $('.bm-azprog b', out);
    const one = async (it) => {
      try {
        const q = it.artist ? `artist:"${it.artist}" track:"${cleanT(it.title)}"` : cleanT(it.title);
        let d = ((await getJson(`https://api.deezer.com/search?${new URLSearchParams({ q, limit: '5' })}`)).data || []);
        if (!d.length && it.artist) d = ((await getJson(`https://api.deezer.com/search?${new URLSearchParams({ q: `${it.artist} ${cleanT(it.title)}`, limit: '5' })}`)).data || []);
        const hit = d.find((x) => sameSong(x.title, it.title) && (!it.artist || norm(x.artist.name) === norm(it.artist))) || d.find((x) => sameSong(x.title, it.title)) || (it.artist ? null : d[0]);
        if (hit) { const s2 = deezerSong(hit); Object.assign(it, { url: s2.url, title: s2.title, artist: s2.artist, art: it.art || s2.art, dur: s2.dur, alb: s2.alb, found: true }); }
      } catch { /* offline: stays a search by name */ }
      if (!it.url) it.url = `ytq:${it.artist ? `${it.artist} - ` : ''}${it.title}`;
      done++;
      if (bar && (done % 3 === 0 || done === todo.length)) { bar.style.setProperty('--v', Math.max(0.05, done / todo.length)); lbl.textContent = T('Finde die Songs … {a} von {b}', { a: done, b: todo.length }); }
    };
    for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(one));
  }
  function azShow(out) {
    const total = AZ.lists.reduce((a, l) => a + l.items.length, 0);
    if (!AZ.lists.length) { out.innerHTML = `<p class="bm-hint">${esc(T('Nichts gefunden – füge Links oder eine Liste ein oder zieh eine Export-Datei hinein.'))}</p>${AZ.note.map((n) => `<p class="bm-hint warn">${esc(n)}</p>`).join('')}`; return; }
    out.innerHTML = `<h3 class="bm-azh">${esc(T('{l} Listen · {n} Songs gefunden', { l: AZ.lists.length, n: total }))}</h3>
      ${AZ.lists.map((l, i) => { const own = l.items.filter((x) => x.own).length, guess = l.items.filter((x) => x.guess && !x.found).length; return `<div class="bm-azlist">
        <label class="bm-azchk"><input type="checkbox" data-azl="${i}" checked><i></i></label>
        <span class="bm-azart">${coverCollage(l.items) || `<i style="--h:${hue(l.name)}"></i>`}</span>
        <div class="bm-aztx"><input class="bm-keyin" data-azn="${i}" value="${esc(l.liked ? T('Lieblingssongs') : l.name)}" ${l.liked ? 'disabled' : ''}><small>${l.items.length} ${esc(T('Songs'))}${own ? ` · ${own} ${esc(T('auf deinem PC'))}` : ''}${guess ? ` · ${guess} ${esc(T('ungefähr'))}` : ''}</small>
          <div class="bm-azpeek">${l.items.slice(0, 4).map((x) => `<span>${esc(x.artist ? `${x.artist} – ${x.title}` : x.title)}</span>`).join('')}${l.items.length > 4 ? `<span>…</span>` : ''}</div></div>
        <span class="bm-azdest">${esc(l.liked ? T('→ Lieblingssongs') : T('→ neue Playlist'))}</span></div>`; }).join('')}
      ${AZ.note.map((n) => `<p class="bm-hint warn">${esc(n)}</p>`).join('')}
      <div class="bm-row"><button class="bm-btn acc" data-az="apply">${IC.check}<span>${esc(T('In B Music übernehmen'))}</span></button></div>`;
  }
  function azApply(out) {
    const pick = AZ.lists.filter((_, i) => { const c = $(`[data-azl="${i}"]`, out); return c && c.checked; });
    if (!pick.length) return;
    let pls = 0, likes = 0;
    change(T('Analyze übernommen'), () => {
      AZ.lists.forEach((l, i) => {
        if (!pick.includes(l)) return;
        const songs = l.items.filter((x) => x.url).map((x) => ({ url: x.url, title: x.title, artist: x.artist, art: x.art || '', dur: x.dur || 0, ...(x.alb ? { alb: x.alb } : {}) }));
        songs.forEach(remember);
        if (l.liked) { for (const x of songs) if (!lib.likes.includes(x.url)) { lib.likes.push(x.url); likes++; } return; }
        const nameIn = $(`[data-azn="${i}"]`, out);
        lib.playlists.push({ id: uid(), name: (nameIn && nameIn.value.trim()) || l.name || 'Playlist', items: [...new Set(songs.map((x) => x.url))] });
        pls++;
      });
    }, { redraw: true });
    AZ.lists = [];
    renderSide();
    toast(T('{p} Playlists und {l} Lieblingssongs übernommen', { p: pls, l: likes }));
  }
  // =====================================================================================================
  // 2.1.4 – the taste engine (listening events -> profile -> candidates -> ranking -> sections), endless radio,
  // karaoke, the yearly review, the equalizer and one-click Spotify. Everything runs on his PC; every piece can be
  // switched off in Settings → Funktionen.
  // =====================================================================================================
  const WEB_OFF = new Set(['recognize', 'rgb', 'discord', 'remote', 'beat', 'eq', 'spotify', 'dj']);
  const fx = (k) => !(APP.web && WEB_OFF.has(k)) && (lib.settings.fx || {})[k] !== false;
  const nowS = () => Math.floor(Date.now() / 1000);

  // ---- 1. listening events: what he really did with a song (completed, skipped, replayed, liked, disliked …)
  const EV_MAX = 4000;
  function ev(kind, x, extra = {}) {
    if (!x || !x.url) return;
    lib.ev = lib.ev || [];
    lib.ev.push({ u: x.url, a: x.artist || '', k: kind, t: nowS(), ...extra });
    if (lib.ev.length > EV_MAX) lib.ev.splice(0, lib.ev.length - EV_MAX);
    profCache = null;
    persist();
  }
  const evCur = { url: '', artist: '', heard: 0, dur: 0, maxPos: 0, lastPos: 0, wrapped: false };
  function evTick(s) {  // called with every player state: finishes the previous song when the next one starts
    if (!s || !s.has || s.live) return;
    const meta = byUrl(s.url) || { artist: s.artist };
    if (s.url !== evCur.url) {
      evFinish();
      Object.assign(evCur, { url: s.url, artist: meta.artist || s.artist || '', heard: 0, dur: s.dur || 0, maxPos: 0, lastPos: s.pos || 0, wrapped: false });
      return;
    }
    const dp = (s.pos || 0) - evCur.lastPos;
    if (s.playing && dp > 0 && dp < 3) evCur.heard += dp;
    if (evCur.maxPos > evCur.dur * 0.8 && s.pos < 5 && evCur.dur > 30) {  // it started again from the top: a replay
      ev('r', { url: evCur.url, artist: evCur.artist }, { d: Math.round(evCur.heard), p: 1 });
      evCur.heard = 0; evCur.maxPos = 0; evCur.wrapped = true;
    }
    evCur.lastPos = s.pos || 0;
    evCur.maxPos = Math.max(evCur.maxPos, s.pos || 0);
    if (s.dur) evCur.dur = s.dur;
  }
  function evFinish() {
    if (!evCur.url || evCur.heard < 2) return;
    const p = evCur.dur > 0 ? Math.min(1, evCur.heard / evCur.dur) : 0;
    const kind = p >= 0.8 ? 'c' : evCur.heard < Math.min(30, (evCur.dur || 60) * 0.3) ? 's' : 'p';
    ev(kind, { url: evCur.url, artist: evCur.artist }, { d: Math.round(evCur.heard), p: Math.round(p * 100) / 100 });
    evCur.url = '';
  }

  // ---- 2. the taste profile: long-term (half-life 90 days), short-term (7 days), artists, genres, discovery
  const SIG = { c: 1, r: 1.6, l: 2.2, a: 1.2, p: 0.35, s: -0.45, x: -3, q: 0.4, u: -1 };  // u = like removed
  let profCache = null;
  function profile() {
    if (profCache && profCache.n === (lib.ev || []).length) return profCache;
    const t0 = nowS(), P = { n: (lib.ev || []).length, long: {}, short: {}, song: {}, genre: {}, first: {}, disliked: new Set(), dislikedArt: {}, discovery: 0, total: 0 };
    const add = (m, k, v) => { if (k) m[k] = (m[k] || 0) + v; };
    const evs = lib.ev || [];
    for (let i = 0; i < evs.length; i++) {  // many quick skips in a row = browsing, not disliking
      const e = evs[i];
      if (e.a && !(e.a.toLowerCase() in P.first)) P.first[e.a.toLowerCase()] = e.t;
      let sig = SIG[e.k] || 0;
      if (e.k === 's') { let n = 0; for (let j = Math.max(0, i - 4); j <= Math.min(evs.length - 1, i + 4); j++) if (evs[j].k === 's' && Math.abs(evs[j].t - e.t) < 180) n++; if (n >= 4) sig *= 0.25; }
      if (e.k === 'x') { P.disliked.add(e.u); add(P.dislikedArt, (e.a || '').toLowerCase(), 1); }
      const age = Math.max(0, t0 - e.t);
      const wl = Math.pow(0.5, age / (90 * 86400)), ws = Math.pow(0.5, age / (7 * 86400));
      const a = (e.a || '').toLowerCase();
      add(P.long, a, sig * wl); add(P.short, a, sig * ws); add(P.song, e.u, sig * wl);
      if (sig > 0) { P.total += sig * wl; if (P.first[a] && t0 - P.first[a] < 30 * 86400) P.discovery += sig * wl; }
    }
    for (const u of lib.likes) { const x = byUrl(u); if (x && x.artist) add(P.long, x.artist.toLowerCase(), 1.5); add(P.song, u, 2); }
    for (const [u, n] of Object.entries(lib.stats.plays || {})) { const x = byUrl(u); if (x && x.artist) add(P.long, x.artist.toLowerCase(), Math.min(4, n * 0.25)); }
    for (const a of lib.follow) add(P.long, a.toLowerCase(), 3);
    const seed = lib.profile || {};
    const seedW = Math.max(0.3, 3 - P.n / 60);  // what he picked at the start counts less the more he listens
    for (const a of seed.artists || []) add(P.long, a.toLowerCase(), seedW);
    for (const [a, v] of Object.entries(P.long)) { const g = (lib.meta.artists[a] || {}).genre; if (g && v > 0) add(P.genre, g, v); }
    for (const g of seed.genres || []) add(P.genre, g, seedW * 2);
    P.discovery = P.total ? P.discovery / P.total : 0.3;
    P.topArtists = Object.entries(P.long).filter(([a, v]) => v > 0 && a && !(P.dislikedArt[a] >= 2)).sort((x, y) => y[1] - x[1]).map(([a]) => a);
    P.shortArtists = Object.entries(P.short).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).map(([a]) => a);
    P.topGenres = Object.entries(P.genre).sort((x, y) => y[1] - x[1]).map(([g]) => g);
    P.maxArt = Math.max(1, ...Object.values(P.long).map(Math.abs));
    P.maxShort = Math.max(1, ...Object.values(P.short).map(Math.abs));
    P.maxGen = Math.max(1, ...Object.values(P.genre));
    profCache = P;
    return P;
  }
  const displayArtist = (lower) => { const m = lib.meta.artists[lower]; if (m && (m.dname || m.name)) return m.dname || m.name; const x = allSongs().find((y) => (y.artist || '').toLowerCase() === lower); return x ? x.artist : lower.replace(/\b\w/g, (c) => c.toUpperCase()); };

  // ---- 3. candidates (Deezer's public data – free, no YouTube quota) kept for a week, separate from the ranking
  const REC_W = { artist: 1.0, genre: 0.55, short: 0.8, discovery: 0.5, pop: 0.15, repeat: 0.9, known: 0.25 };
  const recW = () => ({ ...REC_W, ...(lib.settings.recW || {}) });
  let candBusy = null;
  async function candidates(force = false) {
    const P = profile(), seeds = P.topArtists.slice(0, 8).map(displayArtist);
    const c = lib.meta.cand;
    if (!force && c && c.wk === weekKey() && seeds.slice(0, 4).every((a) => c.seeds.includes(a))) return c;
    if (candBusy) return candBusy;
    candBusy = (async () => {
      const items = new Map();
      const put = (x, src, seed) => { const s2 = deezerSong(x); s2.src = src; s2.seed = seed; s2.rank = x.rank || 0; s2.genre = ''; const k = norm(`${s2.artist}${cleanT(s2.title)}`); if (!items.has(k)) items.set(k, s2); };
      for (const a of seeds) {
        const info = await artistInfo(a);
        if (!info || !info.id) continue;
        try { ((await getJson(`https://api.deezer.com/artist/${info.id}/top?limit=12`)).data || []).forEach((x) => put(x, 'top', a)); } catch { /* offline */ }
        try {
          const rel = (await getJson(`https://api.deezer.com/artist/${info.id}/related?limit=8`)).data || [];
          for (const r of rel.slice(0, 4)) { try { ((await getJson(`https://api.deezer.com/artist/${r.id}/top?limit=6`)).data || []).forEach((x) => put(x, 'rel', a)); } catch { /* offline */ } }
        } catch { /* offline */ }
        try { ((await getJson(`https://api.deezer.com/artist/${info.id}/radio?limit=30`)).data || []).forEach((x) => put(x, 'radio', a)); } catch { /* offline */ }
      }
      try {  // his favourite genres: Deezer's chart of that genre
        const gl = (lib.meta.genres && Date.now() - lib.meta.genres.at < 30 * 864e5) ? lib.meta.genres.list : ((await getJson('https://api.deezer.com/genre')).data || []).map((g) => ({ id: g.id, name: g.name }));
        lib.meta.genres = { at: Date.now(), list: gl };
        for (const g of P.topGenres.slice(0, 3)) {
          const hit = gl.find((x) => norm(x.name) === norm(g)) || gl.find((x) => norm(x.name).includes(norm(g).slice(0, 4)) || norm(g).includes(norm(x.name).slice(0, 4)));
          if (hit && hit.id) ((await getJson(`https://api.deezer.com/chart/${hit.id}/tracks?limit=30`)).data || []).forEach((x) => { put(x, 'genre', g); });
        }
      } catch { /* offline */ }
      lib.meta.cand = { wk: weekKey(), seeds, at: Date.now(), items: [...items.values()].slice(0, 700) };
      persist();
      candBusy = null;
      return lib.meta.cand;
    })();
    return candBusy;
  }

  // ---- 4. ranking: taste + recent taste + genre + discovery + popularity, minus repetition – weights configurable
  function rank(list, { discover = false, gems = false, seed = '' } = {}) {
    const P = profile(), W = recW(), knownArt = new Set(allSongs().map((x) => (x.artist || '').toLowerCase()));
    const hist = lib.rechist || {}, t0 = nowS();
    const ranks = list.map((x) => x.rank || 0).filter(Boolean).sort((a, b) => a - b);
    const popOf = (r) => (r && ranks.length ? ranks.findIndex((v) => v >= r) / ranks.length : 0.5);
    const out = [];
    for (const x of list) {
      const a = (x.artist || '').toLowerCase();
      if (P.disliked.has(x.url) || (P.dislikedArt[a] || 0) >= 2) continue;
      const artistAff = Math.tanh((P.long[a] || 0) / (P.maxArt * 0.35));
      const shortAff = Math.tanh((P.short[a] || 0) / (P.maxShort * 0.35));
      const g = (lib.meta.artists[a] || {}).genre || '';
      const genreAff = g ? (P.genre[g] || 0) / P.maxGen : 0;
      const seedAff = x.seed ? Math.tanh((P.long[x.seed.toLowerCase()] || 0) / (P.maxArt * 0.35)) * 0.6 : 0;
      const novel = knownArt.has(a) || (P.long[a] || 0) > 0 ? 0 : 1;
      const h = hist[x.url], rep = h ? Math.min(1, h.n / 3) * Math.pow(0.5, (t0 - h.t) / (5 * 86400)) : 0;
      const pop = popOf(x.rank);
      let s = W.artist * Math.max(artistAff, seedAff) + W.short * shortAff + W.genre * genreAff + W.discovery * novel * (0.4 + P.discovery) + W.pop * pop - W.repeat * rep;
      if (discover) s += novel ? 0.6 : -0.8;
      if (gems) s += (1 - pop) * 0.8 - (pop > 0.7 ? 0.6 : 0);
      if (seed && x.seed === seed) s += 0.3;
      if ((P.song[x.url] || 0) > 0) s += W.known * 0.5;
      out.push({ x, s });
    }
    out.sort((p, q) => q.s - p.s);
    const res = [], perArtist = {};
    for (const o of out) { const a = (o.x.artist || '').toLowerCase(); if ((perArtist[a] = (perArtist[a] || 0) + 1) > (discover ? 2 : 3)) continue; res.push(o.x); }
    return res;
  }
  function remembered(list) {  // what was shown is not shown again and again
    const h = (lib.rechist = lib.rechist || {}), t0 = nowS();
    for (const x of list) { const e = h[x.url] || { n: 0, t: 0 }; if (t0 - e.t > 3600) { e.n++; e.t = t0; } h[x.url] = e; }
    const keys = Object.keys(h);
    if (keys.length > 3000) keys.sort((a, b) => h[a].t - h[b].t).slice(0, keys.length - 3000).forEach((k) => delete h[k]);
    persist();
    return list;
  }

  // ---- 5. the sections of the home page
  const MOODS = [['chill', 'Chill', 'chill'], ['energy', 'Energie', 'workout'], ['sad', 'Traurig', 'sad songs'], ['party', 'Party', 'party'], ['focus', 'Fokus', 'focus'], ['love', 'Romantik', 'love songs']];
  async function sectionsData() {
    const C = await candidates(), items = C.items || [], P = profile();
    const wk = weekKey();
    const made = rank(items).slice(0, 30);
    const disc = seedShuffle(rank(items, { discover: true }).slice(0, 45), `${wk}disc`).slice(0, 30);
    const seedA = P.shortArtists.find((a) => P.topArtists.includes(a)) || P.topArtists[0] || '';
    const because = seedA ? rank(items.filter((x) => (x.seed || '').toLowerCase() === seedA && x.src !== 'top'), { seed: displayArtist(seedA) }).slice(0, 25) : [];
    const gems = rank(items, { gems: true }).slice(0, 25);
    const genres = P.topGenres.slice(0, 3).map((g) => ({ g, songs: rank(items.filter((x) => x.src === 'genre' && x.seed === g)).slice(0, 25) })).filter((x) => x.songs.length >= 5);
    const t0 = nowS();
    const recent = Object.entries(P.first).filter(([a, t]) => t0 - t < 30 * 86400 && (P.long[a] || 0) > 0.5).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([a]) => displayArtist(a));
    return { made, disc, because, seedA: seedA ? displayArtist(seedA) : '', gems, genres, recent };
  }
  let moodPick = '';
  async function moodSongs(mood) {
    const m = MOODS.find((x) => x[0] === mood);
    if (!m) return [];
    const P = profile(), g = P.topGenres[0] || '';
    const ck = `mood|${mood}|${g}|${weekKey()}`;
    lib.meta.moods = lib.meta.moods || {};
    if (lib.meta.moods[ck]) return rank(lib.meta.moods[ck]).slice(0, 30);
    const pool = [];
    try {
      for (const q of [`${m[2]} ${g}`.trim(), m[2]]) {
        const pls = ((await getJson(`https://api.deezer.com/search/playlist?${new URLSearchParams({ q, limit: '3' })}`)).data || []).slice(0, 2);
        for (const pl of pls) ((await getJson(`https://api.deezer.com/playlist/${pl.id}/tracks?limit=60`)).data || []).forEach((x) => { const s2 = deezerSong(x); s2.rank = x.rank || 0; pool.push(s2); });
        if (pool.length > 60) break;
      }
    } catch { /* offline */ }
    for (const k of Object.keys(lib.meta.moods)) if (!k.endsWith(weekKey())) delete lib.meta.moods[k];
    lib.meta.moods[ck] = dedupe(pool).slice(0, 150);
    persist();
    return rank(lib.meta.moods[ck]).slice(0, 30);
  }
  // a section as a mix the page can open and play
  const dynMixes = {};
  function localize(list) {  // a recommended song he already has as a file: his file plays (no YouTube needed)
    const m = new Map(allSongs().filter((x) => isFile(x.url)).map((x) => [`${norm(x.artist)}|${tnorm(x.title)}`, x]));
    return list.map((x) => m.get(`${norm(x.artist)}|${tnorm(x.title)}`) || x);
  }
  function dynMix(id, name, sub, songs, img) { songs = localize(songs); dynMixes[id] = { id, name, sub, songs, img: img || (songs[0] && songs[0].art) || '', color: MIXCOLORS[Object.keys(dynMixes).length % MIXCOLORS.length] }; return dynMixes[id]; }
  function homeEngine(v) {  // called from the home page
    if (!fx('recs')) return;
    const P = profile();
    if (P.topArtists.length < 1 && !(lib.profile && (lib.profile.artists || []).length)) { coldStart(v); return; }
    const box = el('div', 'bm-engine');
    v.append(box);
    box.innerHTML = skeletonRow(4);
    sectionsData().then((d) => {
      if (!box.isConnected) return;
      const parts = [];
      const row = (title, mixes) => (mixes.length ? `<h2 class="bm-h2">${esc(title)}</h2><div class="bm-mixrow">${mixes.map((m, i) => mixTile(m, i + 1)).join('')}</div>` : '');
      const mixes = [];
      if (d.made.length >= 5) mixes.push(dynMix('made', T('Für dich gemacht'), T('Die besten Treffer für deinen Geschmack'), remembered(d.made)));
      if (d.disc.length >= 5) mixes.push(dynMix('disc', T('Discover Weekly'), T('Neue Künstler, jede Woche neu'), remembered(d.disc)));
      if (d.gems.length >= 5) mixes.push(dynMix('gems', T('Hidden Gems'), T('Weniger bekannt, genau dein Ding'), remembered(d.gems)));
      d.genres.forEach((x) => mixes.push(dynMix(`gen:${x.g}`, T('{g}-Mix', { g: x.g }), T('Deine Lieblingsgenres'), remembered(x.songs))));
      parts.push(row(T('Für dich entdeckt'), mixes));
      if (d.because.length >= 5) {
        const info = lib.meta.artists[d.seedA.toLowerCase()] || {};
        parts.push(row(T('Weil du {a} gehört hast', { a: d.seedA }), [dynMix('because', T('Mehr wie {a}', { a: d.seedA }), d.because.slice(0, 3).map((x) => x.artist).join(', '), remembered(d.because), info.img)]));
      }
      parts.push(`<h2 class="bm-h2">${esc(T('Deine Stimmung'))}</h2><div class="bm-moods">${MOODS.map(([k, l]) => `<button class="bm-chip2${moodPick === k ? ' on' : ''}" data-mood="${k}">${esc(T(l))}</button>`).join('')}</div><div class="bm-moodout"></div>`);
      if (d.recent.length) parts.push(`<h2 class="bm-h2">${esc(T('Kürzlich entdeckt'))}</h2><div class="bm-artrow">${d.recent.map((a) => { const m = lib.meta.artists[a.toLowerCase()] || {}; return `<button class="bm-artist" data-go="artist" data-id="${esc(a)}"><span class="bm-artistpic" style="--h:${hue(a)}">${m.img ? `<img src="${esc(m.img)}" alt="" loading="lazy">` : `<i>${esc(a.slice(0, 1))}</i>`}</span><b>${esc(a)}</b><small>${esc(T('Neu bei dir'))}</small></button>`; }).join('')}</div>`);
      box.innerHTML = parts.join('');
      const out = $('.bm-moodout', box);
      const showMood = async (k) => {
        moodPick = k;
        $$('[data-mood]', box).forEach((b) => b.classList.toggle('on', b.dataset.mood === k));
        out.innerHTML = '<div class="bm-loading"><i></i><i></i><i></i></div>';
        const songs = await moodSongs(k);
        if (!out.isConnected) return;
        const lbl = T((MOODS.find((x) => x[0] === k) || [])[1] || '');
        out.innerHTML = songs.length ? `<div class="bm-mixrow">${mixTile(dynMix(`mood:${k}`, T('{m}-Mix', { m: lbl }), T('Deine Stimmung, dein Geschmack'), remembered(songs)), 3)}</div>` : `<p class="bm-hint">${esc(T('Nichts gefunden.'))}</p>`;
      };
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-mood]'); if (b) { e.stopPropagation(); showMood(b.dataset.mood); } });
      if (moodPick) showMood(moodPick);
    }).catch(() => { box.innerHTML = ''; });
  }
  // ---- 6. cold start: favourite artists, genres and moods instead of an empty page
  function coldStart(v) {
    const pick = { artists: [...((lib.profile || {}).artists || [])], genres: [...((lib.profile || {}).genres || [])], moods: [...((lib.profile || {}).moods || [])] };
    const c = el('section', 'bm-set bm-cold');
    const GEN = ['Pop', 'Rap/Hip Hop', 'Rock', 'Dance', 'R&B', 'Alternative', 'Electro', 'Heavy Metal', 'Deutsche Musik', 'Latin Musik', 'Jazz', 'Klassik', 'Reggae', 'Soul & Funk', 'Country', 'Indie'];
    const draw = () => {
      c.innerHTML = `<h3>${esc(T('Was hörst du gern?'))}</h3><p class="bm-hint">${esc(T('Wähl ein paar Künstler und Genres – daraus baut B Music sofort deine ersten Empfehlungen. Danach lernt es aus allem, was du hörst.'))}</p>
        <label class="bm-filterwrap">${IC.search}<input class="bm-filter bm-coldq" type="search" autocomplete="off" placeholder="${esc(T('Künstler suchen …'))}"></label><div class="bm-coldres bm-chips"></div>
        <div class="bm-chips">${pick.artists.map((a) => `<span class="bm-qchip"><a>${esc(a)}</a><button data-unart="${esc(a)}">${IC.x}</button></span>`).join('')}</div>
        <small class="bm-coldh">${esc(T('Genres'))}</small><div class="bm-moods">${GEN.map((g) => `<button class="bm-chip2${pick.genres.includes(g) ? ' on' : ''}" data-cg="${esc(g)}">${esc(g)}</button>`).join('')}</div>
        <small class="bm-coldh">${esc(T('Stimmung'))}</small><div class="bm-moods">${MOODS.map(([k, l]) => `<button class="bm-chip2${pick.moods.includes(k) ? ' on' : ''}" data-cm="${k}">${esc(T(l))}</button>`).join('')}</div>
        <div class="bm-row"><button class="bm-btn acc" data-colddone="1" ${pick.artists.length || pick.genres.length ? '' : 'disabled'}>${IC.check}<span>${esc(T('Los geht’s'))}</span></button></div>`;
      const q = $('.bm-coldq', c);
      let tm = 0;
      q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(async () => {
        const r = $('.bm-coldres', c);
        if (!q.value.trim()) { r.innerHTML = ''; return; }
        try { const d = (await getJson(`https://api.deezer.com/search/artist?${new URLSearchParams({ q: q.value.trim(), limit: '6' })}`)).data || []; r.innerHTML = d.map((a) => `<button class="bm-chip2" data-addart="${esc(a.name)}">${esc(a.name)}</button>`).join(''); } catch { /* offline */ }
      }, 350); });
    };
    c.addEventListener('click', (e) => {
      const t = e.target.closest('[data-addart], [data-unart], [data-cg], [data-cm], [data-colddone]');
      if (!t) return;
      e.stopPropagation();
      if (t.dataset.addart) { if (!pick.artists.includes(t.dataset.addart)) pick.artists.push(t.dataset.addart); }
      else if (t.dataset.unart) pick.artists = pick.artists.filter((a) => a !== t.dataset.unart);
      else if (t.dataset.cg) pick.genres = pick.genres.includes(t.dataset.cg) ? pick.genres.filter((g) => g !== t.dataset.cg) : [...pick.genres, t.dataset.cg];
      else if (t.dataset.cm) pick.moods = pick.moods.includes(t.dataset.cm) ? pick.moods.filter((g) => g !== t.dataset.cm) : [...pick.moods, t.dataset.cm];
      else if (t.dataset.colddone) { lib.profile = { ...pick, at: Date.now() }; if (pick.moods[0]) moodPick = pick.moods[0]; profCache = null; lib.meta.cand = null; persist(); route('home'); return; }
      draw();
    });
    draw();
    v.append(c);
  }

  // ---- 7. endless radio: when a list ends, similar songs follow (seed = the last song)
  async function endlessRadio(seed) {
    if (!fx('radio') || !lib.settings.autoRadio) return false;
    const a = (seed && seed.artist) || '';
    if (!a) return false;
    toast(T('Endlos-Radio: ähnliche Songs wie {a}', { a }));
    const recentSet = new Set(lib.recent.slice(0, 60));
    let pool = [];
    const info = await artistInfo(a);
    if (info && info.id) { try { pool = ((await getJson(`https://api.deezer.com/artist/${info.id}/radio?limit=40`)).data || []).map((x) => ({ ...deezerSong(x), seed: a, rank: x.rank })); } catch { /* offline */ } }
    const C = lib.meta.cand;
    if (C) pool = pool.concat(C.items.filter((x) => (x.seed || '') === a || x.artist === a));
    const mine = allSongs().filter((x) => x.artist === a || pool.some((p) => p.artist === x.artist));  // his own files of these artists first
    const list = localize(dedupe([...seedShuffle(mine, `${Date.now()}`).slice(0, 8), ...rank(pool)])).filter((x) => !recentSet.has(x.url)).slice(0, 30);
    if (list.length < 3) return false;
    playList(seedShuffle(list, `${Date.now()}r`), 0);
    return true;
  }

  // ---- 8. karaoke: the line fills word by word (timed to the next line), translation underneath
  let karaOn = false, trOn = false;
  const trMem = {};
  async function translateLine(text) {
    const lang = ['de', 'en', 'tr', 'es', 'fr', 'ru'].includes(LANG) ? LANG : 'de';
    const k = `${lang}|${text}`;
    if (k in trMem) return trMem[k];
    try { const c = localStorage.getItem(`bm.tr.${k}`); if (c != null) return (trMem[k] = c); } catch { /* no storage */ }
    try {
      const d = await getJson(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q: text.slice(0, 450), langpair: `autodetect|${lang}` })}`);
      let t = (d.responseData && d.responseData.translatedText) || '';
      if (!t || norm(t) === norm(text) || /MYMEMORY WARNING|QUERY LENGTH/i.test(t) || (d.responseData && d.responseData.detectedLanguage === lang)) t = '';
      trMem[k] = t;
      try { localStorage.setItem(`bm.tr.${k}`, t); } catch { /* storage full */ }
      return t;
    } catch { return ''; }
  }
  function karaLine(i) {  // called when the lyric line changes
    const box = $('.bm-big .bm-biglyr', root);
    if (!box || !karaOn) return;
    const el2 = $(`.bm-ll[data-i="${i}"]`, box);
    if (el2 && lyrLines[i]) {
      const next = lyrLines[i + 1], d = next ? Math.max(0.6, next.t - lyrLines[i].t) : 4;
      el2.style.setProperty('--kd', `${d / ((state && +state.rate) || 1)}s`);
      el2.classList.remove('kfill'); void el2.offsetWidth; el2.classList.add('kfill');
    }
    if (trOn) for (const j of [i, i + 1, i + 2]) {
      const p = $(`.bm-ll[data-i="${j}"]`, box);
      if (!p || p.dataset.tr || !lyrLines[j] || !lyrLines[j].text.trim()) continue;
      p.dataset.tr = '1';
      translateLine(lyrLines[j].text).then((t) => { if (t && p.isConnected) p.insertAdjacentHTML('beforeend', `<span class="bm-lltr">${esc(t)}</span>`); });
    }
  }
  function karaToggle(kind) {
    const b = $('.bm-big', root);
    if (!b) return;
    if (kind === 'kara') { karaOn = !karaOn; b.classList.toggle('kara', karaOn); }
    if (kind === 'tr') { trOn = !trOn; b.classList.toggle('trans', trOn); if (!trOn) $$('.bm-lltr', b).forEach((x) => x.remove()); $$('.bm-ll', b).forEach((x) => delete x.dataset.tr); }
    $$('[data-act="kara"]', b).forEach((x) => x.classList.toggle('on', karaOn));
    $$('[data-act="trans"]', b).forEach((x) => x.classList.toggle('on', trOn));
    if (lyrIdx >= 0) karaLine(lyrIdx);
  }

  // ---- 9. the yearly review ("Wrapped") – from what B Music counted on his PC
  function viewWrapped(v) {
    const y = new Date().getFullYear(), P = profile();
    const days = Object.entries(lib.stats.days || {}).filter(([d]) => d.startsWith(String(y)));
    const mins = Math.round(days.reduce((a, [, s]) => a + s, 0) / 60);
    const evY = (lib.ev || []).filter((e) => new Date(e.t * 1000).getFullYear() === y && (e.k === 'c' || e.k === 'p' || e.k === 'r'));
    const songSecs = {};
    if (evY.length > 20) evY.forEach((e) => { songSecs[e.u] = (songSecs[e.u] || 0) + (e.d || 0); });
    else Object.assign(songSecs, lib.stats.secs || {});
    const topSongs = Object.entries(songSecs).sort((a, b) => b[1] - a[1]).map(([u, s2]) => ({ x: byUrl(u) || (lib.saved[u] ? { url: u, ...lib.saved[u] } : null), s: s2 })).filter((o) => o.x).slice(0, 5);
    const artSecs = {};
    for (const [u, s2] of Object.entries(songSecs)) { const x = byUrl(u) || lib.saved[u]; if (x && x.artist) artSecs[x.artist] = (artSecs[x.artist] || 0) + s2; }
    const topArts = Object.entries(artSecs).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const totalArt = Object.keys(artSecs).length;
    const bestDay = days.sort((a, b) => b[1] - a[1])[0];
    const share = topArts[0] ? topArts[0][1] / Math.max(1, Object.values(artSecs).reduce((a, b) => a + b, 0)) : 0;
    const persona = P.discovery > 0.35 ? [T('Der Entdecker'), T('Du suchst ständig neue Künstler – kaum jemand ist so neugierig.')] : share > 0.3 ? [T('Der Superfan'), T('{a} ist dein Mensch – fast ein Drittel deiner Zeit.', { a: topArts[0][0] })] : [T('Der Allrounder'), T('Von allem etwas – dein Geschmack ist breit wie ein Festival-Line-up.')];
    header(v, T('Dein Jahr {y}', { y }), T('Dein B-Music-Rückblick – gezählt auf deinem PC'), 'big');
    const w = el('div', 'bm-wrapped');
    w.innerHTML = `<div class="bm-wcard big" style="--wc:#8b5cf6"><small>${esc(T('Gehört'))}</small><b>${num(mins)}</b><span>${esc(T('Minuten Musik'))}</span></div>
      <div class="bm-wcard" style="--wc:#ff4fa0"><small>${esc(T('Künstler'))}</small><b>${num(totalArt)}</b><span>${esc(T('verschiedene'))}</span></div>
      <div class="bm-wcard" style="--wc:#22d3ee"><small>${esc(T('Dein Typ'))}</small><b class="sm">${esc(persona[0])}</b><span>${esc(persona[1])}</span></div>
      ${bestDay ? `<div class="bm-wcard" style="--wc:#e7b84a"><small>${esc(T('Dein stärkster Tag'))}</small><b class="sm">${esc(new Date(bestDay[0]).toLocaleDateString())}</b><span>${num(Math.round(bestDay[1] / 60))} ${esc(T('Minuten'))}</span></div>` : ''}
      <div class="bm-wlist"><h3>${esc(T('Deine Top-Songs'))}</h3>${topSongs.map((o, i) => `<div class="bm-wrow"><em>${i + 1}</em><span class="bm-art" style="--h:${hue(o.x.title)}">${o.x.art ? `<img src="${esc(o.x.art)}" alt="">` : IC.note}</span><span class="bm-tx"><b>${esc(o.x.title)}</b><small>${esc(o.x.artist || '')}</small></span><small>${hrs(o.s)}</small></div>`).join('') || `<p class="bm-hint">${esc(T('Hör ein paar Songs – dann füllt sich dein Rückblick.'))}</p>`}</div>
      <div class="bm-wlist"><h3>${esc(T('Deine Top-Künstler'))}</h3>${topArts.map(([a, s2], i) => { const m = lib.meta.artists[a.toLowerCase()] || {}; return `<div class="bm-wrow" data-go="artist" data-id="${esc(a)}"><em>${i + 1}</em><span class="bm-art round" style="--h:${hue(a)}">${m.img ? `<img src="${esc(m.img)}" alt="">` : esc(a.slice(0, 1))}</span><span class="bm-tx"><b>${esc(a)}</b><small>${esc(m.genre || '')}</small></span><small>${hrs(s2)}</small></div>`; }).join('')}</div>
      ${P.topGenres.length ? `<div class="bm-wlist"><h3>${esc(T('Deine Genres'))}</h3><div class="bm-gbars">${P.topGenres.slice(0, 5).map((g, i) => `<div><span>${esc(g)}</span><i style="--v:${(P.genre[g] || 0) / P.maxGen};--c:${MIXCOLORS[i % MIXCOLORS.length]}"></i></div>`).join('')}</div></div>` : ''}`;
    v.append(w);
    if (topSongs.length) { const r = el('div', 'bm-row'); r.innerHTML = `<button class="bm-btn acc" data-act="playwrapped">${IC.play}<span>${esc(T('Deine Top-Songs abspielen'))}</span></button>`; v.append(r); r._list = topSongs.map((o) => o.x); }
  }

  // ---- 10. equalizer (his own songs; YouTube plays in YouTube's player)
  const EQ_PRE = { flat: [0, 0, 0, 0, 0], phones: [3, 1, -1, 2, 3], room: [2, 0, 0, 1, 3], bass: [7, 4, 0, 0, 1], rock: [4, 2, -1, 3, 4], pop: [-1, 2, 4, 2, -1], vocal: [-2, -1, 3, 4, 1], electro: [5, 3, 0, 2, 5], treble: [-1, 0, 0, 3, 6], night: [-3, -1, 1, 1, -2] };
  const EQ_NAMES = { flat: 'Neutral', bass: 'Bass-Boost', rock: 'Rock', pop: 'Pop', vocal: 'Stimme', electro: 'Electro', treble: 'Höhen', night: 'Nachts leise' };
  const EQ_HZ = ['60 Hz', '230 Hz', '910 Hz', '3,6 kHz', '12 kHz'];
  function eqSend() {
    const s = lib.settings, a = eqAuto && state && state.url === eqAuto.url ? eqAuto : null;  // a song with its own sound: its genre / what he remembered
    mu('eq', { json: JSON.stringify({ on: !!(fx('eq') && (a ? a.pre !== 'flat' : s.eqOn)), g: (a ? EQ_PRE[a.pre] || EQ_PRE.flat : s.eqG || [0, 0, 0, 0, 0]).map(Number) }) }).catch(() => {});
  }
  function eqInto(sec) {
    const s = lib.settings, g = s.eqG || [0, 0, 0, 0, 0];
    const box = sec(T('Equalizer'), `<label class="bm-sw"><span><b>${esc(T('Equalizer an'))}</b><small>${esc(T('Wirkt auf deine eigenen Songs. YouTube-Songs laufen in YouTubes Player – dort geht kein Equalizer.'))}</small></span><input type="checkbox" data-eqon ${s.eqOn ? 'checked' : ''}><i></i></label>
      <div class="bm-moods">${Object.keys(EQ_PRE).map((k) => `<button class="bm-chip2${s.eqPre === k ? ' on' : ''}" data-eqpre="${k}">${esc(T(EQ_NAMES[k]))}</button>`).join('')}</div>
      <div class="bm-eq">${EQ_HZ.map((h, i) => `<label><output>${g[i] > 0 ? '+' : ''}${g[i]} dB</output><input type="range" min="-12" max="12" step="1" value="${g[i]}" data-eqb="${i}" orient="vertical"><small>${h}</small></label>`).join('')}</div>`);
    const paint = () => { const gg = lib.settings.eqG || [0, 0, 0, 0, 0]; $$('[data-eqb]', box).forEach((r) => { const i = +r.dataset.eqb; r.value = gg[i]; r.previousElementSibling.textContent = `${gg[i] > 0 ? '+' : ''}${gg[i]} dB`; }); $$('[data-eqpre]', box).forEach((b) => b.classList.toggle('on', b.dataset.eqpre === lib.settings.eqPre)); };
    box.addEventListener('input', (e) => { const i = e.target.dataset.eqb; if (i == null) return; e.stopPropagation(); const gg = [...(lib.settings.eqG || [0, 0, 0, 0, 0])]; gg[+i] = +e.target.value; lib.settings.eqG = gg; lib.settings.eqPre = ''; lib.settings.eqOn = true; $('[data-eqon]', box).checked = true; paint(); eqAuto = null; eqSend(); persist(); });
    box.addEventListener('change', (e) => { if (e.target.matches('[data-eqon]')) { e.stopPropagation(); lib.settings.eqOn = e.target.checked; eqSend(); persist(); } });
    if (!APP.web) genreEqRow(box);
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-eqpre]'); if (!b) return; e.stopPropagation(); lib.settings.eqPre = b.dataset.eqpre; lib.settings.eqG = [...EQ_PRE[b.dataset.eqpre]]; lib.settings.eqOn = b.dataset.eqpre !== 'flat'; $('[data-eqon]', box).checked = lib.settings.eqOn; paint(); eqAuto = null; eqSend(); persist(); });
  }

  // ---- 11. one-click Spotify: the B-Look inside his Spotify reads his library and the songs of each list
  const spWait = [];
  window.bmSpotifyLib = (d) => { const i = spWait.findIndex((w) => w.op === d.op && (d.op !== 'tracks' || w.uri === d.uri)); if (i >= 0) { const w = spWait.splice(i, 1)[0]; clearTimeout(w.tm); w.res(d); } };
  const spAsk = (q, ms) => new Promise((res, rej) => { const w = { op: q.op, uri: q.uri, res, tm: setTimeout(() => { const i = spWait.indexOf(w); if (i >= 0) spWait.splice(i, 1); rej(new Error(T('Spotify antwortet nicht. Ist Spotify offen und der B-Look an (B Tools → B Spotify)?'))); }, ms) }; spWait.push(w); mu('spotify', { json: JSON.stringify(q) }).catch(() => {}); });
  async function spotifyPick(out) {
    out.innerHTML = `<div class="bm-azprog"><b>${esc(T('Frage dein Spotify …'))}</b><div class="bm-quota"><i style="--v:0.2"></i></div></div>`;
    let lib2;
    try { lib2 = await spAsk({ op: 'lib' }, 25000); } catch (e) { out.innerHTML = `<p class="bm-hint warn">${esc(e.message)}</p>`; return; }
    const items = (lib2.items || []).filter((x) => /^spotify:(playlist|album|collection|user:[^:]+:collection)/.test(x.uri) || /collection/.test(x.uri));
    if (!items.length) { out.innerHTML = `<p class="bm-hint warn">${esc(T('In deinem Spotify wurde keine Bibliothek gefunden – öffne links „Deine Bibliothek“.'))}</p>`; return; }
    out.innerHTML = `<h3 class="bm-azh">${esc(T('Deine Spotify-Bibliothek'))}</h3>${items.map((x, i) => `<div class="bm-azlist"><label class="bm-azchk"><input type="checkbox" data-spi="${i}" ${i < 6 ? 'checked' : ''}><i></i></label><span class="bm-azart">${x.img ? `<img src="${esc(x.img)}" alt="">` : `<i style="--h:${hue(x.name)}"></i>`}</span><div class="bm-aztx"><b>${esc(x.name)}</b><small>${esc(x.sub || '')}</small></div></div>`).join('')}
      <div class="bm-row"><button class="bm-btn acc" data-spgo="1">${IC.spark}<span>${esc(T('Diese Listen holen'))}</span></button></div>`;
    out.querySelector('[data-spgo]').addEventListener('click', async (e) => {
      e.stopPropagation();
      const pickL = items.filter((_, i) => { const c = $(`[data-spi="${i}"]`, out); return c && c.checked; });
      AZ.lists = []; AZ.note = [];
      for (let k = 0; k < pickL.length; k++) {
        const x = pickL[k];
        out.innerHTML = `<div class="bm-azprog"><b>${esc(T('Lese „{n}“ in Spotify … ({a} von {b})', { n: x.name, a: k + 1, b: pickL.length }))}</b><div class="bm-quota"><i style="--v:${(k + 0.5) / pickL.length}"></i></div></div>`;
        try {
          const r = await spAsk({ op: 'tracks', uri: x.uri, max: 2000 }, 120000);
          const liked = /collection/.test(x.uri);
          const songsL = (r.items || []).map((t) => ({ title: t.name, artist: (t.sub || '').split(',')[0].trim(), art: t.img || '' })).filter((t) => t.title);
          if (songsL.length) AZ.lists.push({ name: liked ? T('Lieblingssongs') : x.name, liked, items: songsL });
        } catch (err) { AZ.note.push(`${x.name}: ${err.message}`); }
      }
      out.innerHTML = `<div class="bm-azprog"><b>${esc(T('Finde die Songs …'))}</b><div class="bm-quota"><i style="--v:0.05"></i></div></div>`;
      await azMatch(out);
      azShow(out);
    });
  }

  // ---- 12. privacy: everything B Music learned can be deleted
  function forgetTaste() { lib.ev = []; lib.rechist = {}; lib.profile = null; lib.meta.cand = null; lib.meta.recs = null; lib.meta.moods = {}; profCache = null; persist(); toast(T('Dein Geschmacksprofil ist gelöscht')); }
  // =====================================================================================================
  // 2.2.0 – extras: phone remote + party + listen along (LAN), Beat-Wallpaper, DJ crossfade, voice-out karaoke,
  // lyrics poster, Discord status. Each one can be switched off (Settings → Extras / Funktionen).
  // =====================================================================================================
  // ---- the phone asks (page RPC through the app's small home-network server)
  const party = { list: [] };
  const packSong = (x) => ({ url: x.url, title: x.title, artist: x.artist || '', art: /^https:/.test(x.art || '') ? x.art : '', dur: x.dur || 0 });
  function partySort() { party.list.sort((a, b) => b.votes - a.votes || a.at - b.at); }
  function partyWish(x, by, devId) {
    const p = party.list.find((y) => y.x.url === x.url);
    if (p) { partyVote(x.url, devId); return; }
    party.list.push({ x, votes: 1, by, devs: new Set([devId]), at: Date.now() });
    partySort();
    toast(T('{n} wünscht sich „{t}“', { n: by, t: x.title }));
    if (!(state && state.has && state.playing)) partyNext();
  }
  function partyVote(url, devId) { const p = party.list.find((y) => y.x.url === url); if (!p || p.devs.has(devId)) return; p.devs.add(devId); p.votes++; partySort(); }
  function partyNext() {  // the most wished song plays after the current one (or right away when nothing plays)
    if (!lib.settings.party || !party.list.length) return false;
    const p = party.list.shift();
    if (state && state.has && state.playing) queueSong(p.x, 'next1', true); else playList([p.x], 0);
    return true;
  }
  async function rpcHandle(r) {
    if (r.op === 'search') {
      const q = norm(r.q || '');
      const pool = allSongs().filter((x) => !x.live);
      const hits = q ? pool.filter((x) => norm(`${x.title} ${x.artist} ${x.album || ''}`).includes(q)) : sorted(pool, 'new', 1);
      return { items: hits.slice(0, 40).map(packSong) };
    }
    if (r.op === 'play' || r.op === 'next') { const x = byUrl(r.url); if (!x) return { error: T('Nicht gefunden') }; if (r.op === 'play') playList([x], 0); else queueSong(x, 'next1', true); return { ok: true }; }
    if (r.op === 'party') return { on: !!lib.settings.party, list: party.list.map((p) => ({ ...packSong(p.x), votes: p.votes, by: p.by })) };
    if (r.op === 'wish') { if (!lib.settings.party) return { error: T('Der Party-Modus ist am PC aus.') }; const x = byUrl(r.url); if (!x) return { error: T('Nicht gefunden') }; partyWish(x, String(r.by || 'Gast').slice(0, 24), String(r.dev || '?')); return { ok: true }; }
    if (r.op === 'vote') { partyVote(r.url, String(r.dev || '?')); return { ok: true }; }
    if (r.op === 'listen') {
      const s = state || {};
      if (!s.has) return { file: '', yt: '' };
      const x = byUrl(s.url) || {};
      const yt = isYT(s.url) ? (ytId(s.url) || lib.ytmap[(s.url || '').slice(4)] || '') : '';
      return { file: isFile(s.url) ? s.url : '', yt, pos: s.pos || 0, playing: !!s.playing, title: x.title || s.title || '', artist: x.artist || s.artist || '' };
    }
    return { error: 'unknown' };
  }
  window.bmRpc = async (rid, req) => {
    let res;
    try { res = await rpcHandle(req || {}); } catch (e) { res = { error: e.message }; }
    mu('rpcReply', { rid, json: JSON.stringify(res) }).catch(() => {});
  };

  // ---- Discord status: song, artist, cover, time (needs his Discord application's Client ID)
  let discordSig = '';
  function discordTick(s) {
    const id = (lib.settings.discordId || '').trim();
    if (!fx('discord') || !id) { if (discordSig) { discordSig = ''; mu('discord', { cid: id, on: false }).catch(() => {}); } return; }
    const x = s && s.has ? (byUrl(s.url) || {}) : {};
    const title = (x.title || (s && s.title) || ''), artist = x.artist || (s && s.artist) || '';
    const playing = !!(s && s.has && s.playing);
    const sig = `${s && s.url}|${playing}|${Math.round(((s && s.pos) || 0) / 15)}`;
    if (sig === discordSig) return;
    discordSig = sig;
    const start = playing ? Date.now() - ((s.pos || 0) * 1000) : 0, end = playing && s.dur ? start + s.dur * 1000 : 0;
    mu('discord', { cid: id, on: true, title, artist, art: /^https:/.test(x.art || '') ? x.art : (/^https:/.test((s && s.art) || '') ? s.art : ''), start, end, playing }).catch(() => {});
  }

  // ---- the app-side switches go to the player / wallpaper at the start and when changed
  function extrasSend() {
    const s = lib.settings;
    mu('xfade', { s: fx('dj') ? +(s.xfade || 0) : 0 }).catch(() => {});
    mu('beat', { on: !!(fx('beat') && s.beatOn), amt: +(s.beatAmt ?? 0.6) }).catch(() => {});
    mu('vocal', { on: false }).catch(() => {});
    if (fx('rgb') && s.rgbOn) mu('rgb', { on: true }).catch(() => {});
  }
  let vocalOn = false;
  function vocalToggle() {
    vocalOn = !vocalOn;
    mu('vocal', { on: vocalOn }).catch(() => {});
    $$('[data-act="vocal"]', root).forEach((b) => b.classList.toggle('on', vocalOn));
    toast(vocalOn ? T('Stimme raus – Karaoke mit deinen eigenen Songs') : T('Stimme wieder an'));
  }

  // ---- lyrics poster: a picture with the line, the cover and the song – to save or to copy
  async function coverData(art) {
    if (!art) return '';
    if (/^data:/.test(art)) return art;
    if (/^https:/.test(art)) { try { return (await mu('imgdata', { url: art })).src || ''; } catch { return ''; } }
    return '';
  }
  const loadImg = (src) => new Promise((res) => { if (!src) { res(null); return; } const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  async function drawPoster(cv, line, x) {
    const W = 1080, H = 1350, c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const img = await loadImg(await coverData(x.art));
    const acc = getComputedStyle(root).getPropertyValue('--bm-acc').trim() || '#8b5cf6';
    c.fillStyle = '#0d0b1a'; c.fillRect(0, 0, W, H);
    if (img) { c.save(); c.filter = 'blur(60px) saturate(1.5) brightness(.5)'; c.drawImage(img, -150, -150, W + 300, H + 300); c.restore(); }
    else { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, acc); g.addColorStop(1, '#130f24'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    const shade = c.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, 'rgba(0,0,0,.05)'); shade.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = shade; c.fillRect(0, 0, W, H);
    const S = 520, cx = (W - S) / 2, cy = 150;
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 60; c.shadowOffsetY = 24;
    c.beginPath(); c.roundRect(cx, cy, S, S, 34); c.fillStyle = '#1b1830'; c.fill(); c.restore();
    c.save(); c.beginPath(); c.roundRect(cx, cy, S, S, 34); c.clip();
    if (img) c.drawImage(img, cx, cy, S, S); else { c.fillStyle = acc; c.fillRect(cx, cy, S, S); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '700 220px Segoe UI'; c.textAlign = 'center'; c.fillText('♪', W / 2, cy + S * 0.7); }
    c.restore();
    c.textAlign = 'center'; c.fillStyle = '#fff';
    let size = 64, lines = [];
    const wrap = (sz) => { c.font = `800 ${sz}px 'Segoe UI', sans-serif`; const out = []; let curL = ''; for (const w of line.split(/\s+/)) { const t = curL ? `${curL} ${w}` : w; if (c.measureText(t).width > W - 160 && curL) { out.push(curL); curL = w; } else curL = t; } if (curL) out.push(curL); return out; };
    for (; size >= 38; size -= 4) { lines = wrap(size); if (lines.length <= 4) break; }
    lines = lines.slice(0, 5);
    c.shadowColor = acc; c.shadowBlur = 30;
    const top = cy + S + 110;
    lines.forEach((l, i) => c.fillText(l, W / 2, top + i * size * 1.22));
    c.shadowBlur = 0;
    c.font = "700 34px 'Segoe UI', sans-serif"; c.fillStyle = 'rgba(255,255,255,.92)'; c.fillText(x.title || '', W / 2, H - 140);
    c.font = "500 28px 'Segoe UI', sans-serif"; c.fillStyle = 'rgba(255,255,255,.65)'; c.fillText(x.artist || '', W / 2, H - 96);
    c.font = "800 24px 'Segoe UI', sans-serif"; c.fillStyle = acc; c.fillText('B Music', W / 2, H - 48);
  }
  async function lyricPoster() {
    const x = curSong();
    if (!x) { toast(T('Nichts läuft')); return; }
    const lines = (lyrLines || []).map((l) => l.text).filter((t) => t && t.trim());
    let pick = lyrIdx >= 0 && lyrLines[lyrIdx] && lyrLines[lyrIdx].text.trim() ? lyrLines[lyrIdx].text : lines[0] || x.title;
    const d = el('div', 'bm-dialog');
    d.innerHTML = `<div class="bm-card bm-poster"><h3>${esc(T('Lyrics-Poster'))}</h3><canvas></canvas>
      ${lines.length ? `<label class="bm-sw"><span><b>${esc(T('Zeile'))}</b></span><select class="bm-sort">${lines.map((l, i) => `<option value="${i}" ${l === pick ? 'selected' : ''}>${esc(l.slice(0, 70))}</option>`).join('')}</select></label>` : ''}
      <div class="bm-row end"><button class="bm-btn" data-px="close">${esc(T('Schließen'))}</button><button class="bm-btn" data-px="copy">${esc(T('Kopieren'))}</button><button class="bm-btn acc" data-px="save">${IC.down}<span>${esc(T('Speichern'))}</span></button></div></div>`;
    root.append(d);
    const cv = $('canvas', d);
    await drawPoster(cv, pick, x);
    const sel = $('select', d);
    if (sel) sel.addEventListener('change', () => { pick = lines[+sel.value]; drawPoster(cv, pick, x); });
    d.addEventListener('click', async (e) => {
      e.stopPropagation();
      const b = e.target.closest('[data-px]');
      if (e.target === d || (b && b.dataset.px === 'close')) { d.classList.add('out'); setTimeout(() => d.remove(), 180); return; }
      if (!b) return;
      if (b.dataset.px === 'save') { const a = document.createElement('a'); a.download = `${(x.artist ? `${x.artist} - ` : '') + x.title} (Lyrics).png`.replace(/[\\/:*?"<>|]/g, ' '); a.href = cv.toDataURL('image/png'); a.click(); toast(T('Poster gespeichert (Downloads)')); }
      if (b.dataset.px === 'copy') { try { const blob = await new Promise((res) => cv.toBlob(res, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast(T('Poster kopiert – einfach einfügen')); } catch { toast(T('Kopieren ging nicht – speichere das Poster')); } }
    });
  }

  // ---- settings → Extras
  function extrasInto(v, sec, sw) {
    const s = lib.settings;
    // phone remote / party / listen along
    if (fx('remote')) {
      const box = sec(T('Handy-Fernbedienung, Party & Mithören'), `<p class="bm-hint">${esc(T('Steuer B Music vom Handy, lass Freunde Songs wünschen oder hör auf einem zweiten Gerät mit – alles im selben WLAN, ohne App: QR-Code scannen.'))}</p>
        <label class="bm-sw"><span><b>${esc(T('Handy-Zugang an'))}</b><small>${esc(T('Nur in deinem WLAN und nur mit dem geheimen Code im Link. Beim ersten Mal fragt Windows, ob B Music im Netzwerk erreichbar sein darf – „Zulassen“ (privates Netzwerk).'))}</small></span><input type="checkbox" data-rm="on" ${s.remoteOn ? 'checked' : ''}><i></i></label>
        <div class="bm-remote"></div>
        <label class="bm-sw"><span><b>${esc(T('Party-Modus'))}</b><small>${esc(T('Freunde wünschen sich Songs aus deiner Bibliothek und stimmen ab – der beliebteste Wunsch läuft als Nächstes.'))}</small></span><input type="checkbox" data-rm="party" ${s.party ? 'checked' : ''}><i></i></label>
        <div class="bm-partylist"></div>`);
      const out = $('.bm-remote', box);
      const show = (r) => {
        if (!r || !r.on) { out.innerHTML = ''; return; }
        let qr = '';
        try { qr = BQR.svg(r.url, { dark: '#0d0b1a', light: '#ffffff' }); } catch { /* too long */ }
        out.innerHTML = `<div class="bm-qr"><div class="bm-qrimg">${qr}</div><div><b>${esc(T('Mit dem Handy scannen'))}</b><code>${esc(r.url)}</code><small>${esc(T('Handy und PC müssen im selben WLAN sein.'))}</small><div class="bm-row"><button class="bm-btn" data-rm="copy">${esc(T('Link kopieren'))}</button><button class="bm-btn" data-rm="new">${esc(T('Neuer Code'))}</button></div></div></div>`;
        out._url = r.url;
      };
      if (s.remoteOn) mu('remote', { on: true }).then(show).catch(() => {});
      const drawParty = () => { const pl = $('.bm-partylist', box); if (!pl) return; pl.innerHTML = s.party && party.list.length ? `<p class="bm-hint">${esc(T('Wünsche'))}: ${party.list.map((p) => `${esc(p.x.title)} (♥${p.votes}, ${esc(p.by)})`).join(' · ')}</p>` : ''; };
      drawParty();
      box.addEventListener('change', (e) => {
        const k = e.target.dataset.rm; if (!k) return; e.stopPropagation();
        if (k === 'on') { s.remoteOn = e.target.checked; persist(); mu('remote', { on: s.remoteOn }).then(show).catch(() => {}); }
        if (k === 'party') { s.party = e.target.checked; persist(); if (!s.party) party.list = []; drawParty(); }
      });
      box.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-rm]'); if (!b) return; e.stopPropagation();
        if (b.dataset.rm === 'copy' && out._url) navigator.clipboard.writeText(out._url).then(() => toast(T('Link kopiert')), () => {});
        if (b.dataset.rm === 'new') mu('remoteNew').then((r) => { show(r); toast(T('Neuer Code – alte Handy-Links gehen nicht mehr')); }).catch(() => {});
      });
    }
    if (fx('beat')) {
      const b = sec(T('Beat-Wallpaper'), sw('beatOn', T('Wallpaper pulsiert im Takt'), T('Hört mit, was dein PC spielt (B Music, YouTube, Spotify, Spiele) – jeder Bass-Schlag zoomt dein Live-Wallpaper kurz heran.'))
        + `<label class="bm-rg"><span><b>${esc(T('Stärke'))}</b><output>${Math.round((s.beatAmt ?? 0.6) * 100)}%</output></span><input type="range" min="0.1" max="1" step="0.05" value="${s.beatAmt ?? 0.6}" data-beatamt></label>`);
      b.addEventListener('input', (e) => { if (e.target.dataset.beatamt == null) return; e.stopPropagation(); s.beatAmt = +e.target.value; e.target.previousElementSibling.querySelector('output').textContent = `${Math.round(s.beatAmt * 100)}%`; persist(); extrasSend(); });
      b.addEventListener('change', (e) => { if (e.target.dataset.set === 'beatOn') setTimeout(extrasSend, 0); });
    }
    if (fx('dj')) {
      const d = sec(T('DJ-Übergänge'), `<label class="bm-rg"><span><b>${esc(T('Überblenden zwischen Songs'))}</b><output>${(s.xfade || 0) ? `${s.xfade} s` : esc(T('Aus'))}</output></span><input type="range" min="0" max="12" step="1" value="${s.xfade || 0}" data-xf></label>
        <p class="bm-hint">${esc(T('Der nächste Song startet leise unter dem Ende des aktuellen und übernimmt weich – wie ein DJ. Für deine eigenen Songs; YouTube-Songs wechseln ohne Überblendung.'))}</p>`);
      d.addEventListener('input', (e) => { if (e.target.dataset.xf == null) return; e.stopPropagation(); s.xfade = +e.target.value; e.target.previousElementSibling.querySelector('output').textContent = s.xfade ? `${s.xfade} s` : T('Aus'); persist(); extrasSend(); });
    }
    if (fx('discord')) {
      const dc = sec(T('Discord-Status'), `<p class="bm-hint">${esc(T('Discord zeigt deinen Freunden, was du in B Music hörst – mit Cover und Zeit. Dafür braucht Discord die ID einer eigenen (kostenlosen) Discord-Anwendung:'))}</p>
        <ol class="bm-steps"><li>${esc(T('discord.com/developers/applications öffnen → „New Application“ → Name „B Music“.'))}</li><li>${esc(T('Die „Application ID“ kopieren und hier einfügen.'))}</li></ol>
        <label class="bm-sw"><span><b>${esc(T('Discord Application ID'))}</b></span><input class="bm-keyin" type="text" data-set="discordId" value="${esc(s.discordId || '')}" placeholder="123456789012345678"></label>
        <div class="bm-row"><button class="bm-btn" data-dc="open">${esc(T('Discord-Entwicklerseite öffnen'))}</button></div>`);
      dc.addEventListener('click', (e) => { if (e.target.closest('[data-dc]')) { e.stopPropagation(); host('openExternal', { url: 'https://discord.com/developers/applications' }).catch(() => {}); } });
    }
  }
  // ---- song recognition: 12 s of what the PC plays (or the microphone) -> AcoustID (his own free key)
  let recBusyNow = false;
  const recogErr = () => ({ silent: T('Nichts zu hören – läuft gerade Musik?'), nomic: T('Kein Mikrofon gefunden.'), micblocked: T('Das Mikrofon ist gesperrt (Windows → Datenschutz → Mikrofon).'), fpcalc: T('Der Fingerabdruck ging nicht.'), nokey: T('Kein AcoustID-Schlüssel.'), offline: T('AcoustID ist nicht erreichbar.'), nodevice: T('Kein Lautsprecher gefunden.'), 'invalid API key': T('Schlüssel abgelehnt – nimm den API-Key einer Anwendung (acoustid.org/new-application), nicht den Benutzer-Schlüssel.') });
  // record 12 s -> fingerprint -> AcoustID -> the best match, then Deezer for the cover; {x, hit} or {error}
  async function recogCore(mic) {
    let r;
    try { r = await mu('recognize', { key: acKey(), mic }); } catch (e) { r = { error: e.message }; }
    let hit = null;
    if (!r.error && r.result) {
      try {
        const a = JSON.parse(r.result);
        if (a.status === 'error') r.error = (a.error && a.error.message) || 'AcoustID';
        const best = (a.results || []).filter((x) => x.recordings && x.recordings.length).sort((x, y) => y.score - x.score)[0];
        if (best) { const rec = best.recordings.find((x) => x.title && x.artists) || best.recordings[0]; hit = { title: rec.title, artist: (rec.artists || []).map((x) => x.name).join(', '), score: best.score, album: ((rec.releasegroups || [])[0] || {}).title || '' }; }
      } catch { r.error = 'AcoustID'; }
    }
    if (!hit) return { error: r.error ? recogErr()[r.error] || r.error : T('AcoustID kennt diesen Song nicht – am besten klappt es mit dem Original (nicht live, nicht remixt).') };
    let x = { url: `ytq:${hit.artist.split(',')[0]} - ${hit.title}`, title: hit.title, artist: hit.artist.split(',')[0], art: '' };
    try { const dz = ((await getJson(`https://api.deezer.com/search?${new URLSearchParams({ q: `artist:"${x.artist}" track:"${x.title}"`, limit: '1' })}`)).data || [])[0]; if (dz) x = deezerSong(dz); } catch { /* offline */ }
    return { x: localize([x])[0], hit };
  }
  // the floating button was held: the card at the button listens, this page does the work
  let recogHit = null;
  window.bmRecogStart = async () => {
    const show = (o) => mu('recogShow', { json: JSON.stringify(o) }).catch(() => {});
    if (!acKey()) { show({ phase: 'fail', msg: T('Für die Song-Erkennung braucht B Music einen AcoustID-Schlüssel (Einstellungen → Extras).') }); return; }
    if (recBusyNow) return;
    recBusyNow = true;
    const res = await recogCore(false);
    recBusyNow = false;
    if (!res.x) { recogHit = null; show({ phase: 'fail', msg: res.error }); return; }
    recogHit = res.x;
    show({ phase: 'result', title: res.x.title, artist: res.hit.artist, art: /^https:/.test(res.x.art || '') ? res.x.art : '', liked: lib.likes.includes(res.x.url) });
  };
  window.bmRecogAct = (act) => {
    const x = recogHit;
    if (!x) return;
    if (act === 'like') toggleLike(x, null);
    else if (act === 'play') playList([x], 0);
  };
  async function recognize(mic = false) {
    if (recBusyNow) return;
    const key = acKey();
    if (!key) { toast(T('Für die Song-Erkennung braucht B Music deinen kostenlosen AcoustID-Schlüssel (Einstellungen → Extras).'), false, true); stab = 'extras'; route('settings', null, true); return; }
    recBusyNow = true;
    const d = el('div', 'bm-dialog');
    d.innerHTML = `<div class="bm-card bm-recog"><div class="bm-recwave"><i></i><i></i><i></i><i></i><i></i></div><h3>${esc(mic ? T('Hört übers Mikrofon zu …') : T('Hört zu, was dein PC spielt …'))}</h3><p class="bm-hint">${esc(T('12 Sekunden – lass den Song laufen.'))}</p></div>`;
    root.append(d);
    const res = await recogCore(mic);
    recBusyNow = false;
    const card = $('.bm-card', d);
    const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 180); };
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-rc="close"]')) { e.stopPropagation(); close(); } });
    if (!res.x) { card.innerHTML = `<h3>${esc(T('Nicht erkannt'))}</h3><p class="bm-hint">${esc(res.error)}</p><div class="bm-row end"><button class="bm-btn" data-rc="close">${esc(T('Schließen'))}</button></div>`; return; }
    const x = res.x, hit = res.hit;
    card.innerHTML = `<div class="bm-rechit"><span class="bm-art" style="--h:${hue(x.title)}">${x.art ? `<img src="${esc(x.art)}" alt="">` : IC.note}</span><div><small>${esc(T('Erkannt'))} · ${Math.round(hit.score * 100)} %</small><b>${esc(x.title)}</b><span>${esc(hit.artist)}${hit.album ? ` · ${esc(hit.album)}` : ''}</span></div></div>
      <div class="bm-row end"><button class="bm-btn" data-rc="close">${esc(T('Schließen'))}</button><button class="bm-btn" data-rc="artist">${IC.user}<span>${esc(T('Zum Künstler'))}</span></button><button class="bm-btn" data-rc="add">${IC.plus}<span>${esc(T('Zur Bibliothek'))}</span></button><button class="bm-btn acc" data-rc="play">${IC.play}<span>${esc(T('Abspielen'))}</span></button></div>`;
    card.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rc]'); if (!b) return; e.stopPropagation();
      if (b.dataset.rc === 'play') { playList([x], 0); close(); }
      if (b.dataset.rc === 'add') { change(T('In deiner Bibliothek'), () => remember(x)); b.remove(); }
      if (b.dataset.rc === 'artist') { close(); route('artist', x.artist); }
      if (b.dataset.rc === 'close') close();
    });
  }
  function recogRgbInto(sec, sw) {
    const s = lib.settings;
    if (fx('recognize')) {
      const rc = sec(T('Song-Erkennung'), `<p class="bm-hint">${esc(T('„Welcher Song ist das?“ – B Music hört 12 Sekunden zu (was dein PC spielt oder das Mikrofon) und fragt die freie AcoustID-Datenbank. Dafür brauchst du einen eigenen kostenlosen Schlüssel:'))}</p>
        <ol class="bm-steps"><li>${esc(T('acoustid.org/new-application öffnen und anmelden.'))}</li><li>${esc(T('Name „B Music“ eintragen → den „API Key“ kopieren und hier einfügen.'))}</li><li>${esc(T('Wichtig: der Schlüssel der ANWENDUNG – nicht dein Benutzer-Schlüssel von der Profilseite.'))}</li></ol>
        <p class="bm-hint">${esc(T('Tipp: Den schwebenden Knopf gedrückt halten erkennt den Song auch.'))}</p>
        <label class="bm-sw"><span><b>${esc(T('AcoustID-Schlüssel'))}</b></span><input class="bm-keyin" type="password" data-set="acoustidKey" value="${esc(s.acoustidKey || '')}" placeholder="abcDEF123"></label>
        <div class="bm-row"><button class="bm-btn" data-rcs="open">${esc(T('AcoustID öffnen'))}</button><button class="bm-btn acc" data-rcs="pc">${IC.spark}<span>${esc(T('Jetzt erkennen'))}</span></button><button class="bm-btn" data-rcs="mic">${esc(T('Übers Mikrofon'))}</button></div>`);
      rc.addEventListener('click', (e) => { const b = e.target.closest('[data-rcs]'); if (!b) return; e.stopPropagation(); if (b.dataset.rcs === 'open') host('openExternal', { url: 'https://acoustid.org/new-application' }).catch(() => {}); else recognize(b.dataset.rcs === 'mic'); });
    }
    if (fx('rgb')) {
      const rg = sec(T('RGB-Licht (Corsair iCUE)'), `<p class="bm-hint">${esc(T('Deine Corsair-Geräte leuchten in der Farbe des Covers und pulsieren im Bass. Einmalig in iCUE: Einstellungen → „SDK aktivieren“ (bzw. „Software and Games → Enable SDK“) einschalten.'))}</p>
        ${sw('rgbOn', T('RGB-Licht an'), T('Aus = iCUE zeigt wieder seine eigene Beleuchtung.'))}<p class="bm-hint bm-rgbst"></p>`);
      const st2 = $('.bm-rgbst', rg);
      const showSt = (r) => { if (!st2 || !r) return; st2.textContent = !r.on ? '' : r.err === 'dll' ? T('Die iCUE-SDK-Datei fehlt – B Tools neu installieren.') : r.err === 'refused' || r.err === 'noicue' ? T('iCUE antwortet nicht – ist iCUE offen und „SDK“ in iCUE eingeschaltet?') : r.err === 'nodevices' ? T('iCUE ist verbunden, aber es wurden keine steuerbaren Geräte gefunden.') : r.devices ? T('Verbunden – {n} Geräte leuchten mit.', { n: r.devices }) : T('Verbinde mit iCUE …'); };
      rg.addEventListener('change', (e) => { if (e.target.dataset.set !== 'rgbOn') return; setTimeout(() => { mu('rgb', { on: !!s.rgbOn }).then(showSt).catch(() => {}); setTimeout(() => mu('rgbStatus').then(showSt).catch(() => {}), 6000); }, 0); });
      if (s.rgbOn) mu('rgbStatus').then(showSt).catch(() => {});
    }
  }
  function onSetting(e) {
    const k = e.target.dataset.set;
    if (!k) return;
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value;
    lib.settings[k] = val;
    const o = e.target.closest('label') && e.target.closest('label').querySelector('output');
    if (o) o.textContent = k === 'volume' ? `${Math.round(val * 100)}%` : `${val}${e.target.dataset.unit || ''}`;
    if (k === 'rate') cmd({ action: 'rate', r: val });
    if (k === 'volume') cmd({ action: 'volume', v: val });
    if (k === 'repeat') cmd({ action: 'repeat', mode: val });
    if (k === 'autoHide') mu('autohide', { on: !!val }).catch(() => {});
    if (/^(coverTheme|fx|bigFog|norm|soundMode|sbSkip|smtc|lyrOverlay|djVoice|viz)/.test(k)) fxApply(k);
    if (/^bgFx/.test(k)) bgfxStart();
    if (k === 'bigVideo') bigVid();
    if (k === 'barAlways') root.classList.toggle('bm-noplay', !val && !(state && state.has));
    if (k === 'ytVideo' && ytActive()) { const b = $('.bm-yt', root); b.classList.toggle('bm-ytvid', !!val); root.classList.toggle('bm-ytmode', !!val); }
    if (k === 'ytKey' && val) ytApi().catch(() => {});
    if (k === 'accent') lib.settings.accentSet = true;
    applySettings();
    persist();
  }
  // ---- languages: only B Music's own texts change, live, without reloading (the sound stays as it is) ----
  let langAuto = false;
  async function setLanguage(code) {
    try { await host('setLang', { name: code }); } catch { /* outside the app */ }
    langAuto = code === 'auto';
    if (langAuto) { try { LANG = (await host('lang')).lang || 'de'; } catch { LANG = 'de'; } } else LANG = code;
    document.documentElement.lang = LANG;
    mixCache = null;
    buildChrome();
    buildPlayer();
    wasPlaying = null;
    lastUrl = '';
    renderSide();
    route(cur.view, cur.arg, true);
    if (lookOpen) openLook();
    poll();
    toast(T('Sprache geändert'));
  }
  // ---- sleep timer
  let sleepAt = 0, sleepMin = 0, sleepT = 0;
  function setSleep(min) {
    clearTimeout(sleepT);
    sleepMin = min;
    sleepAt = min ? Date.now() + min * 60000 : 0;
    if (min) sleepT = setTimeout(() => { if (state && state.playing) cmd({ action: 'toggle' }); sleepAt = 0; sleepMin = 0; toast(T('Gute Nacht – Musik pausiert')); }, min * 60000);
    toast(min ? T('Einschlaf-Timer: {m} min', { m: min }) : T('Einschlaf-Timer aus'));
  }

  // ---- the sound bar: 24 bands of what the PC plays (the app listens, only while music plays), drawn smoothly
  const viz = { cur: new Array(24).fill(0), tgt: new Array(24).fill(0), raf: 0, asking: false, last: 0 };
  function vizOn() { return (lib.settings.viz !== false || lib.settings.fxPulse !== false || bigOpen) && state && state.has && state.playing && !pageAsleep && document.visibilityState === 'visible'; }
  setInterval(async () => {  // the levels, 20× a second, only while something plays
    if (!vizOn() || viz.asking) return;
    viz.asking = true;
    try { const r = await mu('bands'); if (Array.isArray(r.b)) viz.tgt = r.b; } catch { /* older app */ }
    viz.asking = false;
    if (!viz.raf) viz.raf = requestAnimationFrame(vizDraw);
  }, 50);
  function vizDraw() {
    viz.raf = 0;
    const cv = root && $('.bm-viz', root);
    if (!cv) return;
    const on = vizOn();
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const amt = (lib.settings.vizAmt || 100) / 100, n = 24;
    let alive = false;
    for (let i = 0; i < n; i++) {  // glide towards the level: smooth, never jumpy
      const t = on ? Math.min(1, viz.tgt[i] * amt) : 0;
      viz.cur[i] += (t - viz.cur[i]) * (t > viz.cur[i] ? 0.35 : 0.12);
      if (viz.cur[i] > 0.01) alive = true;
    }
    root.style.setProperty('--beat', lib.settings.fxPulse !== false ? ((viz.cur[0] + viz.cur[1] + viz.cur[2] + viz.cur[3]) / 4).toFixed(3) : '0');
    const cs = getComputedStyle(root), acc = cs.getPropertyValue('--bm-acc').trim() || '#8b5cf6';
    let fill = acc;
    if (lib.settings.vizGrad !== false) { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, acc); gr.addColorStop(0.5, '#12b296'); gr.addColorStop(1, acc); fill = gr; }
    g.fillStyle = fill; g.strokeStyle = fill;
    const st = lib.settings.vizStyle || 'bars';
    // mirrored: the bass in the middle, the highs to both sides
    const vals = [...viz.cur.slice().reverse(), ...viz.cur];
    const m = vals.length, gap = st === 'lines' ? 4 : 3, bw = Math.max(2, (w - gap * (m - 1)) / m);
    if (st === 'wave') {
      g.lineWidth = 2.2; g.lineJoin = 'round'; g.beginPath();
      vals.forEach((v, k) => { const x = (k + 0.5) * (w / m), y = h / 2 - (v * (h / 2 - 2)) * (k % 2 ? 1 : -1); if (k) g.lineTo(x, y); else g.moveTo(x, y); });
      g.stroke();
    } else {
      vals.forEach((v, k) => {
        const x = k * (bw + gap), bh = Math.max(2, v * (h - 2));
        if (st === 'blocks') { const cells = Math.max(1, Math.round(bh / 5)); for (let c = 0; c < cells; c++) g.fillRect(x, h / 2 + (cells * 5) / 2 - (c + 1) * 5 + 1, bw, 4); }
        else if (st === 'lines') g.fillRect(x + bw / 2 - 1, (h - bh) / 2, 2, bh);
        else { const r = Math.min(bw / 2, 3); g.beginPath(); g.roundRect ? g.roundRect(x, (h - bh) / 2, bw, bh, r) : g.rect(x, (h - bh) / 2, bw, bh); g.fill(); }
      });
    }
    const bc = bigOpen && $('.bm-bigviz', root);  // the big player: the same bars, big
    if (bc && bc.clientWidth) { const bw2 = Math.round(bc.clientWidth * dpr), bh2 = Math.round(bc.clientHeight * dpr); if (bc.width !== bw2 || bc.height !== bh2) { bc.width = bw2; bc.height = bh2; } const bg2 = bc.getContext('2d'); bg2.clearRect(0, 0, bw2, bh2); bg2.drawImage(cv, 0, 0, bw2, bh2); }
    if (on || alive) viz.raf = requestAnimationFrame(vizDraw);  // stops by itself when the music stops
    else root.style.setProperty('--beat', '0');
  }



  // ---- background effects: particles over the wallpaper, under the glass (Look → Hintergrund-Effekte) ------
  // 30 frames a second at most, nothing while B Music is in the button / minimised, nothing at all when "Aus"
  const BGFX = [['off', 'Aus', '#2a2638'], ['fire', 'Feuer', '#ff6a1a'], ['embers', 'Glut', '#ff3d00'], ['sparks', 'Funken', '#ffd34d'], ['rain', 'Regen', '#7fb2ff'],
    ['storm', 'Gewitter', '#9aa7ff'], ['snow', 'Schnee', '#e8f4ff'], ['stars', 'Sterne', '#fff6c8'], ['meteors', 'Sternschnuppen', '#b9d8ff'], ['fireflies', 'Glühwürmchen', '#c8ff5a'],
    ['bubbles', 'Blasen', '#7ee8ff'], ['sakura', 'Sakura', '#ffb3d1'], ['leaves', 'Herbstlaub', '#e08a2c'], ['confetti', 'Konfetti', '#ff4d8d'], ['hearts', 'Herzen', '#ff4d6d'],
    ['matrix', 'Matrix', '#22e36a'], ['aurora', 'Polarlicht', '#3cf0c0'], ['bokeh', 'Bokeh', '#c39bff'], ['fog', 'Nebel', '#cfd6e6'], ['dust', 'Sternenstaub', '#ffe9a8'],
    ['lightning', 'Blitze', '#cfe0ff'], ['waves', 'Wellen', '#4aa8ff'], ['galaxy', 'Galaxie', '#a970ff'], ['ash', 'Asche', '#9a9a9a']];
  const bgfx = { raf: 0, parts: [], kind: '', last: 0, t: 0, flash: 0, bolt: null };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function bgfxStart() {
    const k = lib.settings.bgFx || 'off';
    let cv = root && $('.bm-fxbg', root);
    if (k === 'off') { if (bgfx.raf) cancelAnimationFrame(bgfx.raf); bgfx.raf = 0; if (cv) cv.remove(); bgfx.parts = []; bgfx.kind = ''; return; }
    if (!cv) { cv = el('canvas', 'bm-fxbg'); $('.bm-veil', root).after(cv); }
    cv.style.opacity = String((lib.settings.bgFxAlpha ?? 85) / 100);
    if (bgfx.kind !== k) { bgfx.kind = k; bgfx.parts = []; }
    if (!bgfx.raf) bgfx.raf = requestAnimationFrame(bgfxFrame);
  }
  function bgfxFrame(ts) {
    bgfx.raf = 0;
    const cv = root && $('.bm-fxbg', root), k = lib.settings.bgFx || 'off';
    if (!cv || k === 'off') return;
    if (pageAsleep || document.hidden) { setTimeout(() => { if (!bgfx.raf) bgfx.raf = requestAnimationFrame(bgfxFrame); }, 900); return; }  // resting
    bgfx.raf = requestAnimationFrame(bgfxFrame);
    if (ts - bgfx.last < 31) return;  // ~30 fps
    const dt = Math.min(3, (ts - (bgfx.last || ts)) / 16.7);
    bgfx.last = ts;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    const s = lib.settings, beat = s.bgFxBeat !== false ? parseFloat(root.style.getPropertyValue('--beat')) || 0 : 0;
    const sp = (s.bgFxSpeed ?? 100) / 100 * (1 + beat * 1.6) * dt, sz = (s.bgFxSize ?? 100) / 100 * (1 + beat * 0.5), amt = (s.bgFxAmount ?? 100) / 100;
    const acc = s.bgFxAcc ? getComputedStyle(root).getPropertyValue('--bm-acc').trim() : null;
    bgfx.t += sp;
    bgfxDraw(g, k, w, h, sp, sz, amt, acc, beat);
  }
  function want(n, amt, make) { const N = Math.round(n * amt); while (bgfx.parts.length < N) bgfx.parts.push(make(true)); if (bgfx.parts.length > N) bgfx.parts.length = N; }
  function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r * 0.3); g.bezierCurveTo(x, y - r * 0.4, x - r, y - r * 0.4, x - r, y + r * 0.15); g.bezierCurveTo(x - r, y + r * 0.7, x, y + r, x, y + r * 1.25); g.bezierCurveTo(x, y + r, x + r, y + r * 0.7, x + r, y + r * 0.15); g.bezierCurveTo(x + r, y - r * 0.4, x, y - r * 0.4, x, y + r * 0.3); g.fill(); }
  function bgfxDraw(g, k, w, h, sp, sz, amt, acc, beat) {
    const P = bgfx.parts, col = (c) => acc || c;
    if (k === 'fire' || k === 'embers' || k === 'sparks' || k === 'ash') {
      const n = { fire: 220, embers: 70, sparks: 90, ash: 80 }[k];
      want(n, amt, (first) => ({ x: rnd(0, w), y: first ? rnd(h * 0.3, h) : h + rnd(0, 40), vx: rnd(-0.4, 0.4), vy: -rnd(k === 'sparks' ? 3 : 0.6, k === 'sparks' ? 7 : k === 'fire' ? 3.2 : 1.6), r: rnd(1, k === 'fire' ? 5 : 2.6), life: rnd(0.4, 1), ph: rnd(0, 6.3) }));
      if (k === 'fire') { const gr = g.createLinearGradient(0, h, 0, h * 0.55); gr.addColorStop(0, `rgba(255,${90 + beat * 80 | 0},20,${0.35 + beat * 0.25})`); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.fillRect(0, h * 0.55, w, h * 0.45); }
      g.globalCompositeOperation = k === 'ash' ? 'source-over' : 'lighter';
      for (const p of P) {
        p.x += (p.vx + Math.sin(bgfx.t * 0.05 + p.ph) * (k === 'sparks' ? 0.2 : 0.6)) * sp; p.y += p.vy * sp; p.life -= (k === 'fire' ? 0.012 : 0.004) * sp;
        if (p.life <= 0 || p.y < -20) Object.assign(p, { x: rnd(0, w), y: h + rnd(0, 30), life: rnd(0.6, 1) });
        const a = Math.max(0, p.life), r = p.r * sz * (k === 'fire' ? 0.4 + a : 1);
        if (k === 'ash') { g.fillStyle = `rgba(170,170,170,${a * 0.7})`; g.fillRect(p.x, p.y, r, r); continue; }
        const c = acc || (k === 'sparks' ? `rgba(255,${210 + a * 40 | 0},120,${a})` : `rgba(255,${(60 + a * 150) | 0},${(a * 40) | 0},${a * 0.8})`);
        if (k === 'sparks') { g.strokeStyle = c; g.lineWidth = r * 0.7; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); g.stroke(); }
        else { const rg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = rg; g.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6); }
      }
    } else if (k === 'rain' || k === 'storm') {
      want(k === 'storm' ? 420 : 260, amt, (first) => ({ x: rnd(-50, w), y: first ? rnd(0, h) : rnd(-h * 0.3, 0), l: rnd(10, 26), v: rnd(10, 18) }));
      g.strokeStyle = col(k === 'storm' ? 'rgba(170,185,255,.45)' : 'rgba(150,190,255,.4)'); g.lineWidth = 1.2 * sz; g.beginPath();
      for (const p of P) { p.y += p.v * sp; p.x += p.v * 0.18 * sp; if (p.y > h) { p.y = rnd(-40, 0); p.x = rnd(-50, w); } g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * 0.18 * sz, p.y - p.l * sz); }
      g.stroke();
      if (k === 'storm') lightning(g, w, h, sp, 0.004);
    } else if (k === 'lightning') { lightning(g, w, h, sp, 0.012 * amt); }
    else if (k === 'snow' || k === 'sakura' || k === 'leaves' || k === 'confetti') {
      want({ snow: 220, sakura: 70, leaves: 55, confetti: 140 }[k], amt, (first) => ({ x: rnd(0, w), y: first ? rnd(0, h) : rnd(-60, -10), r: rnd(k === 'snow' ? 1 : 4, k === 'snow' ? 4 : 9), v: rnd(0.5, k === 'confetti' ? 2.6 : 1.6), ph: rnd(0, 6.3), rot: rnd(0, 6.3), vr: rnd(-0.06, 0.06), c: ['#ff4d8d', '#ffd34d', '#3cc8ff', '#1ed760', '#a970ff', '#ff6a1a'][Math.floor(rnd(0, 6))] }));
      for (const p of P) {
        p.y += p.v * sp; p.x += Math.sin(bgfx.t * 0.03 + p.ph) * 0.8 * sp; p.rot += p.vr * sp;
        if (p.y > h + 20) { p.y = rnd(-60, -10); p.x = rnd(0, w); }
        const r = p.r * sz;
        if (k === 'snow') { g.fillStyle = col('rgba(255,255,255,.85)'); g.beginPath(); g.arc(p.x, p.y, r, 0, 6.3); g.fill(); continue; }
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
        if (k === 'confetti') { g.fillStyle = acc || p.c; g.fillRect(-r / 2, -r / 4, r, r / 2); }
        else { g.fillStyle = col(k === 'sakura' ? 'rgba(255,183,213,.9)' : ['#e08a2c', '#c4511c', '#e6b33a'][Math.floor(p.ph) % 3]); g.beginPath(); g.ellipse(0, 0, r, r * 0.55, 0, 0, 6.3); g.fill(); }
        g.restore();
      }
    } else if (k === 'stars' || k === 'galaxy' || k === 'dust') {
      want({ stars: 260, galaxy: 420, dust: 160 }[k], amt, () => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(0.4, k === 'dust' ? 1.6 : 1.8), ph: rnd(0, 6.3), v: rnd(0.05, 0.3), a: rnd(0, 6.3), d: rnd(40, Math.max(w, h) * 0.6) }));
      if (k === 'galaxy') { const rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.5); rg.addColorStop(0, col('rgba(169,112,255,.18)')); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); }
      g.globalCompositeOperation = 'lighter';
      for (const p of P) {
        if (k === 'galaxy') { p.a += 0.0015 * sp * (300 / p.d); p.x = w / 2 + Math.cos(p.a) * p.d; p.y = h / 2 + Math.sin(p.a) * p.d * 0.45; }
        if (k === 'dust') { p.y -= p.v * sp; p.x += Math.sin(bgfx.t * 0.02 + p.ph) * 0.3 * sp; if (p.y < -5) { p.y = h + 5; p.x = rnd(0, w); } }
        const a = 0.35 + 0.65 * Math.abs(Math.sin(bgfx.t * 0.04 + p.ph));
        g.fillStyle = col(`rgba(255,${k === 'dust' ? 230 : 250},${k === 'dust' ? 170 : 235},${a})`);
        g.beginPath(); g.arc(p.x, p.y, p.r * sz * (1 + beat * 0.8), 0, 6.3); g.fill();
      }
      if (k === 'stars') meteor(g, w, h, sp, 0.006);
    } else if (k === 'meteors') { g.globalCompositeOperation = 'lighter'; meteor(g, w, h, sp, 0.05 * amt); }
    else if (k === 'fireflies' || k === 'bokeh' || k === 'bubbles' || k === 'hearts' || k === 'fog') {
      want({ fireflies: 45, bokeh: 26, bubbles: 50, hearts: 30, fog: 12 }[k], amt, (first) => ({ x: rnd(0, w), y: first ? rnd(0, h) : h + 40, r: rnd(k === 'bokeh' ? 30 : k === 'fog' ? 160 : 4, k === 'bokeh' ? 90 : k === 'fog' ? 380 : k === 'fireflies' ? 4 : 18), vx: rnd(-0.6, 0.6), vy: -rnd(0.2, k === 'bubbles' || k === 'hearts' ? 1.6 : 0.5), ph: rnd(0, 6.3), hue: rnd(0, 360) }));
      g.globalCompositeOperation = k === 'fog' || k === 'bubbles' ? 'source-over' : 'lighter';
      for (const p of P) {
        p.x += (p.vx + Math.sin(bgfx.t * 0.02 + p.ph) * 0.4) * sp; p.y += (k === 'fog' ? Math.sin(bgfx.t * 0.01 + p.ph) * 0.2 : p.vy) * sp;
        if (k === 'fog') { if (p.x > w + p.r) p.x = -p.r; if (p.x < -p.r) p.x = w + p.r; }
        if (p.y < -p.r * 2) { p.y = h + p.r; p.x = rnd(0, w); }
        if (k === 'fireflies' && (p.x < -10 || p.x > w + 10)) p.vx = -p.vx;
        const r = p.r * sz * (1 + beat * 0.4), a = k === 'fireflies' ? 0.4 + 0.6 * Math.abs(Math.sin(bgfx.t * 0.05 + p.ph)) : 1;
        if (k === 'bubbles') { g.strokeStyle = col('rgba(160,235,255,.55)'); g.lineWidth = 1.3; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.3); g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(p.x - r * 0.35, p.y - r * 0.35, r * 0.22, 0, 6.3); g.fill(); continue; }
        if (k === 'hearts') { g.fillStyle = col(`rgba(255,77,109,${0.5 + 0.3 * Math.sin(p.ph)})`); heart(g, p.x, p.y, r * 0.6); continue; }
        const c = acc || (k === 'fireflies' ? `rgba(200,255,90,${a})` : k === 'fog' ? 'rgba(210,220,235,.07)' : `hsla(${(p.hue + bgfx.t * 0.3) % 360},80%,65%,.14)`);
        const rg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * (k === 'fireflies' ? 4 : 1));
        rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.globalAlpha = k === 'fireflies' ? 1 : a;
        g.fillRect(p.x - r * 4, p.y - r * 4, r * 8, r * 8); g.globalAlpha = 1;
      }
    } else if (k === 'matrix') {
      const cw = 16 * sz, cols = Math.ceil(w / cw);
      want(cols, Math.min(1, amt), (first) => ({ y: first ? rnd(-h, h) : rnd(-h, 0), v: rnd(4, 9) }));
      g.font = `${Math.round(14 * sz)}px Consolas, monospace`;
      P.forEach((p, i) => {
        p.y += p.v * sp; if (p.y > h + 200) { p.y = rnd(-300, 0); p.v = rnd(4, 9); }
        for (let j = 0; j < 14; j++) { const y = p.y - j * cw; if (y < -cw || y > h) continue; g.fillStyle = j === 0 ? '#d9ffe6' : col(`rgba(34,227,106,${1 - j / 14})`); g.fillText(String.fromCharCode(0x30a0 + ((i * 7 + j * 13 + (bgfx.t | 0)) % 96)), i * cw, y); }
      });
    } else if (k === 'aurora' || k === 'waves') {
      g.globalCompositeOperation = 'lighter';
      for (let b = 0; b < (k === 'aurora' ? 4 : 5); b++) {
        g.beginPath();
        const base = k === 'aurora' ? h * (0.22 + b * 0.08) : h * (0.55 + b * 0.09), amp = (k === 'aurora' ? 60 : 30) * sz * (1 + beat);
        for (let x = 0; x <= w; x += 12) g.lineTo(x, base + Math.sin(x * 0.006 + bgfx.t * 0.02 * (b + 1) + b) * amp + Math.sin(x * 0.013 - bgfx.t * 0.015) * amp * 0.4);
        if (k === 'aurora') { g.lineTo(w, 0); g.lineTo(0, 0); } else { g.lineTo(w, h); g.lineTo(0, h); }
        g.closePath();
        const gr = g.createLinearGradient(0, k === 'aurora' ? 0 : base - amp, 0, base + amp);
        const c = acc || (k === 'aurora' ? ['rgba(60,240,192,', 'rgba(110,120,255,', 'rgba(169,112,255,', 'rgba(40,200,255,'][b] : 'rgba(74,168,255,');
        gr.addColorStop(0, `${c.startsWith('rgba') ? c + '0)' : 'rgba(0,0,0,0)'}`); gr.addColorStop(1, `${c.startsWith('rgba') ? c + (k === 'aurora' ? '.16)' : '.10)') : c}`);
        g.fillStyle = gr; g.fill();
      }
    }
  }
  function lightning(g, w, h, sp, chance) {
    if (!bgfx.bolt && Math.random() < chance * sp) { const pts = []; let x = rnd(w * 0.1, w * 0.9), y = 0; while (y < h * rnd(0.5, 0.9)) { pts.push([x, y]); x += rnd(-40, 40); y += rnd(20, 50); } bgfx.bolt = { pts, life: 1 }; bgfx.flash = 0.5; }
    if (bgfx.flash > 0) { g.fillStyle = `rgba(210,220,255,${bgfx.flash * 0.35})`; g.fillRect(0, 0, w, h); bgfx.flash -= 0.06 * sp; }
    if (bgfx.bolt) { const b = bgfx.bolt; g.strokeStyle = `rgba(235,240,255,${b.life})`; g.lineWidth = 2.5; g.shadowColor = '#9fb4ff'; g.shadowBlur = 18; g.beginPath(); b.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.shadowBlur = 0; b.life -= 0.08 * sp; if (b.life <= 0) bgfx.bolt = null; }
  }
  function meteor(g, w, h, sp, chance) {
    bgfx.met = bgfx.met || [];
    if (Math.random() < chance * sp) bgfx.met.push({ x: rnd(0, w * 1.2), y: rnd(-50, h * 0.4), v: rnd(10, 18), life: 1 });
    bgfx.met = bgfx.met.filter((m) => m.life > 0);
    for (const m of bgfx.met) {
      m.x -= m.v * sp; m.y += m.v * 0.5 * sp; m.life -= 0.02 * sp;
      const gr = g.createLinearGradient(m.x, m.y, m.x + 120, m.y - 60); gr.addColorStop(0, `rgba(220,235,255,${m.life})`); gr.addColorStop(1, 'rgba(220,235,255,0)');
      g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x + 120, m.y - 60); g.stroke();
    }
  }

  // ---- 2.5: effects + sound (each one switchable in Look) --------------------------------------------------
  function fxApply(k) {
    const s = lib.settings;
    mu('fx', { norm: s.norm !== false, wide: s.soundMode === 'room' }).catch(() => {});
    root.classList.toggle('fx-pulse', s.fxPulse !== false);
    root.classList.toggle('fx-edge', !!s.fxEdge);
    root.classList.toggle('viz-off', s.viz === false);
    if (k === 'soundMode') {  // Normal / Bass Boost / Kopfhörer / Raum / Nacht: one click on the equalizer
      const pre = { normal: 'flat', bass: 'bass', phones: 'phones', room: 'room', night: 'night' }[s.soundMode] || 'flat';
      s.eqPre = pre; s.eqG = [...(EQ_PRE[pre] || EQ_PRE.flat)]; s.eqOn = pre !== 'flat';
      eqSend(); persist();
    }
    if (k === 'coverTheme') { if (s.coverTheme === false) applySettings(); else { lastCov = ''; coverColor(curArt()); } }
    if (k === 'smtc' && s.smtc === false) mu('smtc', { json: JSON.stringify({ on: false }) }).catch(() => {});
    if (k === 'lyrOverlay' && !s.lyrOverlay) mu('lyrOverlay', { text: '' }).catch(() => {});
  }
  const curArt = () => { const x = state && state.has && (byUrl(state.url) || queue.find((q) => q.url === state.url)); return (x && x.art) || (state && state.art) || ''; };
  // the cover's colour becomes the accent: background light, buttons, sound bar glide with every song
  let lastCov = '';
  async function coverColor(art) {
    if (lib.settings.coverTheme === false || !art || art === lastCov) return;
    lastCov = art;
    let src = art;
    try { if (/^https?:/.test(art)) src = (await mu('imgdata', { url: art })).src || ''; } catch { return; }
    if (!src || art !== lastCov) return;
    const img = new Image();
    if (APP.web && /^https?:/.test(src)) img.crossOrigin = 'anonymous';  // the phone: only covers that allow reading their colours
    img.src = src;
    try { await img.decode(); } catch { return; }
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, 16, 16);
    let d;
    try { d = g.getImageData(0, 0, 16, 16).data; } catch { return; }
    let r = 0, gg = 0, b = 0, w = 0;
    for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), sat = mx ? (mx - mn) / mx : 0, k = 0.05 + sat * sat * (mx / 255); r += d[i] * k; gg += d[i + 1] * k; b += d[i + 2] * k; w += k; }
    r /= w; gg /= w; b /= w;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = 0.62, sat = Math.max(0.6, mx ? (mx - mn) / mx : 0);
    let h = 0; if (mx !== mn) { h = mx === r ? (gg - b) / (mx - mn) : mx === gg ? 2 + (b - r) / (mx - mn) : 4 + (r - gg) / (mx - mn); h = (h * 60 + 360) % 360; }
    if (art !== lastCov || lib.settings.coverTheme === false) return;
    root.style.setProperty('--bm-acc', `hsl(${Math.round(h)} ${Math.round(sat * 100)}% ${Math.round(l * 100)}%)`);
  }
  // the cover flies from the list into the player bar
  let flyFrom = null;
  document.addEventListener('dblclick', (e) => { const r = e.target.closest('.bm-song'), im = r && r.querySelector('.bm-art img'); if (im) flyFrom = { rect: im.getBoundingClientRect(), src: im.src, t: Date.now() }; }, true);
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-act="playat"]')) return; const r = e.target.closest('.bm-song'), im = r && r.querySelector('.bm-art img'); if (im) flyFrom = { rect: im.getBoundingClientRect(), src: im.src, t: Date.now() }; }, true);
  function flyCover() {
    const f = flyFrom; flyFrom = null;
    if (!f || Date.now() - f.t > 4000 || lib.settings.fxFly === false || !lib.settings.motion) return;
    root.classList.remove('bm-noplay');  // the first song: the bar comes now, the cover flies into it
    const to = $('.bm-pcover', bar);
    if (!to || !to.offsetParent) return;
    const tr = to.getBoundingClientRect(), img = Object.assign(el('img', 'bm-fly'), { src: f.src, alt: '' });
    Object.assign(img.style, { left: `${f.rect.left}px`, top: `${f.rect.top}px`, width: `${f.rect.width}px`, height: `${f.rect.height}px` });
    document.body.append(img);
    const dx = tr.left - f.rect.left, dy = tr.top - f.rect.top, sc = tr.width / f.rect.width;
    img.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(${(1 + sc) / 2 * 1.25}) rotate(-6deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px) scale(${sc})`, opacity: 0.2 }],
      { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)', transformOrigin: 'top left' }).onfinish = () => img.remove();
    img.style.transformOrigin = 'top left';
  }
  // 3D tilt with a glint, only while the mouse is on a card (no load at rest)
  let tiltEl = null;
  const tiltOff = () => { if (tiltEl) { tiltEl.style.transform = ''; tiltEl.classList.remove('bm-tilt'); tiltEl = null; } };
  function tiltMove(e) {
    if (lib.settings.fxTilt === false) return;
    const c = e.target.closest('.bm-mixart, .bm-qtile, .bm-btile, .bm-artistpic, .bm-headart, .bm-albumart');
    if (c !== tiltEl) tiltOff();
    if (!c) return;
    tiltEl = c;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.classList.add('bm-tilt');
    c.style.transform = `perspective(700px) rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 12).toFixed(2)}deg) translateY(-3px) scale(1.02)`;
    c.style.setProperty('--gx', `${Math.round((x + 0.5) * 100)}%`); c.style.setProperty('--gy', `${Math.round((y + 0.5) * 100)}%`);
  }
  // Intros / outros without music (SponsorBlock's open "music_offtopic" list) are skipped
  const sbCache = new Map();
  async function sbLoad(vid) {
    yt.skips = [];
    if (lib.settings.sbSkip === false || !vid) return;
    if (sbCache.has(vid)) { yt.skips = sbCache.get(vid); return; }
    try {
      const r = await host('fetch', { url: `https://sponsor.ajay.app/api/skipSegments?videoID=${vid}&categories=${encodeURIComponent('["music_offtopic"]')}` });
      const segs = r.status === 200 ? (JSON.parse(r.text) || []).map((x) => x.segment).filter((x) => x && x[1] > x[0]) : [];
      sbCache.set(vid, segs);
      if (yt.vid === vid) yt.skips = segs;
    } catch { /* offline: plays as it is */ }
  }
  function sbTick(s) {
    if (!ytActive() || !s || !s.playing || !yt.skips || !yt.skips.length || lib.settings.sbSkip === false) return;
    for (const [a, b] of yt.skips) if (s.pos >= a && s.pos < b - 0.8 && yt.player && yt.ready) { yt.player.seekTo(b, true); toast(T('Teil ohne Musik übersprungen')); break; }
  }
  // a song YouTube has in no allowed version: a free copy from the Internet Archive (only the same title + artist)
  async function archiveFind(x) {
    const t0 = cleanT(x.title || ''), ar = x.artist || '';
    if (!t0 || !ar) return null;
    const q = `title:(${t0.replace(/[()":]/g, ' ')}) AND creator:(${ar.replace(/[()":]/g, ' ')}) AND mediatype:audio`;
    const d = await getJson(`https://archive.org/advancedsearch.php?${new URLSearchParams({ q, 'fl[]': 'identifier', rows: '4', output: 'json' })}`);
    for (const doc of ((d.response || {}).docs || [])) {
      const m = await getJson(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`);
      const f = (m.files || []).find((y) => /mp3|flac|ogg/i.test(y.format || '') && sameSong(y.title || y.name.replace(/\.\w+$/, ''), t0));
      if (f) return { url: `https://archive.org/download/${encodeURIComponent(doc.identifier)}/${encodeURIComponent(f.name)}`, title: x.title, artist: ar, art: x.art || '' };
    }
    return null;
  }
  // Smart Shuffle: shuffling a list mixes in new songs that fit (marked ✦)
  function smartMix(list) {
    const recs = searchRecs(Math.ceil(list.length / 4)).filter((x) => !list.some((y) => y.url === x.url)).map((x) => ({ ...x, smart: true }));
    if (!recs.length) return list;
    const out = [];
    list.forEach((x, k) => { out.push(x); if (k % 4 === 3 && recs.length) out.push(recs.shift()); });
    return out;
  }
  // AI-DJ: a short line between songs (the Windows voice, on this PC); the music goes quiet for it
  function djSay(title, artist) {
    if (!lib.settings.djVoice || !window.speechSynthesis || !title) return;
    const L = [T('Als Nächstes: {t} von {a}.'), T('Hier kommt {a} mit {t}.'), T('Weiter geht es mit {t}.'), T('Das hier passt zu dir: {t}.')];
    const u = new SpeechSynthesisUtterance(L[Math.floor(Math.random() * L.length)].replace('{t}', cleanT(title)).replace('{a}', artist || ''));
    const lang = typeof LANG === 'string' ? LANG : 'de';
    u.lang = lang;
    const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    const vol = lib.settings.volume ?? 1;
    const setV = (f) => { if (ytActive()) ytCmd({ action: 'volume', v: f }); else mu('cmd', { json: JSON.stringify({ action: 'volume', v: f, own: true }) }).catch(() => {}); };
    setV(vol * 0.3);
    u.onend = u.onerror = () => setV(lib.settings.volume ?? vol);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }
  // Windows' own media panel (volume flyout, lock screen) shows B Music's song and steers it
  let smtcKey = '';
  function smtcTick(s, title, artist, art) {
    if (lib.settings.smtc === false) return;
    const key = s ? `${s.url}|${!!s.playing}|${art}` : 'off';
    if (key === smtcKey) return;
    smtcKey = key;
    mu('smtc', { json: JSON.stringify(s ? { on: true, title, artist, art: /^https:/.test(art || '') ? art : '', playing: !!s.playing } : { on: false }) }).catch(() => {});
  }
  function songChanged(s, title, artist, art, before) {
    flyCover();
    coverColor(art);
    if (before) djSay(title, artist);
    genreEq(s);
    bigVid();
  }
  // B Wallpapers right in Look: small, scrollable, all sites – a click makes it B Music's background
  function bwListInto(box) {
    if (!box || typeof loaders === 'undefined') return;
    const LIVE = ['motionbgs', 'desktophut', 'mixkit', 'lw4f'], PICS = ['wallhaven', 'spotlight', 'bing'];
    let mode = 'all', q = '', view = null, busy = false;
    box.innerHTML = `<div class="bm-bwlbar">${[['all', 'Alle'], ['live', 'Live'], ['pics', 'Bilder'], ['mine', 'Meine']].map(([k, l]) => `<button class="bm-chip2${k === 'all' ? ' on' : ''}" data-bwm="${k}">${esc(T(l))}</button>`).join('')}
      <input class="bm-bwlq" type="search" placeholder="${esc(T('Suchen …'))}"></div><div class="bm-bwlgrid"></div><button class="bm-btn sm bm-bwlmore">${esc(T('Mehr laden'))}</button>`;
    const grid = $('.bm-bwlgrid', box), more = $('.bm-bwlmore', box);
    const srcs = () => (mode === 'live' ? LIVE : mode === 'pics' ? PICS : [...LIVE, ...PICS]).filter((k) => loaders[k] && !(typeof HEVC_ONLY !== 'undefined' && HEVC_ONLY.has(k) && hevcMissing()));
    const card = (thumb, live, name) => { const c = el('button', 'bm-bwc'); c.title = name || ''; c.innerHTML = `<img src="${esc(thumb)}" alt="" loading="lazy">${live ? '<em>LIVE</em>' : ''}<span class="bm-bwp"></span>`; return c; };
    const applied = () => { lib.settings.wall = true; if (!(THEMES[lib.settings.theme] || {}).wall) lib.settings.theme = 'wall'; applySettings(); persist(); wallKey = ''; setTimeout(setWall, 600); };
    async function pick(tile, c) {
      if (busy) return;
      busy = true;
      const p = $('.bm-bwp', c);
      c.classList.add('busy');
      try {
        try { target = 'spotify'; } catch { /* the gallery's target = this app's background */ }
        if (tile.kind === 'video' && typeof resolvers !== 'undefined' && resolvers[tile.src]) {
          p.textContent = T('Lade …');
          const r = await resolvers[tile.src](tile);
          const files = r.files.slice().sort((a, b) => pixels(b.res) - pixels(a.res));
          if (!files.length) throw new Error(T('Kein Video-Download gefunden'));
          await download(tile, files.find((f) => f.q === '4K') || files[0], p);
        } else if (tile.kind === 'video') await download(tile, /4k/i.test(tile.badge || '') || Number((tile.res || '0').split('x')[0]) >= 3840 ? '4k' : 'hd', p);
        else await download(tile, null, p);
        applied();
        $$('.bm-bwc.on', grid).forEach((x) => x.classList.remove('on'));
        c.classList.add('on');
        p.textContent = '';
      } catch (e) { p.textContent = ''; toast(e.message); }
      c.classList.remove('busy');
      busy = false;
    }
    async function load(reset) {
      if (reset) { grid.replaceChildren(); view = { kind: 'site', cat: CATEGORIES[0], label: '', query: q || null, page: {}, done: {}, seen: new Set() }; }
      more.hidden = true;
      if (mode === 'mine') {
        try {
          const r = await host('collection');
          (r.items || []).forEach((it) => { const c = card(it.thumb || '', /\.(mp4|webm|mkv)$/i.test(it.name), it.name); c.addEventListener('click', async (e) => { e.stopPropagation(); try { await host('apply', { name: it.name, target: 'spotify' }); applied(); $$('.bm-bwc.on', grid).forEach((x) => x.classList.remove('on')); c.classList.add('on'); } catch (err) { toast(err.message); } }); grid.append(c); });
          if (!grid.children.length) grid.innerHTML = `<p class="bm-hint">${esc(T('Noch keine eigenen Wallpaper.'))}</p>`;
        } catch { /* fine */ }
        return;
      }
      const my = view, sl = srcs().filter((k) => !my.done[k]);
      const res = await Promise.all(sl.map(async (k) => { const page = (my.page[k] || 0) + 1; try { const r = await loaders[k](my, page); my.page[k] = page; if (r.done) my.done[k] = true; return r.tiles.filter((x) => { const key = `${k}:${x.id}`; if (my.seen.has(key)) return false; my.seen.add(key); return true; }); } catch { my.done[k] = true; return []; } }));
      if (my !== view) return;
      const mixed = [];
      for (let i = 0; res.some((r) => i < r.length); i++) res.forEach((r) => { if (r[i]) mixed.push(r[i]); });
      mixed.forEach((tile) => { const c = card(tile.thumbSmall || tile.thumb, tile.kind === 'video', tile.name); c.addEventListener('click', (e) => { e.stopPropagation(); pick(tile, c); }); grid.append(c); });
      more.hidden = srcs().every((k) => my.done[k]);
    }
    box.addEventListener('click', (e) => {
      const m = e.target.closest('[data-bwm]');
      if (m) { e.stopPropagation(); mode = m.dataset.bwm; $$('[data-bwm]', box).forEach((x) => x.classList.toggle('on', x === m)); load(true); return; }
      if (e.target.closest('.bm-bwlmore')) { e.stopPropagation(); load(false); }
    });
    let tq = 0;
    $('.bm-bwlq', box).addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { q = e.target.value.trim(); if (mode === 'mine') mode = 'all'; load(true); }, 400); });
    load(true);
  }

  // ---- the look panel (top right, like the B look in Spotify) ------------------------------------------
  let lookOpen = false;
  function openLook() {
    const p = $('.bm-look', root), s = lib.settings;
    lookOpen = true;
    p.hidden = false;
    const sw = (k, label, sub) => `<label class="bm-sw"><span><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`;
    const rg = (k, label, min, max, stepv, unit) => `<label class="bm-rg"><span><b>${esc(label)}</b><output>${s[k]}${unit}</output></span><input type="range" data-set="${k}" data-unit="${unit}" min="${min}" max="${max}" step="${stepv}" value="${s[k]}"></label>`;
    const col = (k, label, val) => `<label class="bm-sw"><span><b>${esc(label)}</b></span><input type="color" data-set="${k}" value="${val}"></label>`;
    const th = s.theme === 'custom' ? null : THEMES[s.theme] || THEMES.wall;
    p.innerHTML = `<div class="bm-lookhead"><b>${esc(T('B-Look'))}</b><button class="bm-btn sm" data-act="lookreset">↺ ${esc(T('Zurücksetzen'))}</button><button class="bm-iconbtn sm" data-act="look">${IC.x}</button></div>
      <div class="bm-lookbody">
        <h4>${esc(T('Theme'))}</h4>
        <div class="bm-themes">${Object.entries(THEMES).map(([k, t2]) => `<button class="bm-theme${s.theme === k ? ' on' : ''} tp-${t2.art || k}" data-theme="${k}" style="--tb:${t2.bg || s.cBg};--ta:${t2.acc || s.cAcc}"><i></i><span>${esc(k === 'wall' && APP.standalone ? 'B Wallpaper' : T(t2.name))}</span></button>`).join('')}</div>
        ${s.theme === 'custom' ? col('cBg', T('Hintergrundfarbe'), s.cBg) + col('cText', T('Textfarbe'), s.cText) + col('cAcc', T('Akzentfarbe'), s.cAcc) : col('accent', T('Akzentfarbe'), s.accentSet ? s.accent : th.acc)}
        <h4>${esc(T('Hintergrund'))}</h4>
        ${APP.standalone ? `<div class="bm-bwhead"><b>B Wallpapers</b><small>${esc(T('Klick = Hintergrund von B Music'))}</small></div><div class="bm-bwl"></div>` : ''}
        ${sw('wall', APP.standalone ? T('Wallpaper dahinter') : T('Live-Wallpaper dahinter'), APP.standalone ? T('Dein B Wallpaper läuft hinter der App') : T('Dein Wallpaper aus B Live Wallpaper läuft hinter der App'))}${rg('dim', T('Abdunkeln'), 0, 90, 1, '%')}${rg('blur', T('Unschärfe'), 0, 40, 1, 'px')}
        <h4>${esc(T('Sound-Bar'))}</h4>
        ${sw('viz', T('Sound-Bar oben'), T('Balken in der Titelleiste, die mit der Musik tanzen'))}
        <label class="bm-sw"><span><b>${esc(T('Stil'))}</b></span><select class="bm-sort" data-set="vizStyle">${[['bars', 'Balken'], ['lines', 'Striche'], ['blocks', 'Blöcke'], ['wave', 'Welle']].map(([k, l]) => `<option value="${k}" ${s.vizStyle === k ? 'selected' : ''}>${esc(T(l))}</option>`).join('')}</select></label>
        ${rg('vizAmt', T('Stärke'), 40, 160, 1, '%')}${sw('vizGrad', T('Farbverlauf'), T('Akzentfarbe → Türkis'))}
        <h4>${esc(T('Hintergrund-Effekte'))}</h4>
        <div class="bm-bgfx">${BGFX.map(([k, l, c]) => `<button class="bm-bgfxc${(s.bgFx || 'off') === k ? ' on' : ''}" data-bgfx="${k}" style="--fc:${c}"><i></i><span>${esc(T(l))}</span></button>`).join('')}</div>
        ${rg('bgFxSpeed', T('Geschwindigkeit'), 20, 300, 5, '%')}${rg('bgFxAmount', T('Menge'), 10, 300, 5, '%')}${rg('bgFxSize', T('Größe'), 40, 250, 5, '%')}${rg('bgFxAlpha', T('Deckkraft'), 10, 100, 1, '%')}
        ${sw('bgFxBeat', T('Im Takt der Musik'), T('Schneller und größer im Bass'))}${sw('bgFxAcc', T('In der Akzentfarbe'), T('Statt der Farben des Effekts'))}
        <h4>${esc(T('Effekte'))}</h4>
        ${sw('coverTheme', T('Farbe aus dem Cover'), T('Akzent und Licht gleiten bei jedem Song zur Farbe des Covers'))}${sw('fxFly', T('Fliegende Cover'), T('Das Cover fliegt beim Abspielen in die Leiste'))}
        ${sw('fxTilt', T('3D-Karten'), T('Karten kippen zur Maus und glänzen'))}${sw('fxPulse', T('Beat-Puls'), T('Cover und Logo pulsieren im Bass'))}
        ${sw('fxEdge', T('Leuchtender Rand'), T('Der Fensterrand leuchtet in der Akzentfarbe'))}${sw('bigFog', T('Großer Player als Bühne'), T('Farbnebel und große Sound-Bar im großen Player'))}
        <label class="bm-sw"><span><b>${esc(T('Bewegtes Cover'))}</b><small>${esc(T('Bei YouTube-Songs läuft das Musikvideo im großen Player mit'))}</small></span><select class="bm-sort" data-set="bigVideo">${[['bg', 'Als Hintergrund'], ['cover', 'Statt dem Cover'], ['off', 'Aus']].map(([k, l]) => `<option value="${k}"${(s.bigVideo || 'bg') === k ? ' selected' : ''}>${esc(T(l))}</option>`).join('')}</select></label>
        <h4>${esc(T('Sound'))}</h4>
        <label class="bm-sw"><span><b>${esc(T('Sound-Modus'))}</b></span><select class="bm-sort" data-set="soundMode">${[['normal', 'Normal'], ['bass', 'Bass Boost'], ['phones', 'Kopfhörer'], ['room', 'Raum / 3D'], ['night', 'Nacht']].map(([k, l]) => `<option value="${k}" ${(s.soundMode || 'normal') === k ? 'selected' : ''}>${esc(T(l))}</option>`).join('')}</select></label>
        ${sw('norm', T('Lautstärke-Ausgleich'), T('Jeder Song gleich laut (deine Dateien; YouTube gleicht selbst aus)'))}${sw('sbSkip', T('Intros & Outros überspringen'), T('Teile ohne Musik in Musikvideos (SponsorBlock)'))}
        ${sw('altSources', T('Ersatzquellen'), T('Gibt es keine erlaubte YouTube-Version: eine freie aus dem Internet Archive'))}${sw('smartShuffle', T('Smart Shuffle'), T('Zufall in Listen mischt neue passende Songs ein (✦)'))}
        ${sw('djVoice', T('AI-DJ'), T('Eine Stimme sagt zwischen den Songs an, was kommt'))}${sw('smtc', T('Windows-Medienfenster'), T('Song und Knöpfe im Lautstärke-Popup und auf dem Sperrbildschirm'))}
        ${sw('lyrOverlay', T('Lyrics über allem'), T('Die aktuelle Zeile schwebt unten über Spielen und dem Browser'))}
        <h4>${esc(T('Glas-Flächen'))}</h4>
        ${rg('glass', T('Deckkraft'), 0, 100, 1, '%')}${rg('uiBlur', T('Glas-Unschärfe'), 0, 40, 1, 'px')}${rg('radius', T('Ecken'), 0, 28, 1, 'px')}
        <h4>${esc(T('Leuchtschrift'))}</h4>
        ${sw('tglow', T('Leuchtende Schrift'), T('Wie im Spotify-Look: Titel und Texte leuchten'))}${rg('tglowAmt', T('Stärke'), 0, 100, 1, '%')}${col('tglowCol', T('Leuchtfarbe'), s.tglowCol || (s.accentSet ? s.accent : th ? th.acc : s.cAcc))}${sw('tglowHeads', T('Nur Überschriften'), '')}
        ${rg('glow', T('Leuchten der Knöpfe'), 0, 100, 1, '%')}
        <h4>${esc(T('Schrift'))}</h4>
        <label class="bm-sw"><span><b>${esc(T('Schriftart'))}</b></span><select class="bm-sort" data-set="font">${FONTS.map((f) => `<option ${s.font === f ? 'selected' : ''} style="font-family:'${f}'">${f}</option>`).join('')}</select></label>
        <h4>${esc(T('Bewegung'))}</h4>
        ${sw('motion', T('Animationen'), T('Weiche Übergänge mit Federung'))}${sw('compact', T('Kompakte Liste'), '')}
        ${APP.web ? '' : `<h4 data-sec="knopf">${esc(T('Knopf'))}</h4>`}
        <div class="bm-knopf"><p class="bm-hint">${esc(T('Lade …'))}</p></div>
      </div>`;
    requestAnimationFrame(() => p.classList.add('open'));
    if (!APP.web) knopfInto($('.bm-knopf', p)); else { const kb = $('.bm-knopf', p); if (kb) kb.remove(); }
    $('.bm-bgfx', p).addEventListener('click', (e) => { const b = e.target.closest('[data-bgfx]'); if (!b) return; e.stopPropagation(); lib.settings.bgFx = b.dataset.bgfx; persist(); $$('.bm-bgfxc', p).forEach((x) => x.classList.toggle('on', x === b)); bgfxStart(); });
    bwListInto($('.bm-bwl', p));
    if (!p._wired) {
      p._wired = true;
      p.addEventListener('input', onSetting);
      p.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') onSetting(e); });
      p.addEventListener('click', (e) => {
        const b = e.target.closest('[data-theme]');
        if (!b) return;
        e.stopPropagation();
        const k = b.dataset.theme, t2 = THEMES[k];
        lib.settings.theme = k;
        lib.settings.wall = !!t2.wall || k === 'custom';
        lib.settings.accentSet = false;
        if (t2.glass != null) lib.settings.glass = t2.glass;
        applySettings();
        persist();
        openLook();
      });
    }
  }
  // the floating button's look – everything the right-click card had (B Music has no right-click card any more)
  const BTN_COLORS = ['#1ed760', '#a970ff', '#ff4d8d', '#ff5a3c', '#ffb020', '#3cc8ff', '#4d7cff', '#ffffff', '#1a1a22'];
  const DASH_COLORS = ['auto', '#ffffff', '#000000', '#a970ff', '#ff4d8d', '#3cc8ff', '#ffb020', '#1ed760'];
  async function knopfInto(box) {
    if (!box) return;
    let b;
    try { b = (await (await fetch(`${SRV}/spotify/state`, { cache: 'no-store' })).json()).button || {}; } catch { box.innerHTML = `<p class="bm-hint">${esc(T('Der Knopf antwortet gerade nicht.'))}</p>`; return; }
    const sw2 = (k, on, label, sub) => `<label class="bm-sw"><span><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><input type="checkbox" data-kb="${k}" ${on ? 'checked' : ''}><i></i></label>`;
    const rg2 = (k, label, min, max, val, pct) => `<label class="bm-rg"><span><b>${esc(label)}</b><output>${pct ? Math.round(val * 100) + '%' : (+val).toFixed(2).replace('.', ',') + '×'}</output></span><input type="range" data-kb="${k}" data-pct="${pct ? 1 : 0}" min="${min}" max="${max}" step="0.01" value="${val}"></label>`;
    const glow = b.glow || 'none';
    box.innerHTML = `<small class="bm-klabel">${esc(T('Farbe'))}</small>
      <div class="bm-kcols">${BTN_COLORS.map((c) => `<button class="bm-kcol${!b.ai && (b.color || '').toLowerCase() === c ? ' on' : ''}" data-kcol="${c}" style="--c:${c}"></button>`).join('')}<button class="bm-kcol ai${b.ai ? ' on' : ''}" data-kai="1" title="${esc(T('Automatisch aus dem Wallpaper'))}">AI</button></div>
      <small class="bm-klabel">${esc(T('Rand'))}</small>
      <div class="bm-kcols">${DASH_COLORS.map((c) => `<button class="bm-kcol${((b.dash || '') || 'auto') === c ? ' on' : ''}${c === 'auto' ? ' auto' : ''}" data-kdash="${c}" style="--c:${c === 'auto' ? 'transparent' : c}">${c === 'auto' ? 'A' : ''}</button>`).join('')}</div>
      <small class="bm-klabel">${esc(T('Leuchten'))}</small>
      <div class="bm-kseg">${[['none', 'Aus'], ['outer', 'Außen'], ['dash', 'Rand'], ['both', 'Beides']].map(([k, l]) => `<button class="bm-chip2${glow === k ? ' on' : ''}" data-kglow="${k}">${esc(T(l))}</button>`).join('')}</div>
      ${rg2('alpha', T('Deckkraft des Knopfs'), 0.3, 1, b.alpha ?? 0.88, true)}${rg2('size', T('Größe des Knopfs'), 0.6, 1.8, b.size ?? 1, false)}
      ${rg2('miniAlpha', T('Deckkraft des Mini-Players'), 0.4, 1, b.miniAlpha ?? 1, true)}${rg2('miniGlass', T('Glas des Mini-Players'), 0, 1, b.miniGlass ?? 0.35, true)}
      ${sw2('miniWall', b.miniWall !== false, T('Wallpaper im Mini-Player'), '')}${sw2('ai', !!b.ai, T('KI-Farben'), T('Die Knopffarbe folgt dem Wallpaper'))}
      <div class="bm-row"><button class="bm-btn" data-kon="${b.on === false ? 1 : 0}">${esc(b.on === false ? T('Knopf einblenden') : T('Knopf ausblenden'))}</button>${APP.standalone ? `<button class="bm-btn danger" data-act="quitapp">${esc(T('B Music beenden'))}</button>` : ''}</div>`;
    const send = (q) => fetch(`${SRV}/spotify/button?${new URLSearchParams(q)}`, { cache: 'no-store' }).catch(() => {});
    if (box._wired) return;
    box._wired = true;
    box.addEventListener('click', (e) => {
      const t2 = e.target.closest('[data-kcol], [data-kai], [data-kdash], [data-kglow], [data-kon]');
      if (!t2) return;
      e.stopPropagation();
      if (t2.dataset.kcol) send({ color: t2.dataset.kcol, ai: '0' });
      else if (t2.dataset.kai) send({ ai: '1' });
      else if (t2.dataset.kdash) send({ dash: t2.dataset.kdash });
      else if (t2.dataset.kglow) send({ glow: t2.dataset.kglow });
      else if (t2.dataset.kon != null) send({ on: t2.dataset.kon });
      setTimeout(() => knopfInto(box), 250);
    });
    let tm = 0;
    box.addEventListener('input', (e) => {
      const r = e.target.closest('[data-kb]');
      if (!r) return;
      e.stopPropagation();
      const k = r.dataset.kb;
      if (r.type === 'checkbox') { send({ [k]: r.checked ? '1' : '0' }); return; }
      const o = r.closest('.bm-rg') && $('output', r.closest('.bm-rg'));
      if (o) o.textContent = r.dataset.pct === '1' ? `${Math.round(r.value * 100)}%` : `${(+r.value).toFixed(2).replace('.', ',')}×`;
      clearTimeout(tm);
      tm = setTimeout(() => send({ [k]: r.value }), 60);
    });
  }
  // ---- B Wallpapers: the B Live Wallpaper gallery (all its sites) as B Music's own background -----------
  let wallsOpen = false;
  function openWalls() {
    closeLook();
    wallsOpen = true;
    document.body.classList.add('bm-walls');
    try { if (typeof target !== 'undefined') target = 'spotify'; } catch { /* the gallery's target = this app's background */ }
    let x = document.querySelector('.bm-wallsx');
    if (!x) {
      x = el('div', 'bm-wallsx');
      x.innerHTML = `<b>B Wallpapers</b><small>${esc(T('Wähle ein Wallpaper – es wird der Hintergrund von B Music.'))}</small><button class="bm-btn acc">${esc(T('Fertig'))}</button>`;
      $('button', x).addEventListener('click', closeWalls);
      document.body.append(x);
    }
    try { if (typeof openSite === 'function' && typeof CATEGORIES !== 'undefined' && !document.querySelector('.grid .card, .main .card')) openSite(CATEGORIES[0], t('Entdecken')); } catch { /* the gallery is not there */ }
  }
  function closeWalls() {
    wallsOpen = false;
    document.body.classList.remove('bm-walls');
    try { if (typeof closeDetail === 'function') closeDetail(); } catch { /* fine */ }
    // a picked wallpaper shows at once: the wallpaper switch goes on (an art theme without one goes to "Wallpaper")
    if (!lib.settings.wall || !(THEMES[lib.settings.theme] || {}).wall) { lib.settings.wall = true; if (!(THEMES[lib.settings.theme] || {}).wall) lib.settings.theme = 'wall'; applySettings(); persist(); }
    wallKey = '';
    setWall();
  }
  window.bmCloseWalls = closeWalls;
  function closeLook() { const p = $('.bm-look', root); lookOpen = false; p.classList.remove('open'); setTimeout(() => { if (!lookOpen) p.hidden = true; }, 300); }

  // ---- menus, dialogs, toast ------------------------------------------------------------------------------
  let menuEl = null, popEl = null;
  function fancySelect(sel) {
    if (sel._fancy) return;
    sel._fancy = true;
    sel.classList.add('bm-selnative');
    const b = el('button', 'bm-select');
    b.type = 'button';
    if (sel.title) b.title = sel.title;
    const paint = () => { const o = sel.options[sel.selectedIndex]; b.innerHTML = `<span>${esc(o ? o.textContent : '')}</span>${IC.chev}`; if (o && o.style.fontFamily) b.firstChild.style.fontFamily = o.style.fontFamily; };
    paint();
    sel.after(b);
    sel.addEventListener('change', paint);
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (menuEl && menuEl._for === sel) { closeMenu(); return; }
      const r = b.getBoundingClientRect();
      menu({ clientX: r.left, clientY: r.bottom + 6 }, [...sel.options].map((o, i) => ({ label: o.textContent, icon: i === sel.selectedIndex ? 'check' : '', fn: () => { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); sel.dispatchEvent(new Event('input', { bubbles: true })); paint(); }, font: o.style.fontFamily })));
      menuEl._for = sel;
      menuEl.classList.add('bm-selmenu');
      menuEl.style.minWidth = `${Math.max(200, r.width)}px`;
      $$('button', menuEl).forEach((x, i) => { const f = sel.options[i] && sel.options[i].style.fontFamily; if (f) x.style.fontFamily = f; if (i === sel.selectedIndex) x.classList.add('on'); });
    });
  }
  function closeMenu() { if (menuEl) { const m = menuEl; menuEl = null; m.classList.add('out'); setTimeout(() => m.remove(), 160); } }
  function closePop() { if (popEl) { const m = popEl; popEl = null; m.classList.add('out'); setTimeout(() => m.remove(), 160); } }
  function menu(e, items) {
    closeMenu();
    const m = el('div', 'bm-menu');
    for (const it of items) {
      if (it === '-') { m.append(el('hr')); continue; }
      const b = el('button', it.danger ? 'danger' : '');
      b.innerHTML = `${it.icon ? `<span class="bm-mic">${IC[it.icon]}</span>` : '<span class="bm-mic"></span>'}<span>${esc(it.label)}</span>`;
      if (it.sub) { b.classList.add('sub'); b.addEventListener('click', (ev) => { ev.stopPropagation(); menu(ev, it.sub); }); }
      else b.addEventListener('click', (ev) => { ev.stopPropagation(); closeMenu(); it.fn(); });
      m.append(b);
    }
    root.append(m);
    m.style.maxHeight = `${innerHeight - 16}px`;  // real size (not the shrunk pop-in size): never runs out of the window
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = `${Math.max(8, Math.min(e.clientX, innerWidth - w - 8))}px`;
    m.style.top = `${Math.max(8, Math.min(e.clientY, innerHeight - h - 8))}px`;
    m.style.transformOrigin = `${e.clientX - parseFloat(m.style.left)}px ${e.clientY - parseFloat(m.style.top)}px`;
    m.addEventListener('click', (ev) => ev.stopPropagation());
    menuEl = m;
  }
  function popover(anchor, html, cls = '') {  // a small panel above a player button, always inside the window
    closePop();
    const p = el('div', `bm-pop ${cls}`);
    p.innerHTML = html;
    root.append(p);
    const r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    p.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8))}px`;
    p.style.top = `${Math.max(8, r.top - h - 10)}px`;
    popEl = p;
    return p;
  }
  const plSub = (list) => [...lib.playlists.map((p) => ({ label: p.name, icon: 'note', fn: () => addTo(p, list) })), ...(lib.playlists.length ? ['-'] : []), { label: T('Neue Playlist …'), icon: 'plus', fn: () => newPlaylist(list) }];
  function songMenu(e, x, opts) {
    const local = isFile(x.url), inLib = local || !!lib.saved[x.url];
    menu(e, [
      { label: T('Abspielen'), icon: 'play', fn: () => playList([x], 0) },
      { label: T('Als Nächstes spielen'), icon: 'playnext', fn: () => queueSong(x, 'next1') },
      { label: T('Zur Warteschlange'), icon: 'queue', fn: () => queueSong(x, 'enqueue') },
      '-',
      { label: x.liked ? T('Aus Lieblingssongs entfernen') : T('Zu Lieblingssongs'), icon: 'heart', fn: () => toggleLike(x) },
      { label: T('In Playlist / Ordner'), icon: 'plus', sub: plSub([x]) },
      ...(opts.pl ? [{ label: T('Aus dieser Playlist entfernen'), icon: 'x', fn: () => change(T('Aus Playlist entfernt'), () => { opts.pl.items = opts.pl.items.filter((u) => u !== x.url); }, { redraw: true }) }] : []),
      ...(x.artist && !x.live ? [{ label: T('Zum Künstler'), icon: 'user', fn: () => route('artist', x.artist) }] : []),
      { label: T('Lyrics'), icon: 'lyrics', fn: () => openPanel('lyrics', x) },
      ...(offOk(x) ? [{ label: offSet.has(x.url) ? T('Offline-Kopie löschen') : T('Offline speichern'), icon: 'down', fn: () => offToggle(x) }] : []),
      ...(fx('recs') && !x.live ? [{ label: T('Nicht mein Ding'), icon: 'x', fn: () => { ev('x', x); toast(T('Gemerkt – so etwas schlägt B Music seltener vor')); if (state && state.url === x.url) cmd({ action: 'next' }); } }] : []),
      '-',
      ...(inLib ? [{ label: T('Umbenennen …'), icon: 'edit', fn: () => renameSong(x) }, { label: T('Interpret ändern …'), icon: 'people', fn: () => reArtist(x) }, { label: T('Cover ändern …'), icon: 'disc', fn: () => pickCover(x) }] : []),
      ...(lib.covers[x.url] ? [{ label: T('Cover zurücksetzen'), icon: 'undo', fn: () => { change(T('Cover zurückgesetzt'), () => { delete lib.covers[x.url]; }); updateRows([x.url]); } }] : []),
      ...(local ? [{ label: T('Im Ordner zeigen'), icon: 'folder', fn: () => mu('reveal', { url: x.url }) }] : []),
      ...(x.live ? [{ label: lib.stations.some((y) => y.url === x.url) ? T('Aus Sender-Favoriten entfernen') : T('Zu Sender-Favoriten'), icon: 'free', fn: () => toggleStation(x) }] : []),
      ...(!inLib && !x.live && isWeb(x.url) ? [{ label: T('Zur Bibliothek hinzufügen'), icon: 'plus', fn: () => { change(T('In deiner Bibliothek'), () => remember(x)); } }] : []),
      ...(inLib || opts.from !== 'web' ? ['-', { label: local ? T('Löschen (Papierkorb)') : T('Aus der Bibliothek löschen'), icon: 'trash', danger: true, fn: () => removeSongs([x]) }] : []),
    ]);
  }
  function selMenu(e) {
    const list = selected();
    menu(e, [
      { label: `${T('Abspielen')} (${list.length})`, icon: 'play', fn: () => playList(list, 0) },
      { label: T('Als Nächstes spielen'), icon: 'playnext', fn: () => list.slice().reverse().forEach((x) => queueSong(x, 'next1', true)) },
      { label: T('In Playlist / Ordner'), icon: 'plus', sub: plSub(list) },
      { label: T('Zu Lieblingssongs'), icon: 'heart', fn: () => likeMany(list) },
      '-',
      { label: `${T('Löschen')} (${list.length})`, icon: 'trash', danger: true, fn: () => removeSongs(list) },
    ]);
  }
  function dialog(html) {
    return new Promise((res) => {
      const d = el('div', 'bm-dialog');
      d.innerHTML = `<div class="bm-card">${html}</div>`;
      root.append(d);
      const done = (v) => { d.classList.add('out'); setTimeout(() => d.remove(), 180); res(v); };
      d.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === d) done(null); const x = e.target.dataset.x; if (x) done(x === '1' ? ($('input', d) ? $('input', d).value.trim() : true) : null); });
      d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') done(null); if (e.key === 'Enter') done($('input', d) ? $('input', d).value.trim() : true); });
      setTimeout(() => { const i = $('input', d); if (i) { i.focus(); i.select(); } else $('[data-x="1"]', d).focus(); }, 30);
    });
  }
  const ask = (title, value) => dialog(`<h3>${esc(title)}</h3><input type="text" value="${esc(value || '')}"><div class="bm-row end"><button class="bm-btn" data-x="0">${esc(T('Abbrechen'))}</button><button class="bm-btn acc" data-x="1">${esc(T('OK'))}</button></div>`);
  const confirmBox = (text, okLabel) => dialog(`<h3>${esc(text)}</h3><div class="bm-row end"><button class="bm-btn" data-x="0">${esc(T('Abbrechen'))}</button><button class="bm-btn danger-fill" data-x="1">${esc(okLabel)}</button></div>`).then((v) => !!v);
  async function renameSong(x) { const n = await ask(T('Neuer Name'), x.title); if (n && n !== x.title) { change(T('Umbenannt'), () => { lib.names[x.url] = n; }); updateRows([x.url]); } }
  async function reArtist(x) { const n = await ask(T('Interpret'), x.artist); if (n != null && n !== x.artist) { change(T('Interpret geändert'), () => { lib.artists[x.url] = n; }); updateRows([x.url]); } }
  async function renamePlaylist(p) { const n = await ask(T('Playlist umbenennen'), p.name); if (n && n !== p.name) { change(T('Playlist umbenannt'), () => { p.name = n; }); if (cur.view === 'playlist') { const h = $('.bm-head h1', mainEl); if (h) h.textContent = n; } } }
  async function newPlaylist(list = []) {
    const n = await ask(T('Name der neuen Playlist'), T('Meine Playlist {n}', { n: lib.playlists.length + 1 }));
    if (!n) return;
    const p = { id: uid(), name: n, items: list.map((x) => x.url) };
    change(T('Playlist erstellt'), () => { lib.playlists.push(p); list.forEach(remember); });
    route('playlist', p.id);
  }
  function remember(x, via) {  // via 'like': kept only for "Lieblingssongs" – the library shows it once he adds it himself
    if (!isWeb(x.url)) return;
    if (!lib.saved[x.url]) { lib.saved[x.url] = { title: x.title, artist: x.artist, art: x.art, dur: x.dur, live: !!x.live, ...(x.alb ? { alb: x.alb } : {}), ...(via ? { via } : {}) }; lib.added[x.url] = Date.now(); }
    else if (!via) delete lib.saved[x.url].via;
  }
  function forgetLikedOnly(u) {  // unliked and never added himself: gone again
    const s2 = lib.saved[u];
    if (s2 && s2.via === 'like' && !lib.playlists.some((p) => p.items.includes(u))) { delete lib.saved[u]; delete lib.added[u]; }
  }
  function addTo(p, list) {
    if (p.rules) { toast(T('Automatische Playlists füllen sich selbst – ändere ihre Regeln.')); return; }
    const add = list.filter((x) => !p.items.includes(x.url));
    if (!add.length) { toast(T('Ist schon drin')); return; }
    change(T('{n} zu „{p}“ hinzugefügt', { n: add.length, p: p.name }), () => { add.forEach((x) => { p.items.push(x.url); remember(x); }); }, { redraw: cur.view === 'playlist' && cur.arg === p.id });
    add.slice(0, 50).forEach((x) => ev('a', x));
  }
  function likeMany(list) {
    change(T('Zu Lieblingssongs hinzugefügt'), () => list.forEach((x) => { if (!lib.likes.includes(x.url)) { lib.likes.push(x.url); remember(x, 'like'); } }));
    list.forEach((x) => $$(`.bm-song[data-url="${CSS.escape(x.url)}"] .bm-lk`, root).forEach((h) => h.classList.add('on')));
  }
  // "Löschen": his files go into the recycle bin, the rest leaves the library; a song that plays stops / skips;
  // the names stay in "Zuletzt gelöscht" (settings) so he can find and import a song again
  async function removeSongs(list) {
    list = list.filter(Boolean);
    if (!list.length) return;
    const fl = list.filter((x) => isFile(x.url));
    const q = fl.length ? T('{n} Song(s) löschen? Die Dateien kommen in den Papierkorb.', { n: list.length }) : T('{n} Song(s) aus deiner Bibliothek entfernen?', { n: list.length });
    if (!(await confirmBox(q, T('Löschen')))) return;
    const urls = new Set(list.map((x) => x.url));
    for (const u of urls) { mu('cmd', { json: JSON.stringify({ action: 'remove', url: u }) }).catch(() => {}); }
    if (ytActive()) { const curYt = yt.list[yt.i]; yt.list = yt.list.filter((x) => !urls.has(x.url)); if (curYt && urls.has(curYt.url)) { if (yt.list.length) ytPlay(yt.list, Math.min(yt.i, yt.list.length - 1)); else ytStop(); } else yt.i = yt.list.indexOf(curYt); }
    queue = queue.filter((x) => !urls.has(x.url));
    let failed = 0;
    for (const f of fl) { try { const r = await mu('deleteFile', { url: f.url }); if (!r.ok) failed++; } catch { failed++; } }
    change(T('{n} gelöscht', { n: list.length }), () => {
      lib.deleted = [...list.map((x) => ({ title: x.title, artist: x.artist || '', kind: kindOf(x.url), at: Date.now() })), ...(lib.deleted || [])].slice(0, 300);
      lib.likes = lib.likes.filter((u) => !urls.has(u));
      lib.recent = lib.recent.filter((u) => !urls.has(u));
      lib.playlists.forEach((pl) => { pl.items = pl.items.filter((u) => !urls.has(u)); });
      lib.stations = lib.stations.filter((x) => !urls.has(x.url));
      lib.hidden = lib.hidden.filter((u) => !urls.has(u));
      urls.forEach((u) => { delete lib.saved[u]; delete lib.names[u]; delete lib.artists[u]; delete lib.covers[u]; delete lib.added[u]; });
    });
    files = files.filter((f) => !urls.has(f.url));
    $$('.bm-song', root).forEach((r) => { if (urls.has(r.dataset.url)) { r.classList.add('gone'); setTimeout(() => r.remove(), 320); } });
    mixCache = null;
    if (failed) toast(T('{n} Datei(en) konnten nicht gelöscht werden (liegen nicht in deinen Musik-Ordnern).', { n: failed }));
    if (fl.length) setTimeout(rescan, 400);
  }
  function hide(list) { change(T('{n} ausgeblendet', { n: list.length }), () => list.forEach((x) => { lib.hidden.push(x.url); }), { redraw: true }); }
  function toggleLike(x, from) {  // answers at once, pops, glows, sparks – and saves without redrawing anything
    const on = !lib.likes.includes(x.url);
    change(on ? T('Zu Lieblingssongs hinzugefügt') : T('Aus Lieblingssongs entfernt'), () => {
      if (on) { lib.likes.push(x.url); remember(x, 'like'); } else { lib.likes = lib.likes.filter((u) => u !== x.url); forgetLikedOnly(x.url); }
    });
    ev(on ? 'l' : 'u', x);
    $$(`.bm-song[data-url="${CSS.escape(x.url)}"] .bm-lk`, root).forEach((h) => h.classList.toggle('on', on));
    if (state && state.url === x.url) $$('.bm-plike', root).forEach((h) => h.classList.toggle('on', on));
    const src = from || $(`.bm-song[data-url="${CSS.escape(x.url)}"] .bm-lk`, root);
    if (src) burst(src, on);
    if (!on && cur.view === 'likes') $$(`.bm-song[data-url="${CSS.escape(x.url)}"]`, mainEl).forEach((r) => { r.classList.add('gone'); setTimeout(() => r.remove(), 320); });
  }
  function burst(node, on = true) {
    node.classList.remove('pop'); void node.offsetWidth; node.classList.add('pop');
    if (!on) return;
    const r = node.getBoundingClientRect();
    for (let i = 0; i < 12; i++) {
      const p = el('i', 'bm-spark');
      const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.4, d = 18 + Math.random() * 18;
      p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
      root.append(p);
      setTimeout(() => p.remove(), 700);
    }
  }
  function toggleStation(x) { change(T('Sender-Favoriten geändert'), () => { if (lib.stations.some((y) => y.url === x.url)) lib.stations = lib.stations.filter((y) => y.url !== x.url); else lib.stations.unshift({ url: x.url, title: x.title, artist: x.artist, art: x.art, live: true }); }); }
  let toastT = 0;
  function toast(msg, withUndo = false, sticky = false) {
    const tEl = root && $('.bm-toast', root);
    if (!tEl) return;
    tEl.innerHTML = `<span>${esc(msg)}</span>${withUndo ? `<button data-act="undo">${esc(T('Rückgängig'))}</button>` : ''}`;
    tEl.classList.add('show');
    clearTimeout(toastT);
    if (!sticky) toastT = setTimeout(() => tEl.classList.remove('show'), withUndo ? 4500 : 2800);
  }

  // ---- importing: files, links (also YouTube), and anything dropped onto the window ---------------------
  async function importLink(plId) {
    const url = await ask(T('YouTube-Link oder Link zu einer Musik-/Videodatei (mp3, m4a, flac, wav, mp4 …)'), '');
    if (!url) return;
    const p = lib.playlists.find((x) => x.id === plId);
    const vid = ytFromUrl(url);
    if (vid) {  // YouTube: never ripped – saved as a link and played in YouTube's own player
      let meta = {};
      try { meta = await getJson(`https://www.youtube.com/oembed?${new URLSearchParams({ url: `https://www.youtube.com/watch?v=${vid}`, format: 'json' })}`); } catch { /* title stays the id */ }
      const s2 = song({ url: `youtube:${vid}`, title: meta.title || vid, artist: meta.author_name || 'YouTube', art: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` });
      change(T('„{n}“ hinzugefügt (spielt über YouTube)', { n: s2.title }), () => { remember(s2); if (p && !p.items.includes(s2.url)) p.items.push(s2.url); });
      playList([s2], 0);
      return;
    }
    toast(T('Lade herunter …'), false, true);
    try {
      const r = await mu('import', { url, folder: lib.settings.importDir || (p ? p.name : 'Importiert') });
      await rescanWith([r.path], p, T('„{n}“ hinzugefügt', { n: r.title }));
    } catch (e) { toast(e.message); }
  }
  async function importFiles(plId) {
    const p = lib.playlists.find((x) => x.id === plId);
    try {
      const r = await mu('importFiles', { dir: lib.settings.importDir || '' });
      const paths = (r.items || []).map((x) => x.path);
      if (!paths.length) return;
      if (r.dir && lib.settings.importDir !== r.dir) lib.settings.importDir = r.dir;
      if (!folders.some((f) => f.toLowerCase() === (r.dir || '').toLowerCase())) await mu('addFolderPath', { url: r.dir }).catch(() => {});
      await rescanWith(paths, p, T('{n} Songs importiert', { n: paths.length }));
    } catch (e) { toast(e.message); }
  }
  async function rescanWith(paths, p, msg) {
    await rescan();
    change(msg, () => { paths.forEach((u) => { lib.added[u] = Date.now(); if (p && !p.items.includes(u)) p.items.push(u); }); }, { redraw: true });
  }
  function setupDrop() {
    const ov = $('.bm-drop', root);
    let depth = 0;
    const isFiles = (e) => [...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files');
    const az = () => AZ.drop && AZ.box && AZ.box.isConnected;
    window.addEventListener('dragenter', (e) => { if (!isFiles(e)) return; e.preventDefault(); if (!depth) mu('dragHold', { on: true }).catch(() => {}); depth++; $('b', ov).textContent = az() ? T('Loslassen zum Analysieren') : T('Loslassen zum Importieren'); $('small', ov).textContent = az() ? 'CSV · JSON · TXT · XML · M3U · XSPF · PLS' : T('Musik und Videos – jedes Format'); ov.classList.add('show'); });
    window.addEventListener('dragleave', (e) => { if (!isFiles(e)) return; if (--depth <= 0) { depth = 0; ov.classList.remove('show'); mu('dragHold', { on: false }).catch(() => {}); } });
    window.addEventListener('dragover', (e) => { if (isFiles(e)) e.preventDefault(); });
    window.addEventListener('drop', async (e) => {
      if (!isFiles(e)) return;
      e.preventDefault();
      depth = 0;
      ov.classList.remove('show');
      mu('dragHold', { on: false, focus: true }).catch(() => {});  // dropped: B Music comes to the front (it stays)
      const list = [...e.dataTransfer.files];
      if (az()) { AZ.drop(list); return; }
      const paths = [];
      for (let k = 0; k < list.length; k++) {
        const f = list[k];
        toast(T('Importiere {i}/{n}: {f}', { i: k + 1, n: list.length, f: f.name }), false, true);
        try { const r = await sendFile(f); if (r && r.path) paths.push(r.path); } catch (err) { toast(`${f.name}: ${err.message}`); await sleep(1500); }
      }
      if (!paths.length) return;
      const dir = lib.settings.importDir;
      if (dir && !folders.some((x) => x.toLowerCase() === dir.toLowerCase())) await mu('addFolderPath', { url: dir }).catch(() => {});
      await rescanWith(paths, cur.view === 'playlist' ? lib.playlists.find((x) => x.id === cur.arg) : null, T('{n} Songs importiert', { n: paths.length }));
    });
  }
  async function sendFile(f) {  // into the import folder, in 3-MB pieces
    const CH = 3 * 1024 * 1024;
    let r = null;
    for (let off = 0; off < f.size || off === 0; off += CH) {
      const buf = new Uint8Array(await f.slice(off, off + CH).arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      r = await mu('importBlob', { name: f.name, data: btoa(bin), dir: lib.settings.importDir || '', first: off === 0, last: off + CH >= f.size });
      if (off + CH >= f.size) break;
    }
    return r;
  }

  // ---- lyrics: LRCLIB (synced), then a wider search, then lyrics.ovh – never made up ------------------
  const lyrMem = {};
  const lyrGet = (u) => { if (lyrMem[u]) return lyrMem[u]; try { const v = JSON.parse(localStorage.getItem(`bm.lyr.${u}`)); if (v) lyrMem[u] = v; return v; } catch { return null; } };
  const lyrPut = (u, v) => { lyrMem[u] = v; try { localStorage.setItem(`bm.lyr.${u}`, JSON.stringify(v)); } catch { /* storage full */ } };
  function parseLrc(txt) {
    const out = [];
    for (const line of String(txt || '').split('\n')) {
      const m = /^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/.exec(line.trim());
      if (m) out.push({ t: +m[1] * 60 + +m[2], text: m[3] || '♪' });
    }
    return out;
  }
  const cleanT = (x) => String(x || '').replace(/\s*[([][^)\]]*[)\]]/g, ' ').replace(/\s+(ft\.?|feat\.?|featuring)\s.*$/i, '').replace(/\s+/g, ' ').trim();
  async function getLyrics(x, quiet = false) {
    const cached = lyrGet(x.url);
    if (cached && (cached.state !== 'none' || Date.now() - (cached.at || 0) < 7 * 864e5)) return cached;
    if (!x.title || x.live) return { state: 'none' };
    const title = cleanT(x.title), artist = cleanT(x.artist);
    let d = null;
    const tryJson = async (u) => { try { const r = await host('fetch', { url: u }); return r.status === 200 ? JSON.parse(r.text) : null; } catch { return null; } };
    const q = new URLSearchParams({ track_name: title, artist_name: artist });
    if (x.dur) q.set('duration', String(Math.round(x.dur)));
    d = await tryJson(`https://lrclib.net/api/get?${q}`);
    if (!d || (!d.syncedLyrics && !d.plainLyrics)) {
      for (const qq of [`${artist} ${title}`.trim(), title]) {
        const arr = await tryJson(`https://lrclib.net/api/search?${new URLSearchParams({ q: qq })}`);
        if (Array.isArray(arr) && arr.length) {
          const good = arr.filter((y) => norm(y.trackName).includes(norm(title).slice(0, 8)) || norm(title).includes(norm(y.trackName).slice(0, 8)));
          d = (good.find((y) => y.syncedLyrics) || good[0] || null);
          if (d) break;
        }
      }
    }
    let res;
    const synced = d ? parseLrc(d.syncedLyrics) : [];
    if (synced.length) res = { state: 'synced', lines: synced, src: 'LRCLIB' };
    else if (d && d.plainLyrics) res = { state: 'plain', lines: d.plainLyrics.split('\n').map((text) => ({ t: -1, text })), src: 'LRCLIB' };
    else if (d && d.instrumental) res = { state: 'none', instrumental: true };
    else if (artist) {
      const o = await tryJson(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
      if (o && o.lyrics && o.lyrics.trim()) res = { state: 'plain', lines: o.lyrics.replace(/\r/g, '').split('\n').filter((l, i, a) => l.trim() || (a[i - 1] && a[i - 1].trim())).map((text) => ({ t: -1, text })), src: 'lyrics.ovh' };
    }
    res = res || { state: 'none' };
    res.at = Date.now();
    lyrPut(x.url, res);
    return res;
  }
  let lyrBusy = false;
  async function lyricsIdle() {  // the library's lyrics, one by one, so they are there when he plays the song
    if (lyrBusy || !lib.settings.bgLyrics || document.hidden) return;
    const next = allSongs().find((x) => !x.live && !lyrGet(x.url));
    if (!next) return;
    lyrBusy = true;
    try { await getLyrics(next, true); } catch { /* offline */ }
    lyrBusy = false;
  }
  let lyrFor = '', lyrLines = [], lyrIdx = -1;
  async function showLyrics(x) {
    const body = $('.bm-panel .bm-lyrbody', root), big = $('.bm-big .bm-biglyr', root);
    const boxes = [body, big].filter(Boolean);
    if (!x) { boxes.forEach((b) => { b.innerHTML = `<p class="bm-hint">${esc(T('Nichts läuft'))}</p>`; }); return; }
    lyrFor = x.url;
    lyrIdx = -1;
    boxes.forEach((b) => { b.innerHTML = `<div class="bm-loading"><i></i><i></i><i></i></div>`; });
    const L = await getLyrics(x);
    if (lyrFor !== x.url) return;
    lyrLines = L.lines || [];
    const html = L.state === 'none' ? `<p class="bm-hint">${esc(L.instrumental ? T('Instrumental – kein Text') : T('Keine Lyrics gefunden'))}</p>`
      : lyrLines.map((l, i) => `<p class="bm-ll${L.state === 'synced' ? ' sync' : ''}" data-i="${i}" ${L.state === 'synced' ? `data-t="${l.t}"` : ''}>${esc(l.text)}</p>`).join('');
    [$('.bm-panel .bm-lyrbody', root), $('.bm-big .bm-biglyr', root)].filter(Boolean).forEach((b) => { b.innerHTML = html; });
    const src = $('.bm-panel .bm-lyrsrc', root);
    if (src) src.textContent = L.state === 'synced' ? `${T('synchron')} · ${L.src}` : L.state === 'plain' ? `${T('ohne Zeiten')} · ${L.src}` : '';
    $$('.bm-lyrbtn', root).forEach((b) => b.classList.toggle('has', L.state === 'synced' || L.state === 'plain'));
  }
  function setLyricLine(text) {
    if (lib.settings.lyrOverlay) mu('lyrOverlay', { text: text || '' }).catch(() => {});
    const e2 = bar && $('.bm-plyric', bar);
    if (!e2 || e2.textContent === text) return;
    e2.classList.remove('in'); void e2.offsetWidth;
    e2.textContent = text;
    if (text) e2.classList.add('in');
    bar.classList.toggle('haslyric', !!text);
  }
  function tickLyrics(s) {
    if (!lyrLines.length || lyrLines[0].t < 0 || !s || s.url !== lyrFor) return;
    let i = -1;
    for (let k = 0; k < lyrLines.length; k++) if (lyrLines[k].t <= s.pos + 0.25) i = k; else break;
    if (i === lyrIdx) return;
    lyrIdx = i;
    setLyricLine(i >= 0 ? lyrLines[i].text : '');
    if (karaOn || trOn) setTimeout(() => karaLine(i), 0);
    for (const box of [$('.bm-panel .bm-lyrbody', root), $('.bm-big .bm-biglyr', root)]) {
      if (!box) continue;
      $$('.bm-ll', box).forEach((p) => { const n = +p.dataset.i; p.classList.toggle('now', n === i); p.classList.toggle('past', n < i); });
      const nowEl = $(`.bm-ll[data-i="${i}"]`, box);
      if (nowEl) box.scrollTo({ top: nowEl.offsetTop - box.clientHeight * 0.38, behavior: lib.settings.motion ? 'smooth' : 'auto' });
    }
  }

  // ---- the right panel: lyrics or the queue ---------------------------------------------------------------
  let panel = '';
  function openPanel(kind, x) {
    const p = $('.bm-panel', root);
    if (panel === kind && !x) { closePanel(); return; }
    panel = kind;
    p.hidden = false;
    root.classList.add('bm-panelon');
    if (kind === 'lyrics') {
      p.innerHTML = `<div class="bm-panhead"><b>${esc(T('Lyrics'))}</b><span class="bm-lyrsrc"></span><button class="bm-iconbtn sm" data-act="panelclose">${IC.x}</button></div><div class="bm-lyrbody"></div>`;
      showLyrics(x || (state && state.has ? curSong() : null));
    } else {
      p.innerHTML = `<div class="bm-panhead"><b>${esc(T('Warteschlange'))}</b><span></span><button class="bm-iconbtn sm" data-act="panelclose">${IC.x}</button></div><div class="bm-qbody"></div>`;
      fillQueue();
    }
  }
  function closePanel() { const p = $('.bm-panel', root); panel = ''; root.classList.remove('bm-panelon'); setTimeout(() => { if (!panel) p.hidden = true; }, 350); }
  const curSong = () => (state && state.has ? byUrl(state.url) || { url: state.url, title: state.title, artist: state.artist, dur: state.dur, art: state.art } : null);
  async function fillQueue() {
    const box = $('.bm-panel .bm-qbody', root) || $('.bm-big .bm-bigqlist', root);
    const boxes = [$('.bm-panel .bm-qbody', root), $('.bm-big .bm-bigqlist', root)].filter(Boolean);
    if (!box) return;
    let items = [];
    if (mq.on) items = mq.order.slice(mq.p).map((o, k) => ({ ...mq.list[o], i: -1 - k }));
    else if (ytActive()) items = yt.list.slice(yt.i).map((x, k) => ({ ...x, i: -1 - k }));
    else { try { items = (await mu('upnext')).items || []; } catch { /* outside the app */ } }
    const html = items.length ? items.map((x, k) => { const me = byUrl(x.url) || x; return `<div class="bm-qrow${k === 0 ? ' now' : ''}" ${x.i >= 0 ? `data-qi="${x.i}"` : `data-qk="${k}"`} data-url="${esc(x.url)}"><span class="bm-art" style="--h:${hue(me.artist || me.title)}">${me.art ? `<img src="${esc(me.art)}" alt="">` : IC.note}</span><span class="bm-tx"><b>${esc(me.title)}</b><small>${esc(me.artist || '')}</small></span>${k ? `<button class="bm-iconbtn sm" data-act="qremove" data-url="${esc(x.url)}" title="${esc(T('Aus der Warteschlange'))}">${IC.x}</button>` : `<em>${esc(T('Läuft'))}</em>`}</div>`; }).join('') : `<p class="bm-hint">${esc(T('Die Warteschlange ist leer.'))}</p>`;
    boxes.forEach((b) => { b.innerHTML = html; });
  }
  async function queueSong(x, how, quiet) {
    if (isYT(x.url) || ytActive()) {  // YouTube's queue lives here in the page
      if (!ytActive()) { playList([x], 0); return; }
      if (how === 'next1') yt.list.splice(yt.i + 1, 0, x); else yt.list.push(x);
    } else await mu('cmd', { json: JSON.stringify({ action: how, url: x.url, title: x.title, artist: x.artist, art: /^https:/.test(x.art || '') ? x.art : '' }) }).catch(() => {});
    if (!quiet) toast(how === 'next1' ? T('Läuft als Nächstes: {t}', { t: x.title }) : T('In der Warteschlange: {t}', { t: x.title }));
    if (panel === 'queue' || bigOpen) fillQueue();
  }

  // ---- the big player ------------------------------------------------------------------------------------
  let bigOpen = false;
  function openBig() {
    const b = $('.bm-big', root);
    bigOpen = true;
    b.hidden = false;
    b.innerHTML = `<div class="bm-bigbg"></div><button class="bm-iconbtn bm-bigclose" data-act="small" title="${esc(T('Kleiner Player'))}">${IC.small}</button>
      <div class="bm-bigleft"><div class="bm-bigcover"></div><div class="bm-bigtx"><b></b><small></small></div><canvas class="bm-bigviz"></canvas>
        <div class="bm-bigctl"><button class="bm-pb" data-act="shuffle">${IC.shuffle}</button><button class="bm-pb" data-act="prev">${IC.prev}</button><button class="bm-pb main" data-act="toggle">${IC.play}</button><button class="bm-pb" data-act="next">${IC.next}</button><button class="bm-pb" data-act="repeat">${IC.repeat}</button><span class="bm-lk bm-plike" data-act="likenow">${IC.heart}</span>${fx('karaoke') ? `<button class="bm-pb sm2${karaOn ? ' on' : ''}" data-act="kara" title="${esc(T('Karaoke'))}">${IC.lyrics}</button><button class="bm-pb sm2${trOn ? ' on' : ''}" data-act="trans" title="${esc(T('Übersetzung'))}">Aa</button><button class="bm-pb sm2${vocalOn ? ' on' : ''}" data-act="vocal" title="${esc(T('Stimme raus (eigene Songs)'))}">${IC.mute}</button><button class="bm-pb sm2" data-act="poster" title="${esc(T('Lyrics-Poster'))}">${IC.disc}</button>` : ''}</div>
        <div class="bm-bigq"><h4>${esc(T('Warteschlange'))}</h4><div class="bm-bigqlist"></div></div></div>
      <div class="bm-biglyr"></div>`;
    requestAnimationFrame(() => b.classList.add('open'));
    b.classList.toggle('stage', lib.settings.bigFog !== false);
    b.classList.toggle('kara', karaOn && fx('karaoke'));
    b.classList.toggle('trans', trOn && fx('karaoke'));
    lastUrl = '';
    wasPlaying = null;
    poll();
    if (state && state.has) showLyrics(curSong());
    bigVid(); setTimeout(bigVid, 650);
  }
  function closeBig() { const b = $('.bm-big', root); bigOpen = false; bigVid(); b.classList.remove('open'); setTimeout(() => { if (!bigOpen) { b.hidden = true; b.replaceChildren(); } }, 450); }

  // ---- YouTube: songs play in YouTube's own embedded player (allowed by YouTube; ripping is not). The video
  // stays visible bottom right, as YouTube requires; the bar's buttons drive it. "ytq:" songs (artist hits,
  // album tracks) are looked up on YouTube when they play – with his own free key.
  const yt = { player: null, ready: false, list: [], i: -1, api: null, shuffle: false, repeat: 'off' };
  const ytId = (u) => { const m = /^youtube:([\w-]{11})$/.exec(u || ''); return m ? m[1] : ''; };
  const ytFromUrl = (u) => { const m = /(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/.exec(u || ''); return /youtu/.test(u || '') && m ? m[1] : ''; };
  const ytActive = () => yt.i >= 0;
  function ytApi() {
    if (yt.api) return yt.api;
    yt.api = new Promise((res, rej) => {
      if (window.YT && window.YT.Player) { res(); return; }
      window.onYouTubeIframeAPIReady = () => res();
      const sc = document.createElement('script');
      sc.src = 'https://www.youtube.com/iframe_api';
      sc.onerror = () => { yt.api = null; rej(new Error(T('YouTube ist gerade nicht erreichbar.'))); };
      document.head.append(sc);
    });
    return yt.api;
  }
  const unent = (x) => { const e = document.createElement('textarea'); e.innerHTML = x || ''; return e.value; };
  // YouTube's free key allows 10 000 "units" a day: a search costs 100, a page of a playlist 1. So every search is
  // remembered, a song found once is never searched again, a whole album is found with one search, and the
  // search page uses Deezer (free) for songs – YouTube is only asked when a song really plays.
  const ytDay = () => new Date(Date.now() - 8 * 3600e3).toISOString().slice(0, 10);  // Google counts in California time
  const ytLeft = () => (lib.ytuse && lib.ytuse.day === ytDay() ? Math.max(0, 10000 - lib.ytuse.units) : 10000);
  const QUOTA_MSG = () => T('YouTube-Tageslimit erreicht – ab 9 Uhr morgens geht es weiter. Deine eigenen Songs laufen weiter.');
  function ytSpend(units) { const d = ytDay(); if (!lib.ytuse || lib.ytuse.day !== d) lib.ytuse = { day: d, units: 0 }; lib.ytuse.units += units; persist(); }
  async function ytGet(ep, prm, cost) {
    if (!ytKey()) throw new Error('nokey');
    if (ytLeft() < cost) throw new Error(QUOTA_MSG());
    const d = await getJson(`https://www.googleapis.com/youtube/v3/${ep}?${new URLSearchParams({ ...prm, key: ytKey() })}`);
    ytSpend(cost);
    if (d && d.error) {
      const why = ((d.error.errors || [])[0] || {}).reason || '';
      if (/quota|rateLimit/i.test(why)) { lib.ytuse = { day: ytDay(), units: 10000 }; persist(); throw new Error(QUOTA_MSG()); }
      throw new Error(d.error.message || 'YouTube');
    }
    return d;
  }
  const tnorm = (x) => norm(cleanT(x)).replace(/(official)?(music)?(audio|video|visualizer|lyrics?|lyricvideo|videoclip)$/g, '');
  const sameSong = (a, b) => { a = tnorm(a); b = tnorm(b); return !!a && !!b && (a === b || (a.length > 5 && b.startsWith(a)) || (b.length > 5 && a.startsWith(b))); };
  const isTopic = (ch) => / - Topic$/.test(ch || '');
  function ytCacheTrim() { const k = Object.keys(lib.ytcache); if (k.length > 400) k.sort((a, b) => lib.ytcache[a].at - lib.ytcache[b].at).slice(0, k.length - 400).forEach((x) => delete lib.ytcache[x]); }
  // YouTube's own web search (what youtube.com uses): no key, no daily limit – the app reads it, we pick the videos
  const ytText = (o) => (o ? o.simpleText || (o.runs || []).map((r) => r.text).join('') : '');
  async function ytFreeSearch(q, max) {
    const r = await mu('ytsearch', { q: q || 'music' });
    const d = JSON.parse(r.text || '{}'), out = [];
    const walk = (o) => {
      if (!o || typeof o !== 'object' || out.length >= max) return;
      if (Array.isArray(o)) { for (const x of o) walk(x); return; }
      const v = o.videoRenderer;
      if (v && v.videoId && v.lengthText) {  // no length = a live stream
        const [m2, s2] = ytText(v.lengthText).split(':').slice(-2).map(Number), parts = ytText(v.lengthText).split(':').map(Number);
        const dur = parts.reduce((a, n) => a * 60 + n, 0) || (m2 * 60 + s2) || 0;
        const ch = ytText(v.ownerText || v.longBylineText || v.shortBylineText);
        out.push({ url: `youtube:${v.videoId}`, title: ytText(v.title), artist: ch.replace(/ - Topic$/, '').replace(/VEVO$/i, ''), ch, dur, art: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg` });
        return;
      }
      for (const k of Object.keys(o)) walk(o[k]);
    };
    walk(d.contents || d);
    return out;
  }
  const ytOk = new Map();  // video id -> may play embedded (asked once per session)
  async function ytPlayable(id) {
    if (!id) return false;
    if (ytOk.has(id)) return ytOk.get(id);
    let ok = true;
    try { const r = await mu('ytplayable', { v: id }); ok = !!r.ok; } catch { ok = !lib.ytbad[id]; }  // offline: just try it
    ytOk.set(id, ok);
    if (!ok) { lib.ytbad[id] = Date.now(); ytBadTrim(); }
    return ok;
  }
  function ytBadTrim() { const k = Object.keys(lib.ytbad); if (k.length > 2000) k.sort((a, b) => lib.ytbad[a] - lib.ytbad[b]).slice(0, k.length - 2000).forEach((x) => delete lib.ytbad[x]); }
  // a video that may not play outside YouTube: the same song in another upload (official audio, lyrics, topic …)
  async function ytAlt(x, bad) {
    const t0 = cleanT(x.title || '');
    const q = /^ytq:/.test(x.url) ? x.url.slice(4) : (x.artist && !norm(t0).includes(norm(x.artist).slice(0, 6)) ? `${x.artist} ${t0}` : t0);
    const l = await youtubeList(q, 15);
    const cands = l.filter((y) => { const id = ytId(y.url); return id && id !== bad && !lib.ytbad[id]; });
    const same = cands.filter((y) => sameSong(y.title, x.title) || sameSong(y.title, t0));
    const ordered = [...same.filter((y) => isTopic(y.ch)), ...same.filter((y) => /lyric|audio/i.test(y.title)), ...same, ...cands.slice(0, 3)];
    const seen = new Set();
    for (const y of ordered) {
      const id = ytId(y.url);
      if (seen.has(id)) continue;
      seen.add(id);
      if (seen.size > 6) break;
      if (await ytPlayable(id)) return id;
    }
    return null;
  }
  async function youtubeList(q, max = 25) {
    const key = `v|${q}|${max}`.toLowerCase(), c = lib.ytcache[key];
    if (c && Date.now() - c.at < 30 * 864e5) return c.items.map((x) => ({ ...song(x), ch: x.ch }));
    if (lib.settings.ytFree !== false) {
      try {
        const items = await ytFreeSearch(q, max);
        if (items.length) { lib.ytcache[key] = { at: Date.now(), items }; ytCacheTrim(); persist(); return items.map((x) => ({ ...song(x), ch: x.ch })); }
      } catch { /* YouTube changed its page: the official API below */ }
    }
    const d = await ytGet('search', { part: 'snippet', type: 'video', videoCategoryId: '10', maxResults: String(max), q: q || 'music', videoEmbeddable: 'true' }, 100);
    const items = (d.items || []).filter((x) => x.id && x.id.videoId).map((x) => ({
      url: `youtube:${x.id.videoId}`, title: unent(x.snippet.title), artist: unent(x.snippet.channelTitle).replace(/ - Topic$/, ''), ch: unent(x.snippet.channelTitle),
      art: (x.snippet.thumbnails && (x.snippet.thumbnails.high || x.snippet.thumbnails.medium || {}).url) || '' }));
    lib.ytcache[key] = { at: Date.now(), items };
    ytCacheTrim();
    persist();
    return items.map((x) => ({ ...song(x), ch: x.ch }));
  }
  // songs of the same list that came up in a search are remembered too (one search often finds several)
  function mapExtra(results, list) {
    for (const y of list || []) {
      if (!y || !/^ytq:/.test(y.url) || lib.ytmap[y.url.slice(4)]) continue;
      const hit = results.find((r) => sameSong(r.title, y.title) && (!y.artist || norm(r.artist).includes(norm(y.artist).slice(0, 6)) || isTopic(r.ch)));
      if (hit) lib.ytmap[y.url.slice(4)] = ytId(hit.url);
    }
  }
  // a whole album at once: one playlist search (100) + its track list (1 each) instead of 100 per song
  async function ytAlbum(x, list) {
    const ck = `a|${x.artist}|${x.alb}`.toLowerCase();
    if (lib.ytcache[ck]) return;
    lib.ytcache[ck] = { at: Date.now(), items: [] };
    try {
      const d = await ytGet('search', { part: 'snippet', type: 'playlist', q: `${x.artist} ${x.alb} album`, maxResults: '5' }, 100);
      const want = (list || []).filter((y) => /^ytq:/.test(y.url));
      let best = null;
      for (const pl of (d.items || []).slice(0, 3)) {
        const r = await ytGet('playlistItems', { part: 'snippet', playlistId: pl.id.playlistId, maxResults: '50' }, 1);
        const items = (r.items || []).map((it) => ({ title: unent(it.snippet.title), ch: it.snippet.videoOwnerChannelTitle || '', url: `youtube:${(it.snippet.resourceId || {}).videoId}` })).filter((y) => /^youtube:[\w-]{11}$/.test(y.url));
        const score = want.filter((y) => items.some((it) => sameSong(it.title, y.title))).length / Math.max(1, want.length) + (items.some((it) => isTopic(it.ch)) ? 0.2 : 0);
        if (!best || score > best.score) best = { score, items };
        if (score >= 1) break;
      }
      if (best && best.score >= 0.5) for (const y of want) {
        if (lib.ytmap[y.url.slice(4)]) continue;
        const hits = best.items.filter((it) => sameSong(it.title, y.title));
        const hit = hits.find((it) => isTopic(it.ch)) || hits[0];
        if (hit) lib.ytmap[y.url.slice(4)] = ytId(hit.url);
      }
      persist();
    } catch { /* the single songs are searched one by one then */ }
  }
  async function resolveYtq(x, list) {  // "ytq:Artist - Title" -> the best YouTube upload of it (remembered for good)
    const q = x.url.slice(4);
    if (lib.ytmap[q] && !lib.ytbad[lib.ytmap[q]]) return lib.ytmap[q];
    if (lib.settings.ytFree === false && !ytKey()) throw new Error('nokey');
    if (x.alb) { await ytAlbum(x, list); if (lib.ytmap[q]) return lib.ytmap[q]; }
    const l = await youtubeList(q, 10);
    const bad = (y) => /\b(live|cover|karaoke|reaction|slowed|sped ?up|nightcore|8d|remix|instrumental)\b/i.test(y.title) && !/\b(live|remix|instrumental)\b/i.test(x.title);
    const ok = l.filter((y) => !bad(y));
    // the official audio upload first (YouTube's "Artist - Topic" channels: only the song, a still picture)
    const pick = ok.find((y) => isTopic(y.ch) && sameSong(y.title, x.title)) || ok.find((y) => /official audio|audio/i.test(y.title) && sameSong(y.title, x.title))
      || ok.find((y) => sameSong(y.title, x.title)) || ok[0] || l[0];
    if (!pick) throw new Error(T('Auf YouTube nicht gefunden.'));
    // only an upload that may play here (labels block some outside YouTube): the next good one otherwise
    const order = [pick, ...ok.filter((y) => y !== pick && sameSong(y.title, x.title)), ...ok.filter((y) => y !== pick)].filter((y, k, a) => a.indexOf(y) === k && !lib.ytbad[ytId(y.url)]);
    let chosen = null;
    for (const y of order.slice(0, 5)) if (await ytPlayable(ytId(y.url))) { chosen = y; break; }
    lib.ytmap[q] = ytId((chosen || order[0] || pick).url);
    mapExtra(l, list);
    persist();
    return lib.ytmap[q];
  }
  async function ytPlay(list, i) {
    yt.list = list;
    yt.i = i;
    mu('cmd', { json: JSON.stringify({ action: 'pause', own: true }) }).catch(() => {});  // the app's own player rests meanwhile (own: never bounced back to YouTube)
    const box = $('.bm-yt', root);
    box.classList.toggle('bm-ytvid', !!lib.settings.ytVideo);  // the video only if he wants it – normally just the sound
    box.hidden = false;
    root.classList.toggle('bm-ytmode', !!lib.settings.ytVideo);
    $('.bm-yttitle', box).textContent = list[i].title;
    ytReport(true);
    let vid = ytId(list[i].url);
    try {
      if (!vid) vid = await resolveYtq(list[i], mq.on ? mq.list : list);
      else if (lib.ytalt[vid]) vid = lib.ytalt[vid];  // this upload is blocked outside YouTube: the version found before
      else if (lib.ytbad[vid]) { const alt = await ytAlt(list[i], vid); if (alt) { lib.ytalt[vid] = alt; vid = alt; persist(); } }
      await ytApi();
    } catch (e) {
      if (e.message === 'nokey') { toast(T('Für Künstler-Hits und Alben braucht B Music deinen YouTube-Schlüssel (Einstellungen → YouTube).')); ytStop(); return; }
      toast(e.message);
      if (yt.i === i && yt.list === list) { if (mq.on) mqSkipYT(); else ytStop(); }
      return;
    }
    if (yt.i !== i || yt.list !== list) return;
    yt.vid = vid;
    sbLoad(vid);
    const q = list[i];
    if (!q.art || /i\.ytimg\.com/.test(q.art)) q.art = q.art || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
    if (!yt.player) {
      yt.player = new YT.Player($('.bm-ytframe', box), {
        videoId: vid, width: 356, height: 200,
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin },
        events: {
          onReady: (e) => { yt.ready = true; e.target.setVolume(Math.round((lib.settings.volume ?? 1) * 100)); if (lib.settings.rate && lib.settings.rate !== 1) e.target.setPlaybackRate(lib.settings.rate); e.target.playVideo(); ytReport(true); },
          onStateChange: (e) => { ytReport(true); if (e.data === 1) yt.fixTries = 0; if (e.data === 0) ytNext(1, true); },  // it plays: the tries for another upload start again
          onError: (e) => ytFailed(e && e.data),
        },
      });
    } else if (yt.ready) { yt.player.loadVideoById(vid); if (lib.settings.rate && lib.settings.rate !== 1) yt.player.setPlaybackRate(lib.settings.rate); }
    lastUrl = '';
    poll();
    bigVid();
  }
  // the video may not play here (100 gone, 101/150 blocked outside YouTube, 2/5 broken): quietly another upload
  // of the same song – he never sees "only on YouTube"
  let ytFixing = false;
  async function ytFailed(code) {
    const x = yt.list[yt.i], bad = yt.vid, i = yt.i, list = yt.list;
    if (!x || !bad || ytFixing) { if (!ytFixing) setTimeout(() => ytNext(1, true), 600); return; }
    if ((yt.fixTries = (yt.fixTries || 0) + 1) > 5) { yt.fixTries = 0; toast(T('Von diesem Song gibt es keine Version, die außerhalb von YouTube laufen darf – weiter.')); setTimeout(() => ytNext(1, true), 900); return; }
    ytFixing = true;
    lib.ytbad[bad] = Date.now();
    ytOk.set(bad, false);
    let alt = null;
    try { alt = await ytAlt(x, bad); } catch { /* offline */ }
    ytFixing = false;
    if (yt.i !== i || yt.list !== list) return;
    if (alt && yt.player && yt.ready) {
      if (/^ytq:/.test(x.url)) lib.ytmap[x.url.slice(4)] = alt; else lib.ytalt[bad] = alt;
      persist();
      yt.vid = alt;
      yt.player.loadVideoById(alt);
      ytReport(true);
      return;
    }
    if (lib.settings.altSources !== false) {  // the last resort: a free copy from the Internet Archive
      let a = null;
      try { a = await archiveFind(x); } catch { /* offline */ }
      if (a && yt.i === i && yt.list === list) { toast(T('Spielt eine freie Version (Internet Archive)')); ytStop(true); playList([a], 0); return; }
    }
    toast(T('Von diesem Song gibt es keine Version, die außerhalb von YouTube laufen darf – weiter.'));
    setTimeout(() => ytNext(1, true), 900);
  }
  function ytNext(d, auto = false) {
    if (mq.on) { mqStep(d, auto); return; }
    if (!yt.list.length) return;
    if (auto && yt.repeat === 'track') {  // the same song again: from the start, no reload (a reload paused it)
      if (yt.player && yt.ready) { yt.player.seekTo(0, true); yt.player.playVideo(); ytReport(true); } else ytPlay(yt.list, yt.i);
      return;
    }
    let n = yt.shuffle && yt.list.length > 1 ? Math.floor(Math.random() * yt.list.length) : yt.i + d;
    if (n >= yt.list.length) { if (yt.repeat === 'context') n = 0; else { if (yt.player && yt.ready) yt.player.pauseVideo(); ytReport(true); if (auto) endlessRadio(yt.list[yt.i]); return; } }
    ytPlay(yt.list, Math.max(0, n));
  }
  function ytStop(keepQueue = false) {
    setTimeout(bigVid, 0);
    if (yt.player && yt.ready) yt.player.stopVideo();
    yt.i = -1;
    root.classList.remove('bm-ytmode');
    $('.bm-yt', root).hidden = true;
    ytRep = '';
    mu('ext', { json: JSON.stringify({ on: false }) }).catch(() => {});
    if (!keepQueue) mqOff();
  }
  function ytState() {
    const pl = yt.player, x = yt.list[yt.i] || {}, ok = !!(pl && yt.ready && pl.getPlayerState);
    return { has: true, playing: ok && pl.getPlayerState() === 1, title: x.title, artist: x.artist, url: x.url, art: x.art, live: false,
      pos: ok ? pl.getCurrentTime() || 0 : 0, dur: ok ? pl.getDuration() || x.dur || 0 : x.dur || 0, shuffle: mq.on ? mq.shuffle : yt.shuffle, repeat: mq.on ? mq.repeat : yt.repeat,
      volume: ok ? (pl.isMuted() ? 0 : pl.getVolume() / 100) : (lib.settings.volume ?? 1), rate: ok ? pl.getPlaybackRate() : 1 };
  }
  // the mini player at the button shows YouTube songs too: what plays goes to the app, its buttons come back here
  let ytRep = '', ytRepAt = 0;
  function ytReport(force = false) {
    if (!ytActive()) return;
    const s = ytState(), sig = `${s.url}|${s.playing}|${s.shuffle}|${s.repeat}|${Math.round(s.dur)}`, now = Date.now();
    if (!force && sig === ytRep && now - ytRepAt < 5000) return;
    ytRep = sig;
    ytRepAt = now;
    mu('ext', { json: JSON.stringify({ on: true, title: s.title || '', artist: s.artist || '', art: s.art || '', playing: !!s.playing, pos: s.pos || 0, dur: s.dur || 0, shuffle: !!s.shuffle, repeat: s.repeat || 'off' }) }).catch(() => {});
  }
  function ytCmd(o) {
    const pl = yt.player;
    if (o.action === 'shuffle') { yt.shuffle = !!o.on; ytReport(true); return; }
    if (o.action === 'repeat') { yt.repeat = o.mode; ytReport(true); return; }
    if (!pl || !yt.ready) return;
    const a = o.action;
    if (a === 'toggle') { if (pl.getPlayerState() === 1) pl.pauseVideo(); else pl.playVideo(); }
    else if (a === 'play') pl.playVideo();
    else if (a === 'pause' || a === 'stop') pl.pauseVideo();
    else if (a === 'next') ytNext(1);
    else if (a === 'prev') { if (pl.getCurrentTime() > 3) pl.seekTo(0, true); else ytNext(-1); }
    else if (a === 'seek') pl.seekTo(o.pos / 1000, true);
    else if (a === 'skip') pl.seekTo(Math.max(0, pl.getCurrentTime() + o.s), true);
    else if (a === 'volume') { pl.unMute(); pl.setVolume(Math.round(o.v * 100)); }
    else if (a === 'rate') pl.setPlaybackRate(o.r);
    setTimeout(() => ytReport(true), 150);
  }
  // a list with his own files AND YouTube songs: B Music runs it here, song by song, with the right player
  const mq = { on: false, list: [], order: [], p: -1, shuffle: false, repeat: 'off' };
  const ownItem = ({ url, title, artist, art, live }) => ({ url, title, artist, art: /^https:/.test(art || '') ? art : '', live: !!live });
  function mqOrder(first) {
    const idx = mq.list.map((_, k) => k).filter((k) => k !== first);
    if (mq.shuffle) for (let k = idx.length - 1; k > 0; k--) { const r = Math.floor(Math.random() * (k + 1)); [idx[k], idx[r]] = [idx[r], idx[k]]; }
    else idx.sort((a, b) => a - b);
    mq.order = mq.shuffle ? [first, ...idx] : mq.list.map((_, k) => k);
    mq.p = mq.order.indexOf(first);
  }
  function mqStart(list, i, shuffle) {
    mq.on = true;
    mq.list = list;
    mq.shuffle = !!shuffle;
    mq.repeat = lib.settings.repeat || 'off';
    mqOrder(Math.max(0, i));
    mu('pageq', { on: true }).catch(() => {});
    mqGo();
  }
  function mqGo() {
    const x = mq.list[mq.order[mq.p]];
    if (!x) return;
    lib.recent = [x.url, ...lib.recent.filter((u) => u !== x.url)].slice(0, 80);
    lib.lastPlayed[x.url] = Date.now();
    persist();
    if (isYT(x.url)) { yt.shuffle = mq.shuffle; yt.repeat = mq.repeat; ytPlay([x], 0); return; }
    if (ytActive()) ytStop(true);
    queue = mq.list;
    setLyricLine('');
    mu('play', { list: JSON.stringify([ownItem(x)]), index: 0 }).then(() => { poll(); if (lib.settings.rate !== 1) mu('cmd', { json: JSON.stringify({ action: 'rate', r: lib.settings.rate }) }).catch(() => {}); }).catch((e) => toast(e.message));
  }
  function mqStep(d, auto = false) {
    if (!mq.on) return;
    if (auto && mq.repeat === 'track') { mqGo(); return; }
    let p = mq.p + d;
    if (p >= mq.order.length) {
      if (mq.repeat !== 'context') { if (ytActive() && yt.player && yt.ready) yt.player.pauseVideo(); ytReport(true); if (auto) endlessRadio(mq.list[mq.order[mq.p]]); return; }  // the end of the list: stop (or endless radio)
      p = 0;
    }
    mq.p = Math.max(0, p);
    mqGo();
  }
  function mqSkipYT() { setTimeout(() => mqStep(1, true), 800); }
  function mqOff() { if (mq.on) { mq.on = false; mu('pageq', { on: false }).catch(() => {}); } }
  window.bmImported = (n) => { rescan().then(() => toast(T('{n} Songs importiert', { n }))); };
  window.bmYtCmd = (c) => {  // from the mini player at the button / the end of one of his songs in a mixed list
    if (!c || !c.action) return;
    if (c.action === 'ended') { mqStep(1, true); return; }
    if (c.action === 'listend') { endlessRadio(curSong()); return; }  // his own list ended in the app's player
    if (c.action === 'shuffle' || c.action === 'repeat') { cmd(c); return; }
    if (mq.on && (c.action === 'next' || c.action === 'prev')) { cmd(c); return; }
    if (ytActive()) ytCmd(c); else mu('cmd', { json: JSON.stringify({ ...c, own: true }) }).catch(() => {});
    setTimeout(poll, 200);
  };

  // ---- playing ------------------------------------------------------------------------------------------
  async function playList(list, i, shuffle = false) {
    if (!list.length) return;
    if (shuffle && lib.settings.smartShuffle !== false && list.length >= 6) list = smartMix(list);  // ✦ new songs that fit
    if (shuffle) i = Math.floor(Math.random() * list.length);
    const first = list[i];
    lib.recent = [first.url, ...lib.recent.filter((u) => u !== first.url)].slice(0, 80);
    lib.lastPlayed[first.url] = Date.now();
    persist();
    const anyYT = list.some((x) => isYT(x.url)), anyOwn = list.some((x) => !isYT(x.url));
    if (anyYT && anyOwn) { if (ytActive()) ytStop(true); mqStart(list, i, shuffle); return; }  // his files + YouTube songs
    mqOff();
    if (isYT(first.url)) {  // YouTube songs: YouTube's player (only the sound)
      yt.shuffle = shuffle;
      yt.repeat = lib.settings.repeat || 'off';
      ytPlay(list, i);
      return;
    }
    if (ytActive()) ytStop();
    queue = list;
    const items = list.map(ownItem);
    const idx = Math.max(0, items.findIndex((x) => x.url === first.url));
    setLyricLine('');
    try {
      await mu('play', { list: JSON.stringify(items), index: idx });
      poll();
      if (shuffle) mu('cmd', { json: JSON.stringify({ action: 'shuffle', on: true }) }).catch(() => {});
      if (lib.settings.rate !== 1) mu('cmd', { json: JSON.stringify({ action: 'rate', r: lib.settings.rate }) }).catch(() => {});
    } catch (e) { toast(e.message); }
  }
  function listOf(go, id) {
    if (go === 'likes') return lib.likes.map(byUrl).filter(Boolean);
    if (go === 'playlist') { const p = lib.playlists.find((x) => x.id === id); return p ? plItems(p) : []; }
    if (go === 'mix') { const m = allMixes().find((x) => x.id === id); return m ? m.songs : []; }
    if (go === 'album') return albumCache[id] || [];
    if (go === 'list') return id === 'recent' ? lib.recent.map(byUrl).filter(Boolean) : id === 'new' ? sorted(allSongs(), 'new', 1) : sorted(allSongs().filter((x) => lib.stats.plays[x.url]), 'plays', 1);
    return sorted(libSongs());
  }
  const cmd = (o) => {
    if (mq.on) {  // a mixed list: next / back / shuffle / repeat belong to the list here
      if (o.action === 'next') { mqStep(1); return Promise.resolve(); }
      if (o.action === 'prev' && !(state && state.pos > 3)) { mqStep(-1); return Promise.resolve(); }
      if (o.action === 'repeat') { mq.repeat = o.mode; yt.repeat = o.mode; }
      if (o.action === 'shuffle') { mq.shuffle = !!o.on; yt.shuffle = mq.shuffle; mqOrder(mq.order[mq.p]); }
    }
    return (ytActive() ? Promise.resolve(ytCmd(o)) : mu('cmd', { json: JSON.stringify({ ...o, own: true }) })).then(poll).catch(() => {});  // own: the app never sends it back here
  };

  function buildPlayer() {
    bar.innerHTML = `
      <div class="bm-pnow"><span class="bm-pcover" data-act="big" title="${esc(T('Großer Player'))}"></span><span class="bm-ptx"><b>${esc(T('Nichts läuft'))}</b><small class="bm-partist"></small><span class="bm-plyric" data-act="lyrics" title="${esc(T('Lyrics'))}"></span><em class="bm-pq"></em></span><span class="bm-lk bm-plike" data-act="likenow">${IC.heart}</span></div>
      <div class="bm-pmid">
        <div class="bm-pctl">
          <div class="bm-pside l"><button class="bm-pb" data-act="shuffle" title="${esc(T('Zufall'))}">${IC.shuffle}</button><button class="bm-pb sk" data-act="back" title="${esc(T('Zurückspulen'))}">−${lib.settings.skip}s</button><button class="bm-pb" data-act="prev" title="${esc(T('Zurück'))}">${IC.prev}</button></div>
          <button class="bm-pb main" data-act="toggle" title="${esc(T('Abspielen / Pause'))} (${esc(T('Leertaste'))})">${IC.play}</button>
          <div class="bm-pside r"><button class="bm-pb" data-act="next" title="${esc(T('Weiter'))}">${IC.next}</button><button class="bm-pb sk" data-act="fwd" title="${esc(T('Vorspulen'))}">+${lib.settings.skip}s</button><button class="bm-pb" data-act="repeat" title="${esc(T('Wiederholen'))}">${IC.repeat}</button></div>
        </div>
        <div class="bm-pline"><span class="bm-pt">0:00</span><div class="bm-seek"><div class="bm-seekfill"></div><div class="bm-seekknob"></div></div><span class="bm-pd">0:00</span></div>
      </div>
      <div class="bm-pright">
        <button class="bm-pb bm-lyrbtn" data-act="lyrics" title="${esc(T('Lyrics'))} (L)">${IC.lyrics}</button>
        <button class="bm-pb" data-act="queue" title="${esc(T('Warteschlange'))} (Q)">${IC.queue}</button>
        <button class="bm-pb" data-act="big" title="${esc(T('Großer Player'))}">${IC.big}</button>
        <button class="bm-pb bm-rate" data-act="rate" title="${esc(T('Tempo'))}">1×</button>
        <button class="bm-pb" data-act="mute" title="${esc(T('Stumm'))}">${IC.vol}</button><div class="bm-vol"><div class="bm-volfill"></div><div class="bm-volknob"></div></div>
        <button class="bm-pb" data-act="hide" title="${esc(T('In den Knopf (verschwinden)'))}">${IC.hide}</button>
      </div>`;
    const drag = (elm, fn) => {
      const go = (e) => { const r = elm.getBoundingClientRect(); fn(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), e.type === 'pointerup'); };
      elm.addEventListener('pointerdown', (e) => { elm.setPointerCapture(e.pointerId); elm.classList.add('drag'); go(e); });
      elm.addEventListener('pointermove', (e) => { if (elm.hasPointerCapture(e.pointerId)) go(e); });
      elm.addEventListener('pointerup', (e) => { elm.classList.remove('drag'); go(e); });
    };
    let seekTo = null;
    drag($('.bm-seek', bar), (f, done) => {
      if (!state || state.live || !state.dur) return;
      seekTo = f;
      $('.bm-seekfill', bar).style.transform = `scaleX(${f})`;
      $('.bm-seekknob', bar).style.left = `${f * 100}%`;
      $('.bm-pt', bar).textContent = fmt(f * state.dur);
      if (done) { cmd({ action: 'seek', pos: f * state.dur * 1000 }); setTimeout(() => { seekTo = null; }, 600); }
    });
    bar._seeking = () => seekTo !== null;
    const setVol = (f, done) => { $('.bm-volfill', bar).style.transform = `scaleX(${f})`; $('.bm-volknob', bar).style.left = `${f * 100}%`; lib.settings.volume = f; muted = false; if (ytActive()) ytCmd({ action: 'volume', v: f }); else mu('cmd', { json: JSON.stringify({ action: 'volume', v: f }) }); if (done) persist(); };
    drag($('.bm-vol', bar), setVol);
    $('.bm-vol', bar).addEventListener('wheel', (e) => { e.preventDefault(); setVol(Math.min(1, Math.max(0, (lib.settings.volume ?? 1) - Math.sign(e.deltaY) * 0.05)), true); }, { passive: false });
    lastUrl = '';
    wasPlaying = null;
  }
  let lastUrl = '', muted = false, preMute = 0.9, wasPlaying = null, polling = false, optimisticUntil = 0;
  // which list plays (playlist / mix / likes …): its play buttons show pause and pause it, everywhere
  let playCtx = null;
  const ctxIs = (b) => !!playCtx && b.dataset.go === playCtx.go && (b.dataset.id || '') === playCtx.id;
  function ctxIcons() {
    const on = !!(state && state.has && state.playing);
    $$('[data-act="playview"]', root).forEach((b) => {
      const p = ctxIs(b) && on;
      if (b.dataset.pl === String(p)) return;
      b.dataset.pl = String(p);
      b.innerHTML = p ? IC.pause : IC.play;
      b.classList.toggle('isplaying', p);
      b.title = T(p ? 'Pause' : 'Abspielen');
    });
  }
  function setPlayIcons(on) {
    $$('[data-act="toggle"]', root).forEach((b) => { if (b.dataset.on === String(on)) return; b.dataset.on = String(on); b.innerHTML = on ? IC.pause : IC.play; b.classList.toggle('playing', on); });
    root.classList.toggle('bm-playing', on);
    ctxIcons();
  }
  function togglePlay() {  // the button changes immediately; the player follows a moment later
    const on = !(state && state.has && state.playing);
    setPlayIcons(on);
    wasPlaying = on;
    if (state) state.playing = on;
    optimisticUntil = Date.now() + 1500;
    cmd({ action: 'toggle' });
  }
  async function poll() {
    if (polling) return;
    polling = true;
    let s;
    try {
      if (ytActive()) { s = ytState(); ytReport(); }
      else try { s = await mu('state'); } catch { return; }
    } finally { polling = false; }
    state = s;
    sbTick(s);
    ctxIcons();
    countListening(s);
    evTick(s);
    discordTick(s);
    bar.classList.toggle('idle', !s.has);
    root.classList.toggle('bm-noplay', !s.has && !lib.settings.barAlways);  // nothing plays: the bar slides away
    const settled = Date.now() > optimisticUntil || !!s.playing === wasPlaying;  // no flicker back while the player catches up
    if (settled) { optimisticUntil = 0; root.classList.toggle('bm-playing', !!s.playing); }
    if (settled && (wasPlaying !== !!s.playing || $$('[data-act="toggle"]', root).some((b) => b.dataset.on !== String(!!s.playing)))) { wasPlaying = !!s.playing; setPlayIcons(!!s.playing); }
    if (!s.has) { smtcTick(null); return; }
    const me = byUrl(s.url) || queue.find((x) => x.url === s.url) || {}, title = me.title || s.title, artist = me.artist ?? s.artist ?? '', art = me.art || s.art || '';
    smtcTick(s, title, artist, art);
    if ($('.bm-ptx b', bar).textContent !== title) $('.bm-ptx b', bar).textContent = title;
    const pa = $('.bm-partist', bar);  // only when it changes – a link rebuilt every 0.4 s swallowed clicks
    if (pa.dataset.a !== artist) { pa.dataset.a = artist; pa.innerHTML = artistLink(artist); }
    const fi = /\.(\w+)$/.exec(s.url || '');
    $('.bm-pq', bar).textContent = s.live ? 'LIVE' : isYT(s.url) ? 'YOUTUBE' : fi && isFile(s.url) ? fi[1].toUpperCase() : '';
    $$('[data-act="shuffle"].bm-pb', root).forEach((b) => b.classList.toggle('on', !!s.shuffle));
    $$('[data-act="repeat"].bm-pb', root).forEach((b) => { b.classList.toggle('on', s.repeat !== 'off'); if (b.dataset.r !== s.repeat) { b.dataset.r = s.repeat; b.innerHTML = s.repeat === 'track' ? IC.repeat1 : IC.repeat; } b.title = T(s.repeat === 'track' ? 'Wiederholen: dieses Lied' : s.repeat === 'context' ? 'Wiederholen: alle' : 'Wiederholen: aus'); });
    const rt = `${String(+(+s.rate || 1).toFixed(2)).replace('.', ',')}×`;
    if ($('.bm-rate', bar).textContent !== rt) $('.bm-rate', bar).textContent = rt;
    $$('.bm-plike', root).forEach((h) => h.classList.toggle('on', lib.likes.includes(s.url)));
    if (s.url !== lastUrl) {
      songChanged(s, title, artist, art, lastUrl);
      if (lastUrl && lib.settings.party && party.list.length) setTimeout(partyNext, 300);  // party: the top wish comes next
      lastUrl = s.url;
      lyrIdx = -1;
      const coverHtml = art ? `<img src="${esc(art)}" alt="" onerror="this.remove()">` : IC.note;
      const c = $('.bm-pcover', bar);
      c.style.setProperty('--h', hue(artist || title));
      c.innerHTML = coverHtml;
      bar.classList.remove('swap'); void bar.offsetWidth; bar.classList.add('swap');
      $$('.bm-song.now', root).forEach((x) => x.classList.remove('now'));
      $$(`.bm-song[data-url="${CSS.escape(s.url)}"]`, root).forEach((r) => r.classList.add('now'));
      if (bigOpen) {
        const big = $('.bm-big', root);
        $('.bm-bigcover', big).innerHTML = coverHtml;
        $('.bm-bigbg', big).style.backgroundImage = art ? `url("${art.replace(/"/g, '%22')}")` : '';
        $('.bm-bigtx b', big).textContent = title;
        $('.bm-bigtx small', big).innerHTML = artistLink(artist);
      }
      if (panel === 'queue' || bigOpen) fillQueue();
      setLyricLine('');
      if (lib.settings.autoLyrics && !s.live) showLyrics(byUrl(s.url) || { url: s.url, title, artist, dur: s.dur });
    }
    if (!bar._seeking()) {
      const f = s.live || !s.dur ? 0 : s.pos / s.dur;
      $('.bm-seekfill', bar).style.transform = `scaleX(${f})`;
      $('.bm-seekknob', bar).style.left = `${f * 100}%`;
      $('.bm-pt', bar).textContent = s.live ? '● LIVE' : fmt(s.pos);
      $('.bm-pd', bar).textContent = s.live ? '' : fmt(s.dur);
    }
    bar.classList.toggle('live', !!s.live);
    if (!$('.bm-vol', bar).classList.contains('drag')) { $('.bm-volfill', bar).style.transform = `scaleX(${s.volume ?? 1})`; $('.bm-volknob', bar).style.left = `${(s.volume ?? 1) * 100}%`; }
    const mb = $('[data-act="mute"]', bar), mz = (s.volume ?? 1) < 0.005 ? 'm' : 'v';
    if (mb.dataset.m !== mz) { mb.dataset.m = mz; mb.innerHTML = mz === 'm' ? IC.mute : IC.vol; }
    tickLyrics(s);
  }

  // ---- clicks + keys --------------------------------------------------------------------------------
  function onClick(e) {
    const a = e.target.closest('[data-act]');
    const g = e.target.closest('[data-go]');
    if (lookOpen && !e.target.closest('.bm-look, [data-act="look"], .bm-dialog')) closeLook();
    if (a) {
      e.stopPropagation();
      const act = a.dataset.act, id = a.dataset.id;
      const list = a.closest('.bm-list');
      if (act === 'playat' && list) playList(list._list, +a.dataset.i);
      else if (act === 'like' && list) toggleLike(list._list[+a.dataset.i], a);
      else if (act === 'addlib' && list) { const x = list._list[+a.dataset.i]; change(T('„{n}“ in deiner Bibliothek', { n: x.title }), () => remember(x)); a.remove(); }
      else if (act === 'playview') {
        a.classList.remove('press'); void a.offsetWidth; a.classList.add('press');
        if (ctxIs(a) && state && state.has) togglePlay();
        else { playCtx = { go: a.dataset.go, id: id || '' }; playList(listOf(a.dataset.go, id), 0); }
        setTimeout(ctxIcons, 60);
      }
      else if (act === 'shuffleview') { a.classList.remove('press'); void a.offsetWidth; a.classList.add('press'); playCtx = { go: a.dataset.go, id: id || '' }; playList(listOf(a.dataset.go, id), 0, true); }
      else if (act === 'playartist') {
        const mine = allSongs().filter((x) => (x.artist || '').toLowerCase() === id.toLowerCase());
        if (mine.length) playList(mine, 0);
        else { const pop = $('.bm-list', mainEl); if (pop && pop._list && pop._list.length) playList(pop._list, 0); }
      }
      else if (act === 'follow') { change(lib.follow.includes(id) ? T('Nicht mehr gefolgt') : T('Du folgst {a}', { a: id }), () => { if (lib.follow.includes(id)) lib.follow = lib.follow.filter((x) => x !== id); else lib.follow.push(id); }); a.textContent = lib.follow.includes(id) ? T('Folgst du') : T('Folgen'); }
      else if (act === 'newpl') menu(e, [{ label: T('Neue Playlist'), icon: 'plus', fn: () => newPlaylist() }, { label: T('Automatische Playlist …'), icon: 'spark', fn: () => ruleDialog() }]);
      else if (act === 'import') importLink(id);
      else if (act === 'importfiles') importFiles(id);
      else if (act === 'undo') doUndo();
      else if (act === 'redo') doRedo();
      else if (act === 'addfolder') mu('addFolder').then((r) => { if (r.added) { toast(T('Ordner hinzugefügt – lese ein …')); rescan(); } });
      else if (act === 'rmfolder') mu('removeFolder', { url: a.dataset.f }).then(rescan).then(() => route('settings', null, true));
      else if (act === 'rescan') { toast(T('Lese ein …')); rescan().then(() => toast(T('{n} Songs gefunden', { n: files.length }))); }
      else if (act === 'pickimport') mu('pickFolder').then((r) => { if (r.path) { lib.settings.importDir = r.path; persist(); route('settings', null, true); } });
      else if (act === 'openimport') mu('openFolder', { url: lib.settings.importDir });
      else if (act === 'btnopts') mu('buttonOptions');  // (B Tools only; B Music: Look → Knopf)
      else if (act === 'btnshow') host('spotify', { args: 'button', on: true }).then(() => toast(T('Der Knopf ist da'))).catch(() => {});
      else if (act === 'opentools') mu('openTools');
      else if (act === 'uninstallself') mu('openTools', { tool: 'music' });
      else if (act === 'unhide') change(T('Wieder eingeblendet'), () => { lib.hidden = []; }, { redraw: true });
      else if (act === 'clearDeleted') change(T('Liste geleert'), () => { lib.deleted = []; }, { redraw: true });
      else if (act === 'ytkeyhelp') host('openExternal', { url: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com' }).catch(() => {});
      else if (act === 'ytkeysave') { const inp = $('[data-ytkeyin]', a.closest('.bm-ytcard')); if (inp && inp.value.trim()) { lib.settings.ytKey = inp.value.trim(); persist(); ytApi().catch(() => {}); toast(T('YouTube verbunden')); route(cur.view, cur.arg, true); } }
      else if (act === 'yttest') youtubeList('music', 1).then(() => toast(T('Der Schlüssel funktioniert.'))).catch((err) => toast(err.message === 'nokey' ? T('Noch kein Schlüssel eingetragen.') : err.message));
      else if (act === 'statsreset') { confirmBox(T('Statistik wirklich zurücksetzen?'), T('Zurücksetzen')).then((ok) => { if (ok) change(T('Statistik zurückgesetzt'), () => { lib.stats = JSON.parse(JSON.stringify(DEF.stats)); }, { redraw: true }); }); }
      else if (act === 'statsexport') { const u = URL.createObjectURL(new Blob([JSON.stringify(lib.stats, null, 1)], { type: 'application/json' })); Object.assign(el('a'), { href: u, download: `B Music Statistik ${today()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
      else if (act === 'plmenu') { const p = lib.playlists.find((x) => x.id === id); if (p) plMenu(e, p); }
      else if (act === 'plrules') { const p = lib.playlists.find((x) => x.id === id); if (p) ruleDialog(p); }
      else if (act === 'selplay') playList(selected(), 0);
      else if (act === 'selmenu') menu(e, plSub(selected()));
      else if (act === 'sellike') likeMany(selected());
      else if (act === 'seldel') removeSongs(selected());
      else if (act === 'selclear') clearSel();
      else if (act === 'toggle') togglePlay();
      else if (act === 'next') cmd({ action: 'next' });
      else if (act === 'prev') cmd({ action: 'prev' });
      else if (act === 'back') cmd({ action: 'skip', s: -lib.settings.skip });
      else if (act === 'fwd') cmd({ action: 'skip', s: lib.settings.skip });
      else if (act === 'shuffle') { lib.settings.shuffle = !(state && state.shuffle); persist(); cmd({ action: 'shuffle', on: lib.settings.shuffle }); }
      else if (act === 'repeat') { const r = (state && state.repeat) || 'off'; lib.settings.repeat = r === 'off' ? 'context' : r === 'context' ? 'track' : 'off'; persist(); cmd({ action: 'repeat', mode: lib.settings.repeat }); toast(T(lib.settings.repeat === 'track' ? 'Wiederholen: dieses Lied' : lib.settings.repeat === 'context' ? 'Wiederholen: alle' : 'Wiederholen: aus')); }
      else if (act === 'likenow' && state && state.has) toggleLike(curSong(), a);
      else if (act === 'lyrics') openPanel('lyrics');
      else if (act === 'queue') openPanel('queue');
      else if (act === 'panelclose') closePanel();
      else if (act === 'qremove') { const u = a.dataset.url; if (mq.on) { const k = +(a.closest('.bm-qrow').dataset.qk || 0); if (k > 0) mq.order.splice(mq.p + k, 1); } else if (ytActive()) { yt.list = yt.list.filter((x, k) => !(x.url === u && k > yt.i)); } else mu('cmd', { json: JSON.stringify({ action: 'remove', url: u }) }).catch(() => {}); a.closest('.bm-qrow').classList.add('gone'); setTimeout(fillQueue, 300); }
      else if (act === 'big') { if (bigOpen) closeBig(); else openBig(); }
      else if (act === 'small') closeBig();
      else if (act === 'look') { if (lookOpen) closeLook(); else openLook(); }
      else if (act === 'lookreset') { const keep = { importDir: lib.settings.importDir, ytKey: lib.settings.ytKey, userName: lib.settings.userName, volume: lib.settings.volume }; lib.settings = { ...DEF.settings, ...keep }; applySettings(); persist(); openLook(); toast(T('Look zurückgesetzt')); }
      else if (act === 'hide') { closeMenu(); closePop(); mu('hide').catch(() => {}); }
      else if (act === 'closewin') mu('closeWin').catch(() => {});
      else if (act === 'minimize') mu('minimize').catch(() => {});
      else if (act === 'drawer') root.classList.toggle('bm-drawer');
      else if (act === 'pcremote') { root.classList.remove('bm-drawer'); openPcRemote(); }
      else if (act === 'btnoff') host('spotify', { args: 'button', on: false }).then(() => toast(T('Knopf ausgeblendet – unten rechts „In den Knopf“ holt ihn zurück'))).catch(() => {});
      else if (act === 'lookknopf') { openLook(); setTimeout(() => { const k = $('.bm-look [data-sec="knopf"]', root); if (k) k.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 350); }
      else if (act === 'bwalls') openWalls();
      else if (act === 'quitapp') mu('quitApp').catch(() => {});
      else if (act === 'uninstallapp') confirmBox(T('B Music mit deiner Bibliothek und den Einstellungen entfernen? Deine eigenen Musikdateien bleiben.'), T('Deinstallieren')).then((ok) => { if (ok) mu('uninstallApp').catch(() => {}); });
      else if (act === 'ytclose') ytStop();
      else if (act === 'kara') karaToggle('kara');
      else if (act === 'vocal') vocalToggle();
      else if (act === 'recognize') recognize(false);
      else if (act === 'poster') lyricPoster();
      else if (act === 'trans') karaToggle('tr');
      else if (act === 'playwrapped') { const r = a.closest('.bm-row'); if (r && r._list) playList(r._list, 0); }
      else if (act === 'forgettaste') confirmBox(T('Alles löschen, was B Music über deinen Geschmack gelernt hat?'), T('Löschen')).then((ok) => { if (ok) { forgetTaste(); route('settings', null, true); } });
      else if (act === 'retaste') { lib.profile = null; profCache = null; persist(); route('home'); }
      else if (act === 'mute') { const v = state ? state.volume ?? 1 : 1; if (v > 0.005) { preMute = v; muted = true; cmd({ action: 'volume', v: 0 }); } else { muted = false; cmd({ action: 'volume', v: preMute || lib.settings.volume || 0.9 }); } }
      else if (act === 'rate') {
        const rates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], curR = state ? +state.rate || 1 : 1;
        const p = popover(a, `<small>${esc(T('Tempo'))}</small><div class="bm-rates">${rates.map((r) => `<button class="bm-chip2${Math.abs(curR - r) < 0.01 ? ' on' : ''}" data-rate="${r}">${String(r).replace('.', ',')}×</button>`).join('')}</div>`, 'rates');
        p.addEventListener('click', (ev) => { const b = ev.target.closest('[data-rate]'); if (!b) return; ev.stopPropagation(); lib.settings.rate = +b.dataset.rate; persist(); cmd({ action: 'rate', r: lib.settings.rate }); closePop(); });
      }
      return;
    }
    const qk = e.target.closest('.bm-qrow[data-qk]');
    if (qk) {  // a YouTube song / a mixed list: jump to that song
      const k = +qk.dataset.qk;
      if (k > 0) { if (mq.on) { mq.p = Math.min(mq.order.length - 1, mq.p + k); mqGo(); } else if (ytActive()) ytPlay(yt.list, Math.min(yt.list.length - 1, yt.i + k)); setTimeout(fillQueue, 500); }
      return;
    }
    const qr = e.target.closest('.bm-qrow[data-qi]');
    if (qr) { cmd({ action: 'index', i: +qr.dataset.qi }); setTimeout(fillQueue, 300); return; }
    if (e.target.closest('.bm-ll.sync')) { cmd({ action: 'seek', pos: +e.target.closest('.bm-ll').dataset.t * 1000 }); return; }
    if (g) {
      if (g.dataset.nogo) return;  // was just sorted by dragging
      e.preventDefault();
      if (bigOpen && g.dataset.go === 'artist') closeBig();
      root.classList.remove('bm-drawer');
      route(g.dataset.go, g.dataset.id || null);
      return;
    }
    if (!e.target.closest('.bm-list, .bm-selbar, .bm-menu')) clearSel();
  }
  function plMenu(e, p) {
    menu(e, [
      ...(p.rules ? [{ label: T('Regeln ändern …'), icon: 'spark', fn: () => ruleDialog(p) }] : []),
      { label: T('Umbenennen …'), icon: 'edit', fn: () => renamePlaylist(p) },
      { label: T('Beschreibung …'), icon: 'info', fn: async () => { const d = await ask(T('Beschreibung'), p.desc || ''); if (d != null) change(T('Beschreibung geändert'), () => { p.desc = d; }, { redraw: true }); } },
      { label: T('Cover ändern …'), icon: 'disc', fn: () => { const inp = Object.assign(el('input'), { type: 'file', accept: 'image/*' }); inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const img = await createImageBitmap(f); const sd = Math.min(img.width, img.height), c = Object.assign(document.createElement('canvas'), { width: 400, height: 400 }); c.getContext('2d').drawImage(img, (img.width - sd) / 2, (img.height - sd) / 2, sd, sd, 0, 0, 400, 400); const data = c.toDataURL('image/jpeg', 0.88); change(T('Cover geändert'), () => { p.cover = data; }, { redraw: true }); }; inp.click(); } },
      { label: T('Duplizieren'), icon: 'plus', fn: () => change(T('Playlist dupliziert'), () => { lib.playlists.push({ ...JSON.parse(JSON.stringify(p)), id: uid(), name: `${p.name} (2)` }); }) },
      { label: T('Exportieren (M3U)'), icon: 'down', fn: () => { const txt = '#EXTM3U\n' + p.items.map((u) => { const x = byUrl(u); return x ? `#EXTINF:${Math.round(x.dur || -1)},${x.artist ? x.artist + ' - ' : ''}${x.title}\n${u}` : u; }).join('\n'); const url = URL.createObjectURL(new Blob([txt], { type: 'audio/x-mpegurl' })); Object.assign(el('a'), { href: url, download: `${p.name}.m3u` }).click(); setTimeout(() => URL.revokeObjectURL(url), 4000); } },
      '-',
      { label: T('Playlist löschen'), icon: 'trash', danger: true, fn: () => change(T('Playlist gelöscht'), () => { lib.playlists = lib.playlists.filter((x) => x !== p); cur = { view: 'home', arg: null }; }, { redraw: true }) },
    ]);
  }
  function onKey(e) {
    if (e.target.matches('input, textarea, select')) { if (e.key === 'Escape') e.target.blur(); return; }
    const k = e.key.toLowerCase();
    if (e.ctrlKey && k === 'z') { e.preventDefault(); doUndo(); }
    else if (e.ctrlKey && (k === 'y' || (e.shiftKey && k === 'z'))) { e.preventDefault(); doRedo(); }
    else if (e.ctrlKey && k === 'f') { e.preventDefault(); route('search'); }  // the search box at the top is gone (his wish): Ctrl+F opens "Suchen"
    else if (e.ctrlKey && k === 'a') { const box = $('.bm-list', mainEl); if (box) { e.preventDefault(); selList = box; sel = new Set(box._list.map((_, i) => i)); $$('.bm-song', box).forEach((r) => r.classList.add('sel')); selBar(); } }
    else if (k === 'delete' && sel.size) removeSongs(selected());
    else if (k === 'enter' && sel.size) playList(selected(), 0);
    else if (k === ' ') { e.preventDefault(); togglePlay(); }
    else if (k === 'arrowleft') cmd({ action: 'skip', s: -5 });
    else if (k === 'arrowright') cmd({ action: 'skip', s: 5 });
    else if (k === 'l') openPanel('lyrics');
    else if (k === 'q') openPanel('queue');
    else if (k === 'escape') { if (menuEl) closeMenu(); else if (popEl) closePop(); else if (lookOpen) closeLook(); else if (bigOpen) closeBig(); else if (panel) closePanel(); else clearSel(); }
  }
  // _dev: testing the page without the app
  return { start, _dev: { t: { archiveFind: (x) => archiveFind(x), smartMix: (l) => smartMix(l), sbFor: async (v) => { await sbLoad(v); return yt.skips; }, coverColor: (a) => { lastCov = ''; return coverColor(a); }, bgfx: () => bgfx }, setFiles: (f) => { files = f; }, route: (v, a) => route(v, a), lib: () => lib, setLib: (l) => { lib = merge({ ...lib, ...l }); renderSide(); }, openBig, openPanel, openLook } };
})();
window.BertoMusic = BertoMusic;
