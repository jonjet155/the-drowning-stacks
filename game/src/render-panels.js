// Panels and full-screen views: the one clean oil-price strip, inventory,
// clue POV (shot 2), tower cutaway progress (shot 3), debrief (shot 4),
// keypad modal and hover labels. Every number reconciles across shots:
// oil 7.2 start; hints 0.6 + 1.5 = 2.1; wrong code 0.9; fast spin 0.4.

import { FLOORS, ITEMS, OIL_PRICES_L, OIL_START_L, LOCK_COUNT, CLUE_COUNT } from './room-data.js';
import { formatClock, oilText, lampBrightness } from './game-state.js';
import { gradeFor } from './puzzle-logic.js';
import {
  W, H, SCENE_BOTTOM, INK, CREAM, BRASS, AMBER, TEAL_DARK,
  rr, text, wrapText, drawKeeper, drawLens, drawBeam, drawStormSea,
  drawRocks, drawShip, drawPadlock, drawKeyIcon, grain, rivet, fogBand, dampStreaks,
} from './render-scene.js';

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
function poly2(ctx, pts, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}
function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function drawHeader(ctx, state, title, sub) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 92, [[0, 'rgba(14,36,56,0.94)'], [1, 'rgba(6,18,30,0.92)']]);
  ctx.fillRect(0, 0, W, 92);
  grain(ctx, 0, 0, W, 92, 160, 7, 0.12);
  ctx.fillStyle = 'rgba(255,217,138,0.55)'; ctx.fillRect(0, 90, W, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 92, W, 5);
  text(ctx, title, 32, 40, 40, 'rgba(0,0,0,0.55)', 'left', '900', 'Georgia, serif');
  text(ctx, title, 30, 38, 40, CREAM, 'left', '900', 'Georgia, serif');
  if (sub) text(ctx, sub, 32, 72, 18, '#ffd98a', 'left', '800');
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, 1015, 14, 254, 74, 16); ctx.fill();
  ctx.fillStyle = grad(ctx, 0, 10, 0, 84, state.ended === 'saved'
    ? [[0, '#57c47e'], [0.55, '#2e9e5b'], [1, '#1d6e3e']]
    : [[0, '#d04a30'], [0.55, '#b3311f'], [1, '#7e2113']]);
  rr(ctx, 1012, 10, 254, 74, 16); ctx.fill();
  ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1032, 13); ctx.lineTo(1246, 13); ctx.stroke();
  text(ctx, formatClock(state.timeLeft), 1139, 42, 50, '#ffffff', 'center', '900');
  text(ctx, state.ended === 'saved' ? 'SHIP TURNED — TIME TO SPARE' : 'SHIP ON THE ROCKS IN',
    1139, 72, 14.5, '#ffe9b0', 'center', '900');
}

// The one clean mechanic strip, same on every shot.
export function drawPriceStrip(ctx, state) {
  ctx.fillStyle = grad(ctx, 0, SCENE_BOTTOM, 0, SCENE_BOTTOM + 84, [[0, '#123e55'], [0.5, '#0e3548'], [1, '#061c29']]);
  ctx.fillRect(0, SCENE_BOTTOM, W, 84);
  grain(ctx, 0, SCENE_BOTTOM, W, 84, 200, 17, 0.1);
  ctx.fillStyle = grad(ctx, 0, SCENE_BOTTOM, W, SCENE_BOTTOM,
    [[0, '#c47f12'], [0.5, '#ffd98a'], [1, '#c47f12']]);
  ctx.fillRect(0, SCENE_BOTTOM, W, 4);
  ctx.fillStyle = 'rgba(255,217,138,0.3)'; ctx.fillRect(0, SCENE_BOTTOM + 80, W, 2);
  text(ctx, 'EVERY LIGHT COSTS OIL', W / 2, SCENE_BOTTOM + 29, 40, 'rgba(0,0,0,0.6)', 'center', '900');
  text(ctx, 'EVERY LIGHT COSTS OIL', W / 2, SCENE_BOTTOM + 27, 40, '#ffd98a', 'center', '900');
  text(ctx,
    `HINTS ${OIL_PRICES_L.hint1.toFixed(1)}/${OIL_PRICES_L.hint2.toFixed(1)} L · WRONG CODE ${OIL_PRICES_L.wrongCode.toFixed(1)} L · FAST SPIN ${OIL_PRICES_L.fastSpin.toFixed(1)} L · OIL ${oilText(state.oilLitres)} LEFT`,
    W / 2, SCENE_BOTTOM + 63, 26, '#ffffff', 'center', '900');
}

// ---------- inventory ----------
export function inventorySlots(state) {
  return ITEMS.map((item, i) => ({
    item, x: 140 + i * 188, y: 704, w: 180, h: 88,
    held: state.inventory.includes(item.id),
  }));
}

function drawItemIcon(ctx, id, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  if (id === 'brass-key') drawKeyIcon(ctx, -2, 0, s * 0.92, '#a8781f');
  else if (id === 'oil-can') {
    ctx.fillStyle = grad(ctx, -s * 0.34, 0, s * 0.34, 0, [[0, '#c9973f'], [0.5, '#8a5a20'], [1, '#4a320e']]);
    rr(ctx, -s * 0.34, -s * 0.42, s * 0.68, s * 0.92, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.55)'; ctx.fillRect(-s * 0.27, -s * 0.36, s * 0.1, s * 0.78);
    ctx.fillStyle = grad(ctx, -s * 0.13, 0, s * 0.13, 0, [[0, '#f0cd72'], [1, '#8a5a20']]);
    ctx.fillRect(-s * 0.13, -s * 0.62, s * 0.26, s * 0.22);
    ctx.strokeStyle = '#5d3c10'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.05, s * 0.24, -1.2, 1.2); ctx.stroke();
    text(ctx, 'OIL', 0, s * 0.08, s * 0.34, '#ffe9b0', 'center', '900');
  } else if (id === 'wick') {
    ctx.fillStyle = '#a97e3f'; rr(ctx, -s * 0.4, -s * 0.5, s * 0.8, s * 0.18, 4); ctx.fill();
    rr(ctx, -s * 0.4, s * 0.34, s * 0.8, s * 0.18, 4); ctx.fill();
    ctx.fillStyle = '#fdf3d8'; rr(ctx, -s * 0.3, -s * 0.34, s * 0.6, s * 0.7, 5); ctx.fill();
    ctx.strokeStyle = '#d9c9a0'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.18 + i * s * 0.17); ctx.lineTo(s * 0.3, -s * 0.18 + i * s * 0.17); ctx.stroke(); }
    ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.2); ctx.quadraticCurveTo(s * 0.62, -s * 0.3, s * 0.58, -s * 0.58); ctx.stroke();
  } else if (id === 'matches') {
    ctx.fillStyle = grad(ctx, 0, -s * 0.3, 0, s * 0.36, [[0, '#d04a30'], [1, '#7e2113']]);
    rr(ctx, -s * 0.52, -s * 0.3, s * 1.04, s * 0.66, 6); ctx.fill();
    ctx.fillStyle = grad(ctx, 0, -s * 0.3, 0, -s * 0.06, [[0, '#fffaf0'], [1, '#e3cd9c']]);
    rr(ctx, -s * 0.52, -s * 0.3, s * 1.04, s * 0.24, 6); ctx.fill();
    grain(ctx, -s * 0.52, -s * 0.3, s * 1.04, s * 0.66, 18, 31, 0.18);
    for (let i = 0; i < 3; i++) {
      const mx = -s * 0.28 + i * s * 0.28;
      ctx.strokeStyle = '#e8c98a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mx, s * 0.26); ctx.lineTo(mx + s * 0.1, -s * 0.42); ctx.stroke();
      circle(ctx, mx + s * 0.11, -s * 0.46, s * 0.09, '#7e2f26');
    }
    // one lit match flame with halo + inner core
    circle(ctx, s * 0.39, -s * 0.62, s * 0.3, 'rgba(255,180,58,0.35)');
    ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.ellipse(s * 0.39, -s * 0.62, s * 0.11, s * 0.2, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.ellipse(s * 0.39, -s * 0.58, s * 0.05, s * 0.1, 0.2, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'logbook') {
    ctx.fillStyle = grad(ctx, -s * 0.44, 0, s * 0.44, 0, [[0, '#7a5226'], [0.5, '#5d3c10'], [1, '#33200a']]);
    rr(ctx, -s * 0.44, -s * 0.54, s * 0.88, s * 1.08, 6); ctx.fill();
    grain(ctx, -s * 0.44, -s * 0.54, s * 0.88, s * 1.08, 22, 37, 0.25);
    ctx.fillStyle = grad(ctx, -s * 0.36, 0, s * 0.36, 0, [[0, '#fffaf0'], [1, '#e8d5a8']]);
    rr(ctx, -s * 0.36, -s * 0.46, s * 0.72, s * 0.92, 4); ctx.fill();
    ctx.fillStyle = 'rgba(120,90,40,0.35)'; ctx.fillRect(-s * 0.36, -s * 0.46, s * 0.07, s * 0.92);
    text(ctx, '7-3', 0, -s * 0.2, s * 0.4, '#b3311f', 'center', '900', 'Georgia, serif');
    text(ctx, '8-1', 0, s * 0.2, s * 0.4, '#b3311f', 'center', '900', 'Georgia, serif');
  } else if (id === 'telescope') {
    ctx.save(); ctx.rotate(-0.42);
    ctx.fillStyle = grad(ctx, 0, -s * 0.17, 0, s * 0.17, [[0, '#f0cd72'], [0.45, BRASS], [1, '#6e4f1e']]);
    rr(ctx, -s * 0.58, -s * 0.17, s * 1.16, s * 0.34, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,214,0.7)'; ctx.fillRect(-s * 0.52, -s * 0.13, s * 1.0, s * 0.06);
    ctx.fillStyle = grad(ctx, 0, -s * 0.22, 0, s * 0.22, [[0, '#a87c34'], [1, '#4a320e']]);
    rr(ctx, s * 0.36, -s * 0.22, s * 0.24, s * 0.44, 5); ctx.fill();
    circle(ctx, s * 0.6, 0, s * 0.15, radial(ctx, s * 0.55, -s * 0.05, s * 0.22,
      [[0, '#e8f8ff'], [0.6, '#9fd4e8'], [1, '#4a7a96']]));
    ctx.restore();
    ctx.strokeStyle = '#5d3c10'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.05, s * 0.18); ctx.lineTo(-s * 0.3, s * 0.56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.05, s * 0.18); ctx.lineTo(s * 0.22, s * 0.56); ctx.stroke();
  }
  ctx.restore();
}

export function drawInventory(ctx, state) {
  ctx.fillStyle = grad(ctx, 0, 696, 0, H, [[0, '#4a3620'], [0.4, '#3a2a18'], [1, '#1e1206']]);
  ctx.fillRect(0, 696, W, H - 696);
  ctx.strokeStyle = 'rgba(20,12,5,0.4)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) { // long wood grain
    const gy = 708 + i * 16;
    ctx.beginPath(); ctx.moveTo(0, gy);
    ctx.bezierCurveTo(W * 0.3, gy - 4, W * 0.7, gy + 4, W, gy - 2); ctx.stroke();
  }
  grain(ctx, 0, 696, W, H - 696, 160, 23, 0.14);
  ctx.fillStyle = grad(ctx, 0, 696, W, 696, [[0, '#8a5a20'], [0.5, '#f0cd72'], [1, '#8a5a20']]);
  ctx.fillRect(0, 696, W, 3);
  text(ctx, 'INVENTORY', 14, 736, 17, '#ffd98a', 'left', '900');
  text(ctx, 'click to use', 14, 764, 14, '#e8cf9e', 'left', '600');
  for (const slot of inventorySlots(state)) {
    const selected = state.selectedItem === slot.item.id;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, slot.x + 3, slot.y + 5, slot.w, slot.h, 12); ctx.fill();
    ctx.fillStyle = slot.held ? grad(ctx, slot.x, slot.y, slot.x + slot.w, slot.y + slot.h,
      [[0, '#fffaf0'], [0.55, '#fdf3d8'], [1, '#e3cd9c']]) : 'rgba(253,243,216,0.22)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 12); ctx.fill();
    if (slot.held) {
      ctx.save(); rr(ctx, slot.x, slot.y, slot.w, slot.h, 12); ctx.clip();
      grain(ctx, slot.x, slot.y, slot.w, slot.h, 42, slot.x, 0.12); // paper fibre
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(slot.x, slot.y, slot.w, 3);
      ctx.fillStyle = 'rgba(120,90,40,0.25)'; ctx.fillRect(slot.x, slot.y + slot.h - 5, slot.w, 5);
      ctx.restore();
    }
    ctx.strokeStyle = selected ? '#b3311f' : '#8a6a34';
    ctx.lineWidth = selected ? 5 : 2.5;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 12); ctx.stroke();
    ctx.save();
    if (!slot.held) ctx.globalAlpha = 0.35;
    drawItemIcon(ctx, slot.item.id, slot.x + 31, slot.y + slot.h / 2, 38);
    const words = slot.item.name.split(' ');
    words.forEach((word, i) => {
      text(ctx, word, slot.x + 66, slot.y + slot.h / 2 + (i - (words.length - 1) / 2) * 25, 17.5, INK, 'left', '900');
    });
    ctx.restore();
    if (selected) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, slot.x + slot.w / 2 - 40, slot.y - 9, 84, 24, 12); ctx.fill();
      ctx.fillStyle = grad(ctx, 0, slot.y - 13, 0, slot.y + 11, [[0, '#d04a30'], [1, '#8a2617']]);
      rr(ctx, slot.x + slot.w / 2 - 42, slot.y - 13, 84, 24, 12); ctx.fill();
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 1.8; ctx.stroke();
      text(ctx, 'IN HAND', slot.x + slot.w / 2, slot.y - 1, 14, '#ffffff', 'center', '900');
    }
  }
}

// ---------- shot 2: clue POV + giant oil price card ----------
function drawClueDeskOld(ctx, state) {
  // warm desk, storm window glow behind
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_BOTTOM, [[0, '#173d52'], [0.5, '#2b4a5a'], [1, '#4a3423']]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  ctx.fillStyle = radial(ctx, 380, 330, 620, [[0, `rgba(255,190,90,${0.3 * lampBrightness(state)})`], [1, 'rgba(255,180,80,0)']]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  drawHeader(ctx, state, 'THE LOGBOOK — IN PLAIN SIGHT', 'TOMAS READS THE CHART · THE LAMP BURNS WHILE HE THINKS');

  // open logbook, POV
  const bx = 34, by = 112, bw = 706, bh = 484;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, bx + 8, by + 10, bw, bh, 16); ctx.fill();
  ctx.fillStyle = '#5d3c10'; rr(ctx, bx, by, bw, bh, 16); ctx.fill();
  const page = (px) => {
    ctx.fillStyle = grad(ctx, px, by, px + bw / 2 - 22, by, [[0, '#f7e8c4'], [0.5, '#fdf6de'], [1, '#efdcb2']]);
    rr(ctx, px, by + 16, bw / 2 - 30, bh - 32, 10); ctx.fill();
  };
  page(bx + 16); page(bx + bw / 2 + 14);
  ctx.fillStyle = 'rgba(120,90,40,0.35)'; ctx.fillRect(bx + bw / 2 - 4, by + 16, 8, bh - 32);
  // left page: chart of coast, rocks, ship route, lighthouse
  const cx = bx + 34, cy = by + 36, cw = bw / 2 - 66, ch = 250;
  ctx.fillStyle = '#bfe0ea'; rr(ctx, cx, cy, cw, ch, 8); ctx.fill();
  ctx.strokeStyle = '#7aa8bc'; ctx.lineWidth = 2; ctx.stroke();
  // coast
  ctx.fillStyle = '#e8d9ae';
  ctx.beginPath(); ctx.moveTo(cx, cy + ch);
  ctx.quadraticCurveTo(cx + cw * 0.3, cy + ch * 0.55, cx + cw * 0.52, cy + ch * 0.72);
  ctx.quadraticCurveTo(cx + cw * 0.75, cy + ch * 0.9, cx + cw, cy + ch * 0.8);
  ctx.lineTo(cx + cw, cy + ch); ctx.closePath(); ctx.fill();
  // lighthouse on the point
  const lx = cx + cw * 0.52, ly = cy + ch * 0.72;
  ctx.fillStyle = '#fdf6de'; ctx.fillRect(lx - 9, ly - 58, 18, 58);
  ctx.fillStyle = '#b3311f'; ctx.fillRect(lx - 9, ly - 44, 18, 12); ctx.fillRect(lx - 9, ly - 20, 18, 12);
  circle(ctx, lx, ly - 66, 11, AMBER);
  drawBeam(ctx, lx, ly - 66, cx + cw * 0.94, cy + ch * 0.3, 20, 0.9);
  // rocks + dashed ship route heading for them
  drawRocks(ctx, cx + cw * 0.72, cy + ch * 0.78, 86, state.phase);
  ctx.strokeStyle = '#b3311f'; ctx.lineWidth = 3.5; ctx.setLineDash([9, 7]);
  ctx.beginPath(); ctx.moveTo(cx + 18, cy + 40);
  ctx.quadraticCurveTo(cx + cw * 0.45, cy + ch * 0.3, cx + cw * 0.8, cy + ch * 0.62); ctx.stroke();
  ctx.setLineDash([]);
  drawShip(ctx, cx + cw * 0.3, cy + ch * 0.34, 104, state.phase);
  text(ctx, 'SHIP → ROCKS', cx + cw * 0.3, cy + 22, 17, '#7e2f26', 'center', '900');
  text(ctx, 'THE REEF CHART', cx + cw / 2, cy + ch + 24, 18, '#6e4f1e', 'center', '900');
  // right page: keeper's entries
  const rx = bx + bw / 2 + 40;
  text(ctx, "KEEPER'S LOG", rx + 130, by + 52, 24, '#6e4f1e', 'center', '900', 'Georgia, serif');
  const entries = [
    'Storm rising. Door locks: 3.',
    'Ship sighted, no light seen.',
    'Oil reserve: 7.2 L. Spend it well.',
    'Code is what I count, nightly:',
  ];
  entries.forEach((line, i) => text(ctx, line, rx, by + 96 + i * 36, 21, '#4a3a20', 'left', '600', 'Georgia, serif'));
  // the code giant across both pages
  const digits = ['7', '3', '8', '1'];
  const labels = ['FLASHES', 'BELLS', 'GULLS', 'ROCK'];
  digits.forEach((d, i) => {
    const dx = bx + 96 + i * 172;
    text(ctx, d, dx, by + 378, 112, '#b3311f', 'center', '900', 'Georgia, serif');
    text(ctx, labels[i], dx, by + 444, 19, '#6e4f1e', 'center', '900');
    if (i < 3) text(ctx, '-', dx + 86, by + 374, 58, '#6e4f1e', 'center', '900');
  });

  // giant oil price card
  const px = 766, py = 112, pw = 480, ph = 484;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, px + 8, py + 10, pw, ph, 18); ctx.fill();
  ctx.fillStyle = grad(ctx, px, py, px, py + ph, [[0, '#0e3a4e'], [1, '#082633']]);
  rr(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 4; ctx.stroke();
  // flame
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(px + 58, py + 14);
  ctx.quadraticCurveTo(px + 84, py + 52, px + 74, py + 74);
  ctx.quadraticCurveTo(px + 66, py + 90, px + 58, py + 90);
  ctx.quadraticCurveTo(px + 42, py + 90, px + 40, py + 70);
  ctx.quadraticCurveTo(px + 40, py + 48, px + 58, py + 14); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.ellipse(px + 58, py + 68, 9, 16, 0.1, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'EVERY LIGHT', px + 96, py + 40, 37, '#ffd98a', 'left', '900');
  text(ctx, 'COSTS OIL', px + 96, py + 78, 37, '#ffd98a', 'left', '900');
  const rows = [
    ['HINT 1', OIL_PRICES_L.hint1, state.hintsBought >= 1],
    ['HINT 2', OIL_PRICES_L.hint2, state.hintsBought >= 2],
    ['WRONG CODE', OIL_PRICES_L.wrongCode, state.wrongCodes > 0],
    ['FAST LENS SPIN', OIL_PRICES_L.fastSpin, state.oilBreakdown.fastSpin > 0],
  ];
  rows.forEach(([label, price, paid], i) => {
    const ry = py + 128 + i * 58;
    ctx.fillStyle = paid ? 'rgba(255,180,58,0.22)' : 'rgba(255,255,255,0.07)';
    rr(ctx, px + 24, ry, pw - 48, 48, 10); ctx.fill();
    text(ctx, label, px + 42, ry + 25, 24, '#ffffff', 'left', '900');
    text(ctx, `-${price.toFixed(1)} L`, px + pw - 42, ry + 25, 27, paid ? '#ffd98a' : '#bcd6e8', 'right', '900');
    if (paid) text(ctx, 'PAID', px + pw - 150, ry + 25, 16, '#7fe8c9', 'right', '900');
  });
  // oil left, huge, with gauge bar
  text(ctx, 'OIL LEFT', px + 118, py + 386, 21, '#bcd6e8', 'left', '900');
  text(ctx, oilText(state.oilLitres), px + pw - 24, py + 392, 54, '#ffd98a', 'right', '900');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, px + 24, py + 424, pw - 48, 26, 13); ctx.fill();
  const frac = Math.max(0, Math.min(1, state.oilLitres / OIL_START_L));
  ctx.fillStyle = grad(ctx, px + 24, 0, px + pw - 24, 0, [[0, '#e07b1f'], [1, AMBER]]);
  rr(ctx, px + 24, py + 424, (pw - 48) * frac, 26, 13); ctx.fill();
  text(ctx, `START ${OIL_START_L.toFixed(1)} L · PAID ${oilText(state.oilPaid)}`, px + pw / 2, py + 468, 18, '#bcd6e8', 'center', '800');
  // keeper pouring into the lamp reservoir, big, between book and card
  drawKeeper(ctx, px - 30, py + ph + 10, 188, 'pour', state.phase);
  // magnifying glass resting on the code digits
  ctx.save(); ctx.translate(bx + 306, by + 196); ctx.rotate(-0.5); ctx.scale(0.72, 0.72);
  ctx.strokeStyle = '#5d3c10'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(30, 30); ctx.lineTo(74, 74); ctx.stroke();
  circle(ctx, 0, 0, 46, 'rgba(190,230,250,0.28)');
  ctx.strokeStyle = BRASS; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 36, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke();
  ctx.restore();
}

function drawFloorFurniture(ctx, id, x, y, phase) {
  // Tiny room contents so each floor reads as a place, not a table row.
  ctx.save(); ctx.translate(x, y);
  // soft contact shadow under every room's contents
  ctx.fillStyle = 'rgba(90,64,28,0.3)';
  ctx.beginPath(); ctx.ellipse(40, 53, 40, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  if (id === 'lamp-room') {
    drawLens(ctx, 22, 24, 19, 0.95, phase);
    ctx.fillStyle = grad(ctx, 48, 0, 74, 0, [[0, '#45637e'], [1, '#1c2f42']]);
    rr(ctx, 48, 4, 26, 44, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(205,232,250,0.5)'; ctx.lineWidth = 1.6;
    rr(ctx, 51, 7, 20, 38, 3); ctx.stroke();
    drawPadlock(ctx, 61, 28, 17, false);
  } else if (id === 'watch-room') {
    ctx.fillStyle = grad(ctx, 0, 34, 0, 42, [[0, '#8a6535'], [1, '#4a320e']]);
    ctx.fillRect(2, 34, 62, 8); ctx.fillRect(6, 42, 7, 12); ctx.fillRect(52, 42, 7, 12);
    ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(2, 34, 62, 1.6);
    ctx.fillStyle = 'rgba(90,64,28,0.4)'; rr(ctx, 14, 19, 38, 19, 3); ctx.fill();
    ctx.fillStyle = grad(ctx, 12, 16, 50, 35, [[0, '#fffaf0'], [1, '#e8d5a8']]);
    rr(ctx, 12, 16, 38, 19, 3); ctx.fill();
    text(ctx, '7-3-8-1', 31, 26, 12.5, '#b3311f', 'center', '900');
    circle(ctx, 60, 22, 13, 'rgba(255,180,58,0.35)');
    circle(ctx, 60, 22, 8, radial(ctx, 57, 19, 11, [[0, '#ffe9a8'], [1, '#e07b1f']]));
  } else if (id === 'oil-store') {
    for (let i = 0; i < 3; i++) {
      const cx2 = 4 + i * 24, cy2 = 14 + (i % 2) * 8;
      ctx.fillStyle = grad(ctx, cx2, 0, cx2 + 19, 0, [[0, '#c9973f'], [0.5, '#8a5a20'], [1, '#4a320e']]);
      rr(ctx, cx2, cy2, 19, 34 - (i % 2) * 8, 4); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.5)'; ctx.fillRect(cx2 + 3, cy2 + 3, 3.4, 28 - (i % 2) * 8);
      ctx.fillStyle = grad(ctx, cx2 + 5, 0, cx2 + 14, 0, [[0, '#f0cd72'], [1, '#8a5a20']]);
      ctx.fillRect(cx2 + 5, cy2 - 6, 9, 7);
    }
    text(ctx, 'OIL', 14, 32, 10, '#ffe9b0', 'center', '900');
  } else if (id === 'quarters') {
    ctx.fillStyle = grad(ctx, 0, 30, 0, 44, [[0, '#a8432f'], [1, '#5d1f16']]);
    rr(ctx, 2, 30, 46, 14, 5); ctx.fill(); // bunk blanket with fold lines
    ctx.strokeStyle = 'rgba(60,18,10,0.55)'; ctx.lineWidth = 1.6;
    for (const fx of [14, 26, 38]) { ctx.beginPath(); ctx.moveTo(fx, 31); ctx.lineTo(fx - 2, 43); ctx.stroke(); }
    ctx.fillStyle = grad(ctx, 4, 24, 20, 34, [[0, '#fffaf0'], [1, '#e0cda2']]);
    rr(ctx, 4, 24, 16, 10, 4); ctx.fill();
    ctx.fillStyle = grad(ctx, 56, 0, 74, 0, [[0, '#33465c'], [1, '#0e1a26']]);
    rr(ctx, 56, 16, 18, 30, 4); ctx.fill(); // stove
    circle(ctx, 65, 30, 9.5, 'rgba(255,150,50,0.4)');
    circle(ctx, 65, 30, 5.5, radial(ctx, 63, 28, 8, [[0, '#ffe9a8'], [1, '#e07b1f']]));
    ctx.strokeStyle = '#20313f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(65, 16); ctx.lineTo(65, 2); ctx.stroke();
  } else if (id === 'workshop') {
    ctx.strokeStyle = grad(ctx, 8, 10, 40, 42, [[0, '#a87c34'], [1, '#4a320e']]); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(24, 26, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(24, 26, 13.4, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    ctx.strokeStyle = '#6e4f2a'; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = phase * 0.8 + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(24, 26); ctx.lineTo(24 + Math.cos(a) * 16, 26 + Math.sin(a) * 16); ctx.stroke();
    }
    rivet(ctx, 24, 26, 3.6, '#c9973f');
    ctx.fillStyle = grad(ctx, 0, 36, 0, 44, [[0, '#8a6535'], [1, '#4a320e']]);
    ctx.fillRect(48, 36, 28, 8); ctx.fillRect(52, 44, 6, 10); ctx.fillRect(66, 44, 6, 10);
    drawKeyIcon(ctx, 62, 26, 20, '#a8781f');
  } else { // entry hall
    ctx.fillStyle = grad(ctx, 8, 0, 42, 0, [[0, '#45637e'], [0.6, '#31465a'], [1, '#16242f']]);
    rr(ctx, 8, 2, 34, 50, 5); ctx.fill();
    grain(ctx, 8, 2, 34, 50, 30, 41, 0.2);
    dampStreaks(ctx, 10, 4, 30, 40, 4, 43, 'rgba(140,84,48,');
    ctx.strokeStyle = '#16242f'; ctx.lineWidth = 3;
    rr(ctx, 8, 2, 34, 50, 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(205,232,250,0.45)'; ctx.lineWidth = 1.6;
    rr(ctx, 12, 6, 26, 42, 4); ctx.stroke();
    rivet(ctx, 36, 28, 3.6, '#c9973f');
    ctx.fillStyle = grad(ctx, 50, 0, 73, 0, [[0, '#2c3e50'], [1, '#0c141e']]);
    rr(ctx, 50, 34, 10, 18, 3); ctx.fill(); rr(ctx, 63, 34, 10, 18, 3); ctx.fill();
    ctx.fillStyle = 'rgba(190,225,255,0.45)';
    ctx.fillRect(52, 36, 2, 13); ctx.fillRect(65, 36, 2, 13);
  }
  ctx.restore();
}

// ---------- shot 3: tower cutaway progress ----------
function drawProgressMapOld(ctx, state) {
  drawStormSea(ctx, 0, 0, W, SCENE_BOTTOM, state.phase);
  ctx.fillStyle = 'rgba(6,18,32,0.3)'; ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  drawHeader(ctx, state, 'SIX FLOORS OF LIGHT', 'THE TOWER CUTAWAY · EVERY FLOOR A ROOM, EVERY LOCK COUNTED');

  // sea drama on the right: beam, ship, rocks
  const tx = 36, tw = 668, topY = 204, floorH = 63;
  drawBeam(ctx, tx + tw / 2, 150, 1050, 292 + Math.sin(state.phase * 0.55) * 20, 72, 1);
  drawShip(ctx, 1062, 386, 300, state.phase);
  drawRocks(ctx, 980, 540, 220, state.phase);
  drawRocks(ctx, 8, SCENE_BOTTOM - 2, 200, state.phase);

  // lamp cap + keeper on the gallery
  ctx.fillStyle = '#20313f'; rr(ctx, tx + tw / 2 - 104, 112, 208, 82, 12); ctx.fill();
  ctx.strokeStyle = '#7d93a8'; ctx.lineWidth = 3; ctx.stroke();
  drawLens(ctx, tx + tw / 2, 153, 36, lampBrightness(state), state.phase);
  ctx.fillStyle = '#16242f';
  ctx.beginPath(); ctx.moveTo(tx + tw / 2 - 122, 116); ctx.lineTo(tx + tw / 2, 94);
  ctx.lineTo(tx + tw / 2 + 122, 116); ctx.closePath(); ctx.fill();
  drawKeeper(ctx, tx + 74, topY + 2, 62, 'crank', state.phase);

  // each floor a wide visual room slice
  const wallTones = ['#f7e3b0', '#eeddB4', '#e6d3a2', '#dfc896', '#d8bd8a', '#d0b47e'];
  FLOORS.forEach((floor, i) => {
    const fy = topY + i * floorH;
    const inset = i * 5;
    const fx = tx + inset, fw = tw - inset * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, fx + 5, fy + 6, fw, floorH - 6, 9); ctx.fill();
    ctx.fillStyle = grad(ctx, fx, fy, fx, fy + floorH, [[0, wallTones[i]], [1, '#c9ae76']]);
    rr(ctx, fx, fy, fw, floorH - 6, 9); ctx.fill();
    ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 2.5; ctx.stroke();
    // tower stripes on outer walls
    ctx.fillStyle = i % 2 ? '#b3311f' : '#fdf6de';
    ctx.fillRect(fx, fy, 22, floorH - 6);
    ctx.fillRect(fx + fw - 22, fy, 22, floorH - 6);
    // room furniture, scaled up
    ctx.save(); ctx.translate(fx + 36, fy + 4); ctx.scale(1.35, 1.35);
    drawFloorFurniture(ctx, floor.id, 0, 0, state.phase);
    ctx.restore();
    // name + job
    text(ctx, floor.name, fx + 158, fy + 20, 20, INK, 'left', '900');
    text(ctx, floor.job, fx + 158, fy + 44, 16, '#6e4f1e', 'left', '700');
    // lock pips with clear air before the big count
    floor.locks.forEach((lock, li) => {
      drawPadlock(ctx, fx + 402 + li * 30, fy + 30, 25, state.solvedLocks.has(lock.id));
    });
    const solved = floor.locks.filter((l) => state.solvedLocks.has(l.id)).length;
    const found = floor.clues.filter((c) => state.foundClues.has(c.id)).length;
    text(ctx, `${solved}/5`, fx + fw - 58, fy + 22, 28, INK, 'center', '900');
    text(ctx, `${found}/4 clues`, fx + fw - 58, fy + 46, 14, '#6e4f1e', 'center', '800');
  });

  // vertical oil pipe down the tower: amber level = reserve, keeper's route
  const pipeX = tx + tw + 26;
  ctx.fillStyle = 'rgba(190,225,240,0.25)'; rr(ctx, pipeX, topY, 26, floorH * 6 - 6, 12); ctx.fill();
  const lvl = Math.max(0, Math.min(1, state.oilLitres / OIL_START_L));
  ctx.fillStyle = grad(ctx, pipeX, topY + (floorH * 6) * (1 - lvl), pipeX, topY + floorH * 6,
    [[0, '#ffb43a'], [1, '#c46a10']]);
  rr(ctx, pipeX + 3, topY + (floorH * 6 - 6) * (1 - lvl) + 3, 20, (floorH * 6 - 12) * lvl, 9); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3.5; rr(ctx, pipeX, topY, 26, floorH * 6 - 6, 12); ctx.stroke();
  text(ctx, oilText(state.oilLitres), pipeX + 13, topY + floorH * 6 + 14, 18, '#ffd98a', 'center', '900');
  // dashed climbing route keeper took, floor to floor
  ctx.strokeStyle = 'rgba(255,217,138,0.9)'; ctx.lineWidth = 3.5; ctx.setLineDash([8, 7]);
  ctx.beginPath();
  FLOORS.forEach((floor, i) => {
    const ry = topY + i * floorH + 30;
    if (i === 0) ctx.moveTo(tx + 146, ry); else ctx.lineTo(tx + 146 + (i % 2) * 18, ry);
  });
  ctx.stroke(); ctx.setLineDash([]);
  // floating arithmetic card over the sea (no table)
  const px = 772, py = 112, pw = 474, ph = 148;
  ctx.fillStyle = 'rgba(8,26,40,0.94)'; rr(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, `${FLOORS.length} FLOORS × 5 LOCKS × 4 CLUES`, px + pw / 2, py + 34, 27, '#ffd98a', 'center', '900');
  text(ctx, `LOCKS ${state.solvedLocks.size}/${LOCK_COUNT} · CLUES ${state.foundClues.size}/${CLUE_COUNT} · 9 BYPASSED IN STORM`,
    px + pw / 2, py + 68, 17.5, '#ffffff', 'center', '900');
  text(ctx, `OIL ${OIL_START_L.toFixed(1)} − HINTS ${state.oilBreakdown.hints.toFixed(1)} − WRONG ${state.oilBreakdown.wrongCodes.toFixed(1)} = ${oilText(state.oilLitres)} LEFT`,
    px + pw / 2, py + 100, 20, '#ffffff', 'center', '900');
  text(ctx, 'ONE LOCK TO GO: THE CODE LOCK, 7381', px + pw / 2, py + 128, 19, '#ffd98a', 'center', '900');
}

// ---------- shot 4: debrief ----------
function drawDebriefOld(ctx, state) {
  drawStormSea(ctx, 0, 0, W, SCENE_BOTTOM, state.phase, { dawn: state.ended === 'saved' ? 1 : 0 });
  drawHeader(ctx, state, 'WHAT HAPPENED',
    state.ended === 'saved' ? 'THE BEAM RAKED THE SHIP · SHE TURNED OFF THE ROCKS' : 'THE LIGHT FAILED');
  // lighthouse on its rock, keeper waving from the gallery
  drawRocks(ctx, 40, SCENE_BOTTOM - 4, 300, state.phase);
  const tx = 128, tw = 128;
  for (let i = 0; i < 5; i++) {
    const fy = 210 + i * 74, inset = i * 3;
    ctx.fillStyle = i % 2 ? '#b3311f' : '#fdf6de';
    ctx.fillRect(tx + inset, fy, tw - inset * 2, 74);
    ctx.strokeStyle = 'rgba(60,40,20,0.4)'; ctx.lineWidth = 2;
    ctx.strokeRect(tx + inset, fy, tw - inset * 2, 74);
    ctx.fillStyle = '#20313f'; rr(ctx, tx + tw / 2 - 13, fy + 22, 26, 36, 10); ctx.fill();
    circle(ctx, tx + tw / 2, fy + 34, 6, '#ffd98a');
  }
  ctx.fillStyle = '#20313f'; rr(ctx, tx + 8, 130, tw - 16, 80, 10); ctx.fill();
  drawLens(ctx, tx + tw / 2, 170, 33, lampBrightness(state), state.phase);
  ctx.fillStyle = '#16242f';
  ctx.beginPath(); ctx.moveTo(tx - 6, 134); ctx.lineTo(tx + tw / 2, 98); ctx.lineTo(tx + tw + 6, 134); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#31465a'; ctx.fillRect(tx - 18, 208, tw + 36, 12); // gallery deck
  drawKeeper(ctx, 338, SCENE_BOTTOM - 2, 318, 'wave', state.phase);
  drawBeam(ctx, tx + tw / 2, 170, 900, 300, 54, lampBrightness(state) * 0.8);
  // ship safe, sailing clear of the rocks
  drawRocks(ctx, 990, 540, 200, state.phase);
  drawShip(ctx, 1078, 420, 238, state.phase, { label: 'SHIP SAFE' });

  // dawn gulls circling the saved ship
  ctx.strokeStyle = 'rgba(255,250,238,0.95)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const gx = 880 + i * 62 + Math.sin(state.phase * 1.2 + i * 2) * 12;
    const gy = 170 + (i % 3) * 40 + Math.cos(state.phase * 1.6 + i) * 6;
    const flap = Math.sin(state.phase * 6.5 + i * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 18, gy + flap); ctx.quadraticCurveTo(gx - 6, gy - 8, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 8, gx + 18, gy + flap); ctx.stroke();
    circle(ctx, gx, gy + 1, 3.6, 'rgba(255,250,238,0.95)');
  }
  // bill panel
  const px = 438, py = 112, pw = 506, ph = 484;
  ctx.fillStyle = 'rgba(8,26,40,0.94)'; rr(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, gradeFor(state), px + pw / 2, py + 40, 34, '#ffd98a', 'center', '900', 'Georgia, serif');
  const story = state.ended === 'saved'
    ? 'Brass key, lens gear, code 7381 — then one fast spin. The beam raked the bridge; the ship turned with 07:42 to spare.'
    : 'The oil or the clock ran out before the beam could turn the ship.';
  wrapText(ctx, story, px + 32, py + 84, pw - 64, 27, 20, '#ffffff', '600');
  // oil bill
  const billY = py + 184;
  text(ctx, 'THE OIL BILL', px + 32, billY, 21, '#bcd6e8', 'left', '900');
  const rows = [
    ['Reserve at stormfall', OIL_START_L, ''],
    ['Hint 1 + hint 2', -(OIL_PRICES_L.hint1 + OIL_PRICES_L.hint2), state.hintsBought ? '' : 'not bought'],
    ['One wrong code', -OIL_PRICES_L.wrongCode, state.wrongCodes ? '' : 'none'],
    ['Fast lens spin', -OIL_PRICES_L.fastSpin, state.oilBreakdown.fastSpin ? '' : 'not spun'],
  ];
  rows.forEach(([label, val, note], i) => {
    const ry = billY + 32 + i * 38;
    text(ctx, label, px + 32, ry, 21, '#ffffff', 'left', '700');
    if (note) text(ctx, note, px + 300, ry, 16, '#bcd6e8', 'left', '600');
    text(ctx, `${val > 0 ? '' : '−'}${Math.abs(val).toFixed(1)} L`, px + pw - 32, ry, 23,
      val > 0 ? '#ffffff' : '#ffb43a', 'right', '900');
  });
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px + 32, billY + 188); ctx.lineTo(px + pw - 32, billY + 188); ctx.stroke();
  text(ctx, 'OIL LEFT IN THE LAMP', px + 32, billY + 214, 22, '#ffffff', 'left', '900');
  text(ctx, oilText(state.oilLitres), px + pw - 32, billY + 216, 36, '#ffd98a', 'right', '900');
  text(ctx, `PAID ${oilText(state.oilPaid)} · LOCKS ${state.solvedLocks.size}/${LOCK_COUNT} · 9 BYPASSED · CLUES ${state.foundClues.size}/${CLUE_COUNT}`,
    px + pw / 2, billY + 250, 18, '#bcd6e8', 'center', '800');
  text(ctx, 'Key, wick, matches, logbook, telescope — all used.',
    px + pw / 2, billY + 276, 18, '#ffffff', 'center', '700');
}

// ---------- keypad modal + hover ----------
export const KEYPAD_KEYS = [];
{
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⏎'];
  keys.forEach((key, i) => {
    KEYPAD_KEYS.push({ key, x: 512 + (i % 3) * 92, y: 300 + Math.floor(i / 3) * 76, w: 80, h: 64 });
  });
}

export function drawKeypadModal(ctx, state) {
  ctx.fillStyle = 'rgba(4,12,22,0.62)'; ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  const px = 470, py = 108, pw = 340, ph = 472;
  ctx.fillStyle = grad(ctx, px, py, px, py + ph, [[0, '#8a5a20'], [1, '#5d3c10']]);
  rr(ctx, px, py, pw, ph, 20); ctx.fill();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, 'CODE LOCK', px + pw / 2, py + 38, 30, '#ffe9b0', 'center', '900');
  ctx.fillStyle = '#0d2b3a'; rr(ctx, px + 34, py + 66, pw - 68, 66, 10); ctx.fill();
  const shown = `${state.keypadEntry}${'·'.repeat(Math.max(0, 4 - state.keypadEntry.length))}`;
  text(ctx, shown, px + pw / 2, py + 100, 48, '#7fe8c9', 'center', '900', 'Courier New, monospace');
  text(ctx, `WRONG CODE BURNS ${OIL_PRICES_L.wrongCode.toFixed(1)} L`, px + pw / 2, py + 158, 19, '#ffd98a', 'center', '900');
  for (const k of KEYPAD_KEYS) {
    ctx.fillStyle = '#fdf3d8'; rr(ctx, k.x, k.y, k.w, k.h, 12); ctx.fill();
    ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, k.key, k.x + k.w / 2, k.y + k.h / 2 + 1, 32, INK, 'center', '900');
  }
}

export function drawHoverLabel(ctx, state) {
  if (!state.hover || state.staged) return;
  const label = state.hover.label;
  ctx.font = '800 18px Helvetica, Arial, sans-serif';
  const w = ctx.measureText(label).width + 30;
  const x = Math.min(W - w - 12, Math.max(12, state.hover.x - w / 2));
  const y = Math.max(62, state.hover.y - 46);
  ctx.fillStyle = 'rgba(8,22,36,0.92)'; rr(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + 18, 18, '#ffffff', 'center', '800');
}

// ---------- shot 2 v2: room POV, desk foreground ----------
export function drawClueDesk(ctx, state) {
  const phase = state.phase;
  // storm window fills the back wall
  drawStormSea(ctx, 0, 0, W, SCENE_BOTTOM, phase);
  drawBeam(ctx, 168, 300, 880, 300 + Math.sin(phase * 0.55) * 14, 84, 1);
  drawRocks(ctx, 760, 500, 200, phase);
  drawShip(ctx, 852, 356, 240, phase);
  for (const [count, alpha, lw, len] of [[70, 0.2, 1.4, 17], [44, 0.48, 2.4, 30]]) {
    ctx.strokeStyle = `rgba(190,225,255,${alpha})`; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const rx = ((i * 173 + count * 7) % 1280), ry = ((i * 97 + phase * 220) % 612);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - len * 0.31, ry + len); ctx.stroke();
    }
  }
  fogBand(ctx, 0, 440, W, 90, 0.15);
  // interior arch frame: stone pillars with courses + damp
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_BOTTOM, [[0, '#24465e'], [1, '#0e2434']]);
  ctx.beginPath(); ctx.rect(0, 0, W, SCENE_BOTTOM);
  ctx.moveTo(56, SCENE_BOTTOM); ctx.lineTo(56, 200);
  ctx.quadraticCurveTo(56, 70, W / 2, 58);
  ctx.quadraticCurveTo(W - 56, 70, W - 56, 200);
  ctx.lineTo(W - 56, SCENE_BOTTOM); ctx.closePath(); ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2.4;
  for (let row = 0, y = 120; y < SCENE_BOTTOM; y += 56, row++) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(58, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - 58, y); ctx.lineTo(W, y); ctx.stroke();
    const jx = row % 2 ? 20 : 38;
    ctx.beginPath(); ctx.moveTo(jx, y); ctx.lineTo(jx, y + 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - jx, y); ctx.lineTo(W - jx, y + 56); ctx.stroke();
  }
  grain(ctx, 0, 92, 56, SCENE_BOTTOM - 92, 170, 53, 0.2);
  grain(ctx, W - 56, 92, 56, SCENE_BOTTOM - 92, 170, 61, 0.2);
  dampStreaks(ctx, 2, 130, 50, 280, 6, 67);
  dampStreaks(ctx, W - 52, 130, 50, 280, 6, 71);
  ctx.strokeStyle = 'rgba(255,214,140,0.45)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(56, SCENE_BOTTOM); ctx.lineTo(56, 200);
  ctx.quadraticCurveTo(56, 70, W / 2, 58);
  ctx.quadraticCurveTo(W - 56, 70, W - 56, 200); ctx.lineTo(W - 56, SCENE_BOTTOM); ctx.stroke();
  drawHeader(ctx, state, 'THE LOGBOOK — IN PLAIN SIGHT', 'TOMAS POURS OIL · EVERY THOUGHT BURNS IT');
  // lens left on pedestal: planked wood, iron strap, lamp-light rake
  ctx.fillStyle = grad(ctx, 76, 0, 268, 0, [[0, '#3a2a18'], [0.5, '#6b4c2c'], [1, '#2c1e10']]);
  rr(ctx, 76, 386, 192, 226, 8); ctx.fill();
  ctx.save(); rr(ctx, 76, 386, 192, 226, 8); ctx.clip();
  ctx.strokeStyle = 'rgba(24,14,6,0.45)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) {
    const gx = 92 + i * 27;
    ctx.beginPath(); ctx.moveTo(gx, 388);
    ctx.bezierCurveTo(gx + 4, 460, gx - 4, 540, gx, SCENE_BOTTOM); ctx.stroke();
  }
  grain(ctx, 76, 386, 192, 226, 110, 73, 0.18);
  ctx.fillStyle = grad(ctx, 76, 0, 268, 0,
    [[0, 'rgba(255,220,170,0.2)'], [0.45, 'rgba(255,220,170,0)'], [1, 'rgba(0,0,0,0.42)']]);
  ctx.fillRect(76, 386, 192, 226);
  ctx.restore();
  ctx.fillStyle = grad(ctx, 0, 398, 0, 412, [[0, '#4c6076'], [0.5, '#2c3e50'], [1, '#16242f']]);
  ctx.fillRect(76, 398, 192, 13);
  for (let i = 0; i < 6; i++) rivet(ctx, 94 + i * 31, 404.5, 3);
  drawLens(ctx, 172, 300, 88, lampBrightness(state), phase);
  ctx.strokeStyle = 'rgba(74,53,18,0.85)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(172, 212); ctx.lineTo(172, 388); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(84, 300); ctx.lineTo(260, 300); ctx.stroke();
  text(ctx, 'THE LAMP', 172, 420, 18, '#ffd98a', 'center', '900');
  text(ctx, oilText(state.oilLitres) + ' LEFT', 172, 450, 26, '#ffffff', 'center', '900');
  // keeper pouring, centre-left, big
  drawKeeper(ctx, 408, 612, 408, 'pour', phase);
  // foreground desk: plank grain, knots, wet sheen, amber reflection
  ctx.fillStyle = grad(ctx, 0, 470, 0, SCENE_BOTTOM, [[0, '#7a5830'], [0.4, '#5d4226'], [1, '#33241a']]);
  ctx.fillRect(0, 470, W, SCENE_BOTTOM - 470);
  for (let x = 0, pi = 0; x < W; x += 110, pi++) {
    ctx.fillStyle = pi % 2 ? 'rgba(255,220,170,0.05)' : 'rgba(0,0,0,0.09)';
    poly2(ctx, [[x, 470], [x + 110, 470], [x + 80, SCENE_BOTTOM], [x - 30, SCENE_BOTTOM]], ctx.fillStyle);
    ctx.strokeStyle = 'rgba(24,14,6,0.35)'; ctx.lineWidth = 1.3;
    for (let gline = 0; gline < 3; gline++) {
      const gx = x + 22 + gline * 34;
      ctx.beginPath(); ctx.moveTo(gx, 472);
      ctx.bezierCurveTo(gx - 9, 516, gx - 19, 566, gx - 28, SCENE_BOTTOM); ctx.stroke();
    }
    if (pi % 3 === 2) {
      ctx.strokeStyle = 'rgba(24,14,6,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(x + 52, 540, 7, 4, -0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + 52, 540, 3, 1.7, -0.3, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2.4;
  for (let x = 0; x < W; x += 110) { ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x - 30, SCENE_BOTTOM); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,214,140,0.5)'; ctx.fillRect(0, 470, W, 3); // lit desk edge
  ctx.fillStyle = radial(ctx, 300, 545, 420, [[0, 'rgba(255,190,90,0.22)'], [1, 'rgba(255,180,80,0)']]);
  ctx.save(); ctx.translate(300, 545); ctx.scale(1, 0.24);
  ctx.beginPath(); ctx.arc(0, 0, 420, 0, Math.PI * 2); ctx.fill(); ctx.restore(); // lamp pool on desk
  for (let i = 0; i < 26; i++) { // spilled oil droplets glinting
    const dx = 90 + ((i * 89) % 560), dy = 500 + ((i * 47) % 96);
    circle(ctx, dx, dy, 1.6 + (i % 3), 'rgba(255,214,140,0.5)');
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 36; i++) { // broken amber reflection on the wet desk
    const rx = 60 + ((i * 137) % 700), ry = 486 + ((i * 53) % 112);
    ctx.strokeStyle = `rgba(255,196,92,${0.1 + (i % 5) * 0.05})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 16 + (i % 4) * 9, ry); ctx.stroke();
  }
  const bx = 492, by = 424, bw = 512, bh = 184;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rr(ctx, bx + 8, by + 12, bw, bh, 14); ctx.fill();
  ctx.fillStyle = grad(ctx, bx, by, bx + bw, by + bh, [[0, '#7a5226'], [0.5, '#5d3c10'], [1, '#33200a']]);
  rr(ctx, bx, by, bw, bh, 14); ctx.fill();
  grain(ctx, bx, by, bw, bh, 130, 79, 0.22); // worn leather
  ctx.strokeStyle = 'rgba(255,226,170,0.5)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
  rr(ctx, bx + 7, by + 7, bw - 14, bh - 14, 11); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = grad(ctx, bx, by, bx + bw, by,
    [[0, '#f2dfae'], [0.28, '#fdf6de'], [0.5, '#e8d5a8'], [0.72, '#fdf6de'], [1, '#ecd9ae']]);
  rr(ctx, bx + 14, by + 12, bw - 28, bh - 24, 10); ctx.fill();
  ctx.save(); rr(ctx, bx + 14, by + 12, bw - 28, bh - 24, 10); ctx.clip();
  grain(ctx, bx + 14, by + 12, bw - 28, bh - 24, 150, 83, 0.1); // paper fibre + foxing
  ctx.fillStyle = grad(ctx, bx + bw / 2 - 34, 0, bx + bw / 2 + 34, 0,
    [[0, 'rgba(120,90,40,0)'], [0.5, 'rgba(120,90,40,0.42)'], [1, 'rgba(120,90,40,0)']]);
  ctx.fillRect(bx + bw / 2 - 34, by + 12, 68, bh - 24); // spine valley shade
  ctx.fillStyle = grad(ctx, 0, by + bh - 44, 0, by + bh - 12,
    [[0, 'rgba(120,90,40,0)'], [1, 'rgba(120,90,40,0.3)']]);
  ctx.fillRect(bx + 14, by + bh - 44, bw - 28, 32);
  ctx.restore();
  text(ctx, "KEEPER'S COUNT — WHAT I COUNT, NIGHTLY", bx + bw / 2, by + 34, 19, '#6e4f1e', 'center', '900');
  const digits = ['7', '3', '8', '1'], labels = ['FLASHES', 'BELLS', 'GULLS', 'ROCK'];
  digits.forEach((d, i) => {
    const dx = bx + 76 + i * 122;
    text(ctx, d, dx, by + 102, 84, '#b3311f', 'center', '900', 'Georgia, serif');
    text(ctx, labels[i], dx, by + 154, 17, '#6e4f1e', 'center', '900');
    if (i < 3) text(ctx, '-', dx + 61, by + 98, 44, '#6e4f1e', 'center', '900');
  });
  // hanging price tags right: every light costs oil, priced decisions
  const rows = [
    ['HINT 1', OIL_PRICES_L.hint1, state.hintsBought >= 1],
    ['HINT 2', OIL_PRICES_L.hint2, state.hintsBought >= 2],
    ['WRONG CODE', OIL_PRICES_L.wrongCode, state.wrongCodes > 0],
    ['FAST SPIN', OIL_PRICES_L.fastSpin, state.oilBreakdown.fastSpin > 0],
  ];
  text(ctx, 'EVERY LIGHT COSTS OIL', 1122, 128, 21, '#ffd98a', 'center', '900');
  rows.forEach(([label, price, paid], i) => {
    const tx = 1032, ty = 148 + i * 66;
    ctx.strokeStyle = 'rgba(255,217,138,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(tx + 90, ty - 12); ctx.lineTo(tx + 90, ty); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, tx + 3, ty + 5, 180, 54, 10); ctx.fill();
    ctx.fillStyle = paid
      ? grad(ctx, tx, ty, tx + 180, ty + 54, [[0, '#a86e0e'], [0.55, '#7a4a12'], [1, '#4a2c08']])
      : grad(ctx, tx, ty, tx + 180, ty + 54, [[0, '#16405a'], [0.55, '#0a2c3e'], [1, '#051824']]);
    rr(ctx, tx, ty, 180, 54, 10); ctx.fill();
    grain(ctx, tx, ty, 180, 54, 36, ty, 0.16);
    ctx.strokeStyle = paid ? '#ffb43a' : '#3e5a72'; ctx.lineWidth = 3;
    rr(ctx, tx, ty, 180, 54, 10); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tx + 12, ty + 2.5); ctx.lineTo(tx + 168, ty + 2.5); ctx.stroke();
    rivet(ctx, tx + 90, ty + 2, 5, '#c9973f');
    text(ctx, label, tx + 90, ty + 20, 17, '#ffffff', 'center', '900');
    text(ctx, `-${price.toFixed(1)} L${paid ? ' PAID' : ''}`, tx + 90, ty + 41, 19,
      paid ? '#7fe8c9' : '#ffd98a', 'center', '900');
  });
}

// ---------- shot 3 v2: tower cutaway, rooms stacked ----------
function drawProgressMapV2(ctx, state) {
  const phase = state.phase;
  drawStormSea(ctx, 0, 0, W, SCENE_BOTTOM, phase);
  drawHeader(ctx, state, 'SIX FLOORS OF LIGHT', 'THE TOWER CUTAWAY · EVERY FLOOR A ROOM, EVERY LOCK COUNTED');
  // beam + ship + rocks right
  drawBeam(ctx, 330, 138, 1030, 300 + Math.sin(phase * 0.55) * 16, 66, 1);
  drawShip(ctx, 1046, 392, 286, phase);
  drawRocks(ctx, 962, 548, 210, phase);
  drawRocks(ctx, 6, SCENE_BOTTOM - 2, 190, phase);
  // tower body
  const tx = 92, tw = 500, topY = 188, floorH = 70;
  // lamp cap
  ctx.fillStyle = '#20313f'; rr(ctx, tx + tw / 2 - 92, 104, 184, 78, 12); ctx.fill();
  ctx.strokeStyle = '#7d93a8'; ctx.lineWidth = 3; ctx.stroke();
  drawLens(ctx, tx + tw / 2, 143, 34, lampBrightness(state), phase);
  ctx.fillStyle = '#16242f';
  ctx.beginPath(); ctx.moveTo(tx + tw / 2 - 110, 108); ctx.lineTo(tx + tw / 2, 84);
  ctx.lineTo(tx + tw / 2 + 110, 108); ctx.closePath(); ctx.fill();
  drawKeeper(ctx, tx + 52, topY + 2, 66, 'crank', phase);
  const tones = ['#f7e3b0', '#eeddb4', '#e6d3a2', '#dfc896', '#d8bd8a', '#d0b47e'];
  FLOORS.forEach((floor, i) => {
    const fy = topY + i * floorH;
    const inset = i * 6, fx = tx + inset, fw = tw - inset * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, fx + 5, fy + 6, fw, floorH - 6, 9); ctx.fill();
    ctx.fillStyle = grad(ctx, fx, fy, fx, fy + floorH, [[0, tones[i]], [1, '#c9ae76']]);
    rr(ctx, fx, fy, fw, floorH - 6, 9); ctx.fill();
    ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = i % 2 ? '#b3311f' : '#fdf6de';
    ctx.fillRect(fx, fy, 24, floorH - 6); ctx.fillRect(fx + fw - 24, fy, 24, floorH - 6);
    ctx.save(); ctx.translate(fx + 38, fy + 5); ctx.scale(1.42, 1.42);
    drawFloorFurniture(ctx, floor.id, 0, 0, phase); ctx.restore();
    text(ctx, floor.name, fx + 148, fy + 22, 19, INK, 'left', '900');
    text(ctx, floor.job, fx + 150, fy + 48, 16.5, '#6e4f1e', 'left', '700');
    floor.locks.forEach((lock, li) =>
      drawPadlock(ctx, fx + 302 + li * 25, fy + 33, 22, state.solvedLocks.has(lock.id)));
    const solved = floor.locks.filter((l) => state.solvedLocks.has(l.id)).length;
    const found = floor.clues.filter((c) => state.foundClues.has(c.id)).length;
    text(ctx, `${solved}/5`, fx + fw - 54, fy + 24, 28, INK, 'center', '900');
    text(ctx, `${found}/4 clues`, fx + fw - 54, fy + 50, 14, '#6e4f1e', 'center', '800');
  });
  // oil pipe beside tower
  const pipeX = tx + tw + 22;
  ctx.fillStyle = 'rgba(190,225,240,0.25)'; rr(ctx, pipeX, topY, 26, floorH * 6 - 6, 12); ctx.fill();
  const lvl = Math.max(0, Math.min(1, state.oilLitres / OIL_START_L));
  ctx.fillStyle = grad(ctx, pipeX, topY + floorH * 6 * (1 - lvl), pipeX, topY + floorH * 6,
    [[0, '#ffb43a'], [1, '#c46a10']]);
  rr(ctx, pipeX + 3, topY + (floorH * 6 - 6) * (1 - lvl) + 3, 20, (floorH * 6 - 12) * lvl, 9); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3.5; rr(ctx, pipeX, topY, 26, floorH * 6 - 6, 12); ctx.stroke();
  text(ctx, 'OIL', pipeX + 13, topY - 16, 16, '#ffd98a', 'center', '900');
  // arithmetic card top-right, text inside padding
  const px = 772, py = 108, pw = 474, ph = 142;
  ctx.fillStyle = 'rgba(8,26,40,0.95)'; rr(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, `${FLOORS.length} FLOORS × 5 LOCKS × 4 CLUES`, px + pw / 2, py + 32, 27, '#ffd98a', 'center', '900');
  text(ctx, `LOCKS ${state.solvedLocks.size}/${LOCK_COUNT} · CLUES ${state.foundClues.size}/${CLUE_COUNT} · 9 BYPASSED`,
    px + pw / 2, py + 64, 19, '#ffffff', 'center', '900');
  text(ctx, `OIL ${OIL_START_L.toFixed(1)} − HINTS ${state.oilBreakdown.hints.toFixed(1)} − WRONG ${state.oilBreakdown.wrongCodes.toFixed(1)} = ${oilText(state.oilLitres)} LEFT`,
    px + pw / 2, py + 94, 20, '#ffffff', 'center', '900');
  text(ctx, 'ONE LOCK TO GO: THE CODE LOCK, 7381', px + pw / 2, py + 122, 19, '#ffd98a', 'center', '900');
}

// ---------- shot 3 v3: six room cards, priced progress ----------
export function drawProgressMap(ctx, state) {
  const phase = state.phase;
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_BOTTOM, [[0, '#1b4670'], [0.55, '#14506e'], [1, '#0a2436']]);
  ctx.fillRect(0, 0, W, SCENE_BOTTOM);
  // faint tower silhouette + beam wash behind the cards: depth without clutter
  ctx.fillStyle = 'rgba(8,24,40,0.4)';
  poly2(ctx, [[596, SCENE_BOTTOM], [612, 190], [668, 190], [684, SCENE_BOTTOM]], ctx.fillStyle);
  ctx.fillStyle = 'rgba(8,24,40,0.5)';
  poly2(ctx, [[600, 192], [640, 150], [680, 192]], ctx.fillStyle);
  circle(ctx, 640, 196, 90, radial(ctx, 640, 196, 90,
    [[0, 'rgba(255,196,92,0.28)'], [1, 'rgba(255,196,92,0)']]));
  grain(ctx, 0, 92, W, SCENE_BOTTOM - 92, 260, 89, 0.1);
  fogBand(ctx, 0, 520, W, 92, 0.13);
  drawHeader(ctx, state, 'SIX FLOORS OF LIGHT', 'EVERY FLOOR A ROOM · EVERY LOCK COUNTED · EVERY LIGHT COSTS OIL');
  text(ctx, `LOCKS ${state.solvedLocks.size}/${LOCK_COUNT} · CLUES ${state.foundClues.size}/${CLUE_COUNT} · 9 BYPASSED IN STORM`,
    640, 116, 24, '#ffffff', 'center', '900');
  text(ctx, `OIL ${OIL_START_L.toFixed(1)} − HINTS ${state.oilBreakdown.hints.toFixed(1)} − WRONG ${state.oilBreakdown.wrongCodes.toFixed(1)} = ${oilText(state.oilLitres)} LEFT · ONE LOCK TO GO: 7381`,
    640, 148, 22, '#ffd98a', 'center', '900');
  const status = ['1 LOCK LEFT', 'OPEN', 'OPEN', 'OPEN', 'OPEN', 'BYPASSED'];
  const oilRoom = ['4.2 L HERE', 'DRY', 'OIL STORE', 'DRY', 'GEARS', 'STORM DOOR'];
  FLOORS.forEach((floor, i) => {
    const cx = 36 + (i % 3) * 416, cy = 172 + Math.floor(i / 3) * 218, cw = 396, ch = 202;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, cx + 6, cy + 9, cw, ch, 16); ctx.fill();
    ctx.fillStyle = grad(ctx, cx, cy, cx + cw, cy + ch, [[0, '#fffaf0'], [0.55, '#fdf6de'], [1, '#e6d09e']]);
    rr(ctx, cx, cy, cw, ch, 16); ctx.fill();
    ctx.save(); rr(ctx, cx, cy, cw, ch, 16); ctx.clip();
    grain(ctx, cx, cy + 52, cw, ch - 52, 90, cx + cy, 0.1); // paper fibre
    ctx.fillStyle = grad(ctx, 0, cy + ch - 40, 0, cy + ch,
      [[0, 'rgba(120,90,40,0)'], [1, 'rgba(120,90,40,0.28)']]);
    ctx.fillRect(cx, cy + ch - 40, cw, 40);
    // floor line under the furniture
    ctx.fillStyle = 'rgba(150,110,60,0.35)'; ctx.fillRect(cx + 14, cy + 142, cw - 28, 3);
    ctx.restore();
    ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 3;
    rr(ctx, cx, cy, cw, ch, 16); ctx.stroke();
    // header band with sheen + rivets
    ctx.fillStyle = grad(ctx, cx, cy, cx + cw, cy + 52, i === 0
      ? [[0, '#d04a30'], [0.55, '#b3311f'], [1, '#7e2113']]
      : i === 5 ? [[0, '#8a744a'], [0.55, '#6e5a3a'], [1, '#453818']]
      : [[0, '#1d6488'], [0.55, '#14506e'], [1, '#0a3448']]);
    rr(ctx, cx, cy, cw, 52, 16); ctx.fill(); ctx.fillRect(cx, cy + 36, cw, 16);
    ctx.save(); rr(ctx, cx, cy, cw, 52, 16); ctx.clip();
    grain(ctx, cx, cy, cw, 52, 44, cx, 0.16);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(cx, cy, cw, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(cx, cy + 48, cw, 4);
    ctx.restore();
    rivet(ctx, cx + cw - 14, cy + 14, 3.2, '#c9973f');
    rivet(ctx, cx + 14, cy + 14, 3.2, '#c9973f');
    text(ctx, `${i + 1}. ${floor.name}`, cx + 20, cy + 27, 23, '#ffffff', 'left', '900');
    text(ctx, status[i], cx + cw - 20, cy + 27, 18, '#ffd98a', 'right', '900');
    // furniture scene
    ctx.save(); ctx.translate(cx + 26, cy + 62); ctx.scale(1.9, 1.9);
    drawFloorFurniture(ctx, floor.id, 0, 0, phase); ctx.restore();
    text(ctx, floor.job, cx + 176, cy + 84, 20, '#6e4f1e', 'left', '800');
    text(ctx, oilRoom[i], cx + 176, cy + 114, 19, '#b3311f', 'left', '900');
    if (i === 0) drawKeeper(ctx, cx + 330, cy + 140, 76, 'crank', phase);
    // lock pips + counts, neat grid
    floor.locks.forEach((lock, li) =>
      drawPadlock(ctx, cx + 46 + li * 40, cy + 164, 34, state.solvedLocks.has(lock.id)));
    const solved = floor.locks.filter((l) => state.solvedLocks.has(l.id)).length;
    const found = floor.clues.filter((c) => state.foundClues.has(c.id)).length;
    text(ctx, `LOCKS ${solved}/5`, cx + cw - 72, cy + 154, 20, INK, 'center', '900');
    text(ctx, `CLUES ${found}/4`, cx + cw - 72, cy + 182, 18, '#6e4f1e', 'center', '900');
  });
}

// ---------- shot 4 v2: numbered story + oil bill ----------
export function drawDebrief(ctx, state) {
  const phase = state.phase;
  drawStormSea(ctx, 0, 0, W, SCENE_BOTTOM, phase, { dawn: state.ended === 'saved' ? 1 : 0 });
  drawHeader(ctx, state, 'WHAT HAPPENED',
    state.ended === 'saved' ? 'THE BEAM RAKED THE SHIP · SHE TURNED OFF THE ROCKS' : 'THE LIGHT FAILED');
  drawRocks(ctx, 30, SCENE_BOTTOM - 4, 280, phase);
  const tx = 110, tw = 116;
  // tower shadow side + gallery deck
  ctx.fillStyle = 'rgba(20,40,60,0.35)';
  poly2(ctx, [[tx + tw - 6, 216], [tx + tw + 34, 248], [tx + tw + 34, SCENE_BOTTOM], [tx + tw - 18, SCENE_BOTTOM]], ctx.fillStyle);
  for (let i = 0; i < 5; i++) {
    const fy = 216 + i * 72, inset = i * 3;
    const fx = tx + inset, fw = tw - inset * 2;
    ctx.fillStyle = grad(ctx, fx, fy, fx + fw, fy, i % 2
      ? [[0, '#d04a30'], [0.45, '#b3311f'], [1, '#6e1c0f']]
      : [[0, '#fffaf0'], [0.45, '#fdf6de'], [1, '#cbb27e']]);
    ctx.fillRect(fx, fy, fw, 72);
    ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, 72); ctx.clip();
    grain(ctx, fx, fy, fw, 72, 70, fy, 0.16); // weathered paint + stone
    ctx.strokeStyle = 'rgba(60,40,20,0.22)'; ctx.lineWidth = 1.4; // masonry courses
    for (let cy2 = fy + 18; cy2 < fy + 72; cy2 += 18) {
      ctx.beginPath(); ctx.moveTo(fx, cy2); ctx.lineTo(fx + fw, cy2); ctx.stroke();
    }
    dampStreaks(ctx, fx + 4, fy + 2, fw - 8, 58, 5, fy + 3, 'rgba(70,60,45,');
    ctx.fillStyle = grad(ctx, 0, fy, 0, fy + 72,
      [[0, 'rgba(255,246,220,0.3)'], [0.3, 'rgba(255,246,220,0)'], [1, 'rgba(40,30,15,0.3)']]);
    ctx.fillRect(fx, fy, fw, 72);
    ctx.restore();
    ctx.strokeStyle = 'rgba(60,40,20,0.45)'; ctx.lineWidth = 2;
    ctx.strokeRect(fx, fy, fw, 72);
    // arched window: stone surround, glowing glass, mullion cross
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, tx + tw / 2 - 15, fy + 19, 30, 40, 11); ctx.fill();
    ctx.fillStyle = grad(ctx, tx + tw / 2 - 13, fy + 20, tx + tw / 2 + 13, fy + 56,
      [[0, '#ffe9a8'], [0.55, '#f2b01e'], [1, '#b8770e']]);
    rr(ctx, tx + tw / 2 - 13, fy + 20, 26, 36, 10); ctx.fill();
    ctx.strokeStyle = '#20313f'; ctx.lineWidth = 3;
    rr(ctx, tx + tw / 2 - 13, fy + 20, 26, 36, 10); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(tx + tw / 2, fy + 21); ctx.lineTo(tx + tw / 2, fy + 55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx + tw / 2 - 12, fy + 38); ctx.lineTo(tx + tw / 2 + 12, fy + 38); ctx.stroke();
    circle(ctx, tx + tw / 2, fy + 32, 5, 'rgba(255,250,230,0.85)');
  }
  // gallery deck + railing under the lamp room
  ctx.fillStyle = grad(ctx, 0, 206, 0, 218, [[0, '#4c6076'], [1, '#16242f']]);
  ctx.fillRect(tx - 8, 206, tw + 16, 11);
  ctx.strokeStyle = 'rgba(32,49,63,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(tx - 8, 196); ctx.lineTo(tx + tw + 8, 196); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(tx - 4 + i * 15, 196); ctx.lineTo(tx - 4 + i * 15, 207); ctx.stroke();
  }
  ctx.fillStyle = grad(ctx, tx + 8, 136, tx + tw - 8, 216, [[0, '#33465c'], [0.6, '#20313f'], [1, '#0e1a26']]);
  rr(ctx, tx + 8, 136, tw - 16, 80, 10); ctx.fill();
  grain(ctx, tx + 8, 136, tw - 16, 80, 50, 97, 0.18);
  ctx.strokeStyle = 'rgba(205,232,250,0.4)'; ctx.lineWidth = 2.2;
  rr(ctx, tx + 8, 136, tw - 16, 80, 10); ctx.stroke();
  for (const mx of [tx + 30, tx + tw - 30]) { // lamp-room mullions
    ctx.strokeStyle = 'rgba(10,20,30,0.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(mx, 140); ctx.lineTo(mx, 212); ctx.stroke();
  }
  drawLens(ctx, tx + tw / 2, 176, 33, lampBrightness(state), phase);
  ctx.fillStyle = grad(ctx, tx - 6, 104, tx + tw + 6, 140, [[0, '#2c4256'], [1, '#0c1622']]);
  ctx.beginPath(); ctx.moveTo(tx - 6, 140); ctx.lineTo(tx + tw / 2, 104); ctx.lineTo(tx + tw + 6, 140); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.65)'; ctx.lineWidth = 2.4; // dawn light on the roof edge
  ctx.beginPath(); ctx.moveTo(tx - 6, 140); ctx.lineTo(tx + tw / 2, 104); ctx.stroke();
  rivet(ctx, tx + tw / 2, 108, 4, '#c9973f');
  drawBeam(ctx, tx + tw / 2, 176, 900, 300, 54, lampBrightness(state) * 0.8);
  drawKeeper(ctx, 316, SCENE_BOTTOM - 2, 306, 'wave', phase);
  drawRocks(ctx, 1006, 548, 190, phase);
  drawShip(ctx, 1086, 430, 226, phase, { label: 'SHIP SAFE' });
  ctx.strokeStyle = 'rgba(255,250,238,0.95)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const gx = 880 + i * 66 + Math.sin(phase * 1.2 + i * 2) * 12;
    const gy = 156 + (i % 3) * 38 + Math.cos(phase * 1.6 + i) * 6;
    const flap = Math.sin(phase * 6.5 + i * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 18, gy + flap); ctx.quadraticCurveTo(gx - 6, gy - 8, gx, gy);
    ctx.quadraticCurveTo(gx + 6, gy - 8, gx + 18, gy + flap); ctx.stroke();
    circle(ctx, gx, gy + 1, 3.6, 'rgba(255,250,238,0.95)');
  }
  // numbered story card: deep panel, grain, bevel, corner rivets
  const px = 416, py = 108, pw = 500, ph = 492;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, px + 5, py + 8, pw, ph, 18); ctx.fill();
  ctx.fillStyle = grad(ctx, px, py, px + pw, py + ph, [[0, '#12364c'], [0.55, '#0a283c'], [1, '#051824']]);
  rr(ctx, px, py, pw, ph, 18); ctx.fill();
  ctx.save(); rr(ctx, px, py, pw, ph, 18); ctx.clip();
  grain(ctx, px, py, pw, ph, 220, 103, 0.1);
  ctx.fillStyle = grad(ctx, 0, py, 0, py + ph,
    [[0, 'rgba(255,226,170,0.14)'], [0.3, 'rgba(255,226,170,0)'], [1, 'rgba(0,0,0,0.35)']]);
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5;
  rr(ctx, px, py, pw, ph, 18); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(px + 22, py + 3); ctx.lineTo(px + pw - 22, py + 3); ctx.stroke();
  for (const [rx, ry] of [[18, 18], [pw - 18, 18], [18, ph - 18], [pw - 18, ph - 18]])
    rivet(ctx, px + rx, py + ry, 4, '#c9973f');
  text(ctx, gradeFor(state), px + pw / 2, py + 38, 34, '#ffd98a', 'center', '900', 'Georgia, serif');
  const story = [
    'Counted 7-3-8-1 in plain sight',
    'Hints burned 0.6 + 1.5 L of oil',
    'One wrong code burned 0.9 L',
    'Brass key + lens gear opened 2 locks',
    'Code 7381, fast spin 0.4 L — ship turned',
  ];
  story.forEach((line, i) => {
    const ry = py + 86 + i * 46;
    circle(ctx, px + 44, ry + 3, 17, 'rgba(0,0,0,0.4)');
    circle(ctx, px + 42, ry, 17, radial(ctx, px + 36, ry - 6, 26,
      [[0, '#1d6488'], [0.6, '#14506e'], [1, '#082a3e']]));
    ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px + 42, ry, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(px + 42, ry, 17, Math.PI * 1.12, Math.PI * 1.58); ctx.stroke();
    text(ctx, String(i + 1), px + 42, ry + 1, 20, '#ffffff', 'center', '900');
    text(ctx, line, px + 74, ry + 1, 21.5, '#ffffff', 'left', '800');
  });
  // oil bill
  const billY = py + 316;
  text(ctx, 'THE OIL BILL', px + 32, billY, 21, '#bcd6e8', 'left', '900');
  const rows = [
    ['Reserve at stormfall', OIL_START_L],
    ['Hints 0.6 + 1.5', -(OIL_PRICES_L.hint1 + OIL_PRICES_L.hint2)],
    ['Wrong code + fast spin', -(OIL_PRICES_L.wrongCode + OIL_PRICES_L.fastSpin)],
  ];
  rows.forEach(([label, val], i) => {
    const ry = billY + 32 + i * 34;
    text(ctx, label, px + 32, ry, 20, '#ffffff', 'left', '700');
    text(ctx, `${val > 0 ? '' : '−'}${Math.abs(val).toFixed(1)} L`, px + pw - 32, ry, 22,
      val > 0 ? '#ffffff' : '#ffb43a', 'right', '900');
  });
  ctx.strokeStyle = AMBER; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px + 32, billY + 128); ctx.lineTo(px + pw - 32, billY + 128); ctx.stroke();
  text(ctx, 'OIL LEFT', px + 32, billY + 150, 22, '#ffffff', 'left', '900');
  text(ctx, oilText(state.oilLitres), px + pw - 32, billY + 152, 34, '#ffd98a', 'right', '900');
}
