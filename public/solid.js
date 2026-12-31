/* Runs head.js in the browser and hands out pictures of the characters. A picture takes a moment, so its place shows
   the background until it is ready. Browsers without WebGL 2 get the flat drawing. */
(function () {
  'use strict';
  const N = 256, FAR = 1e10, J = JSON.stringify, uri = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  let gl, program, at, stage, flat = false;

  function start() { try { open(); } catch (e) { gl = null; flat = true; throw e; } }
  function open() {
    stage = board(16, 16); gl = stage.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('no WebGL 2');
    const before = `#version 300 es
precision highp float; precision highp int; uniform vec4 U[20]; uniform highp sampler2D art, depth; in vec2 uv; out vec4 color;
#define TEX(t, u) textureLod(t, u, 0.)
#define ATAN(y, x) atan(y, x)
#define sat3(x) clamp(x, vec3(0.), vec3(1.))
`, make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    program = gl.createProgram(); const parts = [make(gl.VERTEX_SHADER, '#version 300 es\nout vec2 uv; void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }'), make(gl.FRAGMENT_SHADER, before + Head.CODE + 'void main() { color = look(uv * 100. - 50.); }')];
    parts.forEach(s => gl.attachShader(program, s)); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(parts[1]) || gl.getProgramInfoLog(program));
    gl.useProgram(program); at = gl.getUniformLocation(program, 'U');
    ['art', 'depth'].forEach((name, i) => { gl.uniform1i(gl.getUniformLocation(program, name), i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); });
    stage.addEventListener('webglcontextlost', () => { gl = null; });
  }

  /* The colours have twice the detail of the outlines. */
  /* How far every point is from the outline of a part, in the drawing's units: above zero inside. */
  const v = new Int32Array(N), z = new Float64Array(N + 1), o = new Float64Array(N);
  function pass(f, from, step) {
    for (let i = 0; i < N; i++) o[i] = f[from + i * step];
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let i = 1; i < N; i++) { let s; do { const r = v[k]; s = (o[i] - o[r] + i * i - r * r) / (i - r) / 2; } while (s <= z[k] && --k > -1); v[++k] = i; z[k] = s; z[k + 1] = 1e20; }
    k = 0; for (let i = 0; i < N; i++) { while (z[k + 1] < i) k++; const r = v[k]; f[from + i * step] = o[r] + (i - r) * (i - r); }
  }
  function distances(px) {
    const out = new Float64Array(N * N), ins = new Float64Array(N * N); let d = new Float32Array(N * N), any = false;
    for (let i = 0; i < N * N; i++) { const a = Math.max(0, Math.min(1, (px[i * 4 + 3] / 255 - .62) / .36)), e = .5 - a; if (a) any = true; out[i] = a >= 1 ? 0 : a <= 0 ? FAR : e > 0 ? e * e : 0; ins[i] = a >= 1 ? FAR : a <= 0 ? 0 : e < 0 ? e * e : 0; }
    if (!any) return d.fill(-40);
    for (const f of [out, ins]) { for (let x = 0; x < N; x++) pass(f, x, N); for (let y = 0; y < N; y++) pass(f, y * N, 1); }
    for (let i = 0; i < N * N; i++) d[i] = (Math.min(Math.sqrt(ins[i]), 200) - Math.min(Math.sqrt(out[i]), 200)) * 112 / N;
    for (let n = 0; n < 2; n++) { const t = d.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; d[i] = t[i] / 4 + (t[i - 1] + t[i + 1] + t[i - N] + t[i + N]) / 8 + (t[i - N - 1] + t[i - N + 1] + t[i + N - 1] + t[i + N + 1]) / 16; } }
    return d;
  }
  const layers = new Map(), none = () => ({ px: new Uint8Array(N * N * 16), d: new Float32Array(N * N).fill(-40) });
  async function layer(svg) {
    let l = layers.get(svg); if (l) return l; if (layers.size > 60) layers.clear();
    if (!svg) l = none(); else { const c = board(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(await load(uri(svg)), 0, 0, N, N); const d = distances(g.getImageData(0, 0, N, N).data); c.width = c.height = N * 2; g.drawImage(await load(uri(svg)), 0, 0, N * 2, N * 2); const px = g.getImageData(0, 0, N * 2, N * 2).data; l = { d, px: new Uint8Array(px.length) }; for (let i = 0; i < px.length; i += 4) { const a = px[i + 3] / 255; l.px[i] = px[i] * a; l.px[i + 1] = px[i + 1] * a; l.px[i + 2] = px[i + 2] * a; l.px[i + 3] = px[i + 3]; } }
    layers.set(svg, l); return l;
  }

  /* One character on a canvas. turn is how far the head looks aside. */
  async function carve(face, bare, part, size, turn) {
    const s = Art.avatar(face, bare, part, true), list = await Promise.all(s.art.map(layer)), back = bare ? null : await load(uri(s.back)); if (!gl) start();
    const big = Math.min(size * 2, 1600); if (stage.width !== big) stage.width = stage.height = big;
    const fill = (unit, inside, format, type, key, N) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, inside, N * 4, N * 3, 0, format, type, null); list.forEach((l, i) => gl.texSubImage2D(gl.TEXTURE_2D, 0, i % 4 * N, (i >> 2) * N, N, N, format, type, l[key])); };
    fill(0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 'px', N * 2); fill(1, gl.R16F, gl.RED, gl.FLOAT, 'd', N);
    gl.viewport(0, 0, big, big); gl.uniform4fv(at, new Float32Array(Head.numbers(s, turn == null ? Head.TURN : turn))); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (gl.isContextLost()) { gl = null; throw new Error('lost'); }
    const c = board(size, size), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; if (back) { g.drawImage(back, 0, 0, size, size); g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, 7); g.clip(); } g.drawImage(stage, 0, 0, size, size); return c;
  }
  /* One after another, since they share the stage: first what is asked for right now, then what is on the screen, then what a scroll would show. What nobody shows any more waits for a quiet moment. */
  const jobs = []; let busy = false;
  const turnFor = (work, wait) => new Promise((ok, no) => { jobs.push({ work, wait: wait || '', ok, no }); if (!busy) { busy = true; setTimeout(next); } });
  async function next() {
    if (!jobs.length) { busy = false; return; }
    const imgs = new Map(); if (jobs.some(j => j.wait)) document.querySelectorAll('img').forEach(i => { const s = i.getAttribute('src'); if (!imgs.has(s)) imgs.set(s, i); });
    const rank = j => { if (!j.wait) return 0; const i = imgs.get(j.wait); if (!i) return 3; const b = i.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight ? 1 : 2; };
    let best = 0, r = 9; jobs.forEach((j, i) => { const q = rank(j); if (q < r) { r = q; best = i; } }); const job = jobs[best];
    if (r === 3 && !job.late) { job.late = true; return setTimeout(next, 150); }
    jobs.splice(best, 1); try { job.ok(await job.work()); } catch (e) { job.no(e); } setTimeout(next);
  }

  const made = new Map(); let count = 0;
  function make(face, bare, part) {
    const key = J([face, !!bare, part || '']); let m = made.get(key); if (m) return m; if (made.size > 400) { made.forEach(x => x.url && x.url.startsWith('blob:') && URL.revokeObjectURL(x.url)); made.clear(); }
    const drawn = () => uri(Art.avatar(face, bare, part)); m = { url: '' };
    m.wait = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">${bare ? '' : `<circle cx="50" cy="50" r="50" fill="${Art.avatar(face, bare, part, true).bg}"/>`}</svg>`) + '#' + ++count;
    m.ready = flat ? Promise.resolve(drawn()) : turnFor(() => carve(face, bare, part, bare ? 1000 : 360), m.wait).then(c => new Promise(r => c.toBlob(b => r(URL.createObjectURL(b))))).catch(e => { console.warn('Flat face:', e.message); return drawn(); });
    m.ready.then(url => { m.url = url; const swap = () => document.querySelectorAll('img').forEach(i => { if (i.getAttribute('src') === m.wait) i.src = url; }); swap(); setTimeout(swap, 400); });
    made.set(key, m); return m;
  }
  const src = (face, bare, part) => { const m = make(face || Face.COACH, bare, part); return m.url || m.wait; };
  window.Solid = { src, ready: (face, bare, part) => make(face || Face.COACH, bare, part).ready, turn: (face, angle) => turnFor(() => carve(face, false, '', 360, angle)) };
})();
