/* The character in three dimensions. face.js draws the parts; here they are wrapped around a modelled head and lit.
   One program runs on the web (WebGL) and on the iPhone (Metal): each side only adds a few words in front of it. */
(function () {
  'use strict';
  const CODE = `
float sat(float x) { return clamp(x, 0., 1.); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ell(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, .0001); }
float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, c = b - a; return length(q - c * sat(dot(q, c) / dot(c, c))) - r; }
vec3 line(vec3 c) { return pow(max(c, vec3(0.)), vec3(2.2)); }
vec3 under(vec4 c) { return c.rgb / max(c.a, .001); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }

/* The head has its own space, stretched from the chin. U[16]: width, length, half the gap between the eyes, cheeks. */
vec3 inn(vec3 p) { return vec3(p.x / U[16].x, (p.y - 18.) / U[16].y + 18., p.z); }
float side(float x) { return x < 0. ? -1. : 1.; }
vec3 globe(float x) { return vec3(side(x) * U[16].z, -2., 17.6 - 6. * U[19].z); }
/* Where to look in the drawing once a part has been moved: brows, eye paint, a hat to one side, glasses down the nose. */
vec2 bro(vec2 p) { float a = p.x - clamp(p.x / 4., -1., 1.) * (U[16].z - 9.); return vec2(a, (p.y - U[17].x - U[17].y * (9. - abs(a)) + 9.) / U[17].z - 9.); }
vec2 rouge(vec2 p) { return vec2(p.x - clamp(p.x / 4., -1., 1.) * (U[16].z - 9.) * smoothstep(6., 2., p.y), p.y); }
vec2 lean(vec2 p) { float a = U[18].z; vec2 q = p + vec2(0., 15.); return vec2(cos(a) * q.x + sin(a) * q.y, cos(a) * q.y - sin(a) * q.x - 15.); }
vec2 slip(vec2 p) { return vec2(p.x, p.y - U[18].w); }

/* The drawn parts: eleven squares of one picture. */
vec2 cell(float i, vec2 p) { vec2 q = clamp((p + vec2(56., 58.)) / 112., vec2(.004), vec2(.996)); return (vec2(mod(i, 4.), floor(i / 4.)) + q) / vec2(4., 3.); }
float edge(float i, vec2 p) { return TEX(depth, cell(i, p)).x; }
vec4 paint(float i, vec2 p) { return TEX(art, cell(i, p)); }

/* Its colour. Just outside the outline there is none, so it is taken from a little further in. */
vec4 dye(float i, vec2 p) {
  vec4 best = paint(i, p);
  for (int k = 0; k < 4; k++) { float d = edge(i, p); if (d >= 1. || best.a > .98) break; vec2 g = vec2(edge(i, p + vec2(.6, 0.)) - edge(i, p - vec2(.6, 0.)), edge(i, p + vec2(0., .6)) - edge(i, p - vec2(0., .6))); p += g / max(length(g), .01) * max(.45, -d * .9); vec4 c = paint(i, p); if (c.a > best.a) best = c; }
  return best;
}

/* What is left of a drawn part when it is wrapped around something: d inside its outline, h above the surface. */
float wrap(float d, float h, float r, float t) { vec2 q = vec2(max(r - d, 0.) / r, max(h, 0.) / t); return (length(q) - 1.) * min(r, t) * .8; }
float puff(float d, float z, float r, float t) { vec2 q = vec2(max(r - d, 0.) / r, z / t); float l = length(q); return (l - 1.) * min(r, t) * .7; }

float skull(vec3 p) {
  float x = abs(p.x);
  float d = ell(p - vec3(0., -9., -3.), vec3(20.6 * U[3].x, 21., 22.));
  d = smin(d, ell(p - vec3(0., 4., 1.), vec3(18.6 * U[3].x, 19.5, 18.)), 5.);
  d = smin(d, ell(p - vec3(0., 13., 2.5), vec3(U[3].y, 9.5, 14.)), 6.);
  d = smin(d, length(p - vec3(0., U[3].z, 10.5)) - U[3].w, 7.);
  return smax(d, U[0].w - lean(p.xy).y, 1.); /* the cone is narrower than the head */
}
float bone(vec3 p) {
  float d = skull(p); vec3 q = vec3(abs(p.x), p.y, p.z), g = q - vec3(U[16].z - 9., 0., 0.);
  if (d > 13.) return d;
  d = smin(d, ell(q - vec3(9.5 + U[16].w * .8, 7. - U[16].w * .6, 11.2 + U[16].w * .7), vec3(6.5, 5., 6.) * (1. + U[16].w * .16)), 4.);
  d = smin(d, ell(g - vec3(7.6, -8.4, 13.8), vec3(7.4, 2.6, 3.8)), 5.);
  d = smax(d, -ell(g - vec3(8.6, -2., 21.6), vec3(6.4, 4.6, 3.8)), 5.);
  return d;
}

/* Eyes. Opening of the lids at one point: below zero inside. */
vec2 lids(vec2 p) {
  float s = p.x < 0. ? -1. : 1., u = (p.x * s - U[16].z) / U[4].w, v = 1. - u * u, y = p.y + 2.;
  float shut = s < 0. ? U[6].x : U[6].y, tilt = U[4].z * u;
  float top = tilt + mix(U[4].x * v, -1.7 * v + 1.2, shut), low = tilt + mix(U[4].y * v, -1.7 * v + 1.2, shut);
  return vec2(max(max(top - y, y - low), (abs(u) - 1.) * 4.), y - top);
}
/* Mouth: x is the distance to the opening, y the height from the middle of the lips. */
vec2 mouth(vec2 p) {
  float u = p.x / U[7].x, v = max(1. - u * u, 0.), c = 13. + U[7].y * (u * u - .45) + U[7].w * u;
  float y = p.y - c, top = -U[7].z * .22 * v, low = U[7].z * sqrt(v);
  return vec2(max(max(top - y, y - low), (abs(u) - 1.) * 5.), y);
}

float nose(vec3 p) {
  vec3 q = vec3(abs(p.x), p.y, p.z); float ty = U[5].w, tz = U[5].z;
  float d = rod(p, vec3(0., -5., 16.6), vec3(0., ty - 1.5, tz - 2.6), U[5].x);
  d = smin(d, ell(p - vec3(0., ty, tz - 2.4), vec3(U[5].y, U[5].y * .88, U[5].y)), 2.4);
  d = smin(d, ell(q - vec3(U[5].y * 1.05, ty + .7, tz - 4.6), vec3(1.7, 1.75, 2.6)), 1.6);
  return d;
}

float face(vec3 p) {
  float d = bone(p); if (d > 12.) return d - 3.;
  vec3 q = vec3(abs(p.x), p.y, p.z);
  /* lids */
  float ball = length(p - globe(p.x)), r = 6. * U[19].z, off = abs(q.x - U[16].z);
  d = smin(d, ball - r - .55, 1.4);
  vec2 l = lids(p.xy);
  float shut = p.x < 0. ? U[6].x : U[6].y;
  if (p.z > 8.) d = smax(d, -max(l.x + shut, r - .15 - ball), .35);
  if (p.z > 8. && off < 6.4) { d += .28 * shut * exp(-l.y * l.y * 9.) * smoothstep(1.2, .6, off / U[4].w); d += .3 * (1. - shut) * exp(-pow(l.y + 1.7, 2.) * 6.) * smoothstep(1.1, .5, off / U[4].w); }
  d = smin(d, nose(p), 2.2);
  d = smax(d, -ell(q - vec3(U[5].y * .62, U[5].w + 2.5, U[5].z - 3.2), vec3(1.05, 1.1, 1.5)), .7);
  /* lips, the fold over them and the smile lines */
  vec2 m = mouth(p.xy); float u = sat(1. - pow(abs(p.x) / (U[7].x * 1.06), 2.)), up = m.y + U[7].z * .22 * u, dn = m.y - U[7].z * sqrt(u);
  if (p.z > 6.) {
    d -= U[18].x * u * (.75 * exp(-pow(up + 1.1, 2.) * .9) + 1.05 * exp(-pow(dn - 1.35, 2.) * .55));
    d += .45 * exp(-p.x * p.x * 1.4) * smoothstep(3.6, 1.8, abs(m.y + 3.4));
    if (U[7].z < .1) d += .75 * exp(-m.y * m.y * 7.) * smoothstep(1.12, .85, abs(p.x) / U[7].x);
    else d = smax(d, -max(m.x, 11. - p.z), .5);
    float f = length(vec2(abs(p.x) - U[7].x - 1.6 - .12 * (p.y - 13.), (p.y - 10.) * .22)); d += U[8].w * .55 * exp(-f * f * 1.3);
  }
  return d;
}
float ear(vec3 p) {
  vec3 q = vec3(abs(p.x) - 20.4 * U[3].x, p.y + .5, p.z + 1.5) / U[17].w; q.xz = vec2(q.x * .9 + q.z * .42, q.z * .9 - q.x * .42);
  float d = ell(q, vec3(3.6, 5.2, 2.)); d = smax(d, -ell(q - vec3(.5, -.4, 1.9), vec3(2.1, 3.3, 1.5)), .8);
  return smin(d, length(q - vec3(-1.4, .6, 1.2)) - 1., 1.) * U[17].w;
}

/* A beard leaves the lips free. */
float furry(vec2 p) { vec2 q = (p - vec2(0., 13.2 + U[7].z * .42)) / vec2(U[7].x * .98, 2.5 + U[7].z * .62); return (length(q) - 1.) * 2.4; }
/* More or less hair grows up and to the sides, never over the face. */
float more(vec2 p) { return max(U[19].w, 0.) * max(smoothstep(-10., -20., p.y), smoothstep(17., 22., abs(p.x))); }
/* Chest, shoulders and arms. U[13].w: half the width at the shoulders. */
float torso(vec3 p) {
  float w = U[13].w, tr = (U[8].z - 3.) / .3, a = w * .235 + 1.; vec3 q = vec3(sqrt(p.x * p.x + 6.), p.y, p.z), s = vec3(w - a, 43.5 - tr * .75 + w * .06, -9.);
  float d = ell(p - vec3(0., 66. - tr * .75, -9.), vec3(w * .74, 35., 10.5 + w * .13));
  d = smin(d, rod(q, vec3(0., 30.5 - tr * .9, -10.), s + vec3(-1., -1., 0.), 4.5 + tr * .25), 8.);
  d = smin(d, length(q - s) - a, 7.);
  d = smin(d, ell(q - vec3(w * .3, 54. - tr * .75, -1.5 + w * .06), vec3(w * .33, 11., 7.)), 6.);
  return smin(d, rod(q, s + vec3(.4, 2., .5), vec3(w - a + 2.5, 92., 0.), a * .93), 1.6);
}
float cone(vec3 p) {
  p.y += 16.8; float h = -p.y, l = length(p.xz), tip = smax((l - mix(16.6, 3.1, h / 30.)) * .9, max(h - 30., -h - 1.), 2.2);
  vec2 b = abs(p.xz) - vec2(15.); float brim = max(length(max(b, vec2(0.))) + min(max(b.x, b.y), 0.) - 8.5, abs(p.y - .6 - .006 * l * l) - .5) - .8;
  return smin(tip, brim * .85, 1.6);
}
float strands(vec2 p) {
  if (U[8].x > 1.5) p.x += sin(p.y * .5 + noise(p * .12) * 5.) * 1.7;
  float s = p.x / sqrt(max(.12, 1. - pow((p.y + 7.) / 32., 2.))); if (p.y > 0.) s = mix(s, p.x, sat(p.y / 12.));
  float a = noise(vec2(s * .9 + 40., p.y * .07 + U[9].x)), b = noise(vec2(s * 2.6 + a * 2., p.y * .16));
  return U[8].x > .5 && U[8].x < 1.5 ? noise(p * 1.1) * .7 + noise(p * 2.4) * .4 : a * .6 + b * .5;
}

/* The visor of a cap comes out of the forehead. U[15].w: how far, U[14].w: how curved. */
float visor(vec3 p) {
  vec3 q = vec3(lean(p.xy), p.z - 15.); float h = q.y + 16.5 - U[14].w * 1.5 * q.x * q.x - q.z * .24, a = (length(vec2(q.x / 17., q.z / U[15].w)) - 1.) * min(17., U[15].w);
  return max(smax(abs(h) - .7, a, 1.2), -q.z) * .75;
}

/* Distance to the character and what it is made of. */
vec2 map(vec3 p) {
  float n = rod(p * vec3(1., 1., 1.12), vec3(0., 12., -7.), vec3(0., 44., -9. - U[2].w * .5), U[2].w * .93), b = torso(p), chest = min(b - .4, n), chain = U[10].x > .5 ? wrap(edge(1., p.xy), chest, .9, 1.1) : 99., bag = 99.;
  if (U[12].z > .5) { float e = edge(10., p.xy); bag = min(wrap(e, chest, 1., 1.1), wrap(e - 2., chest, 3.4, 5.2)); }
  if (b < 3.) { vec4 c = paint(0., p.xy); vec3 k = under(c) - U[2].xyz; float f = sat(dot(k, k) * 25.); b -= .3 * f; vec2 g = vec2(abs(p.x) - U[13].w * .56, p.y - 53. + (U[8].z - 3.) * 2.5); b -= f * .42 * sin(g.y * .95 - g.x * .75 + noise(p.xy * .22) * 5.) * exp(-dot(g, g) / 70.); }
  p = inn(p); float tight = min(1., min(U[16].x, U[16].y)); tight *= tight;
  float sk = skull(p); vec2 r = vec2(sk > 14. ? sk - 8. : min(face(p), ear(p)), 0.);
  r.x = smin(r.x, smin(n, b, U[8].z), 1.5); if (b < r.x + .12 || (U[1].w > 1.5 && b < r.x + 1.6 && n > r.x + 1.3)) r.y = 1.; if (U[1].w > 3.5) { float c = (length(vec2(b - 1.2, (n - 3.4) * .75)) - 2.6) * .8; if (c < r.x) r = vec2(c, 1.); } else if (U[1].w > 1.5) { float c = (length(vec2(b - .1, (n - 2.5) * .8)) - .95) * .8; if (c < r.x) r = vec2(c, 1.2); }
  float d, s = 0.;
  if (chain < r.x) r = vec2(chain, 2.);
  if (bag < r.x) r = vec2(bag, 2.3);
  if (U[10].y > .5) { float e = min(edge(2., p.xy), furry(p.xy)), k = smoothstep(13., 17., p.y) * smoothstep(14., 11., abs(p.x)); d = smin(wrap(e, sk, 2.6, 2.3 * U[18].y) + k * max(0., 12. - p.z), puff(e, p.z - 9., 7., 9.) + k * max(0., 7. - p.z) + 5. * smoothstep(13., 17., abs(p.x)), 3.); if (d < r.x + 1.) d += (strands(p.xy) - .5) * .7; if (d < r.x && p.z > -8.) r = vec2(d, 3.); }
  if (U[10].z > .5) { d = puff(edge(3., p.xy) + more(p.xy), p.z + 8., 5., 9.); if (d < r.x + 1.) d += (strands(p.xy) - .5) * .9; if (mod(U[1].w, 2.) > .5) d = smax(d, -14. - lean(p.xy).y, 1.); if (d < r.x) r = vec2(d, 4.); }
  if (U[10].w > .5) { float e = edge(4., p.xy) + more(p.xy); d = wrap(e, sk, 1.5 + 5. * U[0].z, 3.2 * U[0].z); if (U[0].z > .45) d = smin(d, puff(e, p.z + 2., 15., 18.5 + 3.5 * U[0].z), 2.5 + 6. * U[0].z); if (U[11].x > .5) d += 5. * sat(edge(5., lean(p.xy)) / 1.5); if (d < r.x + 1.) d += (strands(p.xy) - .5) * (.25 + .85 * U[0].z); if (mod(U[1].w, 2.) > .5) d = smax(d, -14. - lean(p.xy).y, 1.); if (d < r.x) r = vec2(d, 5.); }
  if (U[11].x > .5) { float e = edge(5., lean(p.xy)); d = mod(U[1].w, 2.) > .5 ? cone(vec3(lean(p.xy), p.z + 2.)) : smin(wrap(e, sk, 3., 4.4), puff(e, p.z + 1., 12., 22.), 2.); if (d < r.x) r = vec2(d, 6.); }
  if (U[15].w > .5) { d = visor(p); if (d < r.x) r = vec2(d, 6.2); }
  if (U[11].y > .5) { d = wrap(edge(6., slip(p.xy)), abs(p.z - (21.4 - .017 * p.x * p.x)), .8, .8); if (U[11].y > 1.5) { float e = 20.2 * U[3].x; d = min(d, rod(vec3(abs(p.x), slip(p.xy).y, p.z), vec3(e - .8, -4., 14.6), vec3(e + .4, -3., -1.), .62)); } if (d < r.x) r = vec2(d, 7.); }
  if (U[11].z > .5) { d = puff(edge(7., p.xy), p.z + 1., 1.1, 1.2); if (d < r.x) r = vec2(d, 8.); }
  if (U[11].w > .5) { d = wrap(edge(8., bro(p.xy)), sk > 9. ? sk : bone(p), 1.2, 1.); if (d < r.x + 1.) d += (noise(vec2(abs(p.x) * .7 + p.y * 3., p.y * 2.)) - .5) * .3; if (d < r.x) r = vec2(d, 9.); }
  d = length(p - globe(p.x)) - 6. * U[19].z; if (d < r.x) r = vec2(d, 10.);
  if (U[7].z > .1 && p.z > 0. && sk < 6.) {
    vec2 m = mouth(p.xy); float z = 17.6 - p.x * p.x * .045;
    float bite = max(abs(p.z - z + 1.6) - .8, max(abs(p.x) - U[7].x * .98, max(-3. - m.y, m.y - mix(U[7].z * (.56 - .012 * p.x * p.x / U[7].x * 4.), U[7].z * 1.1, U[6].z))));
    if (U[6].w > -.5 && bite < r.x) r = vec2(bite, 11.);
    d = ell(p - vec3(0., 13. + U[7].z * .95, 12.6), vec3(U[7].x * .62, 1.9, 4.)); if (d < r.x) r = vec2(d, 12.);
  }
  if (U[8].y > .5) { d = ell(p - vec3(2.3, 17.2, 19.), vec3(2.9, 4.4, 1.3)); if (d < r.x) r = vec2(d, 12.); }
  r.x *= tight; return r;
}

vec3 normal(vec3 p) { vec2 e = vec2(.06, -.06); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
float shadow(vec3 p, vec3 l) {
  float t = .7, k = 1.;
  for (int i = 0; i < 26; i++) { float h = map(p + l * t).x; k = min(k, .5 + .5 * h / (.13 * t)); if (k < 0. || t > 46.) break; t += clamp(h, .5, 4.); }
  k = max(k, 0.); return k * k * (3. - 2. * k);
}
float hollow(vec3 p, vec3 n) { float o = 0., k = 1.; for (int i = 0; i < 5; i++) { float h = .3 + float(i) * 1.5; o += (h - map(p + n * h).x) * k; k *= .72; } return sat(1. - o * .12); }
/* Shaved hair is grain, not a stain. */
float stubble(float i, float a, vec2 p) {
  if (a > .7) return a; float m = 0.; for (int k = 0; k < 8; k++) { float t = float(k) * .7854, r = k % 2 == 0 ? 3.4 : 1.7; m += min(paint(i, p + r * vec2(cos(t), sin(t))).a, .5) / 8.; }
  return m * smoothstep(0., .3, m) * (1. + .55 * (noise(p * vec2(9., 6.)) - .5) + .35 * (noise(p * 3.) - .5));
}

vec4 look(vec2 at) {
  at = at * U[1].z + U[1].xy;
  float cy = cos(U[0].x), sy = sin(U[0].x), cp = cos(U[0].y), sp = sin(U[0].y);
  vec3 o = vec3(at * .92, 150.), v = normalize(vec3(at * 1.08, 0.) - o);
  o = vec3(o.x, cp * o.y - sp * o.z, sp * o.y + cp * o.z); v = vec3(v.x, cp * v.y - sp * v.z, sp * v.y + cp * v.z);
  o = vec3(cy * o.x + sy * o.z, o.y, cy * o.z - sy * o.x); v = vec3(cy * v.x + sy * v.z, v.y, cy * v.z - sy * v.x);
  float t = 108.; vec2 h = vec2(1., 0.); bool hit = false;
  for (int i = 0; i < 110; i++) { h = map(o + v * t); if (h.x < .02) { hit = true; break; } t += h.x * .85; if (t > 190.) break; }
  if (!hit && (t > 190. || h.x > .25)) return vec4(0.);
  vec3 w = o + v * t, n = normal(w), base = line(U[2].xyz); float id = h.y; vec3 p = id > .5 && id < 2.5 ? w : inn(w), q = vec3(abs(p.x), p.y, p.z); float ink = 0., rough = .5, shine = .25, soft = 1., metal = 0., fuzz = 0.;
  if (id < .5) { /* skin, with everything that is painted on it */
    base *= mix(vec3(1.), vec3(.95, .8, .7), smoothstep(.45, .8, base.g));
    float x = abs(p.x); base *= mix(vec3(1.), vec3(1.08, .78, .74), U[19].y * (.62 * exp(-pow(length((q - vec3(10., 6.5, 15.)) / vec3(6., 4.5, 8.)), 2.)) + .5 * exp(-pow(length(p - vec3(0., U[5].w, U[5].z)) / 4.5, 2.)) + (q.x > 19. ? .5 : 0.)));
    base *= .97 + .06 * noise(p.xy * 1.7);
    vec4 c;
    if (p.z > -2.) {
      if (U[10].y > .5) { c = paint(2., p.xy); base = mix(base, line(under(c)), stubble(2., c.a, p.xy) * smoothstep(-.6, .8, furry(p.xy))); }
      if (U[12].x > .5) { c = paint(9., rouge(p.xy)); base = mix(base, line(under(c)), c.a * .9); }
      vec2 l = lids(p.xy), m = mouth(p.xy); float in_ = smoothstep(1.06, .96, abs(q.x - U[16].z) / U[4].w), shut = p.x < 0. ? U[6].x : U[6].y;
      if (p.z > 10.) base = mix(base, vec3(.004, .003, .004), ink = in_ * mix(smoothstep(1., .5, abs(l.y + .35)), smoothstep(1.05, .7, abs(l.y - .1) + .35 * pow(abs(q.x - U[16].z) / U[4].w, 4.)), shut) * .94);
      float u = sat(1. - pow(p.x / (U[7].x * 1.03), 2.)), up = m.y + U[7].z * .22 * u, dn = m.y - U[7].z * sqrt(u);
      float lip = smoothstep(0., .12, u) * smoothstep(2.3, 1.7, -up / max(u, .3) / U[18].x) * smoothstep(3., 2.2, dn / max(u, .3) / U[18].x) * step(6., p.z);
      vec3 tone = U[12].w > .5 ? line(U[13].xyz) : base * vec3(.86, .5, .48); base = mix(base, tone, lip * (U[12].w > .5 ? .92 : .62)); shine += lip * .25;
      if (U[7].z < .1) base *= 1. - .7 * smoothstep(.4, .1, abs(m.y)) * smoothstep(1.08, .9, abs(p.x) / U[7].x) * step(6., p.z);
    }
    if (U[10].w > .5) { c = paint(4., p.xy); if (c.a < .95) base = mix(base, line(under(c)), sat(stubble(4., c.a, p.xy) * 1.5)); }
    rough = .47 - .22 * U[19].x; shine *= .8 + U[19].x * 1.6; soft = 0.;
  } else if (id < 1.5) { vec4 c = dye(0., p.xy); base = line(under(c)); vec3 k = under(c) - U[2].xyz; if (dot(k, k) < .004) { soft = 0.; rough = .42; } else { rough = .8; shine = .1; fuzz = .35; base *= .95 + .07 * noise(p.xy * 6.); if (id > 1.1) base *= .88 + .1 * smoothstep(-.3, .3, sin(ATAN(p.x, p.z + 8.) * 70.)); } }
  else if (id > 2.1 && id < 2.5) { base = line(under(dye(10., p.xy))); metal = U[12].z - 1.; rough = .55 - .3 * metal; shine = .35 + .5 * metal; base *= .96 + .06 * noise(p.xy * 5.); }
  else if (id < 2.5) { base = line(under(dye(1., p.xy))); metal = max(base.r, max(base.g, base.b)) > .3 && base.r > base.b * .7 ? 1. : 0.; rough = .25; shine = .9; }
  else if (id < 5.5) { base = line(under(dye(id < 3.5 ? 2. : id < 4.5 ? 3. : 4., p.xy))); base *= .55 + .75 * strands(p.xy); rough = .4; shine = .5; }
  else if (id < 6.5) { { vec2 g = lean(p.xy); if (id > 6.1) g = vec2(g.x * .85, U[14].w * g.x * g.x - 14.5); base = line(under(dye(5., g))); if (mod(U[1].w, 2.) > .5) { float y = -g.y - 16.8; base = mix(line(vec3(1., .5, .13)), line(vec3(.96, .95, .97)), smoothstep(6.8, 7.1, y) * smoothstep(12.3, 12., y) + smoothstep(16.8, 17.1, y) * smoothstep(22.3, 22., y)); } } rough = .75; shine = .12; fuzz = .3; base *= .95 + .08 * noise(p.xy * 5.); if (U[12].y > .5) { rough = .2; shine = .8; metal = U[12].y - 1.; fuzz = 0.; } }
  else if (id < 7.5) { vec2 g = slip(p.xy); if (p.z < 13.) g = vec2(side(p.x) * 19., -4.); base = line(under(dye(6., g))); rough = .12; shine = 1.; }
  else if (id < 8.5) { base = line(under(dye(7., p.xy))); rough = .2; shine = .9; metal = base.r > base.b * 1.5 ? 1. : 0.; }
  else if (id < 9.5) { base = line(under(dye(8., bro(p.xy)))); base *= .7 + .6 * noise(vec2(abs(p.x) * 1.2 + p.y * 4., p.y)); rough = .6; shine = .15; }
  else if (id < 10.5) { /* eyeball */
    float s = side(p.x); vec2 e = p.xy - vec2(s * U[16].z - U[9].y * .5, -2. + U[9].w); float a = length(e), q_ = U[9].z; n = normalize(p - globe(p.x));
    base = vec3(.93, .92, .91); base = mix(base, vec3(.02), smoothstep(q_ + .12, q_ - .22, a));
    vec3 i = line(U[14].xyz); i *= .65 + .9 * sat((e.y + q_ * .4) / q_) + .35 * noise(vec2(ATAN(e.y, e.x) * 7., a * .6));
    base = mix(base, i, smoothstep(q_ - .2, q_ - .55, a)); base = mix(base, vec3(.006), smoothstep(q_ * .5, q_ * .4, a));
    vec2 l = lids(p.xy); base *= .5 + .5 * smoothstep(0., 1.7, l.y); ink = s < 0. ? U[6].x : U[6].y; rough = .06; shine = 1.;
  } else if (id < 11.5) { base = U[6].w > .5 ? vec3(.9, .55, .1) : vec3(.95, .94, .9); metal = U[6].w > .5 ? 1. : 0.;
    float x = abs(p.x), g = x < 2.5 ? min(x, 2.5 - x) : abs(fract((x - 2.5) / 2.05 + .5) - .5) * 2.05; base *= .84 + .16 * smoothstep(0., .3, g); n = normalize(n + vec3(side(p.x) * (x < 2.5 ? x / 1.25 - 1. : fract((x - 2.5) / 2.05) * 2. - 1.) * .16, 0., 0.));
    if (U[6].z > .5) base *= .7 + .3 * smoothstep(.05, .35, abs(mouth(p.xy).y - U[7].z * .4)); rough = .2; shine = .7; }
  else { base = vec3(.62, .13, .15); rough = .25; shine = .5; }
  if (id < .5 && U[7].z > .1 && mouth(p.xy).x < -.05 && p.z < 16.) base = vec3(.09, .015, .02);

  vec3 l = normalize(vec3(-.5, -.62, .78)), f = normalize(vec3(.8, -.1, .75)), e = -v, half_ = normalize(l + e);
  float sh = shadow(w + n * .15, l); if (id < .5) sh = mix(sh, 1., .85 * exp(-pow(length(p - vec3(0., U[5].w, U[5].z)) / 6., 4.))); /* the brim of a hat leaves no blot on the nose */
  float ao = hollow(w, n), nl = dot(n, l), nv = sat(dot(n, e)); vec3 room = line(U[15].xyz);
  float dif = sat(nl); vec3 lit;
  if (soft < .5) { vec3 w = sat3((vec3(nl) + vec3(.3, .16, .11)) / vec3(1.3, 1.16, 1.11)); lit = w * mix(vec3(sh), vec3(1.), vec3(.07, .02, .0)); } else lit = vec3(dif * sh);
  vec3 c = base * lit * vec3(2.75, 2.58, 2.4);
  vec3 sky = mix(vec3(.66, .56, .54), vec3(.9, .9, .96), .5 - .5 * n.y); sky = mix(sky, room * 1.5, .22);
  c += base * sky * ao * .62;
  c += base * sat(dot(n, f)) * ao * vec3(.34, .36, .42);
  if (soft < .5) c += base * vec3(.2, .07, .04) * (1. - ao) * .2;
  float a2 = max(rough * rough, .01), nh = sat(dot(n, half_)), dd = nh * nh * (a2 * a2 - 1.) + 1., sp_ = a2 * a2 / (3.14 * dd * dd), fr = .04 + .96 * pow(1. - sat(dot(e, half_)), 5.);
  vec3 tint = mix(vec3(1.), base * 1.6, metal);
  if (id > 2.5 && id < 5.5) { /* hair shines across its strands */
    vec3 r = normalize(p - vec3(0., -2., -6.)), m = normalize(mix(n, r, .75)), tg = normalize(vec3(p.x * .02, 1., 0.) - m * dot(m, vec3(p.x * .02, 1., 0.)));
    float th = dot(tg, half_) + (strands(p.xy) - .5) * .16, k = pow(sat(1. - th * th), 60.), k2 = pow(sat(1. - th * th), 9.);
    c += (vec3(.16) + base * 1.4) * k * (.25 + .75 * sh) * ao * .55 + base * k2 * .55 * ao;
  } else c += tint * sp_ * (fr + metal * .8) * shine * 3.2 * sh * dif;
  /* the windows of the room, in whatever shines */
  vec3 rf = reflect(v, n); float win = smoothstep(.55, .75, -rf.y + rf.x * -.35) * .9 + smoothstep(.2, .9, rf.x) * .25 + .12; float fe = .04 + .96 * pow(1. - nv, 5.);
  c += tint * win * (mix(fe, .75, metal)) * shine * (1. - rough) * ao * 1.3;
  if (id > 9.5 && id < 10.5) { vec2 g = p.xy - vec2(side(p.x) * U[16].z - 1.15, -3.1); c += vec3(1.5) * smoothstep(.72, .5, length(g * vec2(1., .85))); }
  float rim = pow(1. - nv, 3.) * sat(.45 - n.z * .3 + abs(n.x) * .6) * ao; c += (base * .8 + .06) * rim * mix(vec3(1.), room * 2., .4) * (soft < .5 ? .75 : .55 + fuzz);
  c *= .6 * (1. - ink * .85); float g = dot(c, vec3(.3, .55, .15)), t2 = g * (1. + g / 5.) / (1. + g); c = mix(c * t2 / max(g, .0001), c / (1. + c) * 1.12, .45) * 1.12; /* film curve */
  return vec4(pow(clamp(c, vec3(0.), vec3(1.)), vec3(1. / 2.2)), 1.);
}
`;
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  /* Every number the program needs, twenty groups of four. */
  function numbers(s, yaw) {
    const f = s.f, m = k => (f[k] - 10) / 10, on = s.art.map(a => a ? 1 : 0);
    const shape = [[1, 14.5, 18.5, 5.5], [1, 16.5, 17.5, 7.5], [1.05, 16.5, 17, 6.5], [1.02, 18.5, 16.5, 9], [.94, 13.5, 20.5, 5.5], [1.07, 13, 18.5, 4.5], [.96, 13.5, 21.5, 5], [1.05, 16.5, 18.5, 7.5], [1.08, 18, 17, 6.5]][f.shape].slice();
    const lid = [[-3.7, 3.4, 0, 5.3], [-3.6, 3.3, 0, 4], [-4.8, 4.6, 0, 5.4], [-3.6, 3.1, -1.1, 5.4], [-1.7, 3.2, 0, 5.3], [-.3, 3.2, 0, 5.3], [-2.1, 2.1, -.3, 5.3], [-3.5, 3.2, 1.1, 5.3]][f.lid].slice();
    lid[2] += m('mtilt') * 2; const size = 1 + (m('meye') > 0 ? .2 : .24) * m('meye'); lid[0] *= size; lid[1] *= size; lid[3] *= size;
    shape[1] += 3 * m('mjaw'); shape[2] += .8 * m('mchin'); shape[3] += 1.8 * m('mchin');
    if (f.mood === 9) { lid[0] = 0; } if (f.mood === 2) lid[0] = Math.max(lid[0], -1.9);
    /* bridge, tip, how far it comes out, height of the tip */
    const nose = [[2, 3.3, 26.4, 5], [1.6, 2.6, 24.6, 5.2], [2.5, 4, 26.2, 5], [2.2, 3.1, 27.8, 6], [2, 2.7, 28, 5], [2.7, 4.2, 26.4, 5.2], [2, 3.3, 26.4, 5], [2.9, 4.4, 27.2, 5.4], [1.7, 3, 25, 4.6], [2, 3.3, 26.4, 5]][f.nose].slice();
    nose[0] *= 1 + .3 * m('mnose'); nose[1] *= 1 + .3 * m('mnose'); nose[2] += .8 * m('mnose') + 2.2 * m('mnout'); nose[3] += 1.7 * m('mnlen');
    /* half width, how much the corners rise, opening, tilt */
    const lips = [[7.2, -2.6, 0, 0], [9, -2.2, 6.2, 0], [6.4, .5, 0, 0], [7, -1.6, 0, -1.3], [5.8, -.4, 6.4, 0], [5.8, 2.4, 0, 0], [8, -3, 0, 0], [9, -2.2, 6.2, 0], [2.9, 0, 3.4, 0], [5.6, 1.2, 0, 0], [9.6, -2, 8.4, 0], [9, -2.2, 6.2, 0], [7.6, -1.4, 0, -2.5], [7.8, .6, 6.6, 0], [4.4, .3, 0, 0], [8.6, .4, 4.4, 0]][f.mood].slice(); lips[0] *= 1 + .22 * m('mmouth');
    const joy = [1, 10, 15].includes(f.mood) ? 1 : 0, wink = [3, 6].includes(f.mood) ? 1 : 0, teeth = f.mood === 15 ? 1 : 0, bite = f.mood === 7 ? 1 : [4, 8].includes(f.mood) ? -1 : 0;
    const curly = f.hz ? [0, 0, 2, 1][f.hz] : [5, 6, 13, 27, 31, 46, 52, 53, 55, 59].includes(f.hair) ? 1 : f.hair === 54 ? 2 : 0, iris = (f.lid === 1 ? 3.1 : f.lid === 2 ? 3.4 : f.lid === 6 ? 2.6 : 3.05) * size;
    const hard = { 6: 0, 9: 2, 16: 1, 20: 1, 22: 2, 24: 2, 25: 1, 29: 2, 32: 1, 46: 2 }[f.hat] || 0;
    return [yaw, .06, ({ 32: .3, 19: .3, 39: .7, 40: .4, 2: .55, 12: .6, 26: .5, 4: .75, 58: .8 }[f.hair] || 1) * (1 + .4 * m('mvol')), f.hat === 16 ? -14 : [30, 31].includes(f.hat) ? -17 : -99, s.see[0] - 50, s.see[1] - 50, s.see[2] / 50, (f.hat === 16 ? 1 : 0) + (f.top === 2 ? 4 : [0, 5, 20, 28, 30, 31].includes(f.top) ? 2 : 0), ...rgb(s.sk), s.nk, ...shape, ...lid, ...nose, joy, joy || wink, teeth, bite, ...lips, curly, f.mood === 6 ? 1 : 0, 3 + s.trap * .3, [1, 7, 10, 11].includes(f.mood) ? 1 : .35,
      f.hair * 3.1, 0, iris, f.mood === 9 ? .6 : f.lid === 5 ? .9 : .1, on[1], on[2], on[3], on[4], on[5], on[6] * (f.glasses && ![11, 20].includes(f.glasses) ? 2 : 1), on[7], on[8], on[9], hard, on[10] * (f.bag === 14 ? 2 : 1), s.lips ? 1 : 0, ...(s.lips ? rgb(s.lips) : [0, 0, 0]), s.wide, ...rgb(s.eye), f.hat === 35 ? .002 : .012, ...rgb(s.bg), VISOR[f.hat] || 0,
      1 + .13 * m('mwide'), 1 + .1 * m('mlong'), 9 + 1.7 * m('mgap'), 1.3 * m('mcheek'), 2.2 * -m('mbrow'), .42 * m('mfrown'), 1 + .4 * m('mthick'), 1 + .6 * m('mears') * (m('mears') > 0 ? 1 : .7),
      1 + .9 * m('mlips'), 1 + .8 * m('mbush'), .3 * m('mlean'), f.glasses ? (m('mslip') > 0 ? -13 : -5) * m('mslip') : 0, Math.max(-.6, m('mshine')), 1 + 2.4 * m('mflush') * (m('mflush') > 0 ? 1 : .6), size, 2.6 * m('mvol')];
  }
  const VISOR = { 2: 20, 11: 21, 12: 21, 34: 21, 35: 24, 36: 21, 37: 14, 38: 13, 39: 18, 40: 21, 41: 21, 42: 21, 43: 20, 44: 21, 45: 21, 46: 21, 47: 21 };
  window.Head = { CODE, numbers, TURN: .2 };
})();
