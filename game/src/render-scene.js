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
  }
  // Sea
  const seaY = y + h * 0.6;
  ctx.fillStyle = grad(ctx, x, seaY, x, y + h, dawn > 0.5
    ? [[0, '#3f7ea6'], [1, '#1d4e6e']]
    : [[0, '#14506e'], [1, '#082a44']]);
  ctx.fillRect(x, seaY, w, h * 0.4);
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
    // foam dashes on crests
    ctx.strokeStyle = `rgba(235,248,255,${0.35 + layer * 0.16})`;
    ctx.lineWidth = 2 + layer;
    ctx.lineCap = 'round';
    for (let px = 10; px < w; px += 34 + layer * 10) {
      const wy = baseY + Math.sin(px / (46 + layer * 14) + phase * (0.7 + layer * 0.22) + layer * 2) * amp;
      ctx.beginPath(); ctx.moveTo(x + px, wy); ctx.lineTo(x + px + 16 + layer * 4, wy - 1); ctx.stroke();
    }
  }
  ctx.restore();
  return seaY;
}

export function drawRocks(ctx, x, y, s, phase) {
  // Jagged black rocks with foam bursting at the base.
  const pts = [[0, 0], [0.18, -0.55], [0.34, -0.3], [0.5, -0.85], [0.66, -0.42], [0.84, -0.62], [1, 0]]
    .map(([px, py]) => [x + px * s, y + py * s * 0.62]);
  poly(ctx, pts, '#101c28');
  poly(ctx, pts.map(([px, py], i) => [px, py + (i % 2 ? 6 : 2)]).slice(1, 6), 'rgba(120,170,205,0.25)');
  ctx.strokeStyle = 'rgba(240,250,255,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const fx = x + s * (0.08 + i * 0.16);
    const fy = y - 2 - Math.abs(Math.sin(phase * 1.6 + i * 1.7)) * s * 0.1;
    ctx.beginPath(); ctx.moveTo(fx, y + 4); ctx.quadraticCurveTo(fx + 8, fy, fx + 20, y + 2); ctx.stroke();
    circle(ctx, fx + 10, fy - 4, 3.2, 'rgba(240,250,255,0.85)');
  }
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
  // hull
  poly(ctx, [[-50, -2], [38, -2], [52, 6], [40, 13], [-38, 13], [-50, 5]].map(([px, py]) => [px * u, py * u]), '#0d1826');
  ctx.fillStyle = '#7e2f26'; ctx.fillRect(-46 * u, 8 * u, 88 * u, 3.4 * u); // waterline stripe
  // superstructure + funnel + masts
  ctx.fillStyle = '#16263a';
  ctx.fillRect(-26 * u, -14 * u, 40 * u, 12 * u);
  ctx.fillRect(-18 * u, -22 * u, 24 * u, 9 * u);
  ctx.fillStyle = '#0d1826'; ctx.fillRect(10 * u, -30 * u, 8 * u, 18 * u);
  ctx.fillStyle = '#c9973f'; ctx.fillRect(10 * u, -30 * u, 8 * u, 3.4 * u);
  ctx.strokeStyle = '#0d1826'; ctx.lineWidth = 2.4 * u;
  ctx.beginPath(); ctx.moveTo(-40 * u, -2 * u); ctx.lineTo(-40 * u, -34 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(34 * u, -2 * u); ctx.lineTo(34 * u, -30 * u); ctx.stroke();
  ctx.lineWidth = 1.1 * u; ctx.strokeStyle = 'rgba(13,24,38,0.8)';
  ctx.beginPath(); ctx.moveTo(-40 * u, -34 * u); ctx.lineTo(14 * u, -28 * u); ctx.lineTo(34 * u, -30 * u); ctx.stroke();
  // lit windows + portholes
  for (let i = 0; i < 6; i++) circle(ctx, (-40 + i * 15) * u, 4.5 * u, 1.9 * u, '#ffd98a');
  for (let i = 0; i < 5; i++) ctx.fillStyle = '#ffe9b0', ctx.fillRect((-22 + i * 8) * u, -11 * u, 4.4 * u, 4.4 * u);
  circle(ctx, -40 * u, -36 * u, 2.4 * u, '#ff5a4a'); // mast light
  // smoke puffs drifting
  for (let i = 0; i < 5; i++) {
    const t = (phase * 0.14 + i / 5) % 1;
    circle(ctx, (14 - t * 34) * u, (-32 - t * 16) * u, (3 + t * 7) * u, `rgba(200,215,230,${0.34 * (1 - t)})`);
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
  // Brass frame + prism rings
  circle(ctx, cx, cy, r + 10, '#6e4f1e');
  circle(ctx, cx, cy, r + 4, BRASS);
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
  // Glass highlight sweep
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.42, cy - r * 0.45, r * 0.42, r * 0.2, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Frame bolts
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7), 3, '#4a3512');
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
  poly(ctx, [[0, -6], [len, -spread], [len, spread], [0, 6]], g);
  poly(ctx, [[0, -2.5], [len, -spread * 0.42], [len, spread * 0.42], [0, 2.5]],
    `rgba(255,252,230,${0.75 * brightness})`);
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
  ctx.strokeStyle = 'rgba(90,52,4,0.55)'; ctx.lineWidth = 1.4 * u; ctx.stroke();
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
  // red scarf at the neck
  ctx.fillStyle = '#b3311f';
  rr(ctx, -11 * u, -74 * u, 22 * u, 6 * u, 3 * u); ctx.fill();
  poly(ctx, [[4 * u, -69 * u], [11 * u, -69 * u],
    [(13 + Math.sin(phase * 3.1) * 2.4) * u, -52 * u], [5 * u, -55 * u]], '#9c2a1a'); // scarf tail flying
  // belt + buttons + pocket
  ctx.fillStyle = '#5d3c10'; ctx.fillRect(-16.5 * u, -38 * u, 33 * u, 4.6 * u);
  ctx.fillStyle = BRASS; rr(ctx, -3.4 * u, -38.6 * u, 6.8 * u, 5.8 * u, 1.2 * u); ctx.fill();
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
    ctx.strokeStyle = '#eaa51a'; ctx.lineWidth = 8.5 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0 * u, y0 * u);
    ctx.quadraticCurveTo(x1 * u, y1 * u, x2 * u, y2 * u); ctx.stroke();
    ctx.strokeStyle = 'rgba(146,90,8,0.55)'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(x0 * u, (y0 + 3) * u);
    ctx.quadraticCurveTo(x1 * u, (y1 + 3) * u, x2 * u, (y2 + 2) * u); ctx.stroke();
    circle(ctx, x2 * u, y2 * u, 3.6 * u, '#e8b08a');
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
  circle(ctx, 0, hy, 13.6 * u, '#eec39c');
  // sweat drops flying off in panic
  ctx.fillStyle = 'rgba(190,230,255,0.95)';
  for (let i = 0; i < 5; i++) {
    const a = -0.6 - i * 0.55 + Math.sin(phase * 4 + i * 2) * 0.12;
    const dx = Math.cos(a) * (17 + (i % 2) * 4) * u, dy = hy + Math.sin(a) * 13 * u;
    ctx.beginPath(); ctx.ellipse(dx, dy, 1.5 * u, 2.4 * u, a + 1.2, 0, Math.PI * 2); ctx.fill();
  }
  // beard
  ctx.fillStyle = '#cfd6dd';
  ctx.beginPath();
  ctx.moveTo(-9.5 * u, hy + 1 * u);
  ctx.quadraticCurveTo(-10 * u, hy + 13 * u, 0, hy + 16.5 * u);
  ctx.quadraticCurveTo(10 * u, hy + 13 * u, 9.5 * u, hy + 1 * u);
  ctx.quadraticCurveTo(4 * u, hy + 6.5 * u, 0, hy + 6.5 * u);
  ctx.quadraticCurveTo(-4 * u, hy + 6.5 * u, -9.5 * u, hy + 1 * u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,135,150,0.7)'; ctx.lineWidth = 1.1 * u;
  for (const fx of [-6, -2.5, 1, 4.5, 7.5]) {
    ctx.beginPath(); ctx.moveTo(fx * u, hy + 6 * u);
    ctx.quadraticCurveTo((fx + 0.8) * u, hy + 11 * u, fx * u, hy + 14.5 * u); ctx.stroke();
  }
  // nose + cheeks + worried eyes looking right (toward ship/door)
  circle(ctx, 2.2 * u, hy + 1.5 * u, 2.3 * u, '#e0a878');
  circle(ctx, -6.4 * u, hy + 2.6 * u, 2.6 * u, 'rgba(232,130,110,0.5)');
  circle(ctx, 7.6 * u, hy + 2.6 * u, 2.6 * u, 'rgba(232,130,110,0.45)');
  for (const ex of [-3.8, 4.8]) {
    circle(ctx, ex * u, hy - 2.4 * u, 3.7 * u, '#ffffff');
    circle(ctx, (ex + 1.2) * u, hy - 2.9 * u, 1.65 * u, INK); // eyes locked on the ship
    circle(ctx, (ex + 1.5) * u, hy - 3.4 * u, 0.45 * u, '#ffffff');
  }
  // steep determined brows
  ctx.strokeStyle = '#6e7a86'; ctx.lineWidth = 2.1 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-7.2 * u, hy - 8.6 * u); ctx.lineTo(-0.8 * u, hy - 6.4 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8.4 * u, hy - 8.6 * u); ctx.lineTo(2.2 * u, hy - 6.4 * u); ctx.stroke();
  // open shouting mouth in the beard
  ctx.fillStyle = '#5d2418';
  ctx.beginPath(); ctx.ellipse(1.6 * u, hy + 7 * u, 3.1 * u, 4 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(-0.4 * u, hy + 4.4 * u, 4 * u, 1.5 * u);
  // sou'wester: dome + wide brim, longer at back
  ctx.fillStyle = grad(ctx, -14 * u, hy - 16 * u, 14 * u, hy, [[0, '#f7bc26'], [1, '#d98e10']]);
  ctx.beginPath(); ctx.arc(0, hy - 7.5 * u, 10.8 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, hy - 7.2 * u, 16.5 * u, 3.4 * u, 0, 0, Math.PI * 2); ctx.fill();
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
  rr(ctx, x - bw / 2, y - bh / 2, bw, bh, s * 0.14); ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 3; ctx.stroke();
  rr(ctx, x - bw / 2 + 6, y - bh / 2 + 6, bw - 12, bh - 12, s * 0.1);
  ctx.strokeStyle = 'rgba(110,79,30,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  // keyhole
  circle(ctx, x, y - bh * 0.08, s * 0.13, '#2a1d08');
  poly(ctx, [[x - s * 0.07, y], [x + s * 0.07, y], [x + s * 0.11, y + bh * 0.3], [x - s * 0.11, y + bh * 0.3]], '#2a1d08');
  for (const [rx, ry] of [[-0.38, -0.32], [0.38, -0.32], [-0.38, 0.32], [0.38, 0.32]]) {
    circle(ctx, x + rx * bw, y + ry * bh, 3.4, '#6e4f1e');
  }
  if (open) {
    circle(ctx, x + bw * 0.34, y + bh * 0.34, s * 0.21, '#2e9e5b');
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
    for (const [rx, ry] of [[11, 25], [pw - 11, 25], [11, 14 + ph - 11], [pw - 11, 14 + ph - 11]]) {
      circle(ctx, rx, ry, 3.2, '#6e4f1e');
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
  ctx.strokeStyle = 'rgba(190,225,255,0.45)'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 70; i++) {
    const rx = rnd(i * 3 + 1) * W;
    const ry = ((rnd(i * 7 + 2) + phase * 0.55) % 1) * SCENE_BOTTOM;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 26); ctx.stroke();
  }
  // stone arch interior framing the window (dark foreground edges)
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_BOTTOM, [[0, '#1d3a4c'], [1, '#0e2434']]);
  ctx.beginPath();
  ctx.rect(0, 0, W, SCENE_BOTTOM);
  ctx.moveTo(70, SCENE_BOTTOM); ctx.lineTo(70, 210);
  ctx.quadraticCurveTo(70, 66, W / 2, 52);
  ctx.quadraticCurveTo(W - 70, 66, W - 70, 210);
  ctx.lineTo(W - 70, SCENE_BOTTOM); ctx.closePath();
  ctx.fill('evenodd');
  // stone courses on the arch pillars
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5;
  for (let y = 60; y < SCENE_BOTTOM; y += 56) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(72, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 72, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,214,140,0.5)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(70, SCENE_BOTTOM); ctx.lineTo(70, 210);
  ctx.quadraticCurveTo(70, 66, W / 2, 52);
  ctx.quadraticCurveTo(W - 70, 66, W - 70, 210); ctx.lineTo(W - 70, SCENE_BOTTOM); ctx.stroke();
  // floor planks + warm pool
  ctx.fillStyle = grad(ctx, 0, 548, 0, SCENE_BOTTOM, [[0, '#4a3423'], [1, '#2c1e10']]);
  ctx.fillRect(0, 548, W, SCENE_BOTTOM - 548);
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 96) { ctx.beginPath(); ctx.moveTo(x, 548); ctx.lineTo(x - 28, SCENE_BOTTOM); ctx.stroke(); }
  ctx.fillStyle = radial(ctx, 330, 596, 460, [[0, `rgba(255,190,90,${0.34 * brightness})`], [1, 'rgba(255,180,80,0)']]);
  ctx.save(); ctx.translate(330, 596); ctx.scale(1, 0.22);
  ctx.beginPath(); ctx.arc(0, 0, 460, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  // keepers' count plaques, giant, top-left under the title
  drawChart(ctx);
  // Fresnel lens huge left, on its pedestal, oil gauge + tank
  const lx = 178, ly = 402;
  ctx.fillStyle = grad(ctx, lx - 96, 0, lx + 96, 0, [[0, '#3a2a18'], [0.5, '#5d4226'], [1, '#33241a']]);
  rr(ctx, lx - 96, ly + 96, 192, SCENE_BOTTOM - ly - 96, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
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
  circle(ctx, gx2, gy2, 33, '#fdf3d8');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(gx2, gy2, 33, 0, Math.PI * 2); ctx.stroke();
  const frac = Math.max(0, Math.min(1, state.oilLitres / 7.2));
  const na = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = '#b3311f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx2, gy2); ctx.lineTo(gx2 + Math.cos(na) * 26, gy2 + Math.sin(na) * 26); ctx.stroke();
  circle(ctx, gx2, gy2, 4.5, INK);
  text(ctx, 'OIL', gx2, gy2 + 19, 13, '#6e4f1e', 'center', '900');
  text(ctx, oilText(state.oilLitres), lx + 34, gy2 - 8, 30, '#ffd98a', 'center', '900');
  text(ctx, 'LEFT', lx + 34, gy2 + 20, 14, '#e8cf9e', 'center', '800');

  // iron door right, integrated in the arch, giant locks + keypad
  const dx = 912, dy = 116, dw = 352, dh = SCENE_BOTTOM - dy;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, dx + 10, dy + 12, dw, dh, 16); ctx.fill();
  ctx.fillStyle = grad(ctx, dx, dy, dx + dw, dy, [[0, '#2c4356'], [0.5, '#3e5a72'], [1, '#22364a']]);
  rr(ctx, dx, dy, dw, dh, 16); ctx.fill();
  ctx.strokeStyle = '#101e2a'; ctx.lineWidth = 7; ctx.stroke();
  ctx.strokeStyle = 'rgba(170,200,225,0.35)'; ctx.lineWidth = 3;
  rr(ctx, dx + 18, dy + 18, dw - 36, dh - 36, 12); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    circle(ctx, dx + 24, dy + 36 + i * (dh - 72) / 7, 5.5, '#8fa9bd');
    circle(ctx, dx + dw - 24, dy + 36 + i * (dh - 72) / 7, 5.5, '#8fa9bd');
  }
  ctx.fillStyle = '#1a2c3c';
  ctx.fillRect(dx, dy + 168, dw, 22); ctx.fillRect(dx, dy + 284, dw, 22);
  const locks = [
    { open: state.doorLocks.key, label: 'BRASS KEY' },
    { open: state.doorLocks.lens, label: 'LENS GEAR' },
    { open: state.doorLocks.code, label: 'CODE 7381' },
  ];
  locks.forEach((lock, i) => drawPadlock(ctx, dx + 66 + i * 112, dy + 226, 106, lock.open, lock.label));
  const left = 3 - doorLocksOpen(state);
  ctx.fillStyle = left > 0 ? '#b3311f' : '#2e9e5b';
  rr(ctx, dx + dw / 2 - 104, dy + 34, 208, 48, 24); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, left === 1 ? '1 LOCK LEFT' : left > 0 ? `${left} LOCKS LEFT` : 'DOOR OPEN',
    dx + dw / 2, dy + 59, 28, '#ffffff', 'center', '900');
  // giant keypad
  const kx = dx + 62, ky = dy + 316, kw = 228, kh = 148;
  ctx.fillStyle = grad(ctx, kx, ky, kx, ky + kh, [[0, '#8a5a20'], [1, '#5d3c10']]);
  rr(ctx, kx, ky, kw, kh, 16); ctx.fill();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#0d2b3a'; rr(ctx, kx + 16, ky + 12, kw - 32, 48, 9); ctx.fill();
  const entry = state.keypadEntry || '738';
  const shown = state.doorLocks.code ? '7381 ✓' : `${entry}${'·'.repeat(Math.max(0, 4 - entry.length))}`;
  text(ctx, shown, kx + kw / 2, ky + 37, 44, '#7fe8c9', 'center', '900', 'Courier New, monospace');
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'].forEach((key, i) => {
    const px = kx + 24 + (i % 3) * 66, py = ky + 66 + Math.floor(i / 3) * 21;
    circle(ctx, px + 16, py + 9, 10, '#fdf3d8');
    text(ctx, key, px + 16, py + 10, 14.5, INK, 'center', '900');
  });
  text(ctx, 'FINAL LOCK', dx + dw / 2, ky + kh + 16, 19, '#ffd98a', 'center', '900');

  // crank wheel + belt from lens to keeper's hand
  const wx = 438, wy = 474, wr = 46;
  ctx.strokeStyle = 'rgba(58,42,18,0.9)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(lx + 92, ly + 70); ctx.lineTo(wx - 10, wy - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + 92, ly + 116); ctx.lineTo(wx - 10, wy + 38); ctx.stroke();
  ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const a = phase * 2.6 + (i * Math.PI) / 2;
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr); ctx.stroke();
  }
  circle(ctx, wx, wy, 11, BRASS);
  const ha = phase * 2.6;
  circle(ctx, wx + Math.cos(ha) * wr, wy + Math.sin(ha) * wr, 10, '#5d3c10');

  // keeper huge centre, backlit by the beam, mid-crank, key raised
  drawKeeper(ctx, 598, SCENE_BOTTOM - 2, 500, state.pose, phase);
  // foreground spray bursting in at the sill
  for (let i = 0; i < 44; i++) {
    const sx = 90 + rnd(i * 19 + 4) * 760;
    const sy = SCENE_BOTTOM - 6 - Math.abs(Math.sin(phase * 1.8 + i * 1.3)) * 54 - rnd(i * 7) * 22;
    circle(ctx, sx, sy, 2.6 + rnd(i * 3) * 5, 'rgba(238,250,255,0.8)');
  }
  // vignette + title + clock
  ctx.fillStyle = radial(ctx, W / 2, 300, 840, [[0.6, 'rgba(0,0,0,0)'], [1, 'rgba(4,10,20,0.45)']]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  ctx.fillStyle = 'rgba(8,22,36,0.78)'; rr(ctx, 14, 10, 574, 80, 14); ctx.fill();
  text(ctx, 'THE LAST LIGHT', 34, 42, 54, '#fff3d6', 'left', '900', 'Georgia, serif');
  text(ctx, 'TOMAS THE KEEPER · LOCKED IN THE LAMP ROOM', 36, 75, 16.5, '#ffd98a', 'left', '800');
  ctx.fillStyle = '#b3311f'; rr(ctx, 1012, 10, 254, 82, 16); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, formatClock(state.timeLeft), 1139, 44, 54, '#ffffff', 'center', '900');
  text(ctx, 'SHIP ON THE ROCKS IN', 1139, 79, 15, '#ffe9b0', 'center', '900');
}
