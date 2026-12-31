/* The web app's shared state, storage, Hevy calls and small drawing helpers.
   Numbers, wording and rules come from the same scripts the iOS app runs (bridge.js and friends). */
window.App = (function () {
  'use strict';
  const LB = 2.2046226218, J = JSON.stringify, $ = (s, el) => (el || document).querySelector(s), view = $('#view'), over = $('#over');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, J(v)); } catch (e) { /* storage full or blocked: the app still works for this visit */ } };
  /* What belongs to a person is never written while the demo is open. */
  const S = { demo: false, session: null, workouts: [], routines: [], profile: load('sc_profile'), prefs: { coach: true, hungry: true, training: true, missions: true, sounds: true, web: false, ...load('sc_prefs') }, o: null, hours: 0, draft: null, folded: false, editing: null, reel: { kind: 'char' } };
  const keep = (k, v) => { if (!S.demo) store(k, v); };
  const savePrefs = () => store('sc_prefs', S.prefs);

  /* ---------- language: the device's, unless one was picked by hand ---------- */
  const device = () => /^es\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 0 : 1;
  function setLanguage(pick) { if (pick !== undefined) store('sc_lang', pick); const l = load('sc_lang'); Lang.cur = l == null ? device() : l; document.documentElement.lang = Lang.cur ? 'en' : 'es'; }
  setLanguage(); const locale = () => Lang.cur ? 'en' : 'es';

  /* ---------- numbers and dates ---------- */
  const n = v => Math.round(v).toLocaleString(locale()), num = v => (Math.round(v * 10) / 10).toLocaleString(locale(), { maximumFractionDigits: 1 }), unit = () => S.profile && S.profile.unit === 'lb' ? 'lb' : 'kg';
  const parse = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) && v >= 0 ? v : null; };
  const words = (t, o) => new Date(t).toLocaleDateString(locale(), o), hour = t => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), p = x => String(x).padStart(2, '0'); return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`; };
  const midnight = (t, days) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + (days || 0)); return +d; };
  /* For <input type=datetime-local>, which has no time zone. */
  const local = t => { const d = new Date(t), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

  /* ---------- Hevy, through our own server ---------- */
  class ApiError extends Error { constructor(status, body) { super(body && body.error); this.status = status; this.body = body || {}; } }
  let refreshing = null;
  const call = (path, body) => fetch('/api/' + path, body === undefined ? { cache: 'no-store' } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: J(body) });
  /* Hevy refresh tokens work once, so refreshes are queued across every open tab. */
  function refresh(since) {
    const run = async () => { if ((load('sc_refreshed') || 0) > since) return true; const r = await call('refresh', {}); if (r.ok) { store('sc_refreshed', Date.now()); return true; } if (r.status === 401) return false; throw new ApiError(r.status); };
    return refreshing || (refreshing = (navigator.locks ? navigator.locks.request('sc-refresh', run) : run()).finally(() => { refreshing = null; }));
  }
  async function api(path, body) {
    const since = Date.now(); let r = await call(path, body);
    if (r.status === 401) { if (!await refresh(since)) throw new ApiError(401); r = await call(path, body); }
    let data = null; try { data = await r.json(); } catch (e) { /* empty body */ }
    if (!r.ok) throw new ApiError(r.status, data); return data;
  }
  async function pages(name, max, enough) {
    const out = []; for (let p = 1; p <= max; p++) {
      let d; try { d = await api(`${name}?page=${p}`); } catch (e) { if (e.status === 404) break; throw e; }
      const list = d[name] || []; out.push(...list); if (!list.length || p >= (d.page_count || 1) || (enough && enough(list))) break;
    } return out;
  }
  const slim = w => ({ id: w.id, title: w.title, start_time: w.start_time, end_time: w.end_time, exercises: (w.exercises || []).map(e => ({ title: e.title, exercise_template_id: e.exercise_template_id, sets: e.sets || [] })) });
  let index = [], unnamed = 0;
  const saveData = () => keep('sc_data', { at: Date.now(), workouts: S.workouts, routines: S.routines, index, unnamed });
  /* Gives every exercise the title that goes with its id. entitle in bridge.js says why. */
  const tidy = (w, r) => JSON.parse(Bridge.entitle(J(w), J(r), J(index)));
  function restore(kept) { index = kept.index || []; unnamed = kept.unnamed || 0; S.routines = kept.routines; S.workouts = tidy(kept.workouts, kept.routines).workouts; }
  async function sync(force) {
    const cached = load('sc_data'); if (!force && cached && Date.now() - cached.at < 10 * 60000) return restore(cached);
    const cutoff = Date.now() - 175 * Engine.DAY;
    const w = (await pages('workouts', 30, l => l.every(x => new Date(x.start_time) < cutoff))).map(slim), r = await pages('routines', 10); await App.askPlan();
    let got = tidy(w, r);
    if (got.missing > unnamed || !index.length && got.missing) try { index = (await pages('exercise_templates', 20)).map(t => ({ id: t.id, title: t.title })); got = tidy(w, r); unnamed = got.missing; } catch (e) { /* the routines already name most of them */ }
    S.workouts = got.workouts; S.routines = r; saveData();
  }

  /* ---------- drawing ---------- */
  const ICON = { ...Art.ICON,
    quest: 'M4 2h2v20H4zM7 3h4v4H7zM15 3h4v4h-4zM11 7h4v4h-4zM7 11h4v4H7zM15 11h4v4h-4zM19 7h2v4h-2z', food: 'M6 2h1.500v6H9V2h1.500v7.500L8.900 11.500V22H6.600V11.500L5 9.500V2H6zM15.500 2c2.300 1.200 3.500 4 3.500 7.500V14h-2v8h-2.300V2z',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.200a7.800 7.800 0 1 1 0 15.600 7.800 7.800 0 0 1 0-15.600zM11 6.500h2v5l3.500 2-1 1.800-4.500-2.700z', lock: 'M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zm2.200 0h5.600V7a2.800 2.800 0 0 0-5.600 0z',
    gift: 'M3 8h4.300A3 3 0 0 1 12 4.300 3 3 0 0 1 16.700 8H21v4h-8V8h-2v4H3zm1.500 5.500H11V21H4.500zm8.500 0h6.500V21H13z', medal: 'M7 2h4l1.500 5L14 2h4l-3 7.300a6.500 6.500 0 1 1-5 0z', more: 'M4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4z',
    up: 'M4.500 15.500L12 8l7.500 7.500 1.700-1.700L12 4.600 2.800 13.800z', plus: 'M10.700 4h2.600v6.700H20v2.600h-6.700V20h-2.600v-6.700H4v-2.600h6.700z', close: 'M5.800 4L12 10.200 18.200 4 20 5.800 13.800 12 20 18.200 18.200 20 12 13.800 5.800 20 4 18.200 10.200 12 4 5.800z', next: 'M8.500 4.500L16 12l-7.500 7.500 1.700 1.700L19.400 12l-9.200-9.200z', left: 'M10 5l1.700 1.700L7.600 11H20v2.300H7.600l4.100 4.200L10 19.200 3 12.100z', down: 'M4.500 8.500L12 16l7.500-7.500 1.700 1.700L12 19.400l-9.200-9.200z',
    pencil: 'M4 16.500L15.500 5l3.500 3.500L7.500 20H4zM16.700 3.800L18.300 2.200 21.800 5.700 20.200 7.300z', send: 'M11 15.500V6.300L8 9.300 6.400 7.700 12 2l5.600 5.700L16 9.300l-3-3v9.200zM4 13h2.300v6.700h11.400V13H20v9H4z', copy: 'M3 3h12v3.500H6.500V15H3zM9 9h12v12H9zm5 2.500V14h-2.500v2H14v2.500h2V16h2.500v-2H16v-2.500z', sync: 'M12 4a8 8 0 0 1 6.900 4H16v2.300h7V3.500h-2.300v2.900A10.300 10.300 0 0 0 1.700 11h2.400A8 8 0 0 1 12 4zM12 20a8 8 0 0 1-6.900-4H8v-2.300H1v6.800h2.300v-2.900A10.300 10.300 0 0 0 22.300 13h-2.400A8 8 0 0 1 12 20z', chat: 'M3 3h18v14H11l-5 5v-5H3zM7 7.500v2h10v-2zM7 11.500v2h7v-2z', trash: 'M9 2h6l1 2h5v2.200H3V4h5zM4.800 8h14.400l-1 14H5.800zM9 10.500v9h1.800v-9zm4.200 0v9H15v-9z', scale: 'M4 3h16a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 20 21H4a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 4 3zm8 2.500a6 6 0 0 0-5.500 3.600l3.600 2.400h.9l1.300-3.600 1 .4-1.200 3.200h1.800l3.600-2.400A6 6 0 0 0 12 5.500z', calendar: 'M7 2h2.200v2h5.600V2H17v2h4v17H3V4h4zM5.200 9.500v9.300h13.600V9.500zM7 11.500h3v3H7zm4.500 0h3v3h-3z', gear: 'M10 2h4l.6 2.800 1.700.7 2.400-1.600 2.800 2.800-1.600 2.400.7 1.700 2.800.6v4l-2.800.6-.7 1.700 1.600 2.400-2.800 2.800-2.400-1.600-1.700.7L14 22h-4l-.6-2.800-1.700-.7-2.400 1.600-2.800-2.800 1.600-2.400-.7-1.700L.6 14v-4l2.800-.6.7-1.700L2.500 5.300l2.800-2.800 2.400 1.600 1.700-.7zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', play: 'M6 3.500L20 12 6 20.500z' };
  const icon = (name, color) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[name]}" fill="${color || 'currentColor'}"/></svg>`;
  const pictures = new Map();
  /* face null draws the coach. bare leaves the background out. */
  function src(face, bare, part) { const k = J(face) + !!bare + (part || ''); let u = pictures.get(k); if (!u) { if (pictures.size > 400) pictures.clear(); u = Art.uri(Bridge.svg(face ? J(face) : null, !!bare, part)); pictures.set(k, u); } return u; }
  const pic = (face, size, part) => `<span class="face" style="--s:${size || 48}px"><img alt="" src="${esc(src(face, false, part))}"></span>`;
  const bust = (face, cls) => `<img class="bust ${cls || ''}" alt="" src="${esc(src(face, true))}">`;
  function ring(value, key, tint) { const L = 2 * Math.PI * 31, c = tint || `var(--${key})`; return `<svg class="ring" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="31" fill="none" stroke="#2b2b2e" stroke-width="7"/><circle class="arc" cx="38" cy="38" r="31" fill="none" stroke="${c}" stroke-width="7" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - value)}" transform="rotate(-90 38 38)"/><rect x="36.500" y="2.500" width="3" height="9" fill="#fff" transform="rotate(${value * 360} 38 38)"/><g transform="translate(24.500 24.500) scale(1.125)"><path fill-rule="evenodd" d="${ICON[key]}" fill="${c}"/></g></svg>`; }
  const meter = (value, color) => `<span class="bar"${color ? ` style="--c:${color}"` : ''}><i style="width:${Math.max(0, Math.min(1, value)) * 100}%"></i></span>`;
  const note = text => text ? `<div class="note" role="alert">${esc(text)}</div>` : '';
  /* An exercise as a still picture; the first frame of its animation. Painted when it scrolls into view. */
  const about = title => JSON.parse(Bridge.about(title)), figure = (title, size) => { const a = about(title).art; return `<canvas class="fig" style="--s:${size}px" width="${size * 2}" height="${size * 2}" ${a ? `data-art="${a}"` : ''} aria-hidden="true"></canvas>`; };
  const seen = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { seen.unobserve(e.target); const c = e.target, i = new Image(); i.onload = () => { const g = c.getContext('2d'), k = Math.min(c.width / i.width, c.height / i.height); g.drawImage(i, (c.width - i.width * k) / 2, (c.height - i.height * k) / 2, i.width * k, i.height * k); }; i.src = `/moves/${c.dataset.art}.webp`; } }, { rootMargin: '200px' });
  const watch = el => el.querySelectorAll('canvas[data-art]').forEach(c => seen.observe(c));
  let loops = 0;
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function animate(canvas, paint) { const id = ++loops; (function f(ms) { if (id !== loops || !canvas.isConnected) return; paint(ms / 1000); if (!still()) requestAnimationFrame(f); })(performance.now()); }

  /* ---------- sounds ---------- */
  const tapes = {}; function sound(name) { if (!S.prefs.sounds) return; const a = tapes[name] || (tapes[name] = new Audio(`/sounds/${name}.m4a`)); a.currentTime = 0; a.volume = .6; a.play().catch(() => { /* browsers stay silent until the first click */ }); }

  /* Somebody murmurs these words, from tunes.js. Gives the seconds it lasts, or 0 when it stays silent. */
  let mouth = null; function hush() { if (mouth) { const c = mouth; mouth = null; c.close().catch(() => {}); } }
  function speak(who, text, most) {
    hush(); if (!S.prefs.sounds) return 0;
    try { const c = new AudioContext(); if (c.state !== 'running' && !(navigator.userActivation && navigator.userActivation.hasBeenActive)) { c.close(); return 0; }
      const v = Tunes.talk(who, text, most), b = c.createBuffer(1, v.length || 1, Tunes.RATE), n = c.createBufferSource(), g = c.createGain(); mouth = c; g.gain.value = .5; b.copyToChannel(v, 0); n.buffer = b; n.connect(g).connect(c.destination); n.onended = () => { if (mouth === c) hush(); }; c.resume().catch(() => {}); n.start(); return v.length / Tunes.RATE; } catch (e) { return 0; /* no sound here */ }
  }
  /* The words appear while they are said. The rest already takes its place, and screen readers have it all. */
  function type(el, text, secs) {
    if (!el || !secs || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const a = document.createElement('span'), b = document.createElement('span'), t0 = performance.now(); b.style.opacity = 0; el.replaceChildren(a, b);
    (function step() { if (!el.isConnected) return; const n = Math.ceil(text.length * Math.min(1, (performance.now() - t0) / 1000 / secs)); a.textContent = text.slice(0, n); b.textContent = text.slice(n); if (n < text.length) requestAnimationFrame(step); else el.textContent = text; })();
  }

  /* ---------- screens and dialogs ---------- */
  const acts = {}, routes = {}, TABS = [['fit', 'stats', 'navFit'], ['train', 'train', 'navTrain'], ['quest', 'quest', 'navQuest'], ['food', 'food', 'navFood'], ['reel', 'video', 'navReel']];
  /* Whether they log meals. Off until they turn it on in the settings; whoever came before that keeps them. */
  const eats = () => !S.profile || S.profile.food !== false;
  const path = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent), tab = () => routes[path()[0]] ? path()[0] : 'fit';
  const go = (to, again) => { const h = '#/' + to; if (location.hash === h) { if (again !== false) render(true); } else location.hash = h; };
  function nav() {
    const badge = App.phone ? App.phone.unread() : 0, el = $('#nav'); el.hidden = !S.o;
    if (S.o) el.innerHTML = `<div class="brand">Fitmingo</div>${TABS.filter(x => x[0] !== 'food' || eats()).map(([t, i, l]) => `<a href="#/${t}" ${tab() === t ? 'aria-current="page"' : ''}>${icon(i)}<span>${T(l)}</span>${t === 'quest' && badge ? `<b class="badge" aria-label="${T('inboxNew', { n: badge })}">${badge}</b>` : ''}</a>`).join('')}<button class="me" data-act="go" data-to="me">${pic(S.profile.face, 40)}<span>${esc(S.profile.name)}<small>${T('pf_open')}</small></span></button>`;
  }
  function show(html, cls) { document.body.className = 'app ' + (cls || ''); view.innerHTML = html; watch(view); }
  let last = '';
  /* Same screen again keeps its scroll; another one starts at the top. */
  function render(top) {
    if (!S.o) return; const here = path().join('/'), y = scrollY, same = here === last && !top; last = here; loops++;
    closeAll(); (routes[tab()] || routes.fit)(...path().slice(1)); nav(); if (App.bar) App.bar(); scrollTo(0, same ? y : 0);
    if (!same) { const h = view.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  /* A sheet from the bottom on a phone, a window in the middle on a computer. */
  function sheet(html, cls, onclose) {
    const d = document.createElement('dialog'); d.className = 'sheet ' + (cls || ''); d.innerHTML = `<div class="in-sheet">${html}</div>`; over.append(d); d.showModal(); watch(d);
    d.addEventListener('close', () => { d.remove(); if (onclose) onclose(d.returnValue); }); d.addEventListener('mousedown', e => { if (e.target === d && !d.classList.contains('firm')) d.close(); }); if (cls && /firm/.test(cls)) d.addEventListener('cancel', e => e.preventDefault()); return d;
  }
  const closeAll = () => { for (const d of [...over.querySelectorAll('dialog')].reverse()) d.close(); }, up = el => el.closest('dialog');
  const heading = (title, right) => `<div class="shead"><h2>${esc(title)}</h2>${right || ''}<button class="ib" data-act="close" aria-label="${T('close')}">${icon('close')}</button></div>`;
  /* Resolves to the picked option's index, or null. */
  const choose = (title, options, text) => new Promise(r => { const d = sheet(`${title ? `<h2 class="ask">${esc(title)}</h2>` : ''}${text ? `<p class="dim">${esc(text)}</p>` : ''}<div class="menu">${options.map((o, i) => o ? `<button data-pick="${i}" class="${o.bad ? 'bad' : ''}" ${o.on ? 'aria-current="true"' : ''}>${o.icon ? icon(o.icon) : ''}<span>${esc(o.text)}</span>${o.on ? icon('check') : ''}</button>` : '').join('')}<button data-pick="">${T('cancel')}</button></div>`, 'small', v => r(v ? +v : null)); d.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) d.close(b.dataset.pick); }); });
  acts.close = b => up(b).close(); acts.go = b => go(b.dataset.to);

  /* A notification from the browser itself, with the character's picture. Nothing is drawn inside the page. */
  const portraits = {};
  function portrait(p) { return portraits[p.key] || (portraits[p.key] = new Promise(done => { const i = new Image(), c = document.createElement('canvas'); c.width = c.height = 192; i.onload = () => { c.getContext('2d').drawImage(i, 0, 0, 192, 192); done(c.toDataURL()); }; i.onerror = () => done('/apple-touch-icon.png'); i.src = src(p.face); })); }
  const canPush = () => !!(S.prefs.web && window.Notification && Notification.permission === 'granted');
  async function push(from, title, text, to) {
    if (!canPush()) return false; const p = App.phone && App.phone.person(from), icon = p ? await portrait(p) : '/apple-touch-icon.png';
    try { const x = new Notification(p ? p.name : title, { body: p && title ? `${title}\n${text}` : text, icon, tag: to || title, silent: true }); x.onclick = () => { focus(); if (to) go(to); x.close(); }; } catch (e) { return false; } return true;
  }
  /* Asked once, on a click that makes sense: the first set of a workout. */
  async function askPush() { if (!window.Notification || Notification.permission !== 'default' || load('sc_asked')) return; store('sc_asked', 1); if (await Notification.requestPermission() === 'granted') { S.prefs.web = true; savePrefs(); } }

  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled && acts[b.dataset.act]) acts[b.dataset.act](b, e); });
  addEventListener('hashchange', () => { if (S.o) render(); });

  /* ---------- everything worked out from the log ---------- */
  function compute() {
    if (App.plan) App.plan();
    S.o = JSON.parse(Bridge.load(J(S.workouts), J(S.profile))); S.hours = JSON.parse(Bridge.hours(Date.now())).hours; if (App.phone) App.phone.refresh();
  }
  return { eats, S, LB, J, $, view, over, esc, rich, load, store, keep, savePrefs, setLanguage, locale, n, num, unit, parse, words, hour, clock, midnight, local, api, call, pages, sync, restore, slim, saveData, icon, src, pic, bust, ring, meter, note, about, figure, watch, animate, still, sound, speak, hush, type, acts, routes, path, tab, go, nav, show, render, sheet, closeAll, up, heading, choose, push, askPush, canPush, compute };
})();
