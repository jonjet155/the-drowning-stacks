// Scene rendering: one room in a single frame, drawn with canvas shapes.
// Warm cream paper, brass, warm wood, teal floodwater, one red valve wheel.

import { ROOMS, WATER_PRICES_CM } from './room-data.js';

export const W = 1280, H = 800;
export const SCENE = { x: 0, y: 88, w: 1016, h: 600 };
export const PANEL_X = 1016;

const CREAM = '#f7ecd4', PAPER = '#fdf6e3', WOOD = '#7a4a2a', WOOD_D = '#5d3620';
const BRASS = '#c9973f', BRASS_D = '#9a7227', TEAL = '#177e78', TEAL_L = '#2fa8a0';
const INK = '#33241a', RED = '#c23b2e';
// Deterministic pseudo-random for scene detail (same render every time).
const det = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// One palette across every shot: warm archive wood + brass vs teal flood.
// Accent roles never change: red = clue digits + clock, teal = water/mechanic
// price, brass = locks/keypad, cream paper = text panels.
export const PALETTE = {
  wood: '#6d4023', woodDark: '#4a2c14', brass: '#c9973f', brassDark: '#7d5a18',
  flood: '#12807c', floodDeep: '#0f5f5c', floodLight: '#57c4ba',
  clueRed: '#b3311f', paper: '#fdf6e3', ink: '#2a1d10',
};
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
export function text(ctx, str, x, y, size, color = INK, align = 'left', weight = '700', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
export function wrapText(ctx, str, x, y, maxWidth, lineHeight, size, color = INK, weight = '400', font = 'Helvetica, Arial, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      text(ctx, line, x, yy, size, color, 'left', weight, font);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color, 'left', weight, font);
  return yy + lineHeight;
}

function drawShelfWall(ctx, side, room) {
  // Perspective document shelves filling the left and right of the frame.
  const top = SCENE.y, bottom = SCENE.y + SCENE.h;
  const outerX = side === 'left' ? 0 : SCENE.w;
  const innerX = side === 'left' ? 300 : SCENE.w - 300;
  ctx.fillStyle = WOOD_D;
  ctx.beginPath();
  ctx.moveTo(outerX, top); ctx.lineTo(innerX, top + 70);
  ctx.lineTo(innerX, bottom - 90); ctx.lineTo(outerX, bottom);
  ctx.closePath(); ctx.fill();
  const spineColors = ['#a85b3a', '#7d8a4a', '#4a6d8a', '#b08a3e', '#8a4a5a', '#5a7a6d', '#c2a15a'];
  for (let row = 0; row < 6; row++) {
    const t0 = row / 6, t1 = (row + 1) / 6;
    const yOuter0 = top + 18 + t0 * (SCENE.h - 40);
    const yInner0 = top + 88 + t0 * (SCENE.h - 180);
    const yOuter1 = top + 18 + t1 * (SCENE.h - 40);
    const yInner1 = top + 88 + t1 * (SCENE.h - 180);
    for (let i = 0; i < 9; i++) {
      const u0 = i / 9, u1 = (i + 1) / 9 - 0.012;
      const x = (u) => outerX + (innerX - outerX) * u;
      const yTop = (u) => yOuter0 + (yInner0 - yOuter0) * u;
      const yBot = (u) => yOuter1 + (yInner1 - yOuter1) * u;
      ctx.fillStyle = spineColors[(row * 3 + i * 2 + (side === 'left' ? 0 : 1)) % spineColors.length];
      ctx.beginPath();
      ctx.moveTo(x(u0), yTop(u0) + 4); ctx.lineTo(x(u1), yTop(u1) + 4);
      ctx.lineTo(x(u1), yBot(u1) - 8); ctx.lineTo(x(u0), yBot(u0) - 8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(253,246,227,0.85)';
      const lx = x((u0 + u1) / 2), ly = (yTop(u0) + yBot(u0)) / 2;
      ctx.fillRect(lx - 3, ly - 12, 6, 24);
    }
    ctx.fillStyle = WOOD;
    ctx.beginPath();
    ctx.moveTo(outerX, yOuter1 - 8); ctx.lineTo(innerX, yInner1 - 8);
    ctx.lineTo(innerX, yInner1); ctx.lineTo(outerX, yOuter1);
    ctx.closePath(); ctx.fill();
  }
  // Shelf-end marks: the clue hidden in plain sight, huge on the shelf ends.
  const marks = side === 'left' ? ['4', '1'] : ['9', '2'];
  marks.forEach((mark, i) => {
    // The lower-right mark sits clear of the brass keypad so all four digits read.
    const x = side === 'left' ? 286 : (i === 0 ? SCENE.w - 286 : SCENE.w - 196);
    const y = SCENE.y + 150 + i * 176;
    ctx.fillStyle = PAPER;
    rr(ctx, x - 30, y - 38, 60, 76, 6); ctx.fill();
    ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, mark, x, y + 2, 56, RED, 'center', '900');
  });
  void room;
}

function drawSluiceGate(ctx, state) {
  const cx = SCENE.w / 2, top = SCENE.y + 66, gw = 330, gh = 400;
  // Stone arch
  ctx.fillStyle = '#b8a888';
  rr(ctx, cx - gw / 2 - 26, top - 26, gw + 52, gh + 30, 90); ctx.fill();
  ctx.fillStyle = '#8f8168';
  rr(ctx, cx - gw / 2 - 10, top - 10, gw + 20, gh + 14, 76); ctx.fill();
  // Teal river behind the bars
  const grad = ctx.createLinearGradient(0, top, 0, top + gh);
  grad.addColorStop(0, '#3fb3aa'); grad.addColorStop(1, '#0f5f5c');
  ctx.fillStyle = grad;
  rr(ctx, cx - gw / 2, top, gw, gh, 64); ctx.fill();
  // Light ripples behind bars
  ctx.strokeStyle = 'rgba(253,246,227,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const y = top + 60 + i * 48 + (state.staged ? 0 : Math.sin(state.tick / 18 + i) * 4);
    ctx.beginPath();
    for (let x = cx - gw / 2 + 24; x <= cx + gw / 2 - 24; x += 18) {
      const yy = y + Math.sin(x / 34 + i * 2) * 5;
      x === cx - gw / 2 + 24 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Iron bars
  ctx.fillStyle = '#3d3a36';
  for (let i = 0; i < 9; i++) {
    const x = cx - gw / 2 + 26 + i * ((gw - 52) / 8);
    ctx.fillRect(x - 6, top + 8, 12, gh - 8);
  }
  ctx.fillRect(cx - gw / 2, top + 120, gw, 16);
  ctx.fillRect(cx - gw / 2, top + 270, gw, 16);
  // Chain + padlock across the gate
  ctx.strokeStyle = '#2e2b28'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx - gw / 2 - 6, top + 176);
  ctx.quadraticCurveTo(cx, top + 232, cx + gw / 2 + 6, top + 176);
  ctx.stroke();
  drawPadlock(ctx, cx, top + 216, 54);
  // Brass keypad on the gate frame
  const kx = cx + gw / 2 + 44, ky = top + 210;
  ctx.fillStyle = BRASS; rr(ctx, kx - 42, ky - 62, 84, 124, 10); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#173f3d'; rr(ctx, kx - 30, ky - 50, 60, 30, 4); ctx.fill();
  text(ctx, state.keypadOpen ? (state.keypadEntry || '····') : '····', kx, ky - 34, 22, '#7fe8dc', 'center', '900', 'monospace');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    ctx.fillStyle = PAPER;
    ctx.beginPath(); ctx.arc(kx - 24 + c * 24, ky + 2 + r * 24, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(r * 3 + c + 1), kx - 24 + c * 24, ky + 3 + r * 24, 13, INK, 'center', '900', 'Helvetica, Arial, sans-serif');
  }
}

export function drawPadlock(ctx, x, y, s) {
  ctx.strokeStyle = '#4a4642'; ctx.lineWidth = s * 0.16;
  ctx.beginPath(); ctx.arc(x, y - s * 0.28, s * 0.3, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = BRASS; rr(ctx, x - s / 2, y - s * 0.28, s, s * 0.78, 8); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x, y + s * 0.08, s * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - s * 0.05, y + s * 0.08, s * 0.1, s * 0.24);
}

function drawWallClock(ctx, state) {
  const x = 368, y = SCENE.y + 134;
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 7; ctx.stroke();
  // Hands stopped at 4:19, second hand on 2 — the clock agrees with the shelf marks.
  const hand = (angle, len, width, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len); ctx.stroke();
  };
  hand((4.32 / 12) * Math.PI * 2, 24, 7, INK);
  hand((19 / 60) * Math.PI * 2, 36, 5, INK);
  hand((2 / 12) * Math.PI * 2, 38, 3, RED);
  void state;
}

function drawDeskAndProps(ctx, state) {
  const baseY = SCENE.y + SCENE.h;
  // Archivist desk, foreground centre-left
  ctx.fillStyle = WOOD_D; rr(ctx, 300, baseY - 168, 330, 26, 6); ctx.fill();
  ctx.fillStyle = WOOD; rr(ctx, 318, baseY - 142, 294, 92, 6); ctx.fill();
  ctx.fillStyle = WOOD_D;
  rr(ctx, 336, baseY - 128, 112, 30, 4); ctx.fill();
  rr(ctx, 482, baseY - 128, 112, 30, 4); ctx.fill();
  ctx.fillStyle = BRASS;
  ctx.beginPath(); ctx.arc(392, baseY - 113, 7, 0, Math.PI * 2); ctx.arc(538, baseY - 113, 7, 0, Math.PI * 2); ctx.fill();
  // Papers + lamp on the desk (the shelf-marks sign hangs clear of the water)
  ctx.fillStyle = PAPER; rr(ctx, 356, baseY - 196, 130, 30, 3); ctx.fill();
  ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#b8a888';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(368, baseY - 188 + i * 8); ctx.lineTo(474, baseY - 188 + i * 8); ctx.stroke();
  }
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(586, baseY - 168); ctx.lineTo(566, baseY - 236); ctx.stroke();
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath(); ctx.moveTo(528, baseY - 236); ctx.lineTo(604, baseY - 236); ctx.lineTo(586, baseY - 268); ctx.lineTo(546, baseY - 268); ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(566, baseY - 230, 8, 566, baseY - 230, 130);
  glow.addColorStop(0, 'rgba(255,214,120,0.55)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(420, baseY - 370, 300, 280);
  // The brass key glows on the desk until Mara takes it (staged: in her hand)
  if (!state.inventory.includes('brass-key')) {
    drawKeyIcon(ctx, 470, baseY - 212, 34, BRASS);
  }
  // Microfilm safe, foreground left, with padlock
  ctx.fillStyle = '#4a5a5e'; rr(ctx, 66, baseY - 196, 168, 150, 12); ctx.fill();
  ctx.strokeStyle = '#2e3a3e'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#5d7076'; rr(ctx, 84, baseY - 178, 132, 114, 8); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(150, baseY - 122, 30, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    ctx.beginPath(); ctx.moveTo(150, baseY - 122);
    ctx.lineTo(150 + Math.cos(a) * 30, baseY - 122 + Math.sin(a) * 30); ctx.stroke();
  }
  drawPadlock(ctx, 216, baseY - 176, 40);
  // Map cabinet, foreground right, with padlock
  ctx.fillStyle = WOOD; rr(ctx, 756, baseY - 210, 196, 164, 10); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#8a5a33'; rr(ctx, 772, baseY - 194 + i * 52, 164, 40, 5); ctx.fill();
    ctx.fillStyle = PAPER; rr(ctx, 812, baseY - 186 + i * 52, 84, 22, 3); ctx.fill();
    text(ctx, ['MAPS', 'FOLIOS', 'CHARTS'][i], 854, baseY - 174 + i * 52, 16, INK, 'center', '900', 'Helvetica, Arial, sans-serif');
  }
  drawPadlock(ctx, 912, baseY - 196, 40);
  // Red valve wheel on a pipe, clear of the keypad, above the map cabinet
  const vx = 884, vy = SCENE.y + 222;
  ctx.strokeStyle = '#6d7a7d'; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx, baseY - 210); ctx.stroke();
  drawValveWheel(ctx, vx, vy, 56);
}

export function tag(ctx, str, x, y) {
  ctx.font = '900 16px Helvetica, Arial, sans-serif';
  const w = ctx.measureText(str).width + 20;
  ctx.fillStyle = 'rgba(253,246,227,0.95)';
  rr(ctx, x - w / 2, y - 15, w, 30, 15); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, str, x, y + 1, 16, INK, 'center', '900', 'Helvetica, Arial, sans-serif');
}

export function drawKeyIcon(ctx, x, y, s, color = BRASS) {
  ctx.strokeStyle = color; ctx.lineWidth = s * 0.18;
  ctx.beginPath(); ctx.arc(x - s * 0.55, y, s * 0.42, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - s * 0.15, y); ctx.lineTo(x + s * 0.95, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + s * 0.6, y); ctx.lineTo(x + s * 0.6, y + s * 0.42);
  ctx.moveTo(x + s * 0.92, y); ctx.lineTo(x + s * 0.92, y + s * 0.5); ctx.stroke();
}

export function drawValveWheel(ctx, x, y, r) {
  // Cast-iron wheel: shadowed rim, lit upper arc, tapered spokes with
  // highlight, brass hub with centre bolt and grease sheen.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#7e1f16'; ctx.lineWidth = r * 0.24;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = RED; ctx.lineWidth = r * 0.17;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,170,0.65)'; ctx.lineWidth = r * 0.06;
  ctx.beginPath(); ctx.arc(x, y, r - r * 0.03, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,16,10,0.55)';
  ctx.beginPath(); ctx.arc(x, y, r + r * 0.03, Math.PI * 0.12, Math.PI * 0.62); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4 + 0.4;
    ctx.strokeStyle = '#7e1f16'; ctx.lineWidth = r * 0.17;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
    ctx.strokeStyle = RED; ctx.lineWidth = r * 0.11;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r - r * 0.02);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r - r * 0.02);
    ctx.stroke();
  }
  const hubGrad = ctx.createRadialGradient(x - r * 0.08, y - r * 0.08, r * 0.04, x, y, r * 0.26);
  hubGrad.addColorStop(0, '#e3b45c'); hubGrad.addColorStop(1, '#8a6420');
  ctx.fillStyle = hubGrad; ctx.beginPath(); ctx.arc(x, y, r * 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = Math.max(2, r * 0.05); ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r * 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  ctx.beginPath(); ctx.arc(x - r * 0.09, y - r * 0.1, r * 0.045, 0, Math.PI * 2); ctx.fill();
}

function drawMara(ctx, state) {
  // Mara Voss, big in the foreground: yellow raincoat, brass key raised toward
  // the sluice gate, flood chart in her other hand, head turned to the lock.
  // Waist (belt) sits at y=541, exactly the staged 92 cm waterline.
  const x = 555, feetY = SCENE.y + SCENE.h - 16;
  // v108: breathing bob + arm sway; staged freezes mid-motion.
  const phase = state.staged ? 1.15 : state.tick / 26;
  const bob = Math.sin(phase * 2) * 3;
  const sway = Math.sin(phase) * 7;
  const y = feetY + bob;              // 672 staged
  const waistY = y - 131;             // 541 staged
  const shoulderY = y - 218;          // 454
  // Torch beam from her raised hand toward the gate padlock
  const beam = ctx.createLinearGradient(x + 92, y - 226, x + 30, y - 330);
  beam.addColorStop(0, 'rgba(255,226,150,0.45)'); beam.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x + 92, y - 226); ctx.lineTo(x - 120, y - 356); ctx.lineTo(x + 96, y - 356);
  ctx.closePath(); ctx.fill();
  // Raincoat body
  ctx.fillStyle = '#e8a91c';
  ctx.beginPath();
  ctx.moveTo(x - 72, y); ctx.lineTo(x - 54, shoulderY); ctx.lineTo(x + 54, shoulderY);
  ctx.lineTo(x + 72, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d1940f';
  ctx.beginPath();
  ctx.moveTo(x + 54, shoulderY); ctx.lineTo(x + 72, y); ctx.lineTo(x + 30, y);
  ctx.lineTo(x + 22, shoulderY); ctx.closePath(); ctx.fill();
  // Collar, placket, buttons, belt at the waterline
  ctx.fillStyle = '#c98a12';
  ctx.beginPath();
  ctx.moveTo(x - 30, shoulderY - 4); ctx.lineTo(x + 30, shoulderY - 4);
  ctx.lineTo(x, shoulderY + 42); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a86f08'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, shoulderY + 42); ctx.lineTo(x, y - 8); ctx.stroke();
  ctx.fillStyle = WOOD_D;
  [58, 84].forEach((dy) => {
    ctx.beginPath(); ctx.arc(x + 14, shoulderY + dy, 5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#8a5a12'; ctx.fillRect(x - 62, waistY - 10, 124, 18);
  ctx.fillStyle = BRASS; rr(ctx, x - 14, waistY - 8, 28, 14, 3); ctx.fill();
  // Left arm forward, holding the flood chart clear of the water
  ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 48, shoulderY + 18); ctx.lineTo(x - 96, waistY - 34); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x - 98, waistY - 36, 13, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x - 118, waistY - 62); ctx.rotate(-0.14);
  ctx.fillStyle = PAPER; rr(ctx, -44, -34, 88, 68, 4); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const px = -34 + i * 17, py = 18 - i * 9;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(34, -18, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'CHART', 0, -20, 15, WOOD_D, 'center', '900', 'Helvetica, Arial, sans-serif');
  ctx.restore();
  // Right arm raised, brass key up toward the gate
  ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.moveTo(x + 48, shoulderY + 18); ctx.lineTo(x + 86 + sway, shoulderY - 52); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x + 88 + sway, shoulderY - 56, 13, 0, Math.PI * 2); ctx.fill();
  drawKeyIcon(ctx, x + 92 + sway, shoulderY - 86, 36, BRASS);
  // Head, turned toward the gate: bun, side hair, determined face
  const hx = x + 6, hy = shoulderY - 52;
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.arc(hx - 30, hy - 30, 17, 0, Math.PI * 2); ctx.fill();   // bun
  ctx.fillRect(hx - 40, hy - 34, 16, 78);                                       // back hair
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(hx, hy, 37, 0, Math.PI * 2); ctx.fill();             // face
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.arc(hx - 6, hy - 18, 37, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillRect(hx - 42, hy - 16, 15, 58);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx + 2, hy - 14); ctx.lineTo(hx + 16, hy - 10); ctx.stroke();  // brow
  ctx.beginPath(); ctx.moveTo(hx + 22, hy - 12); ctx.lineTo(hx + 33, hy - 14); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(hx + 11, hy - 2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 28, hy - 3, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx + 24, hy + 4); ctx.lineTo(hx + 20, hy + 13); ctx.stroke();  // nose
  ctx.strokeStyle = INK; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.arc(hx + 16, hy + 24, 10, 0.1 * Math.PI, 0.75 * Math.PI); ctx.stroke(); // set mouth
  ctx.fillStyle = 'rgba(220,120,90,0.45)';
  ctx.beginPath(); ctx.arc(hx - 2, hy + 14, 9, 0, Math.PI * 2); ctx.fill();     // cheek
}

// The rendered waterline is the state: 1.6 px per cm of waterLevelCm, so a
// priced action visibly lifts the line (hint 2 = +15 cm = +24 px).
export const WATER_PX_PER_CM = 1.6;
export function waterlineY(state) {
  return SCENE.y + SCENE.h - Math.min(140, state.waterLevelCm) * WATER_PX_PER_CM;
}

function drawWater(ctx, state) {
  const bottom = SCENE.y + SCENE.h;
  const levelY = waterlineY(state);
  const wave = (x) => levelY + Math.sin(x / 46 + (state.staged ? 0 : state.tick / 16)) * 4;
  const grad = ctx.createLinearGradient(0, levelY, 0, bottom);
  grad.addColorStop(0, 'rgba(47,168,160,0.58)');
  grad.addColorStop(1, 'rgba(13,84,82,0.88)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  for (let x = 0; x <= SCENE.w; x += 16) ctx.lineTo(x, wave(x));
  ctx.lineTo(SCENE.w, bottom);
  ctx.closePath(); ctx.fill();
  // Hard bright waterline across the whole room, plus a foam line under it
  ctx.strokeStyle = 'rgba(225,255,250,0.98)'; ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = 0; x <= SCENE.w; x += 16) x === 0 ? ctx.moveTo(x, wave(x)) : ctx.lineTo(x, wave(x));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,240,230,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= SCENE.w; x += 16) {
    const y = wave(x) + 11;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Warm reflections and ripple rings on the surface
  ctx.strokeStyle = 'rgba(255,220,150,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 40 + i * 38 + (i % 3) * 9;
    const y = levelY + 24 + (i % 5) * 26;
    if (y > bottom - 14) continue;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(225,255,250,0.5)'; ctx.lineWidth = 3;
  [[180, 34], [392, 58], [812, 40], [918, 76]].forEach(([x, dy]) => {
    ctx.beginPath(); ctx.ellipse(x, levelY + dy, 44, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, levelY + dy, 24, 5, 0, 0, Math.PI * 2); ctx.stroke();
  });
  // Floating paper
  ctx.fillStyle = 'rgba(253,246,227,0.92)';
  [[210, 52], [430, 84], [760, 62], [900, 104]].forEach(([x, dy], i) => {
    if (levelY + dy > bottom - 16) return;
    ctx.save(); ctx.translate(x, levelY + dy); ctx.rotate((i - 1.5) * 0.16);
    ctx.fillRect(-26, -8, 52, 16); ctx.restore();
  });
  return levelY;
}

function drawMantraBanner(ctx, room) {
  // The identity mechanic as a hung sign over the room: readable at thumbnail.
  ctx.fillStyle = '#173f3d'; ctx.fillRect(0, SCENE.y, SCENE.w, 78);
  ctx.fillStyle = BRASS; ctx.fillRect(0, SCENE.y + 78, SCENE.w, 5);
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3;
  [70, SCENE.w - 70].forEach((x) => {
    ctx.beginPath(); ctx.moveTo(x, SCENE.y); ctx.lineTo(x, SCENE.y + 14); ctx.stroke();
    ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(x, SCENE.y + 18, 5, 0, Math.PI * 2); ctx.fill();
  });
  text(ctx, 'EVERY CLUE COSTS WATER', SCENE.w / 2, SCENE.y + 34, 45, '#fdf6e3', 'center', '900');
  text(ctx, room.name, SCENE.w / 2, SCENE.y + 66, 16, '#7fe8dc', 'center', '900',
    'Helvetica, Arial, sans-serif');
}

function drawWaterGauge(ctx, state, levelY) {
  // Vertical gauge on the scene edge: the live level, the paid water, and
  // where the next hint would push the line.
  const gx = 972, gw = 30, top = 214, bottom = 652, maxCm = 120;
  const yFor = (cm) => bottom - (Math.min(maxCm, cm) / maxCm) * (bottom - top);
  ctx.fillStyle = 'rgba(253,246,227,0.96)';
  rr(ctx, gx - 34, top - 34, gw + 46, bottom - top + 52, 12); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'cm', gx + gw / 2, top - 18, 17, WOOD_D, 'center', '900', 'Helvetica, Arial, sans-serif');
  ctx.fillStyle = '#d8e8e2'; rr(ctx, gx, top, gw, bottom - top, 6); ctx.fill();
  const fillTop = yFor(state.waterLevelCm);
  const grad = ctx.createLinearGradient(0, fillTop, 0, bottom);
  grad.addColorStop(0, TEAL_L); grad.addColorStop(1, '#0f5f5c');
  ctx.fillStyle = grad; rr(ctx, gx, fillTop, gw, bottom - fillTop, 6); ctx.fill();
  // Paid water shown as the red band at the top of the fill
  if (state.waterPaidCm > 0) {
    ctx.fillStyle = 'rgba(194,59,46,0.85)';
    const paidBottom = yFor(state.waterLevelCm - state.waterPaidCm);
    ctx.fillRect(gx, fillTop, gw, Math.max(4, paidBottom - fillTop));
    if (paidBottom - fillTop > 44) {
      ctx.save();
      ctx.translate(gx + gw / 2, (fillTop + paidBottom) / 2);
      ctx.rotate(-Math.PI / 2);
      text(ctx, `paid +${state.waterPaidCm}`, 0, 0, 14, '#ffffff', 'center', '900',
        'Helvetica, Arial, sans-serif');
      ctx.restore();
    }
  }
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 2; rr(ctx, gx, top, gw, bottom - top, 6); ctx.stroke();
  [0, 30, 60, 90, 120].forEach((cm) => {
    const y = yFor(cm);
    ctx.strokeStyle = WOOD_D; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx - 8, y); ctx.lineTo(gx, y); ctx.stroke();
    text(ctx, String(cm), gx - 12, y, 15, WOOD_D, 'right', '900', 'Helvetica, Arial, sans-serif');
  });
  // Now-marker, level with the room waterline story: 92 cm at her waist
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(gx - 30, fillTop); ctx.lineTo(gx - 14, fillTop - 9); ctx.lineTo(gx - 14, fillTop + 9);
  ctx.closePath(); ctx.fill();
  void levelY;
}

export function drawRoomScene(ctx, state) {
  const room = ROOMS[state.roomIndex];
  // Back wall, warm plaster with wainscot
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, SCENE.y, SCENE.w, SCENE.h);
  drawShelfWall(ctx, 'left', room);
  drawShelfWall(ctx, 'right', room);
  drawSluiceGate(ctx, state);
  drawWallClock(ctx, state);
  drawDeskAndProps(ctx, state);
  drawMara(ctx, state);
  const levelY = drawWater(ctx, state);
  // Foam ring where the waterline crosses Mara's waist
  ctx.strokeStyle = 'rgba(240,255,252,0.95)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(555, levelY + 3, 92, 13, 0, 0.08 * Math.PI, 0.92 * Math.PI); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,255,252,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(555, levelY + 12, 118, 16, 0, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  // Shelf-marks sign, hung clear above the waterline
  ctx.fillStyle = PAPER; rr(ctx, 22, 446, 272, 48, 10); ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'SHELF MARKS 4-1-9-2', 158, 471, 25, RED, 'center', '900',
    'Helvetica, Arial, sans-serif');
  // Waterline pill: the level, in cm, where the eye lands
  ctx.fillStyle = TEAL; rr(ctx, 22, levelY - 44, 252, 36, 18); ctx.fill();
  text(ctx, `\u25B2 ${Math.round(state.waterLevelCm)} cm \u2014 AT HER WAIST`, 148, levelY - 25, 19,
    '#eafffb', 'center', '900', 'Helvetica, Arial, sans-serif');
  drawWaterGauge(ctx, state, levelY);
  drawMantraBanner(ctx, room);
  void CREAM;
}

// ---------------------------------------------------------------------------
// Cover (staged shot 1 only): ONE room filling the whole frame. Three giant
// padlocks on the sluice gate (two open, one locked — the last, 739,
// being entered on the keypad), the 4-1-9-2 shelf
// marks huge on the shelf ends, a big brass keypad, Mara waist-deep facing
// the player, and the water prices as a single strip. No side panel, no
// gauge, no progress claims — those live on shots 2 and 3.
// ---------------------------------------------------------------------------

function drawCoverShelf(ctx, side) {
  const top = 88, bottom = 688;
  const outerX = side === 'left' ? 0 : W;
  const innerX = side === 'left' ? 310 : W - 310;
  ctx.fillStyle = WOOD_D;
  ctx.beginPath();
  ctx.moveTo(outerX, top); ctx.lineTo(innerX, top + 62);
  ctx.lineTo(innerX, bottom - 54); ctx.lineTo(outerX, bottom);
  ctx.closePath(); ctx.fill();
  const spineColors = ['#a85b3a', '#7d8a4a', '#4a6d8a', '#b08a3e', '#8a4a5a', '#5a7a6d', '#c2a15a'];
  for (let row = 0; row < 5; row++) {
    const t0 = row / 5, t1 = (row + 1) / 5;
    const yOuter0 = top + 16 + t0 * (bottom - top - 32);
    const yInner0 = top + 78 + t0 * (bottom - top - 148);
    const yOuter1 = top + 16 + t1 * (bottom - top - 32);
    const yInner1 = top + 78 + t1 * (bottom - top - 148);
    for (let i = 0; i < 8; i++) {
      const u0 = i / 8, u1 = (i + 1) / 8 - 0.014;
      const x = (u) => outerX + (innerX - outerX) * u;
      const yTop = (u) => yOuter0 + (yInner0 - yOuter0) * u;
      const yBot = (u) => yOuter1 + (yInner1 - yOuter1) * u;
      const seed = row * 31 + i * 7 + (side === 'left' ? 3 : 101);
      const lean = det(seed) > 0.82 ? (side === 'left' ? 7 : -7) : 0;  // occasional leaning volume
      const drop = det(seed + 1) * 7;                                   // uneven heights
      ctx.fillStyle = spineColors[(row * 3 + i * 2 + (side === 'left' ? 0 : 1)) % spineColors.length];
      ctx.beginPath();
      ctx.moveTo(x(u0) + lean, yTop(u0) + 5 + drop); ctx.lineTo(x(u1) + lean, yTop(u1) + 5 + drop);
      ctx.lineTo(x(u1), yBot(u1) - 10); ctx.lineTo(x(u0), yBot(u0) - 10);
      ctx.closePath(); ctx.fill();
      // Spine shading: dark hinge edge, lit centre ridge
      ctx.fillStyle = 'rgba(30,16,8,0.35)';
      ctx.beginPath();
      ctx.moveTo(x(u0) + lean, yTop(u0) + 5 + drop); ctx.lineTo(x(u0) + 4 + lean * 0.8, yTop(u0) + 5 + drop);
      ctx.lineTo(x(u0) + 4, yBot(u0) - 10); ctx.lineTo(x(u0), yBot(u0) - 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,244,214,0.20)';
      const mx = x((u0 + u1) / 2);
      ctx.fillRect(mx - 2 + lean * 0.5, (yTop(u0) + yTop(u1)) / 2 + 8 + drop, 4,
        (yBot(u0) - yTop(u0)) - 26 - drop);
      // Raised bands across the spine
      ctx.fillStyle = 'rgba(30,16,8,0.30)';
      [0.2, 0.78].forEach((f) => {
        const by = yTop(u0) + (yBot(u0) - yTop(u0)) * f;
        ctx.beginPath();
        ctx.moveTo(x(u0) + lean * (1 - f), by); ctx.lineTo(x(u1) + lean * (1 - f), by + (yTop(u1) - yTop(u0)));
        ctx.lineTo(x(u1) + lean * (1 - f), by + (yTop(u1) - yTop(u0)) + 3); ctx.lineTo(x(u0) + lean * (1 - f), by + 3);
        ctx.closePath(); ctx.fill();
      });
      // Gilt label plate with title lines
      ctx.fillStyle = 'rgba(253,246,227,0.88)';
      const lx = x((u0 + u1) / 2) + lean * 0.5, ly = (yTop(u0) + yBot(u0)) / 2;
      ctx.fillRect(lx - 8, ly - 15, 16, 30);
      ctx.fillStyle = 'rgba(90,58,28,0.8)';
      ctx.fillRect(lx - 5, ly - 9, 10, 2.4); ctx.fillRect(lx - 5, ly - 2, 10, 2.4);
      ctx.fillRect(lx - 3, ly + 5, 6, 2.4);
    }
    ctx.fillStyle = WOOD;
    ctx.beginPath();
    ctx.moveTo(outerX, yOuter1 - 10); ctx.lineTo(innerX, yInner1 - 10);
    ctx.lineTo(innerX, yInner1); ctx.lineTo(outerX, yOuter1);
    ctx.closePath(); ctx.fill();
    // Wood grain streaks + lit top edge of the board
    ctx.strokeStyle = 'rgba(46,26,12,0.55)'; ctx.lineWidth = 1.6;
    for (let g = 0; g < 4; g++) {
      const gy = -8 + g * 2.4, wob = det(row * 13 + g + (side === 'left' ? 0 : 50)) * 2;
      ctx.beginPath();
      ctx.moveTo(outerX, yOuter1 + gy);
      ctx.quadraticCurveTo((outerX + innerX) / 2, (yOuter1 + yInner1) / 2 + gy + wob, innerX, yInner1 + gy);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,220,160,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(outerX, yOuter1 - 10); ctx.lineTo(innerX, yInner1 - 10); ctx.stroke();
  }
}

function drawCoverPadlock(ctx, x, y, s, open) {
  // Giant padlock, body centred on (x, y). Open: shackle swung up + green
  // check badge. Locked: shackle closed, keyhole big and dark.
  // Shackle in pale steel with a dark outline, so it reads against the bars.
  const shackle = () => {
    if (open) {
      ctx.beginPath();
      ctx.arc(x - s * 0.3, y - s * 0.52, s * 0.3, Math.PI * 0.95, Math.PI * 2.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + s * 0.02, y - s * 0.78); ctx.lineTo(x + s * 0.16, y - s * 0.52);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(x, y - s * 0.42, s * 0.3, Math.PI, 0); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - s * 0.3, y - s * 0.42); ctx.lineTo(x - s * 0.3, y - s * 0.3);
      ctx.moveTo(x + s * 0.3, y - s * 0.42); ctx.lineTo(x + s * 0.3, y - s * 0.3);
      ctx.stroke();
    }
  };
  ctx.lineCap = 'round';
  // Steel shackle: dark outline, mid-grey body, offset specular core,
  // rust flecks at the hinge — metal, not a white glove.
  ctx.strokeStyle = '#232120'; ctx.lineWidth = s * 0.22; shackle();
  ctx.strokeStyle = '#8d979c'; ctx.lineWidth = s * 0.145; shackle();
  ctx.save(); ctx.translate(-s * 0.022, -s * 0.022);
  ctx.strokeStyle = '#c9d2d6'; ctx.lineWidth = s * 0.075; shackle();
  ctx.restore();
  ctx.save(); ctx.translate(-s * 0.038, -s * 0.04);
  ctx.strokeStyle = 'rgba(245,250,252,0.9)'; ctx.lineWidth = s * 0.028; shackle();
  ctx.restore();
  ctx.fillStyle = 'rgba(150,80,34,0.8)';
  [[-0.3, -0.36], [0.28, -0.62], [-0.12, -0.72]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.022, 0, Math.PI * 2); ctx.fill();
  });
  const brassGrad = ctx.createLinearGradient(x - s / 2, y - s * 0.38, x + s / 2, y + s * 0.44);
  brassGrad.addColorStop(0, '#e3b45c'); brassGrad.addColorStop(0.45, BRASS);
  brassGrad.addColorStop(1, '#8a6420');
  ctx.fillStyle = brassGrad; rr(ctx, x - s / 2, y - s * 0.38, s, s * 0.82, 14); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = 'rgba(253,246,227,0.35)';
  rr(ctx, x - s / 2 + 10, y - s * 0.38 + 10, s - 20, 16, 8); ctx.fill();
  // Brushed-metal streaks, corner rivets, wear scratches
  ctx.strokeStyle = 'rgba(90,58,14,0.28)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    const sy = y - s * 0.3 + i * s * 0.1 + det(x + i) * 4;
    ctx.beginPath(); ctx.moveTo(x - s * 0.42, sy); ctx.lineTo(x + s * 0.42, sy + det(i + x) * 3); ctx.stroke();
  }
  [[-0.4, -0.28], [0.4, -0.28], [-0.4, 0.34], [0.4, 0.34]].forEach(([dx, dy]) => {
    ctx.fillStyle = '#7a5518';
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, s * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.8)';
    ctx.beginPath(); ctx.arc(x + dx * s - 1.5, y + dy * s - 1.5, s * 0.018, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(255,244,205,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - s * 0.34, y + s * 0.2); ctx.lineTo(x - s * 0.16, y + s * 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + s * 0.2, y - s * 0.2); ctx.lineTo(x + s * 0.36, y - s * 0.1); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(x, y - s * 0.02, s * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - s * 0.055, y - s * 0.02, s * 0.11, s * 0.3);
  if (open) {
    ctx.fillStyle = '#1e8a5a';
    ctx.beginPath(); ctx.arc(x + s * 0.42, y + s * 0.34, s * 0.21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.moveTo(x + s * 0.32, y + s * 0.34);
    ctx.lineTo(x + s * 0.4, y + s * 0.43);
    ctx.lineTo(x + s * 0.54, y + s * 0.24);
    ctx.stroke();
  }
}

function drawCoverMara(ctx, state) {
  // Mara big in the foreground, leaning into the incoming current toward
  // the gate, head turned to the player with a tense face, brass key held
  // high in her raised right hand, flood chart clutched in her left.
  // Her belt stays at y=541, where the slanted waterline crosses her waist.
  // v108 animation: wading cycle — breathing bob, lean sway against the
  // current, splash droplets kicked up at her waist. Live play runs on
  // state.tick; the staged screenshot freezes a mid-stride phase so the
  // motion reads in a still frame.
  const phase = state && !state.staged ? state.tick / 26 : 1.15;
  const bob = Math.sin(phase * 2) * 4;
  const lean = Math.sin(phase) * 0.014;
  ctx.save();
  ctx.translate(322, 541); ctx.rotate(lean); ctx.translate(-322, -541 + bob);
  const waistY = 541, shoulderY = 428, feetY = 722;
  const wx = 322, sx = 340;             // waist centre, shoulder centre (lean)
  // Back hair, wet strands swept back by the current
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath();
  ctx.moveTo(352, 292);
  ctx.quadraticCurveTo(282, 292, 274, 360);
  ctx.quadraticCurveTo(252, 420, 238, 470);
  ctx.quadraticCurveTo(272, 452, 282, 428);
  ctx.quadraticCurveTo(278, 486, 300, 512);
  ctx.quadraticCurveTo(318, 462, 330, 430);
  ctx.lineTo(398, 430);
  ctx.quadraticCurveTo(420, 372, 404, 322);
  ctx.quadraticCurveTo(390, 292, 352, 292);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(290, 298, 25, 0, Math.PI * 2); ctx.fill();   // bun
  ctx.strokeStyle = 'rgba(253,246,227,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(290, 298, 16, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  // Raincoat body, skirt flaring and trailing left in the current.
  // Cylindrical shading: lit left flank, warm core, shaded right side.
  const coatGrad = ctx.createLinearGradient(wx - 134, 0, wx + 128, 0);
  coatGrad.addColorStop(0, '#f5c33c');
  coatGrad.addColorStop(0.38, '#e8a91c');
  coatGrad.addColorStop(0.78, '#cf8f10');
  coatGrad.addColorStop(1, '#a86f08');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(wx - 134, feetY);
  ctx.quadraticCurveTo(wx - 118, 610, sx - 84, shoulderY);
  ctx.lineTo(sx + 84, shoulderY);
  ctx.quadraticCurveTo(wx + 116, 600, wx + 128, feetY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d1940f';
  ctx.beginPath();
  ctx.moveTo(sx + 84, shoulderY);
  ctx.quadraticCurveTo(wx + 116, 600, wx + 128, feetY);
  ctx.lineTo(wx + 52, feetY);
  ctx.quadraticCurveTo(wx + 44, 580, sx + 34, shoulderY);
  ctx.closePath(); ctx.fill();
  // Wet band below the waist, fold lines swept by the flow
  ctx.fillStyle = 'rgba(146,96,10,0.55)';
  ctx.beginPath();
  ctx.moveTo(wx - 108, waistY + 34);
  ctx.quadraticCurveTo(wx, waistY + 58, wx + 106, waistY + 22);
  ctx.lineTo(wx + 128, feetY); ctx.lineTo(wx - 134, feetY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(168,111,8,0.8)'; ctx.lineWidth = 5;
  [[-64, 560, -92, 690], [-18, 566, -34, 700], [58, 556, 76, 692]].forEach(([dx1, y1, dx2, y2]) => {
    ctx.beginPath(); ctx.moveTo(wx + dx1, y1);
    ctx.quadraticCurveTo(wx + dx1 - 14, (y1 + y2) / 2, wx + dx2, y2); ctx.stroke();
  });
  // Collar, one flap flying, placket and buttons
  ctx.fillStyle = '#c98a12';
  ctx.beginPath();
  ctx.moveTo(sx - 46, shoulderY - 8); ctx.lineTo(sx + 46, shoulderY - 8);
  ctx.lineTo(sx + 4, shoulderY + 66); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx - 46, shoulderY - 8); ctx.lineTo(sx - 82, shoulderY + 16);
  ctx.lineTo(sx - 38, shoulderY + 44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a86f08'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(sx + 4, shoulderY + 66); ctx.lineTo(wx + 2, feetY - 12); ctx.stroke();
  ctx.fillStyle = WOOD_D;
  [88, 118].forEach((dy) => {
    ctx.beginPath(); ctx.arc(sx + 24, shoulderY + dy, 7, 0, Math.PI * 2); ctx.fill();
  });
  // Belt exactly where the waterline crosses her waist
  ctx.fillStyle = '#8a5a12'; ctx.fillRect(wx - 100, waistY - 20, 200, 24);
  ctx.fillStyle = BRASS; rr(ctx, wx - 20, waistY - 18, 40, 20, 4); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  // Left arm forward, flood chart clutched clear of the water, tilted
  ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 44; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx - 70, shoulderY + 30);
  ctx.quadraticCurveTo(238, 480, 222, 506); ctx.stroke();
  ctx.strokeStyle = '#f0b52a'; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.moveTo(sx - 72, shoulderY + 24);
  ctx.quadraticCurveTo(236, 474, 220, 500); ctx.stroke();
  ctx.save();
  ctx.translate(188, 506); ctx.rotate(-0.16);
  ctx.fillStyle = PAPER; rr(ctx, -60, -45, 120, 90, 5); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const px = -45 + i * 22, py = 26 - i * 12;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(45, -22, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'CHART', 0, -26, 19, WOOD_D, 'center', '900', 'Helvetica, Arial, sans-serif');
  ctx.restore();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(232, 500, 17, 0, Math.PI * 2); ctx.fill();
  // Right arm raised and bent, hand high beside the first padlock
  ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 44;
  ctx.beginPath(); ctx.moveTo(sx + 72, shoulderY + 28);
  ctx.quadraticCurveTo(454, 404, 442, 332); ctx.stroke();
  ctx.strokeStyle = '#f0b52a'; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.moveTo(sx + 68, shoulderY + 22);
  ctx.quadraticCurveTo(450, 398, 438, 328); ctx.stroke();
  ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(443, 356); ctx.lineTo(440, 334); ctx.stroke();  // cuff
  // Brass key held high: bow ring in her fist, long shaft up past the
  // padlock shackle, teeth at the tip against the gate bars
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5d3a08'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(438, 312, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(444, 296); ctx.lineTo(468, 212); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(468, 212); ctx.lineTo(496, 220);
  ctx.moveTo(462, 238); ctx.lineTo(486, 246);
  ctx.stroke();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(438, 312, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(444, 296); ctx.lineTo(468, 212); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(468, 212); ctx.lineTo(496, 220);
  ctx.moveTo(462, 238); ctx.lineTo(486, 246);
  ctx.stroke();
  // Fist gripping the key shaft
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(440, 330, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 3.5;
  [-8, 0, 8].forEach((dy) => {
    ctx.beginPath(); ctx.arc(440, 330 + dy, 12, -0.4 * Math.PI, 0.55 * Math.PI); ctx.stroke();
  });
  // v53: daylight glint bursting off the brass key's teeth — the one
  // object that opens the last lock catches the light first.
  const glint = (gx, gy, r) => {
    ctx.fillStyle = 'rgba(255,246,200,0.95)';
    ctx.beginPath();
    ctx.moveTo(gx, gy - r); ctx.quadraticCurveTo(gx, gy, gx + r, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy + r); ctx.quadraticCurveTo(gx, gy, gx - r, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy - r); ctx.fill();
  };
  glint(500, 214, 26); glint(470, 252, 13); glint(524, 240, 10);
  // Head turned to the player: big, tense, wet strands on her forehead
  const hx = 348, hy = 354;
  ctx.fillStyle = '#e8b088'; ctx.fillRect(hx - 16, hy + 44, 32, 34);          // neck
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(hx - 58, hy + 6, 13, 0, Math.PI * 2); ctx.fill();   // ears
  ctx.beginPath(); ctx.arc(hx + 58, hy + 6, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx, hy, 60, 64, 0, 0, Math.PI * 2); ctx.fill(); // face
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.ellipse(hx - 4, hy - 34, 62, 42, -0.12, Math.PI * 0.98, Math.PI * 2.02); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 60, hy - 28); ctx.quadraticCurveTo(hx - 66, hy + 44, hx - 48, hy + 78);
  ctx.quadraticCurveTo(hx - 36, hy + 30, hx - 40, hy - 20); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + 58, hy - 30); ctx.quadraticCurveTo(hx + 66, hy + 36, hx + 50, hy + 70);
  ctx.quadraticCurveTo(hx + 38, hy + 24, hx + 42, hy - 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a2e1c'; ctx.lineWidth = 6;
  [[-34, -52, -22, -26], [-6, -58, 2, -30], [24, -54, 28, -28]].forEach(([dx1, dy1, dx2, dy2]) => {
    ctx.beginPath(); ctx.moveTo(hx + dx1, hy + dy1);
    ctx.quadraticCurveTo(hx + dx1 + 8, hy + (dy1 + dy2) / 2, hx + dx2, hy + dy2); ctx.stroke();
  });
  // Raised, pinched brows; wide eyes glancing out at the player
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 38, hy - 22); ctx.quadraticCurveTo(hx - 22, hy - 34, hx - 7, hy - 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hx + 38, hy - 22); ctx.quadraticCurveTo(hx + 22, hy - 34, hx + 7, hy - 26); ctx.stroke();
  [-23, 23].forEach((dx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(hx + dx, hy - 6, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(hx + dx - 2, hy - 4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(hx + dx - 4, hy - 7, 2.2, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx + 2, hy + 6); ctx.lineTo(hx - 4, hy + 22); ctx.stroke();   // nose
  // Tense open mouth, teeth showing
  ctx.fillStyle = '#7a2e22';
  ctx.beginPath(); ctx.ellipse(hx, hy + 40, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(hx - 12, hy + 30, 24, 7);
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(hx, hy + 40, 15, 11, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(220,120,90,0.5)';
  ctx.beginPath(); ctx.arc(hx - 38, hy + 24, 12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 38, hy + 24, 12, 0, Math.PI * 2); ctx.fill();
  // Realism pass: soft face shading, wet hair strands, coat folds and
  // sheen, rain droplets beading on hair and shoulders.
  const faceShade = ctx.createLinearGradient(hx - 60, hy, hx + 60, hy);
  faceShade.addColorStop(0, 'rgba(160,90,50,0)');
  faceShade.addColorStop(1, 'rgba(160,90,50,0.20)');
  ctx.fillStyle = faceShade;
  ctx.beginPath(); ctx.ellipse(hx, hy, 60, 64, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(122,78,44,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const sx0 = hx - 52 + i * 13, sy0 = hy - 66 + det(i * 3) * 10;
    ctx.beginPath(); ctx.moveTo(sx0, sy0);
    ctx.quadraticCurveTo(sx0 + 6, sy0 + 26, sx0 + 2 + det(i) * 8, sy0 + 48);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,72,6,0.65)'; ctx.lineWidth = 3.4;
  [[-96, 452, -112, 540], [-40, 470, -52, 545], [96, 458, 108, 545], [44, 478, 52, 548]]
    .forEach(([dx1, y1, dx2, y2]) => {
      ctx.beginPath(); ctx.moveTo(sx + dx1, y1);
      ctx.quadraticCurveTo(sx + dx1 - 8, (y1 + y2) / 2, wx + dx2, y2); ctx.stroke();
    });
  ctx.strokeStyle = 'rgba(255,226,150,0.55)'; ctx.lineWidth = 5;
  [[-70, 446, -84, 528], [70, 446, 84, 528]].forEach(([dx1, y1, dx2, y2]) => {
    ctx.beginPath(); ctx.moveTo(sx + dx1, y1);
    ctx.quadraticCurveTo(sx + dx1 - 6, (y1 + y2) / 2, wx + dx2, y2); ctx.stroke();
  });
  // Fine realism: iris + lashes, nose shading, wet hair clumps,
  // coat stitching, pocket flaps, belt holes.
  [-23, 23].forEach((dx) => {
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath(); ctx.arc(hx + dx - 2, hy - 4, 6.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(hx + dx - 2, hy - 4, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(hx + dx - 4.4, hy - 6.6, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    [-9, -3, 3, 9].forEach((lx) => {
      ctx.beginPath();
      ctx.moveTo(hx + dx + lx, hy - 19);
      ctx.lineTo(hx + dx + lx * 1.25, hy - 25);
      ctx.stroke();
    });
  });
  ctx.strokeStyle = 'rgba(190,120,74,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hx - 6, hy + 24);
  ctx.quadraticCurveTo(hx, hy + 28, hx + 7, hy + 24); ctx.stroke();
  ctx.strokeStyle = 'rgba(46,26,14,0.85)'; ctx.lineWidth = 4;
  [[-58, -18, -64, 40], [56, -20, 62, 36], [-40, -56, -48, -6], [38, -58, 44, -8]]
    .forEach(([dx1, dy1, dx2, dy2]) => {
      ctx.beginPath(); ctx.moveTo(hx + dx1, hy + dy1);
      ctx.quadraticCurveTo(hx + dx1 - 4, hy + (dy1 + dy2) / 2, hx + dx2, hy + dy2);
      ctx.stroke();
    });
  ctx.strokeStyle = 'rgba(146,96,10,0.9)'; ctx.lineWidth = 2.4; ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.moveTo(sx - 78, shoulderY + 34);
  ctx.quadraticCurveTo(wx - 104, 560, wx - 118, 700); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 78, shoulderY + 34);
  ctx.quadraticCurveTo(wx + 104, 560, wx + 112, 700); ctx.stroke();
  ctx.setLineDash([]);
  [[-88, 486], [62, 486]].forEach(([dx, py]) => {
    ctx.fillStyle = '#d1940f'; rr(ctx, wx + dx, py, 52, 20, 5); ctx.fill();
    ctx.strokeStyle = '#a86f08'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = WOOD_D;
    ctx.beginPath(); ctx.arc(wx + dx + 26, py + 10, 4.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = 'rgba(40,24,8,0.85)';
  [-72, -52, 52, 72].forEach((dx) => {
    ctx.beginPath(); ctx.arc(wx + dx, waistY - 8, 3.2, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = 'rgba(235,255,252,0.9)';
  for (let i = 0; i < 26; i++) {
    const dx = -110 + det(i * 7 + 2) * 220, dy = 300 + det(i * 11 + 5) * 230;
    if (dy > 512 && dy < 548) continue;              // keep the belt clean
    ctx.beginPath(); ctx.arc(wx + dx, dy, 1.8 + det(i) * 2.2, 0, Math.PI * 2); ctx.fill();
  }
  // v108: wading splashes — droplets on ballistic arcs off her waist,
  // positions driven by the same phase so live play cycles and the
  // staged frame catches them mid-air. Plus two motion arcs trailing
  // the raised key arm.
  ctx.fillStyle = 'rgba(235,255,252,0.95)';
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1;
    const t = (det(i * 13 + 3) + phase * 0.22) % 1;
    const dx = side * (86 + t * 92);
    const dy = waistY - 6 - Math.sin(t * Math.PI) * (34 + det(i * 7) * 30);
    ctx.beginPath(); ctx.arc(wx + dx, dy, 2.4 + det(i * 3) * 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,240,200,0.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  [0, 1].forEach((k) => {
    ctx.beginPath();
    ctx.arc(430, 360, 74 + k * 26, Math.PI * (1.18 + 0.05 * Math.sin(phase + k)),
      Math.PI * (1.52 + 0.05 * Math.sin(phase + k)));
    ctx.stroke();
  });
  ctx.restore();
}

export function drawCoverScene(ctx, state) {
  const SANS = 'Helvetica, Arial, sans-serif';
  // Header: title + flood clock only, plank wood with grain and screws
  const headGrad = ctx.createLinearGradient(0, 0, 0, 88);
  headGrad.addColorStop(0, '#6d4023'); headGrad.addColorStop(1, WOOD_D);
  ctx.fillStyle = headGrad; ctx.fillRect(0, 0, W, 88);
  ctx.strokeStyle = 'rgba(30,16,8,0.45)'; ctx.lineWidth = 2;
  [300, 640, 980].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 84); ctx.stroke(); });
  ctx.strokeStyle = 'rgba(46,26,12,0.5)'; ctx.lineWidth = 1.6;
  for (let g = 0; g < 5; g++) {
    ctx.beginPath();
    ctx.moveTo(0, 12 + g * 17);
    ctx.quadraticCurveTo(640, 10 + g * 17 + det(g + 70) * 4, W, 12 + g * 17);
    ctx.stroke();
  }
  ctx.fillStyle = BRASS;
  [16, 1264].forEach((x) => [14, 72].forEach((y) => {
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  }));
  ctx.fillStyle = BRASS; ctx.fillRect(0, 84, W, 4);
  text(ctx, 'THE DROWNING STACKS', 28, 36, 52, PAPER, 'left', '900');
  // The title itself is drowning: a teal waterline eats the letter
  // bottoms and drips fall toward the subtitle.
  ctx.save();
  ctx.beginPath(); ctx.rect(24, 44, 660, 20); ctx.clip();
  text(ctx, 'THE DROWNING STACKS', 28, 36, 52, '#57c4ba', 'left', '900');
  ctx.restore();
  ctx.fillStyle = '#57c4ba';
  [[92, 10], [238, 14], [386, 9], [512, 13], [634, 10]].forEach(([dx, len]) => {
    ctx.beginPath();
    ctx.moveTo(dx, 52); ctx.quadraticCurveTo(dx + 5, 52 + len * 0.6, dx, 52 + len);
    ctx.quadraticCurveTo(dx - 5, 52 + len * 0.6, dx, 52);
    ctx.fill();
  });
  text(ctx, 'MARA VOSS, ARCHIVIST  •  THE RIVER IS COMING IN', 30, 70, 17, '#e8cf9e', 'left', '700', SANS);
  const mm = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
  text(ctx, 'UNTIL THE STACKS DROWN', 958, 45, 15, '#e8cf9e', 'right', '900', SANS);
  ctx.fillStyle = 'rgba(20,10,4,0.45)'; rr(ctx, 990, 13, 266, 72, 12); ctx.fill();
  const clockGrad = ctx.createLinearGradient(0, 8, 0, 80);
  clockGrad.addColorStop(0, '#d94f3d'); clockGrad.addColorStop(1, '#a02c1e');
  ctx.fillStyle = clockGrad; rr(ctx, 986, 8, 266, 72, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,190,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, `${mm}:${ss}`, 1119, 46, 60, '#fff7e8', 'center', '900', SANS);

  // One room, full frame
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, 88, W, 600);
  drawCoverShelf(ctx, 'left');
  drawCoverShelf(ctx, 'right');
  // focus pass: shelves recede, gate + Mara + criteria carry the thumbnail
  ctx.fillStyle = 'rgba(16,34,44,0.22)';
  ctx.fillRect(0, 88, 330, 540); ctx.fillRect(950, 88, 330, 540);

  // Sluice gate, centre, river behind the bars
  const cx = 640, top = 150, gw = 500, gh = 430;
  ctx.fillStyle = '#b8a888';
  rr(ctx, cx - gw / 2 - 30, top - 30, gw + 60, gh + 34, 100); ctx.fill();
  ctx.fillStyle = '#8f8168';
  rr(ctx, cx - gw / 2 - 12, top - 12, gw + 24, gh + 16, 84); ctx.fill();
  const grad = ctx.createLinearGradient(0, top, 0, top + gh);
  grad.addColorStop(0, '#3fb3aa'); grad.addColorStop(1, '#0f5f5c');
  ctx.fillStyle = grad;
  rr(ctx, cx - gw / 2, top, gw, gh, 72); ctx.fill();
  ctx.strokeStyle = 'rgba(253,246,227,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const y = top + 64 + i * 50;
    ctx.beginPath();
    for (let x = cx - gw / 2 + 28; x <= cx + gw / 2 - 28; x += 18) {
      const yy = y + Math.sin(x / 34 + i * 2) * 5;
      x === cx - gw / 2 + 28 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Daylight shafts slanting through the gate bars: the way out glows
  ctx.save();
  rr(ctx, cx - gw / 2, top, gw, gh, 72); ctx.clip();
  ctx.fillStyle = 'rgba(253,240,190,0.20)';
  for (let i = 0; i < 4; i++) {
    const rx = cx - gw / 2 + 60 + i * 118;
    ctx.beginPath();
    ctx.moveTo(rx, top); ctx.lineTo(rx + 54, top);
    ctx.lineTo(rx - 66, top + gh); ctx.lineTo(rx - 150, top + gh);
    ctx.closePath(); ctx.fill();
  }
  const glow = ctx.createRadialGradient(cx, top + 120, 30, cx, top + 120, 330);
  glow.addColorStop(0, 'rgba(255,244,196,0.42)');
  glow.addColorStop(1, 'rgba(255,244,196,0)');
  ctx.fillStyle = glow; ctx.fillRect(cx - gw / 2, top, gw, gh);
  ctx.restore();
  // River life behind the bars: rising bubbles, drifting debris,
  // foam collars where the current squeezes through.
  ctx.save();
  rr(ctx, cx - gw / 2, top, gw, gh, 72); ctx.clip();
  ctx.strokeStyle = 'rgba(235,255,252,0.65)'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 46; i++) {
    const bx = cx - gw / 2 + 24 + det(i * 13 + 7) * (gw - 48);
    const by = top + 30 + det(i * 17 + 3) * (gh - 70);
    ctx.beginPath(); ctx.arc(bx, by, 2 + det(i) * 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(bx - 1.6, by - 1.6, 1.2, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 12; i++) {
    const dx = cx - gw / 2 + 40 + det(i * 19 + 5) * (gw - 80);
    const dy = top + 60 + det(i * 23 + 9) * (gh - 130);
    ctx.save(); ctx.translate(dx, dy); ctx.rotate((det(i * 3) - 0.5) * 0.9);
    ctx.fillStyle = i % 3 ? 'rgba(253,246,227,0.75)' : 'rgba(122,84,44,0.8)';
    ctx.fillRect(-13, -3.5, 26, 7);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(240,255,252,0.8)'; ctx.lineWidth = 3.4;
  for (let i = 0; i < 11; i++) {
    const x = cx - gw / 2 + 30 + i * ((gw - 60) / 10);
    ctx.beginPath();
    ctx.ellipse(x, top + gh - 16 - det(i * 7) * 12, 21, 6, 0, 0.06 * Math.PI, 0.94 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#3d3a36';
  for (let i = 0; i < 11; i++) {
    const x = cx - gw / 2 + 30 + i * ((gw - 60) / 10);
    ctx.fillRect(x - 7, top + 10, 14, gh - 10);
  }
  ctx.fillRect(cx - gw / 2, top + 128, gw, 18);
  ctx.fillRect(cx - gw / 2, top + 300, gw, 18);
  // Realism pass: stone block seams + cracks on the arch, bar speculars,
  // crossbar rivets, side hinges, rust weeping from the ironwork.
  ctx.strokeStyle = 'rgba(84,72,52,0.55)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 9; i++) {
    const ax = cx - gw / 2 - 24 + i * ((gw + 48) / 8);
    ctx.beginPath(); ctx.moveTo(ax, top - 26); ctx.lineTo(ax + (det(i) - 0.5) * 14, top + 6); ctx.stroke();
  }
  [[cx - 268, top + 40], [cx + 262, top + 90], [cx - 250, top + 330], [cx + 268, top + 380]]
    .forEach(([px, py], ci) => {
      ctx.strokeStyle = 'rgba(70,58,40,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let k = 1; k <= 4; k++) ctx.lineTo(px + (det(ci * 9 + k) - 0.5) * 26, py + k * 22);
      ctx.stroke();
    });
  ctx.fillStyle = 'rgba(220,232,235,0.35)';
  for (let i = 0; i < 11; i++) {
    const x = cx - gw / 2 + 30 + i * ((gw - 60) / 10);
    ctx.fillRect(x - 5, top + 14, 3, gh - 20);
  }
  [top + 137, top + 309].forEach((ry) => {
    for (let i = 0; i < 13; i++) {
      const rx = cx - gw / 2 + 22 + i * ((gw - 44) / 12);
      ctx.fillStyle = '#232120';
      ctx.beginPath(); ctx.arc(rx, ry, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(230,238,240,0.75)';
      ctx.beginPath(); ctx.arc(rx - 1.4, ry - 1.4, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  });
  [top + 90, top + 380].forEach((hy2) => {
    [cx - gw / 2 - 26, cx + gw / 2 + 26].forEach((hx2) => {
      ctx.fillStyle = '#33302c'; rr(ctx, hx2 - 15, hy2 - 26, 30, 52, 6); ctx.fill();
      ctx.fillStyle = '#57534c'; ctx.fillRect(hx2 - 3, hy2 - 26, 6, 52);
      ctx.fillStyle = BRASS;
      [-16, 16].forEach((dy) => {
        ctx.beginPath(); ctx.arc(hx2, hy2 + dy, 4, 0, Math.PI * 2); ctx.fill();
      });
    });
  });
  for (let i = 0; i < 11; i++) {
    const x = cx - gw / 2 + 30 + i * ((gw - 60) / 10);
    const len = 40 + det(i * 5) * 90;
    const rust = ctx.createLinearGradient(0, top + 146, 0, top + 146 + len);
    rust.addColorStop(0, 'rgba(146,74,32,0.4)'); rust.addColorStop(1, 'rgba(146,74,32,0)');
    ctx.fillStyle = rust; ctx.fillRect(x - 4, top + 146, 8, len);
  }
  // Water dripping from the arch stones onto the chain
  ctx.strokeStyle = 'rgba(190,240,232,0.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const dx = cx - gw / 2 + 26 + det(i * 11 + 4) * (gw - 52);
    const dy = top + 6 + det(i * 7) * 26, len = 12 + det(i * 5) * 26;
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx, dy + len); ctx.stroke();
    ctx.fillStyle = 'rgba(220,255,250,0.9)';
    ctx.beginPath(); ctx.arc(dx, dy + len + 4, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Chain sagging across the gate, three giant padlocks on it.
  // Individual links follow the sag, alternating twist, rust-flecked.
  ctx.strokeStyle = '#2e2b28'; ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(cx - gw / 2 - 14, top + 168);
  ctx.quadraticCurveTo(cx, top + 248, cx + gw / 2 + 14, top + 168);
  ctx.stroke();
  const chainY = (t) => {
    const y0 = top + 168, yc = top + 248;
    return (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * yc + t * t * y0;
  };
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const lx = cx - gw / 2 - 14 + t * (gw + 28);
    const ly = chainY(t);
    const ang = Math.atan2(chainY(Math.min(1, t + 0.02)) - chainY(Math.max(0, t - 0.02)), (gw + 28) * 0.04);
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang);
    ctx.strokeStyle = i % 2 ? '#45413c' : '#5a554e'; ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10.5, i % 2 ? 5.4 : 7.6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,238,240,0.5)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(-1, -2, 8, 4.4, 0, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    if (det(i * 3 + 1) > 0.62) {
      ctx.fillStyle = 'rgba(160,84,36,0.75)';
      ctx.beginPath(); ctx.arc(5, 3, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  drawCoverPadlock(ctx, cx - 154, top + 214, 134, true);
  drawCoverPadlock(ctx, cx, top + 226, 118, true);
  drawCoverPadlock(ctx, cx + 154, top + 214, 134, false);
  // v60: dashed red target ring on the last locked keyhole — the one
  // lock still shut is the cover's focal point, distinct from the two
  // green-checked open locks.
  ctx.strokeStyle = RED; ctx.lineWidth = 6; ctx.setLineDash([14, 10]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx + 148, top + 222, 40, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // v61: name the ring — a small red tag hanging on the last shackle.
  ctx.fillStyle = RED; rr(ctx, cx + 148 - 66, top + 104, 132, 30, 15); ctx.fill();
  ctx.strokeStyle = '#fff7e8'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '1 LOCK LEFT', cx + 148, top + 120, 16, '#fff7e8', 'center', '900', SANS);

  // Shelf marks 4-1-9-2, huge plaques on the shelf ends
  [['4', 155, 208, '1st'], ['1', 155, 388, '2nd'], ['9', W - 155, 208, '3rd'], ['2', W - 155, 388, '4th']]
    .forEach(([mark, x, y, order]) => {
      ctx.fillStyle = PAPER;
      rr(ctx, x - 52, y - 64, 104, 128, 10); ctx.fill();
      ctx.strokeStyle = BRASS_D; ctx.lineWidth = 6; ctx.stroke();
      text(ctx, mark, x, y + 4, 94, RED, 'center', '900');
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.arc(x + 41, y - 54, 21, 0, Math.PI * 2); ctx.fill();
      text(ctx, order, x + 41, y - 53, 16, '#fff7e8', 'center', '900', SANS);
    });
  // Name the shelf-mark code so it does not compete with the gate lock.
  // v54: the left tag reads OPENED in green — 4-1-9-2 is spent, the
  // only live code on the cover is 73· on the final gate keypad.
  // Thumbnail pass: plates widened to 216x34 with 18px type (the old
  // 14px text touched both edges of its 160px plate); the left plate
  // shifts to x=150 so its right edge clears Mara's bun at x=265.
  [['MAP VAULT ✓ OPENED', 150, '#1d7a4f'], ['SHELF MARKS', W - 155, RED]].forEach(([label, x, fill]) => {
    ctx.fillStyle = fill; rr(ctx, x - 108, 278, 216, 34, 9); ctx.fill();
    text(ctx, label, x, 296, 18, '#fff7e8', 'center', '900', SANS);
  });

  ctx.save();
  ctx.translate(352, 612); ctx.scale(1.13, 1.13); ctx.translate(-352, -612);
  drawCoverMara(ctx, state);
  ctx.restore();

  // Floodwater surging in from the gate: the surface slants down away
  // from the sluice (higher at the right), crests and foam caps ride it,
  // and it breaks in splashes around Mara's waist. The slant still
  // crosses her belt at the 92 cm line.
  const levelAt = (x) => 554 - 0.036 * x;
  const wavePhase = state && !state.staged ? state.tick / 14 : 2.2;
  const surfAt = (x) => levelAt(x) + Math.sin(x / 38 + wavePhase) * 6 + Math.sin(x / 17 + 1.3 + wavePhase * 1.6) * 2.5;
  const levelY = levelAt(322);
  const wgrad = ctx.createLinearGradient(0, 508, 0, 688);
  wgrad.addColorStop(0, 'rgba(64,186,176,0.52)');
  wgrad.addColorStop(0.45, 'rgba(28,128,124,0.72)');
  wgrad.addColorStop(1, 'rgba(8,58,60,0.94)');
  ctx.fillStyle = wgrad;
  ctx.beginPath();
  ctx.moveTo(0, 688);
  for (let x = 0; x <= W; x += 10) ctx.lineTo(x, surfAt(x));
  ctx.lineTo(W, 688);
  ctx.closePath(); ctx.fill();
  // Caustic light dancing in the flood body + drowned shelf silhouettes
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 688);
  for (let x = 0; x <= W; x += 10) ctx.lineTo(x, surfAt(x));
  ctx.lineTo(W, 688);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = 'rgba(6,44,46,0.35)';
  [[36, 596, 150, 92], [1096, 590, 150, 98]].forEach(([sx, sy, sw, sh]) => {
    ctx.fillRect(sx, sy, sw, sh);
    for (let r2 = 0; r2 < 3; r2++) ctx.fillRect(sx + 8, sy + 12 + r2 * 28, sw - 16, 7);
  });
  ctx.strokeStyle = 'rgba(190,250,240,0.28)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const cx2 = 30 + det(i * 17 + 4) * 1220;
    const cy2 = levelAt(cx2) + 26 + det(i * 23 + 8) * 108;
    if (cy2 > 676) continue;
    const r = 12 + det(i * 7) * 26;
    ctx.beginPath();
    ctx.ellipse(cx2, cy2, r, r * 0.32, -0.08, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  ctx.restore();
  // Hard bright slanted waterline, foam line under it
  ctx.strokeStyle = 'rgba(225,255,250,0.98)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = 0; x <= W; x += 10) x === 0 ? ctx.moveTo(x, surfAt(x)) : ctx.lineTo(x, surfAt(x));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,240,230,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 10) {
    const y = surfAt(x) + 12;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Foam caps on the crests, bigger toward the gate
  ctx.strokeStyle = 'rgba(240,255,252,0.75)'; ctx.lineWidth = 4;
  for (let x = 60; x < W; x += 118) {
    const y = surfAt(x) - 4, r = 20 + (x / W) * 22;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, -0.06, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
  // Current streaks racing left and down the slant
  ctx.lineWidth = 5;
  for (let i = 0; i < 34; i++) {
    const x = 70 + i * 37 + (i % 3) * 11;
    const y = levelAt(x) + 24 + (i % 3) * 26;
    if (y > 622) continue;
    ctx.strokeStyle = i % 2 ? 'rgba(225,255,250,0.6)' : 'rgba(255,220,150,0.5)';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 44, y + 7); ctx.stroke();
  }
  // Floating paper, tossed and tilted by the flow
  ctx.fillStyle = 'rgba(253,246,227,0.92)';
  [[560, 48, -0.34], [760, 72, 0.3], [1010, 56, -0.26], [120, 66, 0.38]].forEach(([x, dy, rot]) => {
    ctx.save(); ctx.translate(x, levelAt(x) + dy); ctx.rotate(rot);
    ctx.fillRect(-28, -8, 56, 16); ctx.restore();
  });
  // v58: one folio folded into a paper boat riding the current past
  // Mara — the archive escaping with her, in the empty foreground water.
  ctx.save(); ctx.translate(664, levelAt(664) + 62); ctx.rotate(-0.05);
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.lineTo(34, 20); ctx.lineTo(-34, 20);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f3dfae';
  ctx.beginPath();
  ctx.moveTo(-30, 0); ctx.lineTo(0, -34); ctx.lineTo(30, 0); ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = RED; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 0); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(240,255,252,0.7)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(664, levelAt(664) + 86, 66, 9, 0, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  // Bow wave breaking against Mara's waist, wake trailing left
  ctx.strokeStyle = 'rgba(240,255,252,0.98)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(330, levelY + 6, 138, 20, -0.05, 0.05 * Math.PI, 0.95 * Math.PI); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(448, levelY - 6);
  ctx.quadraticCurveTo(486, levelY - 34, 512, levelY - 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(210, levelY + 2);
  ctx.quadraticCurveTo(168, levelY - 24, 138, levelY + 4);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,255,252,0.6)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(318, levelY + 20, 176, 24, -0.04, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
  // Splash droplets arcing off her waist and the gate base
  ctx.fillStyle = 'rgba(225,255,250,0.95)';
  [[452, -30, 6], [476, -48, 5], [500, -34, 6], [428, -44, 4.5],
   [196, -26, 5.5], [168, -42, 4.5], [146, -22, 5],
   [590, -26, 5], [640, -40, 6], [696, -28, 5], [748, -38, 4.5],
   [1080, -24, 5], [1136, -36, 4.5]].forEach(([x, dy, r]) => {
    ctx.beginPath(); ctx.arc(x, levelAt(x) + dy, r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(225,255,250,0.85)'; ctx.lineWidth = 4;
  [[462, -14, 486, -44], [182, -12, 158, -38]]
    .forEach(([x1, dy1, x2, dy2]) => {
      ctx.beginPath(); ctx.moveTo(x1, levelAt(x1) + dy1);
      ctx.quadraticCurveTo((x1 + x2) / 2, levelAt(x1) + dy2 - 10, x2, levelAt(x2) + dy2);
      ctx.stroke();
    });


  // Sluice valve as a room object: a steel pipe runs from the gate frame
  // (behind the keypad) to a big red wheel mounted on the right shelves,
  // clear of the 2 plaque above and the price strip below. The wheel's
  // lower rim dips into the floodwater, foam at the crossing.
  const vx = 1205, vy = 505, vr = 52;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#37474b'; ctx.lineWidth = 38;
  ctx.beginPath(); ctx.moveTo(928, vy); ctx.lineTo(vx, vy); ctx.stroke();
  ctx.strokeStyle = '#5f767c'; ctx.lineWidth = 28;
  ctx.beginPath(); ctx.moveTo(928, vy); ctx.lineTo(vx, vy); ctx.stroke();
  ctx.strokeStyle = 'rgba(253,246,227,0.35)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(940, vy - 8); ctx.lineTo(vx - 20, vy - 8); ctx.stroke();
  [982, 1086].forEach((fx) => {           // pipe flanges
    ctx.fillStyle = '#46585e'; rr(ctx, fx - 9, vy - 24, 18, 48, 5); ctx.fill();
    ctx.strokeStyle = '#2e3a3e'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = BRASS;
    [vy - 15, vy + 15].forEach((by) => {
      ctx.beginPath(); ctx.arc(fx, by, 4, 0, Math.PI * 2); ctx.fill();
    });
  });
  ctx.fillStyle = '#46585e';              // mounting flange behind the wheel
  ctx.beginPath(); ctx.arc(vx, vy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e3a3e'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#7e1f16'; ctx.lineWidth = 17;   // wheel rim, dark edge
  ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = RED; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(vx, vy, vr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,170,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(vx, vy, vr - 3, Math.PI * 1.08, Math.PI * 1.52); ctx.stroke();
  const wheelAngle = state && !state.staged ? state.tick / 40 : 0.55;
  for (let i = 0; i < 6; i++) {           // spokes, slowly turning
    const a = (i / 6) * Math.PI * 2 + 0.26 + wheelAngle;
    ctx.strokeStyle = '#7e1f16'; ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(vx + Math.cos(a) * 12, vy + Math.sin(a) * 12);
    ctx.lineTo(vx + Math.cos(a) * (vr - 2), vy + Math.sin(a) * (vr - 2));
    ctx.stroke();
    ctx.strokeStyle = RED; ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(vx + Math.cos(a) * 12, vy + Math.sin(a) * 12);
    ctx.lineTo(vx + Math.cos(a) * (vr - 2), vy + Math.sin(a) * (vr - 2));
    ctx.stroke();
  }
  ctx.fillStyle = BRASS;                  // hub + centre bolt
  ctx.beginPath(); ctx.arc(vx, vy, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(vx, vy, 6, 0, Math.PI * 2); ctx.fill();
  // Floodwater tint over the submerged lower rim + foam ring
  ctx.fillStyle = 'rgba(23,110,108,0.38)';
  ctx.beginPath(); ctx.rect(vx - vr - 12, levelAt(vx) + 2, (vr + 12) * 2, vy + vr + 12 - levelAt(vx));
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,255,252,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(vx, levelAt(vx) + 3, vr + 8, 11, 0, 0.06 * Math.PI, 0.94 * Math.PI); ctx.stroke();
  // Nameplate, same style as the keypad's. Thumbnail pass: 168x38
  // with 20px type, centred at x=1194 so the wider plate keeps a
  // margin from the right edge instead of running off it.
  ctx.fillStyle = '#173f3d'; rr(ctx, 1194 - 84, vy + 65, 168, 38, 9); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'SLUICE VALVE', 1194, vy + 85, 20, '#fdf6e3', 'center', '900', SANS);

  // Big brass keypad on the gate frame, first two digits of the 3-digit
  // final gate code 739 entered — one dot left, not two.
  const kx = 876, ky = 492;
  // v95: armoured conduit wiring the keypad to the gate frame —
  // black cable with highlight, brass glands, wall clips, junction
  // box on the stone pier. The keypad drives the lock; now it shows.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#241d18'; ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(kx + 62, ky - 62);
  ctx.bezierCurveTo(kx + 118, ky - 96, kx + 96, ky - 178, kx + 58, ky - 208);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,210,0.45)'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(kx + 58, ky - 66);
  ctx.bezierCurveTo(kx + 112, ky - 98, kx + 92, ky - 176, kx + 55, ky - 204);
  ctx.stroke();
  ctx.strokeStyle = '#3a2f26'; ctx.lineWidth = 4;
  [0.22, 0.52, 0.82].forEach((t) => {
    const px = kx + 62 + Math.sin(t * Math.PI) * 44 - t * 6;
    const py = ky - 62 - t * 146;
    ctx.beginPath(); ctx.moveTo(px - 9, py + 5); ctx.lineTo(px + 9, py - 5); ctx.stroke();
  });
  const gland = (gx, gy) => {
    const gg = ctx.createRadialGradient(gx - 3, gy - 3, 1, gx, gy, 12);
    gg.addColorStop(0, '#e3b45c'); gg.addColorStop(1, '#7d5a18');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(gx, gy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a3408'; ctx.lineWidth = 2.4; ctx.stroke();
  };
  gland(kx + 62, ky - 62);
  // junction box screwed to the pier where the conduit lands
  ctx.fillStyle = 'rgba(30,24,16,0.35)'; rr(ctx, kx + 34, ky - 240, 58, 46, 7); ctx.fill();
  const jbGrad = ctx.createLinearGradient(kx + 28, ky - 246, kx + 86, ky - 200);
  jbGrad.addColorStop(0, '#5d6f73'); jbGrad.addColorStop(1, '#33434a');
  ctx.fillStyle = jbGrad; rr(ctx, kx + 28, ky - 246, 58, 46, 7); ctx.fill();
  ctx.strokeStyle = '#22303a'; ctx.lineWidth = 3; ctx.stroke();
  [[kx + 38, ky - 236], [kx + 76, ky - 236], [kx + 38, ky - 210], [kx + 76, ky - 210]].forEach(([sx, sy]) => {
    ctx.fillStyle = BRASS;
    ctx.beginPath(); ctx.arc(sx, sy, 3.6, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#7fe8dc';
  ctx.beginPath(); ctx.arc(kx + 57, ky - 223, 4.6, 0, Math.PI * 2); ctx.fill();
  gland(kx + 57, ky - 202);
  ctx.fillStyle = 'rgba(20,40,38,0.35)'; rr(ctx, kx - 78, ky - 94, 168, 204, 14); ctx.fill();
  const kpGrad = ctx.createLinearGradient(kx - 76, ky - 96, kx + 76, ky + 96);
  kpGrad.addColorStop(0, '#e3b45c'); kpGrad.addColorStop(0.5, BRASS); kpGrad.addColorStop(1, '#8a6420');
  ctx.fillStyle = kpGrad; rr(ctx, kx - 84, ky - 102, 168, 204, 14); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,58,14,0.30)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const sy = ky - 84 + i * 21;
    ctx.beginPath(); ctx.moveTo(kx - 66, sy); ctx.lineTo(kx + 66, sy + det(i + 90) * 3); ctx.stroke();
  }
  [[-64, -84], [64, -84], [-64, 84], [64, 84]].forEach(([dx, dy]) => {
    ctx.fillStyle = '#7a5518';
    ctx.beginPath(); ctx.arc(kx + dx, ky + dy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4a3408'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(kx + dx - 3.4, ky + dy); ctx.lineTo(kx + dx + 3.4, ky + dy); ctx.stroke();
  });
  ctx.fillStyle = '#173f3d'; rr(ctx, kx - 64, ky - 86, 128, 48, 6); ctx.fill();
  const dispGlow = ctx.createRadialGradient(kx, ky - 58, 6, kx, ky - 58, 66);
  dispGlow.addColorStop(0, 'rgba(127,232,220,0.4)');
  dispGlow.addColorStop(1, 'rgba(127,232,220,0)');
  ctx.fillStyle = dispGlow; ctx.fillRect(kx - 66, ky - 88, 132, 60);
  text(ctx, '73·', kx, ky - 61, 38, '#7fe8dc', 'center', '900', 'monospace');
  const keyRows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['C', '0', '↵']];
  keyRows.forEach((row, r) => row.forEach((label, c) => {
    const bx = kx - 48 + c * 48, by = ky - 18 + r * 36;
    ctx.fillStyle = 'rgba(60,40,10,0.45)';
    ctx.beginPath(); ctx.arc(bx + 1.6, by + 2.4, 16.5, 0, Math.PI * 2); ctx.fill();
    const keyGrad = ctx.createRadialGradient(bx - 5, by - 6, 3, bx, by, 16);
    if (label === '↵') { keyGrad.addColorStop(0, '#3fae9f'); keyGrad.addColorStop(1, '#0f5f5c'); }
    else { keyGrad.addColorStop(0, '#fffdf4'); keyGrad.addColorStop(1, '#e3d3ac'); }
    ctx.fillStyle = keyGrad;
    ctx.beginPath(); ctx.arc(bx, by, 16.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(122,84,32,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, bx, by + 1, 21, label === '↵' ? '#ffffff' : INK, 'center', '900', SANS);
  }));
  // Nameplate under the keypad: this is the last gate lock (739), not the
  // 4-1-9-2 shelf code on the plaques.
  ctx.fillStyle = '#173f3d'; rr(ctx, kx - 104, ky + 104, 208, 36, 9); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'FINAL GATE LOCK', kx, ky + 123, 21, '#fdf6e3', 'center', '900', SANS);

  // Realism pass: warm lamp reflections shimmering on the flood,
  // expanding ripples, fine spray where the current breaks.
  for (let i = 0; i < 26; i++) {
    const x = 60 + det(i * 17) * 1160, y = levelAt(x) + 16 + det(i * 23) * 96;
    if (y > 624) continue;
    ctx.strokeStyle = `rgba(255,196,110,${0.28 + det(i) * 0.3})`;
    ctx.lineWidth = 3 + det(i * 3) * 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22 + det(i * 7) * 40, y + 2); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(225,255,250,0.5)'; ctx.lineWidth = 2.6;
  [[520, 44, 46], [880, 58, 60], [240, 66, 54], [1060, 40, 40], [700, 96, 72]]
    .forEach(([x, dy, r]) => {
      [1, 0.62].forEach((f) => {
        ctx.beginPath();
        ctx.ellipse(x, levelAt(x) + dy, r * f, r * f * 0.22, 0, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.stroke();
      });
    });
  ctx.fillStyle = 'rgba(235,255,252,0.85)';
  for (let i = 0; i < 60; i++) {
    const x = 90 + det(i * 29 + 4) * 1100;
    const y = levelAt(x) - 6 - det(i * 31) * 46;
    ctx.beginPath(); ctx.arc(x, y, 1.4 + det(i) * 2.4, 0, Math.PI * 2); ctx.fill();
  }
  // Reflections in the flood: shimmering vertical streaks under the
  // padlocks, keypad, valve wheel and Mara's coat, plus the gate's
  // daylight column trembling on the surface.
  const reflect = (rx, color, len, wid) => {
    for (let i = 0; i < 9; i++) {
      const y = levelAt(rx) + 10 + i * (len / 9);
      if (y > 626) break;
      ctx.strokeStyle = color.replace('A', String(0.34 - i * 0.032));
      ctx.lineWidth = 4.5 - i * 0.3; ctx.lineCap = 'round';
      const wob = (det(rx + i * 3) - 0.5) * 16;
      ctx.beginPath();
      ctx.moveTo(rx - wid / 2 + wob, y);
      ctx.lineTo(rx + wid / 2 + wob, y + 2);
      ctx.stroke();
    }
  };
  reflect(cx - 148, 'rgba(227,180,92,A)', 92, 74);
  reflect(cx, 'rgba(227,180,92,A)', 100, 80);
  reflect(cx + 148, 'rgba(227,180,92,A)', 92, 74);
  reflect(872, 'rgba(127,232,220,A)', 84, 62);
  reflect(1205, 'rgba(194,59,46,A)', 70, 56);
  reflect(330, 'rgba(232,169,28,A)', 96, 110);
  reflect(640, 'rgba(190,245,235,A)', 118, 150);
  // v96: Mara's broken reflection in the flood — sliced, wobbling
  // bands of coat yellow, hair brown and skin under her waist line.
  for (let band = 0; band < 11; band++) {
    const by = levelAt(330) + 8 + band * 8.4;
    if (by > 632) break;
    const wob = Math.sin(band * 1.9) * 13 + (det(band * 7 + 2) - 0.5) * 10;
    const halfW = 86 - band * 4.6;
    const alpha = 0.30 - band * 0.024;
    ctx.fillStyle = `rgba(240,181,42,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(330 + wob, by, halfW, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (band < 5) {
      ctx.fillStyle = `rgba(74,44,26,${alpha + 0.05})`;
      ctx.beginPath();
      ctx.ellipse(292 + wob * 1.2, by + 2, 30 - band * 3, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(368 + wob * 0.8, by + 2, 26 - band * 3, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(242,196,155,${alpha + 0.04})`;
      ctx.beginPath();
      ctx.ellipse(330 + wob, by + 3, 24 - band * 2.4, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Hanging archive lamps: cords, brass shades, warm light cones
  // washing the shelf tops (clear of plaques, title and clock).
  [[96, 118], [1184, 118]].forEach(([lx, ly]) => {
    const cone = ctx.createLinearGradient(0, ly, 0, ly + 300);
    cone.addColorStop(0, 'rgba(255,214,140,0.30)');
    cone.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lx - 16, ly + 14); ctx.lineTo(lx + 16, ly + 14);
    ctx.lineTo(lx + 118, ly + 300); ctx.lineTo(lx - 118, ly + 300);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e2b28'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lx, 88); ctx.lineTo(lx, ly - 12); ctx.stroke();
    const shade = ctx.createLinearGradient(lx - 34, ly, lx + 34, ly);
    shade.addColorStop(0, '#8a6420'); shade.addColorStop(0.5, '#e3b45c'); shade.addColorStop(1, '#8a6420');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(lx - 13, ly - 14); ctx.lineTo(lx + 13, ly - 14);
    ctx.lineTo(lx + 36, ly + 16); ctx.lineTo(lx - 36, ly + 16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(lx, ly + 18, 9, 0, Math.PI * 2); ctx.fill();
    const bulb = ctx.createRadialGradient(lx, ly + 18, 4, lx, ly + 18, 66);
    bulb.addColorStop(0, 'rgba(255,233,176,0.55)'); bulb.addColorStop(1, 'rgba(255,233,176,0)');
    ctx.fillStyle = bulb; ctx.fillRect(lx - 66, ly - 48, 132, 132);
  });
  // Ceiling shadow deepening the room's depth at the top of the scene
  const ceil = ctx.createLinearGradient(0, 88, 0, 210);
  ceil.addColorStop(0, 'rgba(40,24,10,0.30)'); ceil.addColorStop(1, 'rgba(40,24,10,0)');
  ctx.fillStyle = ceil; ctx.fillRect(0, 88, W, 122);

  // Soft vignette + warm lamp glow at the top corners (scene only,
  // drawn under the price strip and clear of every label).
  const vig = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
  vig.addColorStop(0, 'rgba(40,24,10,0)'); vig.addColorStop(1, 'rgba(40,24,10,0.26)');
  ctx.fillStyle = vig; ctx.fillRect(0, 88, W, 546);
  [[70, 120], [1210, 120]].forEach(([lx, ly]) => {
    const lamp = ctx.createRadialGradient(lx, ly, 8, lx, ly, 240);
    lamp.addColorStop(0, 'rgba(255,205,120,0.30)'); lamp.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = lamp; ctx.fillRect(lx - 240, 88, 480, 340);
  });

  // The mechanic as one clean price strip. Thumbnail pass: the old
  // single 25px line already spanned the full width, so it could not
  // grow — with the radio caption gone the strip takes its line and
  // splits in two: the mechanic's name at 42px, the prices at 26px.
  ctx.fillStyle = '#173f3d'; ctx.fillRect(0, 634, W, 68);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 634, W, 4);
  text(ctx, 'EVERY CLUE COSTS WATER', W / 2, 656, 42, '#fdf6e3', 'center', '900', SANS);
  text(ctx,
    `HINTS +${WATER_PRICES_CM.hint1}/+${WATER_PRICES_CM.hint2} cm · WRONG CODE +${WATER_PRICES_CM.wrongCode} cm · WATER ${Math.round(state.waterLevelCm)} cm AT HER WAIST`,
    W / 2, 688, 26, '#fdf6e3', 'center', '900', SANS);
}
