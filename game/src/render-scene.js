// Scene rendering: ONE lamp room in a single frame, code-drawn Canvas 2D.
// Warm lamp light vs blue storm: Fresnel lens with a sweeping beam, rain
// on the arched window, ship + rocks + foam outside, spiral stair, iron
// door with three giant padlocks, chart 7-3-8-1 in plain sight, and
// Tomas the keeper large in a yellow raincoat, animated (crank / pour /
// wave poses, breathing bob, rim light). Lamp brightness comes from the
// oil reserve: as oil drains, glow, beam and warm wash all dim.

import { OIL_PRICES_L } from './room-data.js';
import { formatClock, oilText, lampBrightness, doorLocksOpen } from './game-state.js';

export const W = 1280, H = 800;
export const SCENE_BOTTOM = 612; // price strip 612-696, inventory 696-800

export const INK = '#17222e';
export const CREAM = '#fff3d6';
export const BRASS = '#c9973f';
export const AMBER = '#ffb43a';
export const TEAL_DARK = '#0d2b3a';
// One palette across every shot: warm lamp vs blue storm.
// Accent roles never change: amber = oil/mechanic price, brass = locks,
// red = clue digits + danger clock, cream = text on dark, teal = panels.
export const PALETTE = {
  stormDeep: '#0a1e38', storm: '#173d63', sea: '#14506e',
  lamp: '#ffb43a', lampSoft: '#ffd98a', brass: '#c9973f', brassDark: '#6e4f1e',
  clueRed: '#b3311f', cream: '#fff3d6', paper: '#fdf6de',
  panel: '#0e3a4e', panelDeep: '#082633', ink: '#17222e', paid: '#7fe8c9',
};

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color = CREAM, align = 'left', weight = '800', font = 'Helvetica, Arial, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color = CREAM, weight = '600') {
  ctx.font = `${weight} ${size}px Helvetica, Arial, sans-serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, 'left', weight);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', weight);
  return yy;
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function radial(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function poly(ctx, pts, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
// Deterministic pseudo-random for rain/drops/stars so frames are stable.
function rnd(seed) { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

// --- realism helpers: deterministic texture, bevels, atmosphere ---
// Sparse speckle grain clipped by caller; low alpha so JPEG stays small.
export function grain(ctx, x, y, w, h, n, seed, alpha = 0.08, light = false) {
  for (let i = 0; i < n; i++) {
    const gx = x + rnd(seed + i * 1.37) * w, gy = y + rnd(seed + i * 2.91) * h;
    const r = 0.7 + rnd(seed + i * 4.13) * 1.9;
    ctx.fillStyle = light
      ? `rgba(255,246,220,${alpha * (0.4 + rnd(seed + i) * 0.6)})`
      : `rgba(6,14,24,${alpha * (0.4 + rnd(seed + i) * 0.6)})`;
    ctx.beginPath(); ctx.arc(gx, gy, r, 0, Math.PI * 2); ctx.fill();
  }
}
// Rivet/bolt with top-left highlight and cast shadow: reads as metal.
export function rivet(ctx, x, y, r, base = '#8fa9bd') {
  circle(ctx, x + r * 0.25, y + r * 0.35, r, 'rgba(0,0,0,0.4)');
  circle(ctx, x, y, r, radial(ctx, x - r * 0.4, y - r * 0.4, r * 1.7,
    [[0, '#e8f2fa'], [0.45, base], [1, '#3c4c5c']]));
  circle(ctx, x - r * 0.35, y - r * 0.4, r * 0.28, 'rgba(255,255,255,0.85)');
}
// Soft horizontal fog band.
export function fogBand(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = grad(ctx, x, y, x, y + h, [
    [0, 'rgba(205,228,245,0)'], [0.5, `rgba(205,228,245,${alpha})`], [1, 'rgba(205,228,245,0)']]);
  ctx.fillRect(x, y, w, h);
}
// Vertical damp/rust streaks running down a surface.
export function dampStreaks(ctx, x, y, w, len, n, seed, color = 'rgba(30,44,58,') {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const sx = x + rnd(seed + i * 3.7) * w;
    const sl = len * (0.35 + rnd(seed + i * 5.3) * 0.65);
    ctx.strokeStyle = `${color}${0.1 + rnd(seed + i) * 0.16})`;
    ctx.lineWidth = 2 + rnd(seed + i * 7.1) * 5;
    ctx.beginPath(); ctx.moveTo(sx, y);
    ctx.quadraticCurveTo(sx + (rnd(seed + i * 9) - 0.5) * 7, y + sl * 0.6, sx, y + sl); ctx.stroke();
  }
}

// ---------- sea, ship, rocks (seen through window / in debrief) ----------
export function drawStormSea(ctx, x, y, w, h, phase, opts = {}) {
  const dawn = opts.dawn || 0; // 0 storm night .. 1 dawn calm
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  // Sky gradient
  ctx.fillStyle = grad(ctx, x, y, x, y + h * 0.62, dawn > 0.5
    ? [[0, '#7fb2d9'], [0.55, '#f2c48d'], [1, '#ffd9a0']]
    : [[0, '#0a1e38'], [0.55, '#173d63'], [1, '#2b6a8a']]);
  ctx.fillRect(x, y, w, h * 0.62);
  // Moon / low sun glow
  const mx = x + w * 0.82, my = y + h * 0.16;
  circle(ctx, mx, my, h * 0.16, dawn > 0.5 ? 'rgba(255,214,140,0.35)' : 'rgba(210,230,255,0.18)');
  circle(ctx, mx, my, h * 0.055, dawn > 0.5 ? '#ffe3ae' : '#e8f2ff');
  if (!dawn) { circle(ctx, mx - h * 0.025, my - h * 0.012, h * 0.045, '#122c4e'); } // crescent bite
  // Storm clouds: layered dark ellipses drifting with phase
  for (let i = 0; i < 7; i++) {
    const cx = x + ((rnd(i + 3) * 1.2 + phase * 0.004 * (i % 3 + 1)) % 1.2 - 0.1) * w;
    const cy = y + h * (0.05 + rnd(i + 20) * 0.2);
    ctx.fillStyle = dawn > 0.5 ? 'rgba(255,240,220,0.75)' : `rgba(10,24,46,${0.55 + rnd(i) * 0.3})`;
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(cx + (j - 1.5) * w * 0.07, cy + Math.sin(j * 2 + i) * h * 0.015,
        w * (0.09 - Math.abs(j - 1.5) * 0.018), h * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // cloud volume: lit top edge (moon/dawn side) + heavy dark belly
    ctx.fillStyle = dawn > 0.5 ? 'rgba(255,252,244,0.8)' : 'rgba(150,190,230,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + w * 0.03, cy - h * 0.032, w * 0.1, h * 0.026, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dawn > 0.5 ? 'rgba(214,160,120,0.35)' : 'rgba(4,10,24,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + h * 0.03, w * 0.13, h * 0.03, 0, 0, Math.PI); ctx.fill();
  }
  // distant rain curtains slanting under the cloud deck
  if (!dawn) {
    for (let i = 0; i < 5; i++) {
      const rx = x + rnd(i * 11 + 5) * w;
      ctx.fillStyle = grad(ctx, rx, y, rx - w * 0.06, y + h * 0.6,
        [[0, 'rgba(160,200,235,0.13)'], [1, 'rgba(160,200,235,0)']]);
      poly(ctx, [[rx, y + h * 0.08], [rx + w * 0.09, y + h * 0.08],
        [rx + w * 0.03, y + h * 0.6], [rx - w * 0.06, y + h * 0.6]], ctx.fillStyle);
    }
  }
  // Sea
  const seaY = y + h * 0.6;
  ctx.fillStyle = grad(ctx, x, seaY, x, y + h, dawn > 0.5
    ? [[0, '#3f7ea6'], [1, '#1d4e6e']]
    : [[0, '#14506e'], [1, '#082a44']]);
  ctx.fillRect(x, seaY, w, h * 0.4);
  fogBand(ctx, x, seaY - h * 0.045, w, h * 0.09, dawn > 0.5 ? 0.22 : 0.3); // horizon mist
  // moon/sun glitter path broken on the swell
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const gy = seaY + h * 0.02 + rnd(i * 3.3 + 8) * h * 0.34;
    const spread = w * (0.015 + (gy - seaY) / h * 0.16);
    const gx = mx + (rnd(i * 7.7) - 0.5) * 2 * spread;
    ctx.strokeStyle = dawn > 0.5
      ? `rgba(255,214,140,${0.25 + rnd(i) * 0.4})` : `rgba(200,228,255,${0.14 + rnd(i) * 0.3})`;
    ctx.lineWidth = 1.6 + rnd(i * 5) * 2.2;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 7 + rnd(i * 9) * 18, gy); ctx.stroke();
  }
  // Wave layers with foam crests
  for (let layer = 0; layer < 4; layer++) {
    const baseY = seaY + h * (0.05 + layer * 0.09);
    const amp = h * (0.018 + layer * 0.008);
    ctx.beginPath(); ctx.moveTo(x, y + h);
    for (let px = 0; px <= w; px += 8) {
      const wy = baseY + Math.sin(px / (46 + layer * 14) + phase * (0.7 + layer * 0.22) + layer * 2) * amp;
      ctx.lineTo(x + px, wy);
    }
    ctx.lineTo(x + w, y + h); ctx.closePath();
    ctx.fillStyle = `rgba(${10 + layer * 8},${52 + layer * 14},${84 + layer * 16},${0.55 + layer * 0.13})`;
    ctx.fill();
    // shadow trough just under each crest line
    ctx.strokeStyle = `rgba(3,16,30,${0.28 + layer * 0.08})`;
    ctx.lineWidth = 5 + layer * 2;
    ctx.beginPath();
    for (let px = 0; px <= w; px += 8) {
      const wy = baseY + 7 + Math.sin(px / (46 + layer * 14) + phase * (0.7 + layer * 0.22) + layer * 2) * amp;
      if (px === 0) ctx.moveTo(x + px, wy); else ctx.lineTo(x + px, wy);
    }
    ctx.stroke();
    // foam dashes on crests
    ctx.strokeStyle = `rgba(235,248,255,${0.35 + layer * 0.16})`;
    ctx.lineWidth = 2 + layer;
    ctx.lineCap = 'round';
    for (let px = 10; px < w; px += 34 + layer * 10) {
      const wy = baseY + Math.sin(px / (46 + layer * 14) + phase * (0.7 + layer * 0.22) + layer * 2) * amp;
      ctx.beginPath(); ctx.moveTo(x + px, wy); ctx.lineTo(x + px + 16 + layer * 4, wy - 1); ctx.stroke();
      if (rnd(px + layer * 31) > 0.55) // foam flecks trailing the crest
        circle(ctx, x + px + 22 + layer * 4, wy + 4, 1.8 + layer * 0.5, 'rgba(235,248,255,0.5)');
    }
  }
  grain(ctx, x, seaY, w, h * 0.4, 130, 41, 0.1, true); // spray speckle on the water
  ctx.restore();
  return seaY;
}

export function drawRocks(ctx, x, y, s, phase) {
  // Jagged black rocks with foam bursting at the base.
  const pts = [[0, 0], [0.18, -0.55], [0.34, -0.3], [0.5, -0.85], [0.66, -0.42], [0.84, -0.62], [1, 0]]
    .map(([px, py]) => [x + px * s, y + py * s * 0.62]);
  poly(ctx, pts, '#101c28');
  // faceted faces: lit planes toward the lamp, black planes away
  const P = (i, fx = 0, fy = 0) => [pts[i][0] + fx * s, pts[i][1] + fy * s];
  poly(ctx, [P(1), P(2), P(2, 0, 0.3), P(1, -0.06, 0.42)], 'rgba(96,138,172,0.5)');
  poly(ctx, [P(3), P(4), P(4, 0, 0.34), P(3, -0.05, 0.5)], 'rgba(120,165,200,0.42)');
  poly(ctx, [P(5), P(6), P(6, 0, 0.2), P(5, 0, 0.36)], 'rgba(70,105,140,0.45)');
  poly(ctx, [P(2), P(3), P(3, -0.05, 0.5), P(2, 0, 0.3)], 'rgba(0,0,0,0.42)');
  poly(ctx, [P(4), P(5), P(5, 0, 0.36), P(4, 0, 0.34)], 'rgba(0,0,0,0.36)');
  // wet sheen along the crest edges
  ctx.strokeStyle = 'rgba(205,235,255,0.65)'; ctx.lineWidth = Math.max(1.6, s * 0.008); ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.stroke();
  grain(ctx, x, y - s * 0.5, s, s * 0.5, 46, 77, 0.16, true);
  ctx.strokeStyle = 'rgba(240,250,255,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const fx = x + s * (0.08 + i * 0.16);
    const fy = y - 2 - Math.abs(Math.sin(phase * 1.6 + i * 1.7)) * s * 0.1;
    ctx.beginPath(); ctx.moveTo(fx, y + 4); ctx.quadraticCurveTo(fx + 8, fy, fx + 20, y + 2); ctx.stroke();
    circle(ctx, fx + 10, fy - 4, 3.2, 'rgba(240,250,255,0.85)');
    for (let d = 0; d < 4; d++) // burst droplets above the foam
      circle(ctx, fx + rnd(i * 9 + d) * 26 - 3, fy - 4 - rnd(i * 5 + d * 3) * s * 0.09,
        1.3 + rnd(d + i) * 2, 'rgba(240,250,255,0.75)');
  }
  // foam collar where rock meets water
  ctx.strokeStyle = 'rgba(238,250,255,0.75)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(x + s / 2, y + 5, s * 0.52, s * 0.045, 0, 0.1, Math.PI - 0.1); ctx.stroke();
}

export function drawShip(ctx, x, y, s, phase, opts = {}) {
  // Steamship silhouette, lit portholes, funnel smoke, wake. s = hull length.
  const bob = Math.sin(phase * 0.9) * s * 0.012;
  const tilt = Math.sin(phase * 0.9 + 0.6) * 0.02;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(tilt);
  const u = s / 100;
  // wake
  ctx.strokeStyle = 'rgba(230,246,255,0.55)'; ctx.lineWidth = 3 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-52 * u, 12 * u); ctx.quadraticCurveTo(-78 * u, 16 * u, -104 * u, 13 * u); ctx.stroke();
  // hull with vertical shading: deck edge catches the beam, bilge falls to black
  poly(ctx, [[-50, -2], [38, -2], [52, 6], [40, 13], [-38, 13], [-50, 5]].map(([px, py]) => [px * u, py * u]),
    grad(ctx, 0, -3 * u, 0, 14 * u, [[0, '#2c4258'], [0.35, '#16263a'], [1, '#060d16']]));
  ctx.strokeStyle = 'rgba(255,220,150,0.75)'; ctx.lineWidth = 1.5 * u; // lit sheer line
  ctx.beginPath(); ctx.moveTo(-50 * u, -2 * u); ctx.lineTo(38 * u, -2 * u); ctx.lineTo(52 * u, 6 * u); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,175,205,0.28)'; ctx.lineWidth = 0.9 * u; // hull plating seams
  for (const py of [1.5, 5]) { ctx.beginPath(); ctx.moveTo(-48 * u, py * u); ctx.lineTo(44 * u, py * u); ctx.stroke(); }
  for (let i = 0; i < 7; i++) { const px = (-42 + i * 13) * u;
    ctx.beginPath(); ctx.moveTo(px, -1 * u); ctx.lineTo(px, 8 * u); ctx.stroke(); }
  ctx.fillStyle = '#7e2f26'; ctx.fillRect(-46 * u, 8 * u, 88 * u, 3.4 * u); // waterline stripe
  ctx.fillStyle = 'rgba(255,150,110,0.35)'; ctx.fillRect(-46 * u, 8 * u, 88 * u, 0.9 * u);
  dampStreaks(ctx, -46 * u, -1 * u, 88 * u, 9 * u, 9, 13, 'rgba(150,80,50,'); // rust weeps
  // bow wave + stern wash foam
  ctx.strokeStyle = 'rgba(240,250,255,0.85)'; ctx.lineWidth = 2.6 * u;
  ctx.beginPath(); ctx.moveTo(40 * u, 12 * u); ctx.quadraticCurveTo(56 * u, 10 * u, 66 * u, 14 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-44 * u, 12 * u); ctx.quadraticCurveTo(-58 * u, 15 * u, -72 * u, 13 * u); ctx.stroke();
  for (let i = 0; i < 8; i++)
    circle(ctx, (44 + rnd(i * 3) * 24) * u, (11 + rnd(i * 7) * 4) * u, (1 + rnd(i) * 1.6) * u, 'rgba(240,250,255,0.7)');
  // superstructure + funnel + masts, shaded faces with lit top edges
  ctx.fillStyle = grad(ctx, -26 * u, 0, 14 * u, 0, [[0, '#314a63'], [0.6, '#1c3049'], [1, '#101f31']]);
  ctx.fillRect(-26 * u, -14 * u, 40 * u, 12 * u);
  ctx.fillRect(-18 * u, -22 * u, 24 * u, 9 * u);
  ctx.fillStyle = 'rgba(255,220,150,0.55)';
  ctx.fillRect(-26 * u, -14 * u, 40 * u, 1.1 * u); ctx.fillRect(-18 * u, -22 * u, 24 * u, 1.1 * u);
  ctx.fillStyle = grad(ctx, 10 * u, 0, 18 * u, 0, [[0, '#33465c'], [0.5, '#16263a'], [1, '#080f18']]);
  ctx.fillRect(10 * u, -30 * u, 8 * u, 18 * u);
  ctx.fillStyle = grad(ctx, 10 * u, 0, 18 * u, 0, [[0, '#e8c56a'], [1, '#8a5a20']]);
  ctx.fillRect(10 * u, -30 * u, 8 * u, 3.4 * u);
  ctx.fillStyle = '#05090f'; ctx.beginPath();
  ctx.ellipse(14 * u, -30 * u, 4 * u, 1.3 * u, 0, 0, Math.PI * 2); ctx.fill(); // funnel mouth
  ctx.strokeStyle = '#0d1826'; ctx.lineWidth = 2.4 * u;
  ctx.beginPath(); ctx.moveTo(-40 * u, -2 * u); ctx.lineTo(-40 * u, -34 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34 * u, -2 * u); ctx.lineTo(34 * u, -30 * u); ctx.stroke();
  ctx.lineWidth = 1.1 * u; ctx.strokeStyle = 'rgba(13,24,38,0.8)';
  ctx.beginPath(); ctx.moveTo(-40 * u, -34 * u); ctx.lineTo(14 * u, -28 * u); ctx.lineTo(34 * u, -30 * u); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,220,245,0.4)'; ctx.lineWidth = 0.8 * u; // stays catching light
  for (const [ax, ay, bx2, by2] of [[-40, -34, -50, -2], [-40, -34, -26, -14], [34, -30, 50, 4], [34, -30, 14, -14], [-40, -34, 34, -30]]) {
    ctx.beginPath(); ctx.moveTo(ax * u, ay * u); ctx.lineTo(bx2 * u, by2 * u); ctx.stroke();
  }
  // lit windows + portholes, each with a warm halo and brass rim
  for (let i = 0; i < 6; i++) {
    const px = (-40 + i * 15) * u;
    circle(ctx, px, 4.5 * u, 4.4 * u, 'rgba(255,190,90,0.3)');
    circle(ctx, px, 4.5 * u, 2.3 * u, '#8a5a20');
    circle(ctx, px, 4.5 * u, 1.8 * u, radial(ctx, px, 4.5 * u, 1.8 * u, [[0, '#fff6d8'], [1, '#ffb43a']]));
  }
  for (let i = 0; i < 5; i++) {
    const wx2 = (-22 + i * 8) * u;
    ctx.fillStyle = 'rgba(255,190,90,0.28)'; ctx.fillRect(wx2 - 1.6 * u, -12.6 * u, 7.6 * u, 7.6 * u);
    ctx.fillStyle = grad(ctx, wx2, -11 * u, wx2, -6.6 * u, [[0, '#fff3c8'], [1, '#f2b01e']]);
    ctx.fillRect(wx2, -11 * u, 4.4 * u, 4.4 * u);
    ctx.fillStyle = 'rgba(90,52,4,0.8)'; ctx.fillRect(wx2 + 1.9 * u, -11 * u, 0.7 * u, 4.4 * u);
  }
  circle(ctx, -40 * u, -36 * u, 6 * u, 'rgba(255,90,74,0.35)');
  circle(ctx, -40 * u, -36 * u, 2.4 * u, '#ff5a4a'); // mast light
  circle(ctx, 34 * u, -32 * u, 4.5 * u, 'rgba(127,232,201,0.3)');
  circle(ctx, 34 * u, -32 * u, 1.9 * u, '#7fe8c9'); // starboard light
  // smoke puffs drifting: layered, lit from the lamp side
  for (let i = 0; i < 7; i++) {
    const t = (phase * 0.14 + i / 7) % 1;
    const sx = (14 - t * 40) * u, sy = (-32 - t * 17 + Math.sin(t * 9) * 1.6) * u, sr = (3 + t * 8.5) * u;
    circle(ctx, sx, sy, sr, `rgba(190,208,226,${0.3 * (1 - t)})`);
    circle(ctx, sx - sr * 0.3, sy - sr * 0.3, sr * 0.55, `rgba(255,230,190,${0.2 * (1 - t)})`);
    circle(ctx, sx + sr * 0.25, sy + sr * 0.35, sr * 0.6, `rgba(70,90,115,${0.22 * (1 - t)})`);
  }
  // broken reflection of hull + lights on the water below
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const ry = (15 + rnd(i * 4.7) * 9) * u;
    const rx = (-46 + rnd(i * 8.3) * 92) * u;
    ctx.strokeStyle = i % 3
      ? `rgba(120,170,210,${0.1 + rnd(i) * 0.16})` : `rgba(255,200,110,${0.16 + rnd(i) * 0.22})`;
    ctx.lineWidth = 1.4 * u;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + (5 + rnd(i * 3) * 11) * u, ry); ctx.stroke();
  }
  ctx.restore();
  if (opts.label) {
    ctx.fillStyle = '#2e9e5b'; rr(ctx, x - 62, y - s * 0.42 - 17, 124, 34, 17); ctx.fill();
    text(ctx, opts.label, x, y - s * 0.42 + 1, 19, '#ffffff', 'center', '900');
  }
}

// ---------- Fresnel lens ----------
export function drawLens(ctx, cx, cy, r, brightness, phase) {
  // Rotating god-rays behind the lens
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(phase * 0.22);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    poly(ctx, [[r * 0.7, -r * 0.1], [r * 2.3, -r * 0.3], [r * 2.3, r * 0.3], [r * 0.7, r * 0.1]],
      `rgba(255,196,92,${0.1 * brightness})`);
  }
  ctx.restore();
  // Halo
  circle(ctx, cx, cy, r * 2.05, radial(ctx, cx, cy, r * 2.05, [
    [0, `rgba(255,190,80,${0.5 * brightness})`],
    [0.45, `rgba(255,160,50,${0.2 * brightness})`],
    [1, 'rgba(255,150,40,0)'],
  ]));
  // Brass frame: beveled ring, bright where the lamp light spills
  circle(ctx, cx, cy, r + 11, radial(ctx, cx - r * 0.4, cy - r * 0.4, r * 1.9,
    [[0, '#a87c34'], [0.55, '#6e4f1e'], [1, '#38260c']]));
  circle(ctx, cx, cy, r + 4, radial(ctx, cx - r * 0.35, cy - r * 0.35, r * 1.8,
    [[0, '#f0cd72'], [0.6, BRASS], [1, '#7a571f']]));
  const rings = 6;
  for (let i = rings; i >= 1; i--) {
    const rr2 = (r * i) / rings;
    const warm = 0.55 + 0.45 * brightness;
    ctx.fillStyle = i % 2
      ? `rgba(${Math.round(255 * warm)},${Math.round(196 * warm)},92,1)`
      : `rgba(${Math.round(244 * warm)},${Math.round(158 * warm)},58,1)`;
    ctx.beginPath(); ctx.arc(cx, cy, rr2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(140,88,24,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, rr2, 0, Math.PI * 2); ctx.stroke();
    // prism step shading: each ring catches light top-left, shades bottom-right
    ctx.strokeStyle = 'rgba(255,246,214,0.75)'; ctx.lineWidth = Math.max(1.6, r * 0.022);
    ctx.beginPath(); ctx.arc(cx, cy, rr2 - r * 0.018, Math.PI * 0.95, Math.PI * 1.62); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,58,10,0.55)';
    ctx.beginPath(); ctx.arc(cx, cy, rr2 - r * 0.018, Math.PI * 0.08, Math.PI * 0.55); ctx.stroke();
  }
  // radial facet seams between prism panels
  ctx.strokeStyle = 'rgba(130,80,22,0.35)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.36, cy + Math.sin(a) * r * 0.36);
    ctx.lineTo(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98); ctx.stroke();
  }
  // Vertical prism facets
  ctx.strokeStyle = 'rgba(120,72,20,0.4)'; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    const dx = (i / 4) * r;
    const dy = Math.sqrt(Math.max(0, r * r - dx * dx));
    ctx.beginPath(); ctx.moveTo(cx + dx, cy - dy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
  }
  // Burning core + flame flicker
  const flick = 1 + Math.sin(phase * 9) * 0.05 + Math.sin(phase * 23) * 0.03;
  circle(ctx, cx, cy, r * 0.34 * flick, radial(ctx, cx, cy, r * 0.34 * flick, [
    [0, '#fffbe8'], [0.5, '#ffe9a8'], [1, 'rgba(255,180,60,0)'],
  ]));
  // flame tongue inside the core
  ctx.fillStyle = 'rgba(255,252,238,0.95)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.3 * flick);
  ctx.quadraticCurveTo(cx + r * 0.13, cy - r * 0.05, cx + r * 0.07, cy + r * 0.12);
  ctx.quadraticCurveTo(cx, cy + r * 0.2, cx - r * 0.07, cy + r * 0.12);
  ctx.quadraticCurveTo(cx - r * 0.13, cy - r * 0.05, cx, cy - r * 0.3 * flick);
  ctx.fill();
  // Glass: diagonal reflection bands + condensation droplets + rim shade
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.42, cy - r * 0.45, r * 0.42, r * 0.2, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.translate(cx, cy); ctx.rotate(-0.62);
  ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(-r * 0.72, -r, r * 0.2, r * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(-r * 0.4, -r, r * 0.34, r * 2);
  ctx.rotate(0.62); ctx.translate(-cx, -cy);
  for (let i = 0; i < 34; i++) { // condensation beading on the cold glass
    const a = rnd(i * 6.1) * Math.PI * 2, d = Math.sqrt(rnd(i * 3.7)) * r * 0.94;
    const dx = cx + Math.cos(a) * d, dy = cy + Math.sin(a) * d;
    circle(ctx, dx, dy, 1.2 + rnd(i) * 2.4, 'rgba(255,252,240,0.4)');
    circle(ctx, dx - 0.8, dy - 0.8, 0.7, 'rgba(255,255,255,0.8)');
  }
  ctx.fillStyle = radial(ctx, cx, cy, r, [[0.78, 'rgba(90,45,5,0)'], [1, 'rgba(90,45,5,0.38)']]);
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2); // spherical falloff at the rim
  ctx.restore();
  // Frame bolts with highlights
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rivet(ctx, cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7), Math.max(2.2, r * 0.032), '#a87c34');
  }
}

export function drawBeam(ctx, x, y, tx, ty, spread, brightness) {
  const ang = Math.atan2(ty - y, tx - x);
  const len = Math.hypot(tx - x, ty - y);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const g = grad(ctx, 0, 0, len, 0, [
    [0, `rgba(255,232,170,${0.95 * brightness})`],
    [0.6, `rgba(255,200,100,${0.45 * brightness})`],
    [1, 'rgba(255,190,90,0)'],
  ]);
  // volumetric cone: wide soft halo, mid cone, hot core — edges feather out
  poly(ctx, [[0, -10], [len, -spread * 1.45], [len, spread * 1.45], [0, 10]],
    grad(ctx, 0, 0, len, 0, [[0, `rgba(255,214,130,${0.3 * brightness})`],
      [0.65, `rgba(255,196,100,${0.12 * brightness})`], [1, 'rgba(255,190,90,0)']]));
  poly(ctx, [[0, -6], [len, -spread], [len, spread], [0, 6]], g);
  poly(ctx, [[0, -2.5], [len, -spread * 0.42], [len, spread * 0.42], [0, 2.5]],
    grad(ctx, 0, 0, len, 0, [[0, `rgba(255,252,230,${0.9 * brightness})`],
      [0.7, `rgba(255,240,200,${0.4 * brightness})`], [1, 'rgba(255,236,190,0)']]));
  // rain + spray sparkling as it crosses the beam
  for (let i = 0; i < 60; i++) {
    const t = Math.pow(rnd(i * 4.3 + 2), 0.8);
    const bx2 = t * len, by2 = (rnd(i * 8.9) - 0.5) * 2 * spread * t;
    circle(ctx, bx2, by2, 0.9 + rnd(i) * 1.9,
      `rgba(255,246,214,${(0.25 + rnd(i * 3) * 0.55) * brightness * (1 - t * 0.55)})`);
  }
  // light pool where the beam lands
  ctx.fillStyle = radial(ctx, len, 0, spread * 1.15,
    [[0, `rgba(255,226,160,${0.22 * brightness})`], [1, 'rgba(255,210,130,0)']]);
  ctx.beginPath(); ctx.ellipse(len, 0, spread * 0.55, spread * 1.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- keeper ----------
export function drawKeeper(ctx, x, feetY, hgt, pose, phase, opts = {}) {
  const u = hgt / 100; // design units: 100 tall
  const bob = Math.sin(phase * 2.1) * 0.9 * u; // breathing
  const sway = Math.sin(phase * 1.05) * 0.012 + (pose === 'crank' ? -0.045 : pose === 'wave' ? 0.02 : 0);
  ctx.save(); ctx.translate(x, feetY + bob); ctx.rotate(sway);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 1.5 * u, 20 * u, 3.4 * u, 0, 0, Math.PI * 2); ctx.fill();
  // boots + legs
  ctx.fillStyle = '#1c2733';
  rr(ctx, -13 * u, -16 * u, 9 * u, 15 * u, 2 * u); ctx.fill();
  rr(ctx, 4 * u, -16 * u, 9 * u, 15 * u, 2 * u); ctx.fill();
  ctx.fillStyle = '#0f1720';
  rr(ctx, -17 * u, -4.5 * u, 14 * u, 4.5 * u, 2 * u); ctx.fill();
  rr(ctx, 6 * u, -4.5 * u, 15 * u, 4.5 * u, 2 * u); ctx.fill(); // braced step toward the door
  ctx.fillStyle = 'rgba(190,225,255,0.4)'; // wet rubber shine on toes + shafts
  rr(ctx, -16 * u, -4.2 * u, 7 * u, 1.3 * u, 0.6 * u); ctx.fill();
  rr(ctx, 13 * u, -4.2 * u, 7 * u, 1.3 * u, 0.6 * u); ctx.fill();
  ctx.fillRect(-12 * u, -15 * u, 1.6 * u, 10 * u); ctx.fillRect(5 * u, -15 * u, 1.6 * u, 10 * u);
  // raincoat body: flared trapezoid with warm/cool shading
  const coat = grad(ctx, -20 * u, 0, 20 * u, 0, [
    [0, '#c47f12'], [0.32, '#f2b01e'], [0.62, '#ffc93c'], [1, '#d98e10'],
  ]);
  ctx.beginPath();
  ctx.moveTo(-13 * u, -72 * u);
  ctx.quadraticCurveTo(-21 * u, -40 * u, -23 * u, -12 * u);
  ctx.quadraticCurveTo(-8 * u, -7.5 * u, 2 * u, -11 * u);
  ctx.quadraticCurveTo(12 * u, -14.5 * u, 21 * u, -13 * u);
  ctx.quadraticCurveTo(19 * u, -40 * u, 13 * u, -72 * u);
  ctx.quadraticCurveTo(0, -77 * u, -13 * u, -72 * u);
  ctx.closePath(); ctx.fillStyle = coat; ctx.fill();
  ctx.save(); ctx.clip();
  // lamp-side warm wash, storm-side cool falloff, belly light, hem shade
  ctx.fillStyle = grad(ctx, -24 * u, 0, 24 * u, 0, [
    [0, 'rgba(255,226,160,0.5)'], [0.38, 'rgba(255,226,160,0.05)'],
    [0.75, 'rgba(40,60,110,0.12)'], [1, 'rgba(24,40,84,0.42)']]);
  ctx.fillRect(-24 * u, -78 * u, 48 * u, 72 * u);
  ctx.fillStyle = radial(ctx, -6 * u, -52 * u, 30 * u,
    [[0, 'rgba(255,240,200,0.4)'], [1, 'rgba(255,240,200,0)']]);
  ctx.fillRect(-24 * u, -78 * u, 48 * u, 72 * u);
  ctx.fillStyle = grad(ctx, 0, -30 * u, 0, -8 * u,
    [[0, 'rgba(90,52,4,0)'], [1, 'rgba(90,52,4,0.4)']]);
  ctx.fillRect(-24 * u, -30 * u, 48 * u, 24 * u);
  // fold shadow wedges + adjacent highlight ridges (cloth volume)
  for (const fx of [-14, -6, 3, 11]) {
    poly(ctx, [[fx * u, -64 * u], [(fx + 3.4) * u, -64 * u], [(fx + 5.6) * u, -12 * u], [(fx + 0.8) * u, -12 * u]],
      'rgba(122,72,6,0.22)');
    poly(ctx, [[(fx + 3.4) * u, -64 * u], [(fx + 4.6) * u, -64 * u], [(fx + 6.8) * u, -12 * u], [(fx + 5.6) * u, -12 * u]],
      'rgba(255,238,190,0.4)');
  }
  // wet sheen: diagonal gloss band + beaded droplets on the oilskin
  ctx.save(); ctx.translate(0, -44 * u); ctx.rotate(0.5);
  ctx.fillStyle = 'rgba(255,250,226,0.16)'; ctx.fillRect(-26 * u, -7 * u, 52 * u, 6 * u);
  ctx.fillStyle = 'rgba(255,250,226,0.09)'; ctx.fillRect(-26 * u, 2 * u, 52 * u, 11 * u);
  ctx.restore();
  for (let i = 0; i < 42; i++) {
    const dx = (-19 + rnd(i * 3.1) * 38) * u, dy = (-70 + rnd(i * 7.7) * 56) * u;
    circle(ctx, dx, dy, (0.55 + rnd(i) * 0.8) * u, 'rgba(255,248,222,0.5)');
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,52,4,0.55)'; ctx.lineWidth = 1.4 * u;
  ctx.beginPath();
  ctx.moveTo(-13 * u, -72 * u);
  ctx.quadraticCurveTo(-21 * u, -40 * u, -23 * u, -12 * u);
  ctx.quadraticCurveTo(-8 * u, -7.5 * u, 2 * u, -11 * u);
  ctx.quadraticCurveTo(12 * u, -14.5 * u, 21 * u, -13 * u);
  ctx.quadraticCurveTo(19 * u, -40 * u, 13 * u, -72 * u);
  ctx.quadraticCurveTo(0, -77 * u, -13 * u, -72 * u);
  ctx.closePath(); ctx.stroke();
  // coat shading folds
  ctx.strokeStyle = 'rgba(146,90,8,0.5)'; ctx.lineWidth = 1.6 * u; ctx.lineCap = 'round';
  for (const fx of [-11, -4, 5, 12]) {
    ctx.beginPath(); ctx.moveTo(fx * u, -46 * u);
    ctx.quadraticCurveTo((fx + 1.5) * u, -30 * u, (fx + 2.5) * u, -15 * u); ctx.stroke();
  }
  // rain-wet streaks + drips running off the coat hem
  ctx.strokeStyle = 'rgba(255,244,200,0.55)'; ctx.lineWidth = 1.5 * u;
  for (const fx of [-15, -7, 2, 9, 16]) {
    ctx.beginPath(); ctx.moveTo(fx * u, -58 * u);
    ctx.quadraticCurveTo((fx + 1) * u, -36 * u, (fx + 2) * u, -17 * u); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(180,220,250,0.8)'; ctx.lineWidth = 1.6 * u;
  for (const fx of [-18, -4, 8, 19]) {
    const drip = ((phase * 0.9 + fx * 0.13) % 1) * 5;
    ctx.beginPath(); ctx.moveTo(fx * u, (-13 + drip) * u); ctx.lineTo(fx * u, (-9 + drip) * u); ctx.stroke();
  }
  // red scarf at the neck: shaded wool, knit rows, shadow on coat
  ctx.fillStyle = 'rgba(90,52,4,0.35)'; rr(ctx, -11 * u, -69.5 * u, 22 * u, 3 * u, 1.5 * u); ctx.fill();
  ctx.fillStyle = grad(ctx, -11 * u, 0, 11 * u, 0, [[0, '#c94a30'], [0.55, '#b3311f'], [1, '#7e2113']]);
  rr(ctx, -11 * u, -74 * u, 22 * u, 6 * u, 3 * u); ctx.fill();
  ctx.strokeStyle = 'rgba(70,16,8,0.5)'; ctx.lineWidth = 0.8 * u;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.moveTo((-9 + i * 3) * u, -73.4 * u); ctx.lineTo((-9 + i * 3) * u, -68.6 * u); ctx.stroke();
  }
  poly(ctx, [[4 * u, -69 * u], [11 * u, -69 * u],
    [(13 + Math.sin(phase * 3.1) * 2.4) * u, -52 * u], [5 * u, -55 * u]], '#9c2a1a'); // scarf tail flying
  ctx.strokeStyle = 'rgba(255,190,160,0.5)'; ctx.lineWidth = 1.1 * u;
  ctx.beginPath(); ctx.moveTo(5 * u, -68 * u);
  ctx.quadraticCurveTo(8 * u, -60 * u, (12 + Math.sin(phase * 3.1) * 2.4) * u, -53 * u); ctx.stroke();
  ctx.strokeStyle = '#7e2113'; ctx.lineWidth = 0.9 * u; // fringe
  for (let i = 0; i < 4; i++) {
    const fx = (7 + i * 1.9 + Math.sin(phase * 3.1) * 2.4) * u;
    ctx.beginPath(); ctx.moveTo(fx, (-53.4 + i * 0.2) * u); ctx.lineTo(fx + 0.6 * u, -50.6 * u); ctx.stroke();
  }
  // belt: worn leather, stitching, brass buckle with inner shadow
  ctx.fillStyle = grad(ctx, 0, -38 * u, 0, -33.4 * u, [[0, '#7a5226'], [0.5, '#5d3c10'], [1, '#3a2608']]);
  ctx.fillRect(-16.5 * u, -38 * u, 33 * u, 4.6 * u);
  ctx.strokeStyle = 'rgba(255,226,170,0.55)'; ctx.lineWidth = 0.7 * u; ctx.setLineDash([1.6 * u, 1.4 * u]);
  ctx.beginPath(); ctx.moveTo(-16.5 * u, -37.2 * u); ctx.lineTo(16.5 * u, -37.2 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-16.5 * u, -34.2 * u); ctx.lineTo(16.5 * u, -34.2 * u); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = grad(ctx, -3.4 * u, -38.6 * u, 3.4 * u, -32.8 * u,
    [[0, '#f0cd72'], [0.55, BRASS], [1, '#7a571f']]);
  rr(ctx, -3.4 * u, -38.6 * u, 6.8 * u, 5.8 * u, 1.2 * u); ctx.fill();
  ctx.fillStyle = '#4a320e'; rr(ctx, -2 * u, -37.3 * u, 4 * u, 3.2 * u, 0.8 * u); ctx.fill();
  ctx.strokeStyle = '#e8c56a'; ctx.lineWidth = 1 * u;
  ctx.beginPath(); ctx.moveTo(0, -37.3 * u); ctx.lineTo(0, -34.6 * u); ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  for (let i = 0; i < 3; i++) circle(ctx, 0, (-66 + i * 8) * u, 1.5 * u, '#3a2a12');
  ctx.strokeStyle = 'rgba(90,52,4,0.7)'; ctx.lineWidth = 1.3 * u;
  rr(ctx, -15 * u, -30 * u, 9 * u, 8 * u, 1.5 * u); ctx.stroke();
  // rim light: warm edge on lamp side (left), cool storm edge right
  ctx.strokeStyle = 'rgba(255,220,140,0.95)'; ctx.lineWidth = 2.2 * u;
  ctx.beginPath(); ctx.moveTo(-13 * u, -71 * u);
  ctx.quadraticCurveTo(-19 * u, -40 * u, -20 * u, -14 * u); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,200,240,0.75)';
  ctx.beginPath(); ctx.moveTo(13 * u, -71 * u);
  ctx.quadraticCurveTo(19 * u, -40 * u, 20 * u, -14 * u); ctx.stroke();

  // arms by pose (sleeve = thick round line, hand = skin circle)
  const sleeve = (x0, y0, x1, y1, x2, y2) => {
    ctx.strokeStyle = '#c47f12'; ctx.lineWidth = 9.4 * u; ctx.lineCap = 'round'; // shaded underside
    ctx.beginPath(); ctx.moveTo(x0 * u, (y0 + 1.6) * u);
    ctx.quadraticCurveTo(x1 * u, (y1 + 1.6) * u, x2 * u, (y2 + 1.2) * u); ctx.stroke();
    ctx.strokeStyle = '#f2b01e'; ctx.lineWidth = 8.5 * u;
    ctx.beginPath(); ctx.moveTo(x0 * u, y0 * u);
    ctx.quadraticCurveTo(x1 * u, y1 * u, x2 * u, y2 * u); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.lineWidth = 2.4 * u; // wet top highlight
    ctx.beginPath(); ctx.moveTo(x0 * u, (y0 - 2.6) * u);
    ctx.quadraticCurveTo(x1 * u, (y1 - 2.6) * u, x2 * u, (y2 - 2.2) * u); ctx.stroke();
    ctx.strokeStyle = 'rgba(146,90,8,0.6)'; ctx.lineWidth = 1.6 * u; // crease lines
    for (const t of [0.38, 0.62]) {
      const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2;
      const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
      ctx.beginPath(); ctx.moveTo((px - 2.6) * u, (py - 3) * u);
      ctx.quadraticCurveTo(px * u, py * u, (px + 2.6) * u, (py + 3) * u); ctx.stroke();
    }
    // cuff band at the wrist
    const ca = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = '#a86e0e'; ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.moveTo((x2 - Math.cos(ca) * 4.4 - Math.sin(ca) * 4) * u, (y2 - Math.sin(ca) * 4.4 + Math.cos(ca) * 4) * u);
    ctx.lineTo((x2 - Math.cos(ca) * 4.4 + Math.sin(ca) * 4) * u, (y2 - Math.sin(ca) * 4.4 - Math.cos(ca) * 4) * u);
    ctx.stroke();
    // hand: shaded palm + finger separations
    circle(ctx, x2 * u, y2 * u, 3.6 * u, radial(ctx, (x2 - 1.2) * u, (y2 - 1.2) * u, 5.4 * u,
      [[0, '#f4cda6'], [0.65, '#e8b08a'], [1, '#c98a5e']]));
    ctx.strokeStyle = 'rgba(146,92,58,0.75)'; ctx.lineWidth = 0.75 * u;
    for (const fo of [-1.7, 0, 1.7]) {
      ctx.beginPath(); ctx.moveTo((x2 + fo) * u, (y2 + 0.6) * u);
      ctx.quadraticCurveTo((x2 + fo * 1.15) * u, (y2 + 2.4) * u, (x2 + fo) * u, (y2 + 3.4) * u); ctx.stroke();
    }
  };
  if (pose === 'crank') {
    // right arm up holding the brass key; left arm circling the crank
    sleeve(12, -68, 24, -80, 28, -94);
    drawKeyIcon(ctx, 28 * u, -99 * u, 11 * u, '#ffd98a');
    const a = phase * 2.6;
    sleeve(-12, -68, -25, -60, -36 + Math.cos(a) * 4.2, -32 + Math.sin(a) * 4.2);
    // motion arcs: the crank hand is mid-turn, coat swinging with effort
    ctx.strokeStyle = 'rgba(255,233,176,0.6)'; ctx.lineWidth = 2 * u; ctx.lineCap = 'round';
    for (const rr2 of [11]) {
      ctx.beginPath(); ctx.arc(-36 * u, -32 * u, rr2 * u, a + 0.7, a + 2.1); ctx.stroke();
    }
    // sparkle on the raised brass key
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 2.2 * u;
    for (const [dx, dy] of [[0, -5], [4.5, -2], [-4.5, -2]]) {
      ctx.beginPath(); ctx.moveTo((28 + dx * 0.4) * u, (-104 + dy * 0.4) * u);
      ctx.lineTo((28 + dx) * u, (-104 + dy) * u); ctx.stroke();
    }
  } else if (pose === 'pour') {
    sleeve(-12, -68, -22, -58, -16, -46);
    sleeve(12, -68, 24, -64, 27, -54);
    // tilted oil can in right hand + oil stream
    ctx.save(); ctx.translate(30 * u, -57 * u); ctx.rotate(-0.75);
    ctx.fillStyle = '#c9973f'; rr(ctx, -6.5 * u, -9 * u, 13 * u, 18 * u, 2.5 * u); ctx.fill();
    ctx.strokeStyle = '#5d3c10'; ctx.lineWidth = 1.4 * u; ctx.stroke();
    ctx.fillStyle = '#8a5a20'; ctx.fillRect(-2 * u, -13.5 * u, 4 * u, 5 * u);
    text(ctx, 'OIL', 0, 0.5 * u, 5.2 * u, '#3a2a12', 'center', '900');
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,196,80,0.98)'; ctx.lineWidth = 2.6 * u;
    ctx.beginPath(); ctx.moveTo(33 * u, -63 * u);
    ctx.quadraticCurveTo(38 * u, -52 * u, 37 * u, -40 * u); ctx.stroke();
  } else if (pose === 'wave') {
    const wv = Math.sin(phase * 5.2) * 4;
    sleeve(12, -68, 24, -82, 26 + wv, -96);
    sleeve(-12, -68, -21, -54, -19, -40);
  } else { // keypad: right arm reaching forward, left arm down
    sleeve(12, -68, 26, -66, 34, -60 + Math.sin(phase * 3.4) * 1.6);
    sleeve(-12, -68, -21, -54, -18, -41);
  }

  // head: face, grey beard, sou'wester hat — big, facing the player
  const hy = -84 * u;
  // ears with inner shadow
  circle(ctx, -13.2 * u, hy + 1 * u, 3 * u, '#e0a878');
  circle(ctx, 13.2 * u, hy + 1 * u, 3 * u, '#d69c6e');
  circle(ctx, -13.4 * u, hy + 1 * u, 1.5 * u, 'rgba(146,92,58,0.6)');
  circle(ctx, 13.4 * u, hy + 1 * u, 1.5 * u, 'rgba(146,92,58,0.6)');
  // face sphere: warm lamp light left, cool storm shade right
  circle(ctx, 0, hy, 13.6 * u, radial(ctx, -5 * u, hy - 5 * u, 21 * u,
    [[0, '#f7dcbc'], [0.55, '#eec39c'], [0.85, '#dfa97c'], [1, '#c98a5e']]));
  ctx.save();
  ctx.beginPath(); ctx.arc(0, hy, 13.6 * u, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = grad(ctx, -14 * u, 0, 14 * u, 0,
    [[0, 'rgba(255,226,170,0.35)'], [0.6, 'rgba(255,226,170,0)'], [1, 'rgba(70,90,140,0.3)']]);
  ctx.fillRect(-14 * u, hy - 14 * u, 28 * u, 28 * u);
  ctx.restore();
  // forehead worry lines
  ctx.strokeStyle = 'rgba(176,120,80,0.65)'; ctx.lineWidth = 0.85 * u; ctx.lineCap = 'round';
  for (const [wy, ww] of [[-9.8, 7.5], [-8.2, 8.6]]) {
    ctx.beginPath(); ctx.moveTo(-ww * u, hy + wy * u);
    ctx.quadraticCurveTo(0, hy + (wy - 1.1) * u, ww * u, hy + wy * u); ctx.stroke();
  }
  // sweat drops flying off in panic
  ctx.fillStyle = 'rgba(190,230,255,0.95)';
  for (let i = 0; i < 5; i++) {
    const a = -0.6 - i * 0.55 + Math.sin(phase * 4 + i * 2) * 0.12;
    const dx = Math.cos(a) * (17 + (i % 2) * 4) * u, dy = hy + Math.sin(a) * 13 * u;
    ctx.beginPath(); ctx.ellipse(dx, dy, 1.5 * u, 2.4 * u, a + 1.2, 0, Math.PI * 2); ctx.fill();
  }
  // beard: layered grey mass, shadowed under the chin
  ctx.fillStyle = grad(ctx, 0, hy, 0, hy + 17 * u, [[0, '#e2e8ee'], [0.6, '#c3ccd4'], [1, '#93a2ae']]);
  ctx.beginPath();
  ctx.moveTo(-9.5 * u, hy + 1 * u);
  ctx.quadraticCurveTo(-10 * u, hy + 13 * u, 0, hy + 16.5 * u);
  ctx.quadraticCurveTo(10 * u, hy + 13 * u, 9.5 * u, hy + 1 * u);
  ctx.quadraticCurveTo(4 * u, hy + 6.5 * u, 0, hy + 6.5 * u);
  ctx.quadraticCurveTo(-4 * u, hy + 6.5 * u, -9.5 * u, hy + 1 * u);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) { // individual strands, three tones
    const fx = -8.6 + i * 0.7;
    const tones = ['rgba(240,246,250,0.8)', 'rgba(150,165,180,0.75)', 'rgba(105,120,135,0.7)'];
    ctx.strokeStyle = tones[i % 3]; ctx.lineWidth = 0.95 * u;
    ctx.beginPath(); ctx.moveTo(fx * u, hy + (4.6 + Math.abs(fx) * 0.22) * u);
    ctx.quadraticCurveTo((fx + Math.sin(i * 2.3) * 1.1) * u, hy + 11 * u,
      (fx + Math.sin(i * 1.7) * 0.7) * u, hy + (15.6 - Math.abs(fx) * 0.34) * u); ctx.stroke();
  }
  // moustache over the mouth
  ctx.fillStyle = '#dbe2e9';
  ctx.beginPath(); ctx.ellipse(1.6 * u, hy + 4.6 * u, 4.6 * u, 1.9 * u, 0, 0, Math.PI * 2); ctx.fill();
  // nose with bridge highlight + shaded side, weather-reddened cheeks
  circle(ctx, 2.2 * u, hy + 1.5 * u, 2.3 * u, radial(ctx, 1.4 * u, hy + 0.6 * u, 3.6 * u,
    [[0, '#f2c69e'], [1, '#d69c6e']]));
  ctx.strokeStyle = 'rgba(176,120,80,0.7)'; ctx.lineWidth = 0.85 * u;
  ctx.beginPath(); ctx.arc(2.2 * u, hy + 2.4 * u, 1.7 * u, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  circle(ctx, -6.4 * u, hy + 2.6 * u, 2.9 * u, radial(ctx, -6.4 * u, hy + 2.6 * u, 2.9 * u,
    [[0, 'rgba(232,130,110,0.55)'], [1, 'rgba(232,130,110,0)']]));
  circle(ctx, 7.6 * u, hy + 2.6 * u, 2.9 * u, radial(ctx, 7.6 * u, hy + 2.6 * u, 2.9 * u,
    [[0, 'rgba(232,130,110,0.5)'], [1, 'rgba(232,130,110,0)']]));
  for (const ex of [-3.8, 4.8]) {
    // eye socket shade + bag, white, brown iris, pupil, catchlight, lid line
    ctx.fillStyle = 'rgba(190,140,100,0.45)';
    ctx.beginPath(); ctx.ellipse(ex * u, hy - 1.4 * u, 4.1 * u, 3.4 * u, 0, 0, Math.PI * 2); ctx.fill();
    circle(ctx, ex * u, hy - 2.4 * u, 3.7 * u, radial(ctx, ex * u, hy - 3.4 * u, 4.6 * u,
      [[0, '#ffffff'], [1, '#e6ddcf']]));
    circle(ctx, (ex + 1.2) * u, hy - 2.9 * u, 1.95 * u, '#5d3c1e');
    circle(ctx, (ex + 1.2) * u, hy - 2.9 * u, 1.15 * u, INK); // eyes locked on the ship
    circle(ctx, (ex + 1.7) * u, hy - 3.6 * u, 0.5 * u, '#ffffff');
    ctx.strokeStyle = 'rgba(120,80,55,0.85)'; ctx.lineWidth = 1 * u;
    ctx.beginPath(); ctx.arc(ex * u, hy - 2.6 * u, 3.7 * u, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.strokeStyle = 'rgba(176,120,80,0.55)'; ctx.lineWidth = 0.8 * u;
    ctx.beginPath(); ctx.arc(ex * u, hy - 0.6 * u, 3.3 * u, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
  }
  // steep determined brows
  ctx.strokeStyle = '#6e7a86'; ctx.lineWidth = 2.1 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7.2 * u, hy - 8.6 * u); ctx.lineTo(-0.8 * u, hy - 6.4 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8.4 * u, hy - 8.6 * u); ctx.lineTo(2.2 * u, hy - 6.4 * u); ctx.stroke();
  // open shouting mouth in the beard: lips, teeth, tongue, throat shade
  ctx.fillStyle = '#8a4a3a';
  ctx.beginPath(); ctx.ellipse(1.6 * u, hy + 7 * u, 3.7 * u, 4.6 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = radial(ctx, 1.6 * u, hy + 5.6 * u, 5.4 * u, [[0, '#7e3423'], [1, '#3d140c']]);
  ctx.beginPath(); ctx.ellipse(1.6 * u, hy + 7 * u, 3.1 * u, 4 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c96a5e';
  ctx.beginPath(); ctx.ellipse(1.6 * u, hy + 9.9 * u, 1.7 * u, 1.15 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2ecdc';
  ctx.fillRect(-0.4 * u, hy + 4.4 * u, 4 * u, 1.6 * u);
  ctx.fillStyle = 'rgba(150,135,110,0.8)'; ctx.fillRect(1.35 * u, hy + 4.4 * u, 0.5 * u, 1.6 * u);
  // sou'wester: dome + wide brim, longer at back
  ctx.fillStyle = grad(ctx, -14 * u, hy - 16 * u, 14 * u, hy, [[0, '#ffd34d'], [0.55, '#f2b01e'], [1, '#b8770e']]);
  ctx.beginPath(); ctx.arc(0, hy - 7.5 * u, 10.8 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,214,0.8)'; ctx.lineWidth = 1.8 * u; // wet dome sheen
  ctx.beginPath(); ctx.arc(0, hy - 7.5 * u, 9.2 * u, Math.PI * 1.14, Math.PI * 1.52); ctx.stroke();
  ctx.fillStyle = 'rgba(90,52,4,0.4)'; // brim underside shade
  ctx.beginPath(); ctx.ellipse(0, hy - 6.4 * u, 16.5 * u, 3.2 * u, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = grad(ctx, -16 * u, 0, 16 * u, 0, [[0, '#f7bc26'], [0.6, '#eaa51a'], [1, '#c47f12']]);
  ctx.beginPath();
  ctx.ellipse(0, hy - 7.2 * u, 16.5 * u, 3.4 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,214,0.75)'; ctx.lineWidth = 1.3 * u;
  ctx.beginPath(); ctx.ellipse(0, hy - 7.2 * u, 16 * u, 3.1 * u, 0, Math.PI * 1.08, Math.PI * 1.55); ctx.stroke();
  for (let i = 0; i < 9; i++) // rain beading on the brim
    circle(ctx, (-14 + rnd(i * 4.3) * 28) * u, (hy - 8.6 + rnd(i * 6.1) * 2.6) * u,
      (0.5 + rnd(i) * 0.6) * u, 'rgba(255,250,230,0.65)');
  ctx.strokeStyle = 'rgba(90,52,4,0.6)'; ctx.lineWidth = 1.2 * u;
  ctx.beginPath(); ctx.ellipse(0, hy - 7.2 * u, 16.5 * u, 3.4 * u, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5d3c10'; ctx.fillRect(-10.8 * u, hy - 10.4 * u, 21.6 * u, 2.6 * u);
  // chin strap + rain drips off brim
  ctx.strokeStyle = 'rgba(93,60,16,0.85)'; ctx.lineWidth = 1.2 * u;
  ctx.beginPath(); ctx.moveTo(-11 * u, hy - 4 * u); ctx.quadraticCurveTo(-8 * u, hy + 7 * u, -3 * u, hy + 8.5 * u); ctx.stroke();
  ctx.strokeStyle = 'rgba(180,220,250,0.85)'; ctx.lineWidth = 1.4 * u;
  for (const dx of [-15, 14.5]) {
    const drip = ((phase * 0.7 + (dx > 0 ? 0.4 : 0)) % 1) * 7;
    ctx.beginPath(); ctx.moveTo(dx * u, hy - 3 * u + drip * u); ctx.lineTo(dx * u, hy + 1 * u + drip * u); ctx.stroke();
  }
  ctx.restore();
}

export function drawKeyIcon(ctx, x, y, s, color = BRASS) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-s * 0.32, 0, s * 0.3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-s * 0.05, 0); ctx.lineTo(s * 0.62, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.42, 0); ctx.lineTo(s * 0.42, s * 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.62, 0); ctx.lineTo(s * 0.62, s * 0.38); ctx.stroke();
  ctx.restore();
}

export function drawPadlock(ctx, x, y, s, open, label) {
  // Giant padlock centred at x,y; s = body width.
  const bw = s, bh = s * 0.82;
  // shackle
  ctx.strokeStyle = '#aeb9c4'; ctx.lineWidth = s * 0.17; ctx.lineCap = 'round';
  ctx.beginPath();
  if (open) ctx.arc(x - s * 0.18, y - bh * 0.52, s * 0.3, Math.PI * 1.05, Math.PI * 2.15);
  else ctx.arc(x, y - bh * 0.5, s * 0.3, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  if (open) ctx.arc(x - s * 0.18, y - bh * 0.52, s * 0.3, Math.PI * 1.15, Math.PI * 1.7);
  else ctx.arc(x, y - bh * 0.5, s * 0.3, Math.PI * 1.08, Math.PI * 1.62);
  ctx.stroke();
  // body
  const body = grad(ctx, x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2,
    open ? [[0, '#e8c56a'], [0.5, '#c9973f'], [1, '#9a6f24']]
         : [[0, '#f0cd72'], [0.5, '#d9a83e'], [1, '#a8781f']]);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, x - bw / 2 + 3, y - bh / 2 + 5, bw, bh, s * 0.14); ctx.fill();
  rr(ctx, x - bw / 2, y - bh / 2, bw, bh, s * 0.14); ctx.fillStyle = body; ctx.fill();
  ctx.save(); rr(ctx, x - bw / 2, y - bh / 2, bw, bh, s * 0.14); ctx.clip();
  for (let i = 0; i < 26; i++) { // brushed-metal horizontal streaks
    const ly = y - bh / 2 + rnd(i * 3.9 + x) * bh;
    ctx.strokeStyle = i % 2 ? 'rgba(255,240,200,0.16)' : 'rgba(110,79,30,0.16)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(x - bw / 2, ly); ctx.lineTo(x + bw / 2, ly + (rnd(i) - 0.5) * 4); ctx.stroke();
  }
  grain(ctx, x - bw / 2, y + bh * 0.18, bw, bh * 0.32, Math.round(s * 0.32), x, 0.3); // grime low
  dampStreaks(ctx, x - bw / 2, y - bh / 2, bw, bh * 0.8, 5, x + 9, 'rgba(120,70,30,'); // rust weeps
  ctx.fillStyle = grad(ctx, 0, y - bh / 2, 0, y + bh / 2,
    [[0, 'rgba(255,246,214,0.4)'], [0.25, 'rgba(255,246,214,0)'], [1, 'rgba(60,40,8,0.35)']]);
  ctx.fillRect(x - bw / 2, y - bh / 2, bw, bh);
  ctx.restore();
  ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 3;
  rr(ctx, x - bw / 2, y - bh / 2, bw, bh, s * 0.14); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.65)'; ctx.lineWidth = 2; // top bevel light
  ctx.beginPath(); ctx.moveTo(x - bw / 2 + s * 0.14, y - bh / 2 + 2);
  ctx.lineTo(x + bw / 2 - s * 0.14, y - bh / 2 + 2); ctx.stroke();
  rr(ctx, x - bw / 2 + 6, y - bh / 2 + 6, bw - 12, bh - 12, s * 0.1);
  ctx.strokeStyle = 'rgba(110,79,30,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, x - bw / 2 + 7.5, y - bh / 2 + 7.5, bw - 15, bh - 15, s * 0.1);
  ctx.strokeStyle = 'rgba(255,240,200,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  // keyhole with machined rim: highlight below, shadow above
  circle(ctx, x, y - bh * 0.08 + 2, s * 0.145, 'rgba(255,240,200,0.55)');
  circle(ctx, x, y - bh * 0.08, s * 0.13, radial(ctx, x, y - bh * 0.12, s * 0.16,
    [[0, '#120c04'], [1, '#3a2a12']]));
  poly(ctx, [[x - s * 0.07, y], [x + s * 0.07, y], [x + s * 0.11, y + bh * 0.3], [x - s * 0.11, y + bh * 0.3]], '#241806');
  ctx.strokeStyle = 'rgba(255,240,200,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x - s * 0.1, y + bh * 0.3); ctx.lineTo(x + s * 0.1, y + bh * 0.3); ctx.stroke();
  for (const [rx, ry] of [[-0.38, -0.32], [0.38, -0.32], [-0.38, 0.32], [0.38, 0.32]]) {
    rivet(ctx, x + rx * bw, y + ry * bh, Math.max(2, s * 0.034), '#a87c34');
  }
  if (open) {
    circle(ctx, x + bw * 0.34 + 2, y + bh * 0.34 + 3, s * 0.21, 'rgba(0,0,0,0.35)');
    circle(ctx, x + bw * 0.34, y + bh * 0.34, s * 0.21, radial(ctx,
      x + bw * 0.34 - s * 0.07, y + bh * 0.34 - s * 0.07, s * 0.34,
      [[0, '#57c47e'], [0.6, '#2e9e5b'], [1, '#1d6e3e']]));
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + bw * 0.34, y + bh * 0.34, s * 0.21, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.09; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + bw * 0.34 - s * 0.11, y + bh * 0.34);
    ctx.lineTo(x + bw * 0.34 - s * 0.03, y + bh * 0.34 + s * 0.09);
    ctx.lineTo(x + bw * 0.34 + s * 0.13, y + bh * 0.34 - s * 0.11);
    ctx.stroke();
  }
  if (label) text(ctx, label, x, y + bh / 2 + 17, 17, CREAM, 'center', '800');
}

// ---------- the lamp room (cover + playable room) ----------
// Layout: chart top-left, Fresnel lens left, arched storm window centre,
// keeper centre, iron door with 3 giant padlocks + keypad right.
export const LAYOUT = {
  lens: { x: 178, y: 402, r: 100 },
  door: { x: 918, y: 122, w: 348, h: SCENE_BOTTOM - 122 },
  keypad: { x: 1002, y: 406, w: 200, h: 172 },
  chart: { x: 18, y: 96, w: 376, h: 148 },
  keeper: { x: 600, feet: SCENE_BOTTOM - 2, h: 466 },
  window: { x: 382, y: 100, w: 528, h: 386 },
};

function drawWall(ctx, brightness) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_BOTTOM, [[0, '#274b5e'], [0.6, '#1b3a4c'], [1, '#122b3a']]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  // stone courses: varied blocks with bevel light, cracks, damp stains
  for (let row = 0; row * 54 < SCENE_BOTTOM; row++) {
    const y = row * 54;
    for (let col = -1; col < 10; col++) {
      const x = col * 140 + (row % 2) * 70;
      const v = rnd(row * 31 + col * 7);
      ctx.fillStyle = `rgba(${38 + v * 26},${72 + v * 30},${92 + v * 34},0.55)`;
      ctx.fillRect(x + 2, y + 2, 136, 50);
      ctx.fillStyle = 'rgba(255,230,190,0.07)';
      ctx.fillRect(x + 2, y + 2, 136, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 2, y + 46, 136, 6);
      if (v > 0.72) { // damp stain
        ctx.fillStyle = 'rgba(10,30,40,0.35)';
        ctx.beginPath(); ctx.ellipse(x + 40 + v * 60, y + 30, 26, 15, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      if (v < 0.2) { // crack
        ctx.strokeStyle = 'rgba(8,20,30,0.6)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x + 30 + v * 200, y + 4);
        ctx.lineTo(x + 44 + v * 200, y + 22); ctx.lineTo(x + 36 + v * 200, y + 40); ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let y = 54; y < SCENE_BOTTOM; y += 54) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  // ceiling oak beams
  for (const bx of [60, 420, 780, 1120]) {
    ctx.fillStyle = grad(ctx, bx, 0, bx + 34, 0, [[0, '#4a3423'], [0.5, '#6e4f2a'], [1, '#33241a']]);
    ctx.fillRect(bx, 0, 34, 96);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(bx, 88, 34, 8);
  }
  // warm wash from the lamp, scaled by oil
  ctx.fillStyle = radial(ctx, LAYOUT.lens.x, LAYOUT.lens.y, 760, [
    [0, `rgba(255,186,84,${0.34 * brightness})`],
    [0.55, `rgba(255,160,60,${0.13 * brightness})`],
    [1, 'rgba(255,150,50,0)'],
  ]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  // floor planks + warm pool
  ctx.fillStyle = grad(ctx, 0, 540, 0, SCENE_BOTTOM, [[0, '#4a3423'], [1, '#33241a']]);
  ctx.fillRect(0, 540, W, SCENE_BOTTOM - 540);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 92) { ctx.beginPath(); ctx.moveTo(x, 540); ctx.lineTo(x - 26, SCENE_BOTTOM); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 574); ctx.lineTo(W, 574); ctx.stroke();
  ctx.fillStyle = radial(ctx, 300, 592, 420, [
    [0, `rgba(255,190,90,${0.3 * brightness})`], [1, 'rgba(255,180,80,0)'],
  ]);
  ctx.save(); ctx.translate(300, 592); ctx.scale(1, 0.24);
  ctx.beginPath(); ctx.arc(0, 0, 420, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function drawWindow(ctx, state, brightness) {
  const { x, y, w, h } = LAYOUT.window;
  const phase = state.phase;
  ctx.save();
  // arched clip
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 120);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 120);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.clip();
  drawStormSea(ctx, x, y, w, h, phase);
  // beam sweeping out to the ship
  const sweep = Math.sin(phase * 0.55) * 26;
  drawBeam(ctx, LAYOUT.lens.x + 60, LAYOUT.lens.y - 30, x + w * 0.78, y + h * 0.52 + sweep, 96, 1);
  drawRocks(ctx, x + w * 0.66, y + h * 0.92, 185, phase);
  drawShip(ctx, x + w * 0.74, y + h * 0.6, 318, phase);
  // lightning fork, flickering with phase
  const boltA = 0.55 + 0.45 * Math.abs(Math.sin(phase * 2.7));
  ctx.strokeStyle = `rgba(235,245,255,${boltA})`; ctx.lineWidth = 3.4; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(180,220,255,0.9)'; ctx.shadowBlur = 16;
  ctx.beginPath();
  let bx2 = x + w * 0.2, by2 = y + 18; ctx.moveTo(bx2, by2);
  for (const [dx, dy] of [[16, 44], [-12, 30], [20, 52], [-8, 34], [14, 46]]) {
    bx2 += dx; by2 += dy; ctx.lineTo(bx2, by2);
  }
  ctx.stroke(); ctx.shadowBlur = 0;
  ctx.strokeStyle = `rgba(235,245,255,${boltA * 0.7})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.2 + 24, y + 92); ctx.lineTo(x + w * 0.2 + 52, y + 128); ctx.stroke();
  // gulls wheeling in the storm (the 8 of the keepers' count)
  ctx.strokeStyle = 'rgba(235,246,255,0.92)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = x + 60 + i * 88 + Math.sin(phase * 1.4 + i * 2.1) * 14;
    const gy = y + 62 + (i % 3) * 34 + Math.cos(phase * 1.8 + i) * 7;
    const flap = Math.sin(phase * 7 + i * 1.9) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 17, gy + flap); ctx.quadraticCurveTo(gx - 6, gy - 7, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 7, gx + 17, gy + flap); ctx.stroke();
    circle(ctx, gx, gy + 1, 3.4, 'rgba(235,246,255,0.95)');
  }
  // rain streaks outside
  ctx.strokeStyle = 'rgba(190,225,255,0.5)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const rx = x + rnd(i * 3 + 1) * w;
    const ry = y + ((rnd(i * 7 + 2) + phase * 0.55) % 1) * h;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22); ctx.stroke();
  }
  // droplets on the glass
  for (let i = 0; i < 60; i++) {
    const dx = x + rnd(i * 11 + 5) * w, dy = y + rnd(i * 13 + 9) * h;
    const dr = 2 + rnd(i * 17) * 3.6;
    circle(ctx, dx, dy, dr, 'rgba(200,232,255,0.4)');
    circle(ctx, dx - dr * 0.3, dy - dr * 0.3, dr * 0.36, 'rgba(255,255,255,0.85)');
    if (i % 5 === 0) { // a droplet running down
      ctx.strokeStyle = 'rgba(200,232,255,0.45)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 2, dy + 26 + rnd(i) * 30); ctx.stroke();
    }
  }
  // a wave smashing the glass: crest silhouette + foam burst
  ctx.beginPath(); ctx.moveTo(x, y + h);
  for (let px = 0; px <= w; px += 10) {
    const wy = y + h - 34 - Math.abs(Math.sin(px / 68 + phase * 1.4)) * 58
      - Math.sin(px / 23 + phase * 2.2) * 10;
    ctx.lineTo(x + px, wy);
  }
  ctx.lineTo(x + w, y + h); ctx.closePath();
  ctx.fillStyle = 'rgba(16,74,104,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(240,252,255,0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let px = 0; px <= w; px += 10) {
    const wy = y + h - 34 - Math.abs(Math.sin(px / 68 + phase * 1.4)) * 58
      - Math.sin(px / 23 + phase * 2.2) * 10;
    if (px === 0) ctx.moveTo(x + px, wy); else ctx.lineTo(x + px, wy);
  }
  ctx.stroke();
  for (let i = 0; i < 40; i++) {
    const sx = x + rnd(i * 23 + 6) * w;
    const sy = y + h - 40 - Math.abs(Math.sin(phase * 2 + i * 1.1)) * 92 - rnd(i * 5) * 26;
    circle(ctx, sx, sy, 2.6 + rnd(i * 3) * 5, 'rgba(240,252,255,0.9)');
  }
  // wave spray bursting against the glass bottom
  for (let i = 0; i < 26; i++) {
    const sx = x + rnd(i * 19 + 4) * w;
    const sy = y + h - Math.abs(Math.sin(phase * 1.8 + i * 1.3)) * 46 - rnd(i * 7) * 18;
    circle(ctx, sx, sy, 2.4 + rnd(i * 3) * 4, 'rgba(238,250,255,0.75)');
  }
  ctx.restore();
  // iron arch frame + mullions + rivets
  ctx.strokeStyle = '#20313f'; ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 120);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 120);
  ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,190,215,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + h); ctx.lineTo(x - 6, y + 120);
  ctx.quadraticCurveTo(x - 6, y - 6, x + w / 2, y - 6);
  ctx.quadraticCurveTo(x + w + 6, y - 6, x + w + 6, y + 120);
  ctx.lineTo(x + w + 6, y + h); ctx.stroke();
  ctx.strokeStyle = 'rgba(32,49,63,0.9)'; ctx.lineWidth = 9;
  for (const fx of [0.33, 0.66]) {
    ctx.beginPath(); ctx.moveTo(x + w * fx, y + 26); ctx.lineTo(x + w * fx, y + h); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.52); ctx.lineTo(x + w, y + h * 0.52); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI - (i / 10) * Math.PI;
    circle(ctx, x + w / 2 + Math.cos(a) * (w / 2 - 2), y + 118 - Math.sin(a) * 112, 4, '#7d93a8');
  }
  // sill + telescope resting on it
  ctx.fillStyle = '#2c2118'; ctx.fillRect(x - 14, y + h, w + 28, 14);
  ctx.save(); ctx.translate(x + w - 66, y + h - 8); ctx.rotate(-0.32);
  ctx.fillStyle = BRASS; rr(ctx, -34, -7, 68, 14, 6); ctx.fill();
  ctx.fillStyle = '#6e4f1e'; rr(ctx, 22, -9, 14, 18, 4); ctx.fill();
  ctx.restore();
}

function drawChart(ctx) {
  // The code is part of the room: four brass plaques riveted to an oak
  // beam, engraved by keepers past — 7 flashes, 3 bells, 8 gulls, 1 rock.
  const { x, y, w } = LAYOUT.chart;
  // oak beam with iron straps
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(x - 4, y + 10, w + 14, 30);
  ctx.fillStyle = grad(ctx, x, y, x, y + 34, [[0, '#7a5830'], [0.5, '#5d4226'], [1, '#3a2a18']]);
  rr(ctx, x - 8, y, w + 16, 34, 6); ctx.fill();
  ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(40,26,12,0.55)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + 6, y + 8 + i * 7);
    ctx.bezierCurveTo(x + w * 0.3, y + 5 + i * 7, x + w * 0.7, y + 11 + i * 7, x + w - 6, y + 8 + i * 7); ctx.stroke();
  }
  for (const sx of [x + 18, x + w - 30]) {
    ctx.fillStyle = '#20313f'; ctx.fillRect(sx, y - 2, 12, 38);
    circle(ctx, sx + 6, y + 8, 3, '#8fa9bd'); circle(ctx, sx + 6, y + 26, 3, '#8fa9bd');
  }
  text(ctx, 'KEEPERS\' COUNT', x + w / 2, y + 18, 16, '#e8cf9e', 'center', '900');
  const digits = ['7', '3', '8', '1'];
  const labels = ['FLASHES', 'BELLS', 'GULLS', 'ROCK'];
  digits.forEach((d, i) => {
    const px = x + 6 + i * 94, py = y + 48, pw = 86, ph = 108;
    const sway = Math.sin(i * 1.7) * 0.02;
    ctx.save(); ctx.translate(px + pw / 2, y + 34); ctx.rotate(sway); ctx.translate(-pw / 2, 0);
    // chains
    ctx.strokeStyle = '#31465a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(12, 14); ctx.moveTo(pw - 12, 0); ctx.lineTo(pw - 12, 14); ctx.stroke();
    // brass plaque with engraved digit
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, 4, 18, pw, ph, 9); ctx.fill();
    ctx.fillStyle = grad(ctx, 0, 14, pw, 14 + ph, [[0, '#e8c56a'], [0.5, '#c9973f'], [1, '#9a6f24']]);
    rr(ctx, 0, 14, pw, ph, 9); ctx.fill();
    ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 3; ctx.stroke();
    rr(ctx, 6, 20, pw - 12, ph - 12, 7);
    ctx.strokeStyle = 'rgba(110,79,30,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); rr(ctx, 0, 14, pw, ph, 9); ctx.clip();
    grain(ctx, 0, 14, pw, ph, 60, i * 37 + 5, 0.22); // aged patina
    grain(ctx, 0, 14, pw, ph * 0.5, 26, i * 53 + 9, 0.2, true);
    ctx.fillStyle = grad(ctx, 0, 14, pw, 14 + ph,
      [[0, 'rgba(255,246,214,0.35)'], [0.4, 'rgba(255,246,214,0)'], [1, 'rgba(60,40,8,0.3)']]);
    ctx.fillRect(0, 14, pw, ph);
    ctx.restore();
    for (const [rx, ry] of [[11, 25], [pw - 11, 25], [11, 14 + ph - 11], [pw - 11, 14 + ph - 11]]) {
      rivet(ctx, rx, ry, 3.4, '#a87c34');
    }
    text(ctx, d, pw / 2 + 2, 66, 74, 'rgba(255,240,200,0.75)', 'center', '900', 'Georgia, serif');
    text(ctx, d, pw / 2, 64, 74, '#5d2f10', 'center', '900', 'Georgia, serif');
    text(ctx, labels[i], pw / 2, 106, 14, '#5d3c10', 'center', '900');
    ctx.restore();
    if (i < 3) text(ctx, '-', px + pw + 4, y + 104, 32, '#ffd98a', 'center', '900');
  });
}

function drawLensAssembly(ctx, state, brightness) {
  const { x, y, r } = LAYOUT.lens;
  const phase = state.phase;
  // pedestal cabinet + columns
  ctx.fillStyle = grad(ctx, x - 92, 0, x + 92, 0, [[0, '#3a2a18'], [0.5, '#5d4226'], [1, '#33241a']]);
  rr(ctx, x - 92, y + r - 6, 184, SCENE_BOTTOM - (y + r - 6), 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 70, y + r + 26, 140, 8);
  // oil gauge on the cabinet: needle + litres, the reserve made visible
  const gx = x - 44, gy = y + r + 74;
  circle(ctx, gx, gy, 34, '#fdf3d8');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(gx, gy, 34, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI * 0.75 + (i / 4) * Math.PI * 1.5;
    ctx.strokeStyle = i === 0 ? '#b3311f' : '#6e4f1e'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx + Math.cos(a) * 25, gy + Math.sin(a) * 25);
    ctx.lineTo(gx + Math.cos(a) * 31, gy + Math.sin(a) * 31); ctx.stroke();
  }
  const frac = Math.max(0, Math.min(1, state.oilLitres / 7.2));
  const na = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = '#b3311f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * 27, gy + Math.sin(na) * 27); ctx.stroke();
  circle(ctx, gx, gy, 4.5, INK);
  text(ctx, 'OIL', gx, gy + 20, 13, '#6e4f1e', 'center', '900');
  text(ctx, oilText(state.oilLitres), x + 30, gy - 6, 28, '#ffd98a', 'center', '900');
  text(ctx, 'LEFT', x + 30, gy + 20, 14, '#e8cf9e', 'center', '800');
  // glass oil tank: amber level visibly dropping with the reserve
  const tx2 = x + 62, ty2 = y + r + 30, tw2 = 30, th2 = 104;
  ctx.fillStyle = 'rgba(190,225,240,0.28)'; rr(ctx, tx2, ty2, tw2, th2, 9); ctx.fill();
  const lvl = Math.max(0, Math.min(1, state.oilLitres / 7.2));
  ctx.fillStyle = grad(ctx, tx2, ty2 + th2 * (1 - lvl), tx2, ty2 + th2, [[0, '#ffb43a'], [1, '#c46a10']]);
  rr(ctx, tx2 + 3, ty2 + th2 * (1 - lvl) + 3, tw2 - 6, th2 * lvl - 6, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  ctx.beginPath(); ctx.ellipse(tx2 + tw2 / 2, ty2 + th2 * (1 - lvl) + 4, tw2 / 2 - 4, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3.5; rr(ctx, tx2, ty2, tw2, th2, 9); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,214,0.8)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(tx2 + tw2 - 9, ty2 + th2 * i / 4);
    ctx.lineTo(tx2 + tw2 - 3, ty2 + th2 * i / 4); ctx.stroke();
  }
  ctx.fillStyle = BRASS; ctx.fillRect(tx2 + 8, ty2 - 9, tw2 - 16, 10);
  // drive belt from pedestal to the crank wheel
  ctx.strokeStyle = 'rgba(58,42,18,0.85)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + 88, y + 96); ctx.lineTo(x + 262, y + 88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 88, y + 140); ctx.lineTo(x + 262, y + 150); ctx.stroke();
  // crank wheel the keeper turns
  const kx = x + 262, ky = y + 118, kr = 42;
  ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(kx, ky, kr, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) {
    const a = phase * 2.6 + (i * Math.PI) / 2;
    ctx.beginPath(); ctx.moveTo(kx, ky);
    ctx.lineTo(kx + Math.cos(a) * kr, ky + Math.sin(a) * kr); ctx.stroke();
  }
  circle(ctx, kx, ky, 10, BRASS);
  const ha = phase * 2.6;
  circle(ctx, kx + Math.cos(ha) * kr, ky + Math.sin(ha) * kr, 9, '#5d3c10');
  // support arms + lens
  ctx.strokeStyle = '#4a3512'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 60, y + r + 4); ctx.lineTo(x - r + 16, y + 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 60, y + r + 4); ctx.lineTo(x + r - 16, y + 40); ctx.stroke();
  drawLens(ctx, x, y, r, brightness, phase);
}

function drawDoor(ctx, state) {
  const { x, y, w, h } = LAYOUT.door;
  // iron door slab
  ctx.fillStyle = grad(ctx, x, y, x + w, y, [[0, '#31465a'], [0.5, '#3e5a72'], [1, '#26394c']]);
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#16242f'; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = 'rgba(170,200,225,0.35)'; ctx.lineWidth = 3;
  rr(ctx, x + 16, y + 16, w - 32, h - 32, 10); ctx.stroke();
  // rivets + hinges + cross bars
  for (let i = 0; i < 7; i++) {
    circle(ctx, x + 22, y + 34 + i * (h - 68) / 6, 5, '#8fa9bd');
    circle(ctx, x + w - 22, y + 34 + i * (h - 68) / 6, 5, '#8fa9bd');
  }
  ctx.fillStyle = '#1d2f3f';
  ctx.fillRect(x, y + 150, w, 20); ctx.fillRect(x, y + 252, w, 20);
  // three giant padlocks in a row
  const locks = [
    { open: state.doorLocks.key, label: 'BRASS KEY' },
    { open: state.doorLocks.lens, label: 'LENS GEAR' },
    { open: state.doorLocks.code, label: 'CODE 7381' },
  ];
  locks.forEach((lock, i) => {
    drawPadlock(ctx, x + 64 + i * 112, y + 208, 106, lock.open, lock.label);
  });
  const left = 3 - doorLocksOpen(state);
  if (left > 0) {
    const label = left === 1 ? '1 LOCK LEFT' : `${left} LOCKS LEFT`;
    ctx.fillStyle = '#b3311f'; rr(ctx, x + w / 2 - 92, y + 52, 184, 42, 21); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, label, x + w / 2, y + 74, 25, '#ffffff', 'center', '900');
  } else {
    ctx.fillStyle = '#2e9e5b'; rr(ctx, x + w / 2 - 92, y + 52, 184, 42, 21); ctx.fill();
    text(ctx, 'DOOR OPEN', x + w / 2, y + 74, 25, '#ffffff', 'center', '900');
  }
  // giant keypad on the door, half-entered at the climax
  const k = LAYOUT.keypad;
  ctx.fillStyle = grad(ctx, k.x, k.y, k.x, k.y + k.h, [[0, '#8a5a20'], [1, '#5d3c10']]);
  rr(ctx, k.x, k.y, k.w, k.h, 14); ctx.fill();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#0d2b3a'; rr(ctx, k.x + 14, k.y + 12, k.w - 28, 50, 8); ctx.fill();
  const entry = state.keypadOpen || state.staged ? (state.keypadEntry || '738') : '----';
  const shown = state.doorLocks.code ? '7381 ✓' : `${entry}${'·'.repeat(Math.max(0, 4 - entry.length))}`;
  text(ctx, shown, k.x + k.w / 2, k.y + 36, 42, '#7fe8c9', 'center', '900', 'Courier New, monospace');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];
  keys.forEach((key, i) => {
    const kx = k.x + 18 + (i % 3) * 58, ky = k.y + 66 + Math.floor(i / 3) * 26;
    circle(ctx, kx + 20, ky + 11, 15, '#fdf3d8');
    text(ctx, key, kx + 20, ky + 12, 19, INK, 'center', '900');
  });
  text(ctx, 'FINAL LOCK', x + w / 2, k.y + k.h + 17, 18, '#ffd98a', 'center', '900');
}

function drawStairsAndProps(ctx, state) {
  // Spiral stair curving down behind the keeper (left of the door)
  ctx.save();
  // curved flight descending to the floors below
  for (let i = 0; i < 6; i++) {
    const sx = 742 + i * 30, sy = 486 + i * 21;
    ctx.fillStyle = i % 2 ? '#5d4226' : '#6e4f2a';
    poly(ctx, [[sx, sy], [sx + 64, sy + 10], [sx + 64, sy + 24], [sx, sy + 14]], ctx.fillStyle);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 64, sy + 10); ctx.stroke();
  }
  ctx.strokeStyle = BRASS; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(736, 448);
  ctx.quadraticCurveTo(836, 486, 928, 556); ctx.stroke();
  ctx.lineWidth = 4.5;
  for (let i = 0; i < 5; i++) {
    const bx = 752 + i * 42, by = 462 + i * 20;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 6, by + 52); ctx.stroke();
  }
  ctx.restore();
  // crate + oil cans bottom-left, desk edge
  ctx.fillStyle = '#6e4f2a'; rr(ctx, 330, 540, 96, 72, 6); ctx.fill();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(330, 540); ctx.lineTo(426, 612); ctx.moveTo(426, 540); ctx.lineTo(330, 612); ctx.stroke();
  for (const [cx, s] of [[452, 1], [492, 0.8]]) {
    ctx.fillStyle = '#8a5a20'; rr(ctx, cx, 612 - 52 * s, 34 * s, 52 * s, 6); ctx.fill();
    ctx.fillStyle = BRASS; ctx.fillRect(cx + 11 * s, 612 - 62 * s, 12 * s, 11 * s);
    text(ctx, 'OIL', cx + 17 * s, 612 - 24 * s, 15 * s + 3, '#ffe9b0', 'center', '900');
  }
}

function drawProps(ctx, state, brightness) {
  const phase = state.phase;
  // hanging oil lantern, swinging, warm pool
  const lx = 452, ly = 118 + Math.sin(phase * 1.3) * 3;
  ctx.strokeStyle = '#20313f'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(446, 0); ctx.lineTo(lx, ly - 26); ctx.stroke();
  circle(ctx, lx, ly, 74, radial(ctx, lx, ly, 74, [
    [0, `rgba(255,196,92,${0.4 * brightness})`], [1, 'rgba(255,180,80,0)']]));
  ctx.fillStyle = '#20313f'; rr(ctx, lx - 15, ly - 26, 30, 10, 4); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,0.92)'; rr(ctx, lx - 12, ly - 16, 24, 34, 7); ctx.fill();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.ellipse(lx, ly + 2, 6, 11, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#20313f'; ctx.lineWidth = 3; rr(ctx, lx - 12, ly - 16, 24, 34, 7); ctx.stroke();
  ctx.fillStyle = '#20313f'; rr(ctx, lx - 15, ly + 18, 30, 9, 4); ctx.fill();
  // ship's bell on a bracket by the door (the 3 of the count), swinging
  ctx.strokeStyle = '#20313f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(912, 300); ctx.lineTo(868, 300); ctx.stroke();
  ctx.save(); ctx.translate(868, 300); ctx.rotate(Math.sin(phase * 2.2) * 0.16);
  ctx.fillStyle = grad(ctx, -20, 0, 20, 0, [[0, '#e8c56a'], [0.5, '#c9973f'], [1, '#8a5a20']]);
  ctx.beginPath(); ctx.moveTo(-7, 4); ctx.quadraticCurveTo(-20, 26, -22, 40);
  ctx.lineTo(22, 40); ctx.quadraticCurveTo(20, 26, 7, 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#6e4f1e'; ctx.fillRect(-23, 38, 46, 7);
  circle(ctx, 0, 50, 5.5, '#3a2a12');
  ctx.restore();
  // barometer + rope coil + spare sou'wester on wall pegs (right of window)
  circle(ctx, 892, 168, 27, '#fdf3d8');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(892, 168, 27, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#b3311f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(892, 168); ctx.lineTo(892 - 17, 168 - 12); ctx.stroke(); // falling: storm
  text(ctx, 'STORM', 892, 186, 10.5, '#6e4f1e', 'center', '900');
  ctx.strokeStyle = '#a97e3f'; ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(896, 248, 20 - i * 5.5, 0, Math.PI * 2); ctx.stroke(); }
  // books + jar on the lens pedestal shoulder
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ['#7e2f26', '#2b6a8a', '#c9973f'][i];
    ctx.fillRect(96 + i * 14, 438, 11, 30);
  }
  ctx.fillStyle = 'rgba(190,225,240,0.8)'; rr(ctx, 142, 442, 15, 26, 5); ctx.fill();
  ctx.fillStyle = BRASS; ctx.fillRect(145, 436, 9, 7);
  // barrels + rolled charts bottom-right of stairs
  for (const [bx, bs] of [[872, 1], [916, 0.82]]) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(bx + 24 * bs, SCENE_BOTTOM - 2, 30 * bs, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = grad(ctx, bx, 0, bx + 48 * bs, 0, [[0, '#5d4226'], [0.5, '#7a5830'], [1, '#46301c']]);
    rr(ctx, bx, SCENE_BOTTOM - 66 * bs, 48 * bs, 66 * bs, 10 * bs); ctx.fill();
    ctx.strokeStyle = '#20313f'; ctx.lineWidth = 4;
    for (const fy of [0.22, 0.55, 0.86]) {
      ctx.beginPath(); ctx.moveTo(bx + 2, SCENE_BOTTOM - 66 * bs + fy * 66 * bs);
      ctx.lineTo(bx + 48 * bs - 2, SCENE_BOTTOM - 66 * bs + fy * 66 * bs); ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(756, SCENE_BOTTOM - 8); ctx.rotate(-0.3);
  ctx.fillStyle = '#f0dcb2'; rr(ctx, -8, -96, 17, 96, 8); ctx.fill();
  ctx.fillStyle = '#b3311f'; ctx.fillRect(-8, -58, 17, 9);
  ctx.restore();
  // dust motes drifting in the lens light
  for (let i = 0; i < 34; i++) {
    const t = rnd(i * 13 + 2);
    const dx = 240 + t * 560 + Math.sin(phase * 0.7 + i) * 9;
    const dy = 300 + (rnd(i * 17 + 5) - 0.5) * (60 + t * 190) + Math.cos(phase * 0.5 + i * 2) * 7;
    circle(ctx, dx, dy, 1.6 + rnd(i) * 2, `rgba(255,226,160,${0.5 * brightness})`);
  }
}

export function drawLampRoom(ctx, state, cover) {
  const brightness = lampBrightness(state);
  drawWall(ctx, brightness);
  drawWindow(ctx, state, brightness);
  drawProps(ctx, state, brightness);
  drawStairsAndProps(ctx, state);
  drawChart(ctx);
  drawDoor(ctx, state);
  drawLensAssembly(ctx, state, brightness);
  // keeper large, centre, animated pose
  drawKeeper(ctx, LAYOUT.keeper.x, LAYOUT.keeper.feet, LAYOUT.keeper.h, state.pose, state.phase);
  // dimming as oil runs out (visual price of every light)
  const dim = (1 - brightness) * 0.34;
  if (dim > 0.01) { ctx.fillStyle = `rgba(6,14,28,${dim})`; ctx.fillRect(0, 0, W, SCENE_BOTTOM); }
  // vignette
  ctx.fillStyle = radial(ctx, W / 2, 300, 820, [[0.62, 'rgba(0,0,0,0)'], [1, 'rgba(4,10,20,0.42)']]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);

  if (cover) {
    // Title top-left, ship clock top-right
    ctx.fillStyle = 'rgba(8,22,36,0.72)'; rr(ctx, 14, 12, 560, 78, 14); ctx.fill();
    text(ctx, 'THE LAST LIGHT', 34, 44, 52, '#fff3d6', 'left', '900', 'Georgia, serif');
    text(ctx, 'TOMAS THE KEEPER · LOCKED IN THE LAMP ROOM', 36, 76, 16.5, '#ffd98a', 'left', '800');
    ctx.fillStyle = '#b3311f'; rr(ctx, 1012, 10, 254, 82, 16); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5; ctx.stroke();
    text(ctx, formatClock(state.timeLeft), 1139, 44, 54, '#ffffff', 'center', '900');
    text(ctx, 'SHIP ON THE ROCKS IN', 1139, 79, 15, '#ffe9b0', 'center', '900');
  } else {
    // playable room: slim status bar + message + hotspot labels
    ctx.fillStyle = 'rgba(8,22,36,0.85)'; ctx.fillRect(0, 0, W, 54);
    text(ctx, 'THE LAST LIGHT', 22, 28, 27, '#fff3d6', 'left', '900', 'Georgia, serif');
    text(ctx, state.objective, 330, 28, 20, '#ffd98a', 'left', '800');
    text(ctx, `OIL ${oilText(state.oilLitres)}`, 986, 28, 24, '#ffd98a', 'right', '900');
    ctx.fillStyle = '#b3311f'; rr(ctx, 1006, 7, 140, 40, 10); ctx.fill();
    text(ctx, formatClock(state.timeLeft), 1076, 28, 30, '#ffffff', 'center', '900');
    text(ctx, 'H hint · C logbook · M tower · F fast spin', 1262, 28, 15, '#bcd6e8', 'right', '700');
    if (state.message) {
      ctx.fillStyle = 'rgba(8,22,36,0.88)'; rr(ctx, 18, SCENE_BOTTOM - 52, 880, 42, 10); ctx.fill();
      text(ctx, state.message, 34, SCENE_BOTTOM - 30, 19, '#fff3d6', 'left', '700');
    }
  }
}

export function drawCoverScene(ctx, state) { drawCinematicCover(ctx, state); }
export function drawRoomScene(ctx, state) { drawLampRoom(ctx, state, false); }

// ---------- cinematic cover: one moment, thumbnail-first ----------
// Full-bleed storm window, beam raking the ship, keeper huge and backlit
// mid-crank with the brass key raised, iron door with three giant locks
// and a giant keypad, keepers' count plaques giant top-left.
export function drawCinematicCover(ctx, state) {
  const brightness = lampBrightness(state);
  const phase = state.phase;
  // storm outside fills the frame
  drawStormSea(ctx, 0, 0, W, SCENE_BOTTOM, phase);
  drawBeam(ctx, 168, 392, 836, 372 + Math.sin(phase * 0.55) * 14, 104, 1);
  drawRocks(ctx, 742, 548, 220, phase);
  drawShip(ctx, 836, 386, 252, phase);
  // lightning + gulls + rain
  ctx.strokeStyle = 'rgba(235,245,255,0.85)'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(180,220,255,0.9)'; ctx.shadowBlur = 18;
  ctx.beginPath(); let bx = 700, by = 8; ctx.moveTo(bx, by);
  for (const [dx, dy] of [[20, 52], [-16, 36], [26, 60], [-10, 40], [18, 52]]) { bx += dx; by += dy; ctx.lineTo(bx, by); }
  ctx.stroke(); ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(235,246,255,0.92)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const gx = 430 + i * 84 + Math.sin(phase * 1.4 + i * 2.1) * 14;
    const gy = 128 + (i % 3) * 38 + Math.cos(phase * 1.8 + i) * 7;
    const flap = Math.sin(phase * 7 + i * 1.9) * 8;
    ctx.beginPath();
    ctx.moveTo(gx - 19, gy + flap); ctx.quadraticCurveTo(gx - 7, gy - 8, gx, gy);
    ctx.quadraticCurveTo(gx + 7, gy - 8, gx + 19, gy + flap); ctx.stroke();
    circle(ctx, gx, gy + 1, 3.8, 'rgba(235,246,255,0.95)');
  }
  for (const [count, alpha, lw, len] of [[90, 0.22, 1.4, 17], [56, 0.5, 2.4, 30]]) {
    ctx.strokeStyle = `rgba(190,225,255,${alpha})`; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const rx = rnd(i * 3 + count) * W;
      const ry = ((rnd(i * 7 + 2) + phase * 0.55) % 1) * SCENE_BOTTOM;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - len * 0.31, ry + len); ctx.stroke();
    }
  }
  fogBand(ctx, 0, 470, W, 90, 0.16); // spray haze hanging over the sea
  // stone arch interior framing the window (dark foreground edges)
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_BOTTOM, [[0, '#1d3a4c'], [1, '#0e2434']]);
  ctx.beginPath();
  ctx.rect(0, 0, W, SCENE_BOTTOM);
  ctx.moveTo(70, SCENE_BOTTOM); ctx.lineTo(70, 210);
  ctx.quadraticCurveTo(70, 66, W / 2, 52);
  ctx.quadraticCurveTo(W - 70, 66, W - 70, 210);
  ctx.lineTo(W - 70, SCENE_BOTTOM); ctx.closePath();
  ctx.fill('evenodd');
  // stone courses on the arch pillars: offset block joints, speckle, damp
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2.5;
  for (let row = 0, y = 60; y < SCENE_BOTTOM; y += 56, row++) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(72, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 72, y); ctx.lineTo(W, y); ctx.stroke();
    const jx = row % 2 ? 24 : 48;
    ctx.beginPath(); ctx.moveTo(jx, y); ctx.lineTo(jx, y + 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - jx, y); ctx.lineTo(W - jx, y + 56); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,220,245,0.16)'; ctx.lineWidth = 1.4; // wet top edge of each course
    ctx.beginPath(); ctx.moveTo(0, y + 2.5); ctx.lineTo(72, y + 2.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 72, y + 2.5); ctx.lineTo(W, y + 2.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2.5;
  }
  grain(ctx, 0, 0, 72, SCENE_BOTTOM, 240, 21, 0.2);
  grain(ctx, W - 72, 0, 72, SCENE_BOTTOM, 240, 33, 0.2);
  grain(ctx, 0, 0, 72, SCENE_BOTTOM, 90, 47, 0.14, true);
  grain(ctx, W - 72, 0, 72, SCENE_BOTTOM, 90, 59, 0.14, true);
  dampStreaks(ctx, 2, 90, 66, 300, 7, 71);
  dampStreaks(ctx, W - 68, 90, 66, 300, 7, 83);
  ctx.strokeStyle = 'rgba(255,214,140,0.5)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(70, SCENE_BOTTOM); ctx.lineTo(70, 210);
  ctx.quadraticCurveTo(70, 66, W / 2, 52);
  ctx.quadraticCurveTo(W - 70, 66, W - 70, 210); ctx.lineTo(W - 70, SCENE_BOTTOM); ctx.stroke();
  // floor planks: grain lines, knots, nail heads, wet sheen
  ctx.fillStyle = grad(ctx, 0, 548, 0, SCENE_BOTTOM, [[0, '#543b26'], [0.4, '#45301d'], [1, '#2c1e10']]);
  ctx.fillRect(0, 548, W, SCENE_BOTTOM - 548);
  for (let x = 0, pi = 0; x < W; x += 96, pi++) {
    ctx.fillStyle = pi % 2 ? 'rgba(255,220,170,0.05)' : 'rgba(0,0,0,0.09)';
    poly(ctx, [[x, 548], [x + 96, 548], [x + 68, SCENE_BOTTOM], [x - 28, SCENE_BOTTOM]], ctx.fillStyle);
    ctx.strokeStyle = 'rgba(20,12,5,0.35)'; ctx.lineWidth = 1.3;
    for (let gline = 0; gline < 3; gline++) {
      const gx = x + 18 + gline * 28 + rnd(pi * 7 + gline) * 10;
      ctx.beginPath(); ctx.moveTo(gx, 550);
      ctx.bezierCurveTo(gx - 8, 572, gx - 16, 592, gx - 24, SCENE_BOTTOM); ctx.stroke();
    }
    if (pi % 3 === 1) { // knot
      const kx = x + 44, ky = 578 + rnd(pi) * 18;
      ctx.strokeStyle = 'rgba(24,14,6,0.6)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(kx, ky, 6, 3.4, -0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(kx, ky, 2.6, 1.5, -0.3, 0, Math.PI * 2); ctx.stroke();
    }
    rivet(ctx, x + 8, 556, 2.2, '#6e5a3a'); rivet(ctx, x + 84, 556, 2.2, '#6e5a3a');
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2.4;
  for (let x = 0; x < W; x += 96) { ctx.beginPath(); ctx.moveTo(x, 548); ctx.lineTo(x - 28, SCENE_BOTTOM); ctx.stroke(); }
  ctx.fillStyle = grad(ctx, 0, 548, 0, SCENE_BOTTOM,
    [[0, 'rgba(190,225,255,0.14)'], [0.35, 'rgba(190,225,255,0.03)'], [1, 'rgba(0,0,0,0.25)']]);
  ctx.fillRect(0, 548, W, SCENE_BOTTOM - 548); // standing-water sheen
  // broken wet reflections: lens amber left, keeper yellow centre, door steel right
  ctx.lineCap = 'round';
  for (let i = 0; i < 64; i++) {
    const zone = i % 3;
    const cxr = zone === 0 ? 178 : zone === 1 ? 598 : 1088;
    const rx = cxr + (rnd(i * 5.3) - 0.5) * (zone === 1 ? 240 : 300);
    const ry = 556 + rnd(i * 8.1) * 50;
    ctx.strokeStyle = zone === 2
      ? `rgba(170,205,235,${0.1 + rnd(i) * 0.2})` : `rgba(255,196,92,${0.14 + rnd(i) * 0.3})`;
    ctx.lineWidth = 2 + rnd(i * 3) * 2.4;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 14 + rnd(i * 7) * 34, ry); ctx.stroke();
  }
  for (let i = 0; i < 16; i++) { // rain splash rings on the wet floor
    const sx = 60 + rnd(i * 11.3) * 820, sy = 566 + rnd(i * 6.7) * 40;
    ctx.strokeStyle = 'rgba(220,242,255,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(sx, sy, 5 + rnd(i) * 7, 1.8 + rnd(i) * 2, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = radial(ctx, 330, 596, 460, [[0, `rgba(255,190,90,${0.34 * brightness})`], [1, 'rgba(255,180,80,0)']]);
  ctx.save(); ctx.translate(330, 596); ctx.scale(1, 0.22);
  ctx.beginPath(); ctx.arc(0, 0, 460, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  // keepers' count plaques, giant, top-left under the title
  drawChart(ctx);
  // Fresnel lens huge left, on its pedestal, oil gauge + tank
  const lx = 178, ly = 402;
  ctx.fillStyle = grad(ctx, lx - 96, 0, lx + 96, 0, [[0, '#3a2a18'], [0.5, '#6b4c2c'], [1, '#2c1e10']]);
  rr(ctx, lx - 96, ly + 96, 192, SCENE_BOTTOM - ly - 96, 8); ctx.fill();
  ctx.save(); rr(ctx, lx - 96, ly + 96, 192, SCENE_BOTTOM - ly - 96, 8); ctx.clip();
  ctx.strokeStyle = 'rgba(24,14,6,0.45)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) { // vertical plank grain
    const gx = lx - 82 + i * 27;
    ctx.beginPath(); ctx.moveTo(gx, ly + 98);
    ctx.bezierCurveTo(gx + 4, ly + 140, gx - 4, ly + 180, gx, SCENE_BOTTOM); ctx.stroke();
  }
  grain(ctx, lx - 96, ly + 96, 192, SCENE_BOTTOM - ly - 96, 90, 91, 0.18);
  ctx.fillStyle = grad(ctx, lx - 96, 0, lx + 96, 0,
    [[0, 'rgba(255,220,170,0.22)'], [0.45, 'rgba(255,220,170,0)'], [1, 'rgba(0,0,0,0.4)']]);
  ctx.fillRect(lx - 96, ly + 96, 192, SCENE_BOTTOM - ly - 96);
  ctx.restore();
  ctx.fillStyle = grad(ctx, 0, ly + 108, 0, ly + 122, [[0, '#4c6076'], [0.5, '#2c3e50'], [1, '#16242f']]);
  ctx.fillRect(lx - 96, ly + 108, 192, 13); // iron strap
  for (let i = 0; i < 6; i++) rivet(ctx, lx - 78 + i * 31, ly + 114.5, 3, '#8fa9bd');
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5;
  rr(ctx, lx - 96, ly + 96, 192, SCENE_BOTTOM - ly - 96, 8); ctx.stroke();
  drawLens(ctx, lx, ly, 104, brightness, phase);
  ctx.strokeStyle = 'rgba(74,53,18,0.85)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(lx, ly - 104); ctx.lineTo(lx, ly + 104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx - 104, ly); ctx.lineTo(lx + 104, ly); ctx.stroke();
  ctx.lineWidth = 4;
  for (const off of [-52, 52]) {
    const chord = Math.sqrt(104 * 104 - off * off);
    ctx.beginPath(); ctx.moveTo(lx + off, ly - chord); ctx.lineTo(lx + off, ly + chord); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx - chord, ly + off); ctx.lineTo(lx + chord, ly + off); ctx.stroke();
  }
  // oil gauge on pedestal
  const gx2 = lx - 48, gy2 = ly + 148;
  circle(ctx, gx2 + 3, gy2 + 4, 33, 'rgba(0,0,0,0.45)');
  circle(ctx, gx2, gy2, 33, radial(ctx, gx2 - 12, gy2 - 12, 52, [[0, '#fffaf0'], [0.7, '#fdf3d8'], [1, '#e2cf9e']]));
  ctx.strokeStyle = grad(ctx, gx2 - 33, gy2 - 33, gx2 + 33, gy2 + 33,
    [[0, '#f0cd72'], [0.55, BRASS], [1, '#6e4f1e']]);
  ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(gx2, gy2, 33, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 8; i++) { // dial ticks
    const ta = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    ctx.strokeStyle = i > 6 ? '#b3311f' : '#6e4f1e'; ctx.lineWidth = i % 4 === 0 ? 3 : 1.8;
    ctx.beginPath();
    ctx.moveTo(gx2 + Math.cos(ta) * 24, gy2 + Math.sin(ta) * 24);
    ctx.lineTo(gx2 + Math.cos(ta) * 29, gy2 + Math.sin(ta) * 29); ctx.stroke();
  }
  const frac = Math.max(0, Math.min(1, state.oilLitres / 7.2));
  const na = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = '#b3311f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx2, gy2); ctx.lineTo(gx2 + Math.cos(na) * 26, gy2 + Math.sin(na) * 26); ctx.stroke();
  circle(ctx, gx2, gy2, 4.5, INK);
  ctx.save(); ctx.beginPath(); ctx.arc(gx2, gy2, 31, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.ellipse(gx2 - 13, gy2 - 17, 17, 8, -0.65, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text(ctx, 'OIL', gx2, gy2 + 19, 13, '#6e4f1e', 'center', '900');
  text(ctx, oilText(state.oilLitres), lx + 34, gy2 - 8, 30, '#ffd98a', 'center', '900');
  text(ctx, 'LEFT', lx + 34, gy2 + 20, 14, '#e8cf9e', 'center', '800');

  // iron door right, integrated in the arch, giant locks + keypad
  const dx = 912, dy = 116, dw = 352, dh = SCENE_BOTTOM - dy;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, dx + 10, dy + 12, dw, dh, 16); ctx.fill();
  ctx.fillStyle = grad(ctx, dx, dy, dx + dw, dy, [[0, '#334e66'], [0.42, '#45637e'], [0.75, '#2c4356'], [1, '#1c2f42']]);
  rr(ctx, dx, dy, dw, dh, 16); ctx.fill();
  ctx.save(); rr(ctx, dx, dy, dw, dh, 16); ctx.clip();
  for (let i = 0; i < 90; i++) { // vertical brushed-steel streaks
    const sx = dx + rnd(i * 3.7 + 4) * dw;
    ctx.strokeStyle = i % 2 ? 'rgba(205,232,250,0.07)' : 'rgba(6,16,28,0.12)';
    ctx.lineWidth = 1.2 + rnd(i) * 2;
    ctx.beginPath(); ctx.moveTo(sx, dy); ctx.lineTo(sx + (rnd(i * 7) - 0.5) * 6, dy + dh); ctx.stroke();
  }
  grain(ctx, dx, dy, dw, dh, 200, 101, 0.14);
  dampStreaks(ctx, dx + 8, dy + 6, dw - 16, dh * 0.55, 10, 113, 'rgba(140,84,48,'); // rust runs
  ctx.fillStyle = grad(ctx, dx, 0, dx + dw, 0,
    [[0, 'rgba(255,220,170,0.2)'], [0.3, 'rgba(255,220,170,0)'], [1, 'rgba(0,0,0,0.38)']]);
  ctx.fillRect(dx, dy, dw, dh); // lamp light raking from the left
  ctx.fillStyle = grad(ctx, 0, dy + dh - 90, 0, dy + dh,
    [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.42)']]);
  ctx.fillRect(dx, dy + dh - 90, dw, 90); // grime at the sill
  ctx.restore();
  ctx.strokeStyle = '#101e2a'; ctx.lineWidth = 7;
  rr(ctx, dx, dy, dw, dh, 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(215,238,252,0.55)'; ctx.lineWidth = 2.4; // bevel light, top+left
  ctx.beginPath(); ctx.moveTo(dx + 16, dy + 3); ctx.lineTo(dx + dw - 16, dy + 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(dx + 3, dy + 16); ctx.lineTo(dx + 3, dy + dh - 16); ctx.stroke();
  ctx.strokeStyle = 'rgba(170,200,225,0.35)'; ctx.lineWidth = 3;
  rr(ctx, dx + 18, dy + 18, dw - 36, dh - 36, 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  rr(ctx, dx + 21, dy + 21, dw - 42, dh - 42, 10); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    rivet(ctx, dx + 24, dy + 36 + i * (dh - 72) / 7, 5.5);
    rivet(ctx, dx + dw - 24, dy + 36 + i * (dh - 72) / 7, 5.5);
  }
  // strap hinges on the right edge: barrels + plates
  for (const hy2 of [dy + 92, dy + 250, dy + 408]) {
    ctx.fillStyle = grad(ctx, dx + dw - 34, 0, dx + dw - 6, 0, [[0, '#3e5a72'], [1, '#16242f']]);
    rr(ctx, dx + dw - 36, hy2 - 13, 30, 26, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = grad(ctx, dx + dw - 12, 0, dx + dw + 2, 0, [[0, '#8fa9bd'], [0.5, '#4c6076'], [1, '#1c2f42']]);
    rr(ctx, dx + dw - 11, hy2 - 19, 13, 38, 6); ctx.fill();
    rivet(ctx, dx + dw - 26, hy2, 3.4);
  }
  for (const by2 of [dy + 168, dy + 284]) { // cross braces with lit top edge
    ctx.fillStyle = grad(ctx, 0, by2, 0, by2 + 22, [[0, '#2c4356'], [0.35, '#1a2c3c'], [1, '#0e1c29']]);
    ctx.fillRect(dx, by2, dw, 22);
    ctx.fillStyle = 'rgba(205,232,250,0.4)'; ctx.fillRect(dx, by2, dw, 2.4);
    for (let i = 0; i < 6; i++) rivet(ctx, dx + 34 + i * (dw - 68) / 5, by2 + 11, 3.2);
  }
  const locks = [
    { open: state.doorLocks.key, label: 'BRASS KEY' },
    { open: state.doorLocks.lens, label: 'LENS GEAR' },
    { open: state.doorLocks.code, label: 'CODE 7381' },
  ];
  locks.forEach((lock, i) => drawPadlock(ctx, dx + 66 + i * 112, dy + 226, 106, lock.open, lock.label));
  const left = 3 - doorLocksOpen(state);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, dx + dw / 2 - 101, dy + 39, 208, 48, 24); ctx.fill();
  ctx.fillStyle = grad(ctx, 0, dy + 34, 0, dy + 82, left > 0
    ? [[0, '#d04a30'], [0.55, '#b3311f'], [1, '#7e2113']]
    : [[0, '#57c47e'], [0.55, '#2e9e5b'], [1, '#1d6e3e']]);
  rr(ctx, dx + dw / 2 - 104, dy + 34, 208, 48, 24); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(dx + dw / 2, dy + 58, 100, 20, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  text(ctx, left === 1 ? '1 LOCK LEFT' : left > 0 ? `${left} LOCKS LEFT` : 'DOOR OPEN',
    dx + dw / 2, dy + 59, 28, '#ffffff', 'center', '900');
  // giant keypad
  const kx = dx + 62, ky = dy + 316, kw = 228, kh = 148;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, kx + 4, ky + 6, kw, kh, 16); ctx.fill();
  ctx.fillStyle = grad(ctx, kx, ky, kx + kw, ky + kh, [[0, '#a87c34'], [0.5, '#8a5a20'], [1, '#4a320e']]);
  rr(ctx, kx, ky, kw, kh, 16); ctx.fill();
  ctx.save(); rr(ctx, kx, ky, kw, kh, 16); ctx.clip();
  grain(ctx, kx, ky, kw, kh, 90, 127, 0.2);
  ctx.fillStyle = grad(ctx, 0, ky, 0, ky + kh,
    [[0, 'rgba(255,246,214,0.32)'], [0.3, 'rgba(255,246,214,0)'], [1, 'rgba(30,18,4,0.4)']]);
  ctx.fillRect(kx, ky, kw, kh);
  ctx.restore();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 4;
  rr(ctx, kx, ky, kw, kh, 16); ctx.stroke();
  for (const [rx, ry] of [[14, 14], [kw - 14, 14], [14, kh - 14], [kw - 14, kh - 14]])
    rivet(ctx, kx + rx, ky + ry, 3.6, '#c9973f');
  ctx.fillStyle = grad(ctx, kx + 16, ky + 12, kx + 16, ky + 60, [[0, '#123a4e'], [1, '#071a26']]);
  rr(ctx, kx + 16, ky + 12, kw - 32, 48, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(160,220,240,0.35)'; ctx.lineWidth = 1.6;
  rr(ctx, kx + 18, ky + 14, kw - 36, 44, 8); ctx.stroke();
  const entry = state.keypadEntry || '738';
  const shown = state.doorLocks.code ? '7381 ✓' : `${entry}${'·'.repeat(Math.max(0, 4 - entry.length))}`;
  text(ctx, shown, kx + kw / 2, ky + 37, 44, '#7fe8c9', 'center', '900', 'Courier New, monospace');
  // display glass reflection over the digits
  ctx.save(); rr(ctx, kx + 16, ky + 12, kw - 32, 48, 9); ctx.clip();
  ctx.fillStyle = 'rgba(190,235,255,0.16)';
  poly(ctx, [[kx + 30, ky + 60], [kx + 96, ky + 12], [kx + 140, ky + 12], [kx + 74, ky + 60]], ctx.fillStyle);
  ctx.fillStyle = 'rgba(190,235,255,0.09)';
  poly(ctx, [[kx + 152, ky + 60], [kx + 196, ky + 12], [kx + 216, ky + 12], [kx + 172, ky + 60]], ctx.fillStyle);
  ctx.restore();
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'].forEach((key, i) => {
    const px = kx + 24 + (i % 3) * 66, py = ky + 66 + Math.floor(i / 3) * 21;
    circle(ctx, px + 17.5, py + 11.5, 10, 'rgba(0,0,0,0.45)'); // key shadow
    circle(ctx, px + 16, py + 9, 10, radial(ctx, px + 12, py + 5, 15,
      [[0, '#fffaf0'], [0.65, '#fdf3d8'], [1, '#cbb27e']]));
    ctx.strokeStyle = 'rgba(110,79,30,0.7)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(px + 16, py + 9, 10, 0, Math.PI * 2); ctx.stroke();
    text(ctx, key, px + 16, py + 10, 14.5, INK, 'center', '900');
  });
  text(ctx, 'FINAL LOCK', dx + dw / 2, ky + kh + 16, 19, '#ffd98a', 'center', '900');

  // crank wheel + belt from lens to keeper's hand
  const wx = 438, wy = 474, wr = 46;
  ctx.strokeStyle = 'rgba(58,42,18,0.9)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(lx + 92, ly + 70); ctx.lineTo(wx - 10, wy - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + 92, ly + 116); ctx.lineTo(wx - 10, wy + 38); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(wx + 3, wy + 4, wr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = grad(ctx, wx - wr, wy - wr, wx + wr, wy + wr,
    [[0, '#c9973f'], [0.55, '#8a5a20'], [1, '#4a320e']]); ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,200,0.6)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(wx, wy, wr - 3, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  ctx.strokeStyle = '#7a571f'; ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const a = phase * 2.6 + (i * Math.PI) / 2;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(wx, wy - 2);
    ctx.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr - 2); ctx.stroke();
    ctx.strokeStyle = '#7a571f'; ctx.lineWidth = 7;
  }
  circle(ctx, wx, wy, 11, radial(ctx, wx - 4, wy - 4, 16, [[0, '#f0cd72'], [1, '#6e4f1e']]));
  rivet(ctx, wx, wy, 4.5, '#c9973f');
  const ha = phase * 2.6;
  circle(ctx, wx + Math.cos(ha) * wr, wy + Math.sin(ha) * wr, 10, '#5d3c10');

  // keeper huge centre, backlit by the beam, mid-crank, key raised
  drawKeeper(ctx, 598, SCENE_BOTTOM - 2, 500, state.pose, phase);
  // foreground spray bursting in at the sill
  for (let i = 0; i < 90; i++) {
    const sx = 90 + rnd(i * 19 + 4) * 760;
    const sy = SCENE_BOTTOM - 4 - Math.abs(Math.sin(phase * 1.8 + i * 1.3)) * 46 - rnd(i * 7) * 20;
    circle(ctx, sx, sy, 1.1 + rnd(i * 3) * 2.6, `rgba(238,250,255,${0.35 + rnd(i) * 0.45})`);
  }
  // vignette + title + clock
  ctx.fillStyle = radial(ctx, W / 2, 300, 840, [[0.6, 'rgba(0,0,0,0)'], [1, 'rgba(4,10,20,0.45)']]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, 17, 14, 574, 80, 14); ctx.fill();
  ctx.fillStyle = grad(ctx, 0, 10, 0, 90, [[0, 'rgba(16,40,60,0.88)'], [1, 'rgba(6,18,30,0.85)']]);
  rr(ctx, 14, 10, 574, 80, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(30, 12.5); ctx.lineTo(572, 12.5); ctx.stroke();
  text(ctx, 'THE LAST LIGHT', 36, 44, 54, 'rgba(0,0,0,0.55)', 'left', '900', 'Georgia, serif');
  text(ctx, 'THE LAST LIGHT', 34, 42, 54, '#fff3d6', 'left', '900', 'Georgia, serif');
  text(ctx, 'TOMAS THE KEEPER · LOCKED IN THE LAMP ROOM', 36, 75, 16.5, '#ffd98a', 'left', '800');
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, 1015, 14, 254, 82, 16); ctx.fill();
  ctx.fillStyle = grad(ctx, 0, 10, 0, 92, [[0, '#d04a30'], [0.55, '#b3311f'], [1, '#7e2113']]);
  rr(ctx, 1012, 10, 254, 82, 16); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1032, 13); ctx.lineTo(1246, 13); ctx.stroke();
  text(ctx, formatClock(state.timeLeft), 1139, 44, 54, '#ffffff', 'center', '900');
  text(ctx, 'SHIP ON THE ROCKS IN', 1139, 79, 15, '#ffe9b0', 'center', '900');
}
