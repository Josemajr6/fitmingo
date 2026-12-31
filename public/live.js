/* Trainers that talk: cast.js says how they stand at every moment and this shows it, one layer over another. */
(function () {
  'use strict';
  const quiet = matchMedia('(prefers-reduced-motion:reduce)'), pictures = new Map(), born = new WeakMap(), SIZE = 114, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  /* cast: which trainer. say: the words their mouth follows. loud: shouting. */
  const html = (cast, cls, say, loud) => `<canvas class="bust live ${cls || ''}" width="8" height="8" data-cast="${cast}" data-say="${esc(say || '')}"${loud ? ' data-loud="1"' : ''} aria-hidden="true"></canvas>`;
  function picture(cast, layer, mood, mouth, lid) {
    if (layer < 2 || layer === 4) mood = mouth = lid = 0; else if (layer === 2) lid = 0;
    const id = [cast, layer, mood, mouth, lid].join(); let it = pictures.get(id);
    if (!it) { it = new Image(); it.src = Art.uri(Cast.still(cast, layer, mood, mouth, lid)); pictures.set(id, it); } return it.complete && it.naturalWidth ? it : null;
  }
  function warm(cast, say, loud) { const m = loud ? 2 : 1; let ok = true; const need = (...a) => { if (!picture(cast, ...a)) ok = false; }; for (const l of [0, 1, 4]) need(l, 0, 0, 0); need(2, 0, 0, 0); for (let e = 0; e < 3; e++) need(3, 0, 0, e); if (say) for (let k = 0; k < 5; k++) { need(2, m, k, 0); for (let e = 0; e < 3; e++) need(3, m, k, e); } return ok; }
  function draw(el, now) {
    const { cast, say, loud } = el.dataset, box = Math.round(Math.min(el.clientWidth, el.clientHeight) * Math.min(2, devicePixelRatio || 1)); if (!box) return;
    if (!warm(cast, say, loud)) return; if (!born.has(el)) born.set(el, now); if (el.width !== box) el.width = el.height = box;
    const [r, hair, bob, side, mood, mouth, lid] = quiet.matches ? [0, 0, 0, 0, 0, 0, 0] : Cast.frame(cast, (now - born.get(el)) / 1000 - .3, say, !!loud), g = el.getContext('2d'), u = box / SIZE; g.clearRect(0, 0, box, box);
    [[hair, bob, -.8], [0, 0, 0], [r, bob, 0], [r, bob, 1.7], [r, bob, .7]].forEach(([turn, down, slide], i) => { g.save(); g.translate(59 * u, 96 * u); g.rotate(turn * Math.PI / 180); g.translate((slide * side - 59) * u, (down - 96) * u); g.drawImage(picture(cast, i, mood, mouth, lid), 0, 0, box, box); g.restore(); });
  }
  let last = 0;
  function tick(now) { requestAnimationFrame(tick); if (now - last < 30) return; last = now; for (const el of document.querySelectorAll('canvas.live')) { const b = el.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) draw(el, now); } }
  requestAnimationFrame(tick);
  window.Live = { html };
})();
