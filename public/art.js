/* Original artwork, all drawn in code: icons, avatars and the beach. */
(function () {
  'use strict';
  const C = { bg: '#0b0a10', card: '#15131c', ink: '#f6f1f4', dim: '#a49dab', strength: '#ff9dc0', cardio: '#8eeec3', discipline: '#b99cff', sun: '#ffb46b' };
  const ICON = {
    strength: 'M12 20.500C5.500 15.800 3 12.600 3 9a4.700 4.700 0 0 1 9-2.200A4.700 4.700 0 0 1 21 9c0 3.600-2.500 6.800-9 11.500z',
    talk: 'M12 3.500C6.500 3.500 2.500 7 2.500 11.400c0 2.500 1.300 4.700 3.400 6.200-.1 1.300-.7 2.500-1.500 3.400 1.900 0 3.700-.8 5-1.900.8.2 1.700.3 2.600.3 5.500 0 9.500-3.500 9.500-8S17.500 3.500 12 3.500z',
    ask: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm-1.200 13.700h2.300v2.200h-2.300zm2.200-1.600h-2c0-2 .6-2.700 1.500-3.400.7-.5 1.100-.9 1.100-1.600 0-.8-.6-1.300-1.500-1.300s-1.600.5-1.800 1.600l-2.100-.4c.3-2 1.800-3.200 4-3.200 2.300 0 3.800 1.200 3.800 3.100 0 1.300-.6 2.100-1.700 2.900-.8.6-1.300 1-1.300 2.300z',
    train: 'M2.5 9.5h2v5h-2zM5.5 7h3.2v10H5.5zM8.7 11h6.6v2H8.7zM15.3 7h3.2v10h-3.2zM19.5 9.5h2v5h-2z',
    cardio: 'M13.800 2.500L5 13.600h5.600L9.400 21.500 19 9.900h-5.900z',
    discipline: 'M12 5.500c4.800 0 8.300 3.400 9.800 6.500-1.500 3.100-5 6.500-9.800 6.500S3.700 15.100 2.200 12C3.700 8.900 7.200 5.500 12 5.500zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z',
    bed: 'M2 5h2.500v7H10V7.500h8.500A3.500 3.500 0 0 1 22 11v8h-2.500v-3h-15v3H2zM7.200 7.200a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
    glass: 'M6 2.500h12v2.800L13.400 12l4.600 6.700v2.800H6v-2.800L10.600 12 6 5.300z',
    stats: 'M4 13h4v7H4zM10 4h4v16h-4zM16 9h4v11h-4z', video: 'M3 6h12v12H3zM16.500 10.500L21 7.500v9l-4.500-3z',
    back: 'M15.500 4.500L8 12l7.500 7.500-1.700 1.700L4.600 12l9.200-9.200z', check: 'M9.500 18.200L3.300 12l1.900-1.900 4.300 4.300 9.300-9.300L20.700 7z'
  };
  const svg = (name, color) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}" fill="${color || 'currentColor'}"/></svg>`;

  const uri = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);

  function palm(g, x, y, h, lean, color, sway) {
    g.save(); g.fillStyle = color; g.strokeStyle = color; g.lineCap = 'round';
    const tx = x + lean + sway, ty = y - h, w = h * 0.026;
    g.beginPath(); g.moveTo(x - w * 1.300, y); g.quadraticCurveTo(x + lean * .15 - w, y - h * .55, tx - w * .5, ty); g.lineTo(tx + w * .5, ty); g.quadraticCurveTo(x + lean * .15 + w, y - h * .55, x + w * 1.300, y); g.fill();
    for (const [dx, dy] of [[-.42, .1], [-.38, -.08], [-.2, -.2], [.06, -.23], [.27, -.16], [.42, -.02], [.4, .16], [-.3, .24], [.24, .27]]) {
      const ex = tx + dx * h + sway * 2, ey = ty + dy * h, cx = tx + dx * h * .5, cy = ty + dy * h * .5 - h * .13;
      g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy, ex, ey); g.quadraticCurveTo(cx, cy + h * .085, tx, ty + h * .012); g.fill();
    }
    g.beginPath(); g.arc(tx - w, ty + w, w * 1.100, 0, 7); g.arc(tx + w, ty + w * 1.300, w * 1.100, 0, 7); g.fill(); g.restore();
  }
  function flamingo(g, x, y, s, color) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
    g.lineWidth = 3; g.beginPath(); g.moveTo(-2, -42); g.lineTo(-2, 0); g.lineTo(6, 0); g.moveTo(4, -42); g.lineTo(14, -24); g.lineTo(-1, -20); g.stroke();
    g.beginPath(); g.ellipse(-2, -54, 25, 14, -.18, 0, 7); g.fill(); g.beginPath(); g.moveTo(-20, -58); g.lineTo(-38, -46); g.lineTo(-16, -46); g.fill();
    g.lineWidth = 7; g.beginPath(); g.moveTo(17, -58); g.bezierCurveTo(38, -70, 6, -84, 16, -100); g.bezierCurveTo(20, -107, 29, -106, 31, -99); g.stroke();
    g.beginPath(); g.moveTo(33, -103); g.quadraticCurveTo(43, -99, 38, -88); g.quadraticCurveTo(34, -92, 28, -95); g.fill(); g.restore();
  }
  /* The coast at sunset, with an outdoor gym. t is seconds, for the gentle motion. */
  function scene(g, W, H, t) {
    const U = Math.min(W, H * .62), hz = H * .67, sky = g.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#231a4d'); sky.addColorStop(.35, '#6c2f7d'); sky.addColorStop(.65, '#dd4f7f'); sky.addColorStop(.86, '#ff8d62'); sky.addColorStop(1, '#ffd08a');
    g.fillStyle = sky; g.fillRect(0, 0, W, hz + 1);
    const sx = W * .64, sy = hz - U * .1, r = U * .19, glow = g.createRadialGradient(sx, sy, r * .5, sx, sy, r * 3.200);
    glow.addColorStop(0, 'rgba(255,226,160,.75)'); glow.addColorStop(1, 'rgba(255,150,110,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, hz);
    g.fillStyle = '#ffe9b5'; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    g.fillStyle = 'rgba(92,34,98,.38)';
    for (const [cx, cy, w] of [[.18, .3, .34], [.34, .33, .3], [.86, .42, .36], [.1, .52, .3]]) { const px = ((cx + t * .004) % 1.300 - .15) * W; g.beginPath(); g.ellipse(px, cy * hz + H * .06, w * W * .5, H * .007, 0, 0, 7); g.ellipse(px + W * .06, cy * hz + H * .052, w * W * .28, H * .009, 0, 0, 7); g.fill(); }
    g.fillStyle = '#7a3271'; let bx = 0, i = 0; const hs = [.05, .09, .04, .13, .07, .1, .035, .08, .15, .06, .045, .11, .05, .085];
    while (bx < W * .56) { const w = U * (.035 + (i % 3) * .012), bh = hs[i % hs.length] * U * 1.300; g.fillRect(bx, hz - bh, w + 1, bh); if (i % 4 === 3) g.fillRect(bx + w * .4, hz - bh * 1.250, w * .2, bh * .3); bx += w; i++; }
    const sea = g.createLinearGradient(0, hz, 0, H * .84); sea.addColorStop(0, '#f98a72'); sea.addColorStop(.4, '#a13f7d'); sea.addColorStop(1, '#38235f'); g.fillStyle = sea; g.fillRect(0, hz, W, H - hz);
    g.fillStyle = 'rgba(255,233,181,.65)'; for (let k = 0; k < 13; k++) { const y = hz + 4 + k * k * H * .00085, w = r * (1.500 - k * .07) * (.7 + .3 * Math.sin(t * 1.700 + k * 2.100)); g.fillRect(sx - w / 2 + Math.sin(t + k) * W * .008, y, w, 1.500 + k * H * .00025); }
    g.fillStyle = '#1b1230'; g.beginPath(); g.moveTo(0, H * .83); g.quadraticCurveTo(W * .4, H * .795, W, H * .845); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.strokeStyle = '#1b1230'; g.lineWidth = W * .009; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * .09, H * .83); g.lineTo(W * .09, H * .72); g.lineTo(W * .28, H * .72); g.lineTo(W * .28, H * .83); g.stroke();
    flamingo(g, W * .78, H * .842, U * .0016, '#1b1230');
    const sw = Math.sin(t * .8) * W * .006; palm(g, W * .9, H * .86, H * .43, -W * .05, '#1b1230', sw); palm(g, W * .03, H * .86, H * .33, W * .07, '#1b1230', -sw);
  }
  window.Art = { C, ICON, svg, uri, scene, flamingo }; // Art.avatar is added by face.js
})();
