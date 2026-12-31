/* The page for an address that does not exist: a trainer tells you off. A tap brings the next one. */
(function () {
  'use strict';
  let saved = null; try { saved = JSON.parse(localStorage.getItem('sc_lang')); } catch (e) { /* the browser's language */ }
  if (saved != null) Lang.cur = saved;
  const CAST = [
    { name: 'c_travis', color: '#ff8f6b', say: 'lost_travis', face: { cast: 3, skin: 1, hair: 39, hc: 2, beard: 14, mark: 11, top: 0, tc: 1, mood: 2, bg: 1 } },
    { name: 'c_gran', color: '#ff9dc0', say: 'lost_gran', face: { cast: 10, skin: 1, hair: 8, hc: 6, glasses: 2, make: 2, top: 14, tc: 5, neck: 3, ear: 1, mood: 0, brow: 0, shape: 2, bg: 0 } },
    { name: 'c_goran', color: '#8fd8f0', say: 'lost_goran', face: { cast: 4, skin: 0, hair: 28, hc: 1, beard: 13, top: 7, tc: 6, mood: 1, build: 3, bg: 8 } }];
  let turn = Math.floor(Math.random() * CAST.length);
  const speaker = () => { const p = CAST[turn % CAST.length]; return `<span class="say"><small>${T(p.name)}</small>${T(p.say)}</span><img class="bust" alt="" src="${Art.uri(Art.avatar(Face.fix(p.face), true))}">`; };
  document.documentElement.lang = Lang.cur ? 'en' : 'es'; document.title = `${T('lost')} · Fitmingo`;
  document.getElementById('view').innerHTML = `<div class="land"><button class="stage" style="--c:${CAST[turn].color}">${speaker()}</button><div class="pitch"><p class="brandline">Fitmingo</p><h1 class="loud">404</h1><p class="lead">${T('lost')}. ${T('lostT')}</p><a class="btn" href="/">${T('lostGo')}</a></div></div>`;
  const stage = document.querySelector('.stage'); stage.addEventListener('click', () => { turn++; stage.style.setProperty('--c', CAST[turn % CAST.length].color); stage.innerHTML = speaker(); });
})();
