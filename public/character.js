/* The character: name, body, face editor, photo reader, and the app's settings. */
(function () {
  'use strict';
  const { S, LB, $, esc, icon, pic, src, parse, keep, load, savePrefs, sheet, heading: bar, note, acts, render, up } = App;
  let form = null, ed = null, ph = null, queued = false;
  const PV = 600; // photo canvas size, in canvas pixels
  const seg = (f, opts, now) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="seg" data-f="${f}" data-v="${v}" aria-pressed="${String(now) === String(v)}">${l}</button>`).join('')}</div>`;
  const two = v => (Math.round(v * 100) / 100).toLocaleString(App.locale(), { useGrouping: false }), draw = (html, cls) => { const d = document.querySelector('dialog.me'); if (d) { $('.in-sheet', d).innerHTML = html; d.classList.toggle('tall', cls === 'tall'); return d; } return sheet(html, `me ${form.first ? 'firm' : ''} ${cls || ''}`, () => { form = ed = null; if (ph) { URL.revokeObjectURL(ph.u); ph = null; } }); };
  const toggle = (k, t, d) => `<label class="kv"><span>${T(t)}<small>${T(d)}</small></span><input type="checkbox" class="sw" data-pref="${k}" ${S.prefs[k] ? 'checked' : ''}></label>`;

  /* part: the character, or the gear's settings. The first time asks for both at once. */
  App.settings = function (first, part) {
    const p = S.profile || {}, us = /-(US|LR|MM)$/i.test(navigator.language);
    form = { first: !!first, me: !!first || part === 'me', set: !!first || part !== 'me', name: p.name || (S.session && S.session.username) || '', unit: p.unit || (us ? 'lb' : 'kg'), scale: p.scale || 1, sex: p.sex || '', food: first || p.food === false ? 'n' : 'y', rest: (p.rest || []).slice(), hour: p.hour == null ? 540 : p.hour, face: Face.fix(p.face || {}) }; form.w = p.bw ? two(form.unit === 'lb' ? p.bw * LB : p.bw) : ''; settings();
  };
  function settings() {
    const lang = load('sc_lang'), web = window.Notification, link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${T(t)}</a>`;
    draw(`${form.first ? `<h1 class="loud big">${T('hello')}</h1>` : bar(T(form.me ? 'pf_edit' : 'settings'))}${form.me ? `<div class="charrow">${pic(form.face, 128)}<div><button class="btn alt" data-act="editface">${T('editFace')}</button><label class="btn alt">${T('usePhoto')}<input class="hide" type="file" accept="image/*" data-photo></label></div></div><div id="perr"></div>
      <label class="f">${T('name')}<input class="in" id="fn" maxlength="18" value="${esc(form.name)}" autocomplete="off"></label><label class="f">${T('weight')} (${form.unit})<input class="in" id="fw" inputmode="decimal" value="${esc(form.w)}" autocomplete="off"></label><small class="dim">${T('weightWhy')}</small>
      <p class="f">${T('bodyPick')}</p>${seg('sex', [['m', T('bodyM')], ['f', T('bodyF')]], form.sex)}<small class="dim">${T('bodyWhy')}</small>` : ''}${form.set && !form.first ? `<p class="f">${T('mealsSet')}</p>${seg('food', [['y', T('mealsYes')], ['n', T('mealsNo')]], form.food)}<small class="dim">${T('mealsSetT')}</small>` : ''}${form.set ? `<p class="f">${T('units')}</p>${seg('unit', [['kg', 'kg'], ['lb', 'lb']], form.unit)}<p class="f">${T('scale')}</p>${seg('scale', [[1, T('sc1')], [.72, T('sc2')]], form.scale)}<label class="f" for="fhour">${T('trainAt')}</label><input class="in" id="fhour" type="time" value="${clock(form.hour)}"><small class="dim">${T('trainAtT')}</small><p class="f">${T('restDays')}</p><div class="offdays">${[1, 2, 3, 4, 5, 6, 0].map(d => { const w = T('days7').split('|')[d]; return `<button data-act="restday" data-d="${d}" aria-pressed="${form.rest.includes(d)}" aria-label="${w}">${w.slice(0, 2)}</button>`; }).join('')}</div><small class="dim">${esc(Bridge.restNote())}</small>` : ''}<div id="ferr"></div>
      <button class="btn" data-act="saveform">${T('save')}</button>
      ${form.set ? `<p class="f">${T('lang')}</p>${seg('lang', [['', T('langAuto')], [0, 'Español'], [1, 'English']], lang == null ? '' : lang)}` : ''}
      ${form.first || !form.set ? '' : `<div class="card toggles">${form.food === 'y' ? toggle('hungry', 'ntHungry', 'ntHungryT') : ''}${toggle('training', 'ntTrain', 'ntTrainT')}${toggle('coach', 'ntCoach', 'ntCoachT')}${toggle('missions', 'ntMission', 'ntMissionT')}${web ? toggle('web', 'ntWeb', 'ntWebT') : ''}${toggle('sounds', 'sounds', 'soundsW')}<div id="nerr">${web && S.prefs.web && Notification.permission === 'denied' ? note(T('ntWebOff')) : ''}</div></div>
      <button class="btn alt" data-act="tour">${T('ttAgain')}</button><button class="btn alt" data-act="logout">${T(S.demo ? 'exitDemo' : 'logout')}</button>${S.demo ? '' : `<small class="dim">${T('logoutWhy')}</small>`}${App.credits()}`}`);
  }
  App.credits = () => { const a = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${T(t)}</a>`; return `<div class="credits dim"><p>${esc(T('creditT'))} ${a('creditSrc', 'https://github.com/laurentwu/open-exercises-dataset')} ${a('creditLic', 'https://creativecommons.org/licenses/by/4.0/')}</p><p>${esc(T('creditBody'))} ${a('creditBodyLic', '/body-license.txt')}</p><p>${esc(T('creditFood'))}</p><p>${T('indie')} ${a('privacy', '/privacy.html')}</p></div>`; };
  const clock = m => [Math.floor(m / 60), m % 60].map(x => String(x).padStart(2, '0')).join(':');
  const hold = () => { const t = $('#fhour') && /^(\d+):(\d+)/.exec($('#fhour').value); if (t) form.hour = +t[1] * 60 + +t[2]; if ($('#fn')) { form.name = $('#fn').value; form.w = $('#fw').value; } };
  document.addEventListener('change', async e => {
    const t = e.target, k = t.dataset && t.dataset.pref; if (t.matches('[data-photo]') && t.files[0]) return openPhoto(t.files[0]); if (!k) return;
    S.prefs[k] = t.checked; if (k === 'web' && t.checked && Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') { S.prefs.web = false; t.checked = false; $('#nerr').innerHTML = note(T('ntWebOff')); } savePrefs(); if (k === 'sounds') App.sound('message'); if (S.o && ['hungry', 'missions'].includes(k)) { App.compute(); App.nav(); }
  });

  /* ---------- face editor. Rewards still to be won show a padlock. ---------- */
  const swatch = { skin: Face.SKIN, hc: Face.HAIR, hx: ['', ...Face.HAIR], bc: ['', ...Face.HAIR], tc: Face.CLOTH, eyes: Face.EYE };
  function editor() {
    const groups = Face.groups(ed.face), group = groups.find(g => Face.GROUPS[g.key].includes(ed.tab)), seen = group.key === 'hair' ? { ...ed.face, hat: 0 } : ed.face, cols = swatch[ed.tab], free = Face.FREE[ed.tab], x = $('.tabs') ? $('.tabs').scrollLeft : 0, all = Array.from({ length: Face.PARTS[ed.tab] }, (_, i) => ({ i, lock: App.quests.locked(ed.tab, i) })).filter(o => o.i < free || App.quests.board());
    draw(`${ed.ref ? `<p class="dim">${T('fromPhoto')}</p>` : ''}<div class="edhead" id="turn">${pic(seen, 170)}${ed.ref ? `<span class="face ref"><img alt="${T('photoT')}" src="${ed.ref}"></span>` : ''}<button class="btn alt thin" data-act="shuffle">${T('shuffle')}</button></div><div class="groups">${groups.map(g => `<button class="loud" data-act="edtab" data-t="${g.parts[0]}" aria-pressed="${g === group}">${T('fg_' + g.key)}</button>`).join('')}</div><div class="tabs" ${group.parts.length < 2 ? 'hidden' : ''}>${group.parts.map(k => `<button data-act="edtab" data-t="${k}" aria-pressed="${k === ed.tab}">${T('f_' + k)}</button>`).join('')}</div>
      <div class="opts ${cols ? 'cols' : ''}">${all.map(({ i, lock }) => `<button data-act="${lock ? 'prize' : 'edpick'}" ${lock ? `data-id="${lock.id}" class="shut"` : `data-v="${i}"`} aria-pressed="${ed.face[ed.tab] === i}" aria-label="${T('f_' + ed.tab)}, ${lock ? `${esc(lock.name)}, ${T('pz_lock')}` : T('option', { n: i + 1 })}">${cols ? `<i class="${cols[i] ? '' : 'none'}" style="background:${cols[i] || 'transparent'}"></i>` : pic({ ...seen, [ed.tab]: i }, 104, ed.tab)}${lock ? `<u>${icon('lock')}</u>` : ''}</button>`).join('')}</div><div class="foot pair"><button class="btn alt" data-act="edcancel">${T('cancel')}</button><button class="btn" data-act="eddone">${T('done')}</button></div>`, 'tall');
    const t = $('.tabs'), on = $('.tabs [aria-pressed=true]'); t.scrollLeft = x; if (on.offsetLeft < x || on.offsetLeft + on.offsetWidth > x + t.clientWidth) t.scrollLeft = on.offsetLeft - 40;
  }

  /* ---------- photo: two circles on the eyes, a curve on the chin. The photo never leaves the browser. ---------- */
  const toView = p => [(p[0] - ph.c[0]) * ph.s * ph.z + PV / 2, (p[1] - ph.c[1]) * ph.s * ph.z + PV / 2];
  const paint = () => { if (queued) return; queued = true; requestAnimationFrame(() => {
    queued = false; const c = $('#pc'); if (!ph || !c) return; c.width = c.height = PV; const g = c.getContext('2d'), o = toView([0, 0]), k = ph.s * ph.z; g.drawImage(ph.img, o[0], o[1], ph.img.naturalWidth * k, ph.img.naturalHeight * k);
    ph.pts.forEach((p, i) => { const [x, y] = toView(p); for (const [w, col] of [[11, '#0b0a10'], [6, i === 2 ? '#8eeec3' : '#fff']]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); if (i === 2) { g.moveTo(x - 44, y - 13); g.quadraticCurveTo(x, y + 13, x + 44, y - 13); } else g.arc(x, y, 25, 0, 7); g.stroke(); } });
    const t = document.createElement('canvas'); Face.place(t, ph.img, ph.pts); ph.face = Face.fix(Face.read(t)); $('#pv').src = src(ph.face);
  }); };
  function openPhoto(file) {
    hold(); const img = new Image(), u = URL.createObjectURL(file); img.onerror = () => { URL.revokeObjectURL(u); if ($('#perr')) $('#perr').innerHTML = note(T('photoBad')); };
    img.onload = () => { const w = img.naturalWidth, h = img.naturalHeight, q = Math.min(w, h); ph = { img, u, z: 1, s: PV / Math.max(w, h), c: [w / 2, h / 2], pts: [[w / 2 - q * .13, h / 2 - q * .08], [w / 2 + q * .13, h / 2 - q * .08], [w / 2, h / 2 + q * .3]] }; draw(`<h2 class="loud big">${T('photoT')}</h2><p>${T('photoHow')}</p><div class="frame"><canvas id="pc" role="img" aria-label="${T('photoHow')}"></canvas><span class="face pv"><img id="pv" alt="${T('build')}"></span></div><label class="f">${T('zoom')}<input id="pz" type="range" min="1" max="6" step="0.02" value="1"></label><div class="pair"><button class="btn alt" data-act="phcancel">${T('cancel')}</button><button class="btn" data-act="phdone">${T('build')}</button></div>`); paint(); }; img.src = u;
  }
  /* Undistorted square around the face, only to compare on screen. */
  function thumb() { const c = document.createElement('canvas'), [l, r, h] = ph.pts, cx = (l[0] + r[0] + h[0]) / 3, cy = (l[1] + r[1]) / 2, q = Math.max(30, Math.hypot(h[0] - (l[0] + r[0]) / 2, h[1] - cy) * 3); c.width = c.height = 160; c.getContext('2d').drawImage(ph.img, 80 - cx * 160 / q, 80 - cy * 160 / q, ph.img.naturalWidth * 160 / q, ph.img.naturalHeight * 160 / q); return c.toDataURL(); }
  const drop = () => { URL.revokeObjectURL(ph.u); ph = null; };
  document.addEventListener('input', e => { if (e.target.id !== 'pz' || !ph) return; if (ph.z === 1) ph.c = [0, 1].map(i => (ph.pts[0][i] + ph.pts[1][i] + ph.pts[2][i]) / 3); ph.z = +e.target.value; if (ph.z === 1) ph.c = [ph.img.naturalWidth / 2, ph.img.naturalHeight / 2]; paint(); });
  let drag = null;
  /* Drag the nearest mark, or the photo itself when no mark is close. */
  document.addEventListener('pointerdown', e => { if (e.target.id !== 'pc' || !ph) return; const r = e.target.getBoundingClientRect(), k = PV / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, d = ph.pts.map(p => { const v = toView(p); return Math.hypot(v[0] - x, v[1] - y); }), i = d.indexOf(Math.min(...d)); drag = { x: e.clientX, y: e.clientY, i: d[i] < 75 ? i : -1 }; e.target.setPointerCapture(e.pointerId); });
  document.addEventListener('pointermove', e => { if (!drag || !ph) return; const k = PV / $('#pc').getBoundingClientRect().width / (ph.s * ph.z), dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k, lim = (v, m) => Math.max(0, Math.min(m, v)), t = drag.i < 0 ? ph.c : ph.pts[drag.i], q = drag.i < 0 ? -1 : 1; drag.x = e.clientX; drag.y = e.clientY; t[0] = lim(t[0] + dx * q, ph.img.naturalWidth); t[1] = lim(t[1] + dy * q, ph.img.naturalHeight); paint(); });
  for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { drag = null; });

  function save() {
    hold(); const w = parse(form.w), kg = w && (form.unit === 'lb' ? w / LB : w), k = form.unit === 'lb' ? LB : 1, bad = t => { $('#ferr').innerHTML = note(t); $('#ferr').scrollIntoView({ block: 'center' }); };
    if (form.me) { if (!kg || kg < 35 || kg > 250) return bad(T('badWeight', { a: Math.round(35 * k), b: Math.round(250 * k) })); if (!form.sex) return bad(T('bodyNeed')); }
    const first = form.first, was = S.profile || {}, moved = form.me && !(Math.abs(kg - was.bw) < .06 && was.log); S.profile = { ...was, name: form.name.trim() || 'Player 1', bw: moved ? kg : was.bw, unit: form.unit, scale: form.scale, sex: form.sex, face: form.face, rest: form.rest, hour: form.hour, food: form.food === 'y' }; if (!App.eats() && App.path()[0] === 'food') location.hash = '#/fit'; if (moved) App.weigh(kg); else keep('sc_profile', S.profile); if (first) App.arrive(); else { App.compute(); render(); }
  }
  Object.assign(acts, {
    settings: () => App.settings(false), editme: () => App.settings(false, 'me'), restday: b => { const d = +b.dataset.d, on = form.rest.includes(d); form.rest = on ? form.rest.filter(x => x !== d) : [...form.rest, d]; b.setAttribute('aria-pressed', !on); }, saveform: save, editface: () => { hold(); ed = { tab: 'hair', face: Face.fix(form.face) }; editor(); }, shuffle: () => { ed.face = Face.random(); const need = Face.NEEDS[ed.tab]; if (need && !ed.face[need]) ed.tab = need; editor(); }, edtab: b => { ed.tab = b.dataset.t; editor(); }, edpick: b => { ed.face = { ...ed.face, [ed.tab]: +b.dataset.v }; editor(); }, edcancel: () => { ed = null; settings(); }, eddone: () => { form.face = ed.face; ed = null; settings(); },
    phcancel: () => { drop(); settings(); }, phdone: () => { const c = document.createElement('canvas'); Face.place(c, ph.img, ph.pts); ed = { tab: 'hair', face: Face.fix(Face.read(c)), ref: thumb() }; drop(); editor(); },
    seg: b => { hold(); const f = b.dataset.f, v = b.dataset.v; if (f === 'lang') { App.setLanguage(v === '' ? null : +v); const me = { ...form }; if (S.o) { App.compute(); render(); } form = me; return settings(); } if (f === 'unit' && v !== form.unit) { const w = parse(form.w); form.w = w ? two(v === 'lb' ? w * LB : w / LB) : ''; } form[f] = f === 'scale' ? +v : v; settings(); }
  });

  /* In the creator a finger turns the head, and it comes back on its own. */
  let spin = 0;
  document.addEventListener('pointerdown', e => {
    const box = e.target.closest && e.target.closest('#turn .face:not(.ref)'); if (!box || !ed) return; e.preventDefault();
    const id = ++spin, x0 = e.clientX, face = ed.tab && Face.groups(ed.face).find(g => Face.GROUPS[g.key].includes(ed.tab)).key === 'hair' ? { ...ed.face, hat: 0 } : ed.face; let want = Head.TURN, held = true, over = null;
    const move = v => { want = Math.max(-.6, Math.min(.6, Head.TURN + (v.clientX - x0) / 170)); }, up = () => { held = false; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    (async function step() {
      if (!held) want = Head.TURN + (want - Head.TURN) * .8;
      if (id !== spin || !box.isConnected || (!held && Math.abs(want - Head.TURN) < .02)) { if (over) over.remove(); return; }
      try { const c = await Solid.turn(face, want); if (over) over.remove(); over = c; box.append(c); } catch (err) { up(); return; }
      requestAnimationFrame(step);
    })();
  });
})();
