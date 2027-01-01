/* Start, sign-in, demo, leaving, and the alerts shown while the page is open. */
(function () {
  'use strict';
  const { S, $, esc, bust, load, store, keep, acts, show, render, note, call, sync, compute } = App;
  const CAST = ['travis', 'charly', 'goran']; let turn = 0, clock = 0;
  let message = '', screen = null;
  const alone = html => { S.o = null; App.closeAll(); App.nav(); $('#bar').innerHTML = ''; show(html, 'out'); };

  /* The first screen: a trainer talking about somebody's numbers, which is what the app does. A tap brings the next one. */
  const now = () => JSON.parse(Bridge.people()).find(p => p.key === CAST[turn % CAST.length]);
  const speaker = () => { const p = now(); return `<span class="say"><small>${esc(p.name)}. ${T('example')}</small>${T('say_' + p.key)}</span>${bust(p.face, '', { say: T('say_' + p.key) })}`; };
  function next(byHand) {
    const el = $('.stage'); if (byHand) clearInterval(clock); if (!el) return clearInterval(clock); turn++; el.style.setProperty('--c', now().color); el.innerHTML = speaker();
  }
  function landing(text) {
    screen = landing; message = text == null ? message : text; const can = S.session && S.session.configured;
    alone(`<div class="land"><button class="stage" data-act="nextline" style="--c:${now().color}">${speaker()}</button><div class="pitch"><p class="brandline">Fitmingo</p><h1 class="loud">${T('pitch')}</h1><p class="lead">${T('tagline')}</p>${note(message)}${can ? `<a class="btn" href="/api/login">${T('connect')}</a><button class="btn alt" data-act="demo">${T('tryDemo')}</button>` : `<button class="btn" data-act="demo">${T('tryDemo')}</button><p class="dim">${T('notConfigured')}</p>`}<p class="dim">${T('perms')} ${T('indie')}</p><div class="links"><button data-act="lang" lang="${Lang.cur ? 'es' : 'en'}">${Lang.cur ? 'Español' : 'English'}</button><button data-act="credits">${T('credits')}</button><a href="/privacy.html">${T('privacy')}</a></div></div></div>`);
    clearInterval(clock); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) clock = setInterval(next, 5500);
  }
  function waiting() { screen = waiting; const tips = T('tips').split('|'); alone(`<div class="wait"><div>${bust(Face.COACH)}</div><p class="loud" role="status">${T('loading')}</p><p>${esc(tips[Math.floor(Math.random() * tips.length)])}</p></div>`); }
  function failed(e) { screen = () => failed(e); alone(`<div class="wait"><div>${bust(Face.COACH)}</div><p role="alert">${T(e.status === 429 ? 'rate' : 'loadFail')}</p><button class="btn" data-act="reload">${T('retry')}</button><button class="btn ghost" data-act="logout">${T('logout')}</button></div>`); }

  /* What a trainer says about each exercise is a big file, so only those who have written to you are fetched. Without it they use their general phrases. */
  const asked = {}; App.voices = keys => Promise.all(keys.map(k => asked[k] = asked[k] || new Promise(done => { const s = document.createElement('script'); s.src = `/say-${k}.js`; s.onload = s.onerror = done; document.head.append(s); })));
  App.arrive = async () => {
    screen = null; App.closeAll(); App.diary.open(); App.phone.open(); App.quests.open(); const at = S.profile; await App.voices(Object.keys(VOICES).filter(k => k === 'tito' || App.quests.knows(k) || App.phone.said().includes(`"${k}"`))); if (S.profile !== at) return;
    compute(); render(true); if (!load('sc_tour')) tour(); moment();
  };

  /* The tour: one screen per section, the first time. Settings opens it again. */
  const TOUR = [[1, '', 'stats', 'navFit'], [2, 'charly', 'train', 'navTrain'], [3, 'travis', 'quest', 'navQuest'], [4, 'gran', 'food', 'navFood'], [5, 'goran', 'video', 'navReel']], stops = () => TOUR.filter(x => x[0] !== 4 || App.eats());
  let step = 0;
  function tour() { step = 0; App.sheet(tourPage(), 'full tour', () => store('sc_tour', 1)); }
  const levels = () => `<ul class="lvls">${S.o.stats.map(s => `<li style="--c:var(--${s.key})"><span>${esc(s.name)}</span><span class="five" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= s.level ? 'done' : ''}" style="animation-delay:${i * 90}ms"></i>`).join('')}</span><b>${s.level}/5</b></li>`).join('')}</ul>`;
  function tourPage() {
    const all = stops(), [k, who, ic, tab] = all[step], p = App.phone.person(who), n = step + 1, last = n === all.length;
    return `<div class="wonq" style="--c:${p ? p.color : 'var(--strength)'}"><div class="up"><div class="line"><b class="line start">${App.icon(ic)}${T(tab)}</b>${last ? '' : `<button class="ib wide" data-act="close">${T('ttSkip')}</button>`}</div>${k === 1 && S.o.status === 'new' ? `<p class="say">${esc(S.o.coach)}</p>` : ''}${bust(p ? p.face : S.profile.face, '', { say: T('tt' + k) })}</div><div class="low"><h1 class="loud big tint" tabindex="-1">${T('tt' + k)}</h1>${k === 1 ? levels() : ''}<p class="lead">${T(k === 4 ? 'tt4W' : `tt${k}T`)}</p><span class="pips" role="img" aria-label="${T('ttOf', { n, m: all.length })}">${all.map((_, i) => `<i class="${i < n ? 'done' : ''}"></i>`).join('')}</span><button class="btn" style="background:var(--c)" data-act="${last ? 'close' : 'tournext'}">${T(last ? 'ttGo' : 'ttNext')}</button></div></div>`;
  }
  /* Your trainer on the whole screen: the first time, about what Hevy already says of you, and every Monday, about your week. */
  let talking = null, ready = null;
  function moment() {
    const m = App.phone.moment(); if (!m || talking || over.querySelector('dialog:not(.tour)')) return; talking = m; ready = null; picture(m).then(f => { ready = f; });
    App.sheet(`<div class="wonq" style="--c:${m.color}"><div class="up"><p class="say"><small>${esc(m.name)}</small>${esc(m.text)}</p>${bust(m.face, '', { say: m.text })}</div><div class="low"><div><h1 class="loud big tint">${esc(m.title)}</h1><span class="dim">${esc(m.sub)}</span></div><div class="three">${m.rows.map(r => `<span><b class="loud">${esc(r.value)}</b>${esc(r.name)}${r.diff ? `<small class="dim">${esc(r.diff)}</small>` : ''}</span>`).join('')}</div><button class="btn" style="background:var(--c)" data-act="sharemoment">${T('mo_share')}</button><button class="btn alt" data-act="${m.kind === 'first' ? 'close' : 'momentquest'}">${T(m.kind === 'first' ? 'mo_go' : 'mo_quest')}</button>${m.kind === 'first' ? '' : `<button class="btn ghost" data-act="close">${T('mo_close')}</button>`}</div></div>`, 'full tour', () => { App.phone.dismiss(m); talking = null; if (App.tab() === 'quest') render(); });
  }
  /* One thing somebody said, as a picture for a story. */
  async function picture(m) { const cv = document.createElement('canvas'); cv.width = Reel.W; cv.height = Reel.H; Bridge.card(cv.getContext('2d'), JSON.stringify(m), await Reel.image(App.src(m.face, true)), S.demo); return new Promise(r => cv.toBlob(b => r(new File([b], 'fitmingo.png', { type: 'image/png' })), 'image/png')); }
  async function give(f) {
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function demo() {
    const d = JSON.parse(Bridge.demo()); S.demo = true; S.notice = ''; S.workouts = d.workouts; S.routines = d.routines; S.draft = null; S.told = null; S.reel = { kind: 'char' };
    S.profile = { ...d.profile, sex: 'm', food: false, face: Face.fix({ build: 2, skin: 2, mood: 1, hair: 1, hc: 0, beard: 2, top: 4, tc: 3, bg: 0 }) }; history.replaceState(null, '', '#/fit'); App.arrive();
  }
  /* The session ended. The diary, missions and character stay for the next sign-in. */
  const expired = () => { ['sc_data', 'sc_refreshed'].forEach(k => store(k, null)); S.workouts = []; S.routines = []; S.session.connected = false; landing(T('signedOut')); };
  async function boot(force) {
    const kept = load('sc_data'); S.demo = false; S.notice = ''; const slow = setTimeout(waiting, kept ? 300 : 0); // never a black screen while Hevy answers
    try { await sync(force); } catch (e) { if (e.status === 401) return expired(); if (!kept) return failed(e); App.restore(kept); S.notice = T(e.status ? 'stale' : 'offline'); } finally { clearTimeout(slow); }
    const d = load('sc_draft'), p = S.profile; S.draft = d && d.ex && d.ex.every(x => 'only' in x) ? d : null; if (!(p && p.bw && p.sex)) { landing(''); return App.settings(true); } App.arrive();
  }
  /* Everything kept in this browser about the account. Language and alert choices stay. */
  function wipe() { ['sc_data', 'sc_draft', 'sc_refreshed', 'sc_food', 'sc_quests', 'sc_under', 'sc_phone', 'sc_told', 'sc_profile', 'sc_cap', 'sc_paid'].forEach(k => store(k, null)); S.workouts = []; S.routines = []; S.profile = null; }
  async function logout() {
    if (!S.demo) { if (await App.choose(T('logout'), [{ text: T('logout'), bad: true }], T('logoutWhy')) !== 0) return; try { await call('logout', {}); } catch (e) { /* cookies expire on their own */ } wipe(); S.session.connected = S.session.personalKey; }
    App.leaveTraining(); const was = S.demo; S.demo = false; S.profile = load('sc_profile'); S.workouts = []; S.routines = []; S.o = null; history.replaceState(null, '', '/'); if (was && S.session.connected) return boot(); landing('');
  }
  async function refresh(b) { b.classList.add('spin'); try { await sync(true); S.notice = ''; } catch (e) { if (e.status === 401) return expired(); S.notice = T(e.status === 429 ? 'rate' : e.status ? 'stale' : 'offline'); } if (S.o) { compute(); render(); } }
  Object.assign(acts, { sharemoment: async () => give(ready || await picture(talking)), momentquest: b => { App.up(b).close(); App.go('quest'); }, sharesaid: async b => { const m = App.phone.all().find(x => x.id === b.dataset.id); if (m) give(await picture(JSON.parse(Bridge.message(m.from, m.text)))); }, tour: () => { App.closeAll(); tour(); }, tournext: b => { step++; const box = App.up(b).querySelector('.in-sheet'); box.innerHTML = tourPage(); box.querySelector('h1').focus({ preventScroll: true }); }, nextline: () => next(true), demo, logout, refresh, reload: () => boot(true), lang: () => { App.setLanguage(1 - Lang.cur); landing(); }, credits: () => App.sheet(App.heading(T('credits')) + App.credits()) });

  /* The device changed language while the page was open. */
  addEventListener('languagechange', () => { if (load('sc_lang') != null) return; App.setLanguage(); if (S.o) { compute(); render(); } else if (screen) screen(); });

  /* ---------- short alerts, the way a game says them. Each one once. ---------- */
  function alerts() {
    if (!S.o || !App.canPush()) return; const now = Date.now(), told = S.demo ? (S.told = S.told || {}) : load('sc_told') || {}, h = new Date(now).getHours(), meal = App.diary.last(), d = S.draft, card = App.quests.board().card, awake = h >= 9 && h < 22, idle = d ? d.touched || d.start : 0;
    const say = (key, from, title, text, to) => { if (told[key]) return false; told[key] = now; for (const k in told) if (now - told[k] > 30 * 864e5) delete told[k]; keep('sc_told', told); App.sound('message'); App.push(from, title, text, to); return true; };
    if (S.prefs.training && d && now - idle > 36e5 && say('live' + idle, 'desk', d.title, T('p_live', { h: App.hour(d.start) }), 'train')) return;
    if (App.diary.hunger() && now >= Bridge.remindAt(meal) && say('hungry' + meal, 'gran', '', T('p_hungry' + (S.profile.sex === 'f' ? 'f' : '')), 'food')) return;
    if (S.prefs.training) { const w = JSON.parse(Bridge.windowAt('discipline', now)), d8 = new Date(now).toDateString(); if (w.state === 'open' && Bridge.calls(now) && !d && say('open' + d8, 'tito', '', T('w_open'), 'fit')) return; if (!h && !d && Bridge.missed(now) && say('gone' + d8, 'tito', '', T('w_gone'), 'fit')) return; }
    if (S.prefs.missions && awake && card && card.phase === 'on' && card.until - now < 864e5) say('quest' + card.coach + card.title + card.until, card.coach, card.title, card.nudge, 'quest');
  }
  setInterval(alerts, 45000);
  /* A new day, or coming back after a while: levels and messages move on. */
  let day = new Date().toDateString();
  /* After going to Hevy to delete something, or a good while away, what changed there shows here too. */
  async function back() { const c = load('sc_data'); if (S.demo || !S.away && c && Date.now() - c.at < 10 * 60000) return; S.away = false; try { await App.sync(true); compute(); if (!App.over.querySelector('dialog') && !(S.draft && !S.folded) && !S.editing) render(); } catch (e) { /* the last copy stays */ } }
  document.addEventListener('visibilitychange', () => { if (document.hidden || !S.o) return; back(); const t = new Date().toDateString(); if (t !== day) { day = t; compute(); if (!App.over.querySelector('dialog') && !(S.draft && !S.folded) && !S.editing) { render(); moment(); } } alerts(); });

  (async () => {
    const q = new URLSearchParams(location.search), err = q.get('error'); if (location.search) history.replaceState(null, '', '/' + location.hash);
    try { S.session = await (await call('session')).json(); } catch (e) { S.session = { connected: false, configured: false }; }
    if (S.session.connected && !err) boot(q.has('connected')); else landing(err ? T(err === 'denied' ? 'errDenied' : err === 'not_configured' ? 'notConfigured' : 'errToken') : '');
  })();
})();
