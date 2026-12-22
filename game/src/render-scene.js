// Scene rendering: one room in a single frame, drawn with canvas shapes.
// Warm cream paper, brass, warm wood, teal floodwater, one red valve wheel.

import { ROOMS, WATER_PRICES_CM } from './room-data.js';

export const W = 1280, H = 800;
export const SCENE = { x: 0, y: 88, w: 1016, h: 600 };
export const PANEL_X = 1016;

const CREAM = '#f7ecd4', PAPER = '#fdf6e3', WOOD = '#7a4a2a', WOOD_D = '#5d3620';
const BRASS = '#c9973f', BRASS_D = '#9a7227', TEAL = '#177e78', TEAL_L = '#2fa8a0';
const INK = '#33241a', RED = '#c23b2e';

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
  ctx.strokeStyle = RED; ctx.lineWidth = r * 0.2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = r * 0.14;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4 + 0.4;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(x, y, r * 0.24, 0, Math.PI * 2); ctx.fill();
}

function drawMara(ctx, state) {
  // Mara Voss, big in the foreground: yellow raincoat, brass key raised toward
  // the sluice gate, flood chart in her other hand, head turned to the lock.
  // Waist (belt) sits at y=541, exactly the staged 92 cm waterline.
  const x = 555, feetY = SCENE.y + SCENE.h - 16;
  const bob = state.staged ? 0 : Math.sin(state.tick / 22) * 3;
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
  ctx.beginPath(); ctx.moveTo(x + 48, shoulderY + 18); ctx.lineTo(x + 86, shoulderY - 52); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x + 88, shoulderY - 56, 13, 0, Math.PI * 2); ctx.fill();
  drawKeyIcon(ctx, x + 92, shoulderY - 86, 36, BRASS);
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
      ctx.fillStyle = spineColors[(row * 3 + i * 2 + (side === 'left' ? 0 : 1)) % spineColors.length];
      ctx.beginPath();
      ctx.moveTo(x(u0), yTop(u0) + 5); ctx.lineTo(x(u1), yTop(u1) + 5);
      ctx.lineTo(x(u1), yBot(u1) - 10); ctx.lineTo(x(u0), yBot(u0) - 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(253,246,227,0.85)';
      const lx = x((u0 + u1) / 2), ly = (yTop(u0) + yBot(u0)) / 2;
      ctx.fillRect(lx - 3, ly - 14, 6, 28);
    }
    ctx.fillStyle = WOOD;
    ctx.beginPath();
    ctx.moveTo(outerX, yOuter1 - 10); ctx.lineTo(innerX, yInner1 - 10);
    ctx.lineTo(innerX, yInner1); ctx.lineTo(outerX, yOuter1);
    ctx.closePath(); ctx.fill();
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
  ctx.strokeStyle = '#2e2b28'; ctx.lineWidth = s * 0.21; shackle();
  ctx.strokeStyle = '#d7dde0'; ctx.lineWidth = s * 0.13; shackle();
  ctx.fillStyle = BRASS; rr(ctx, x - s / 2, y - s * 0.38, s, s * 0.82, 14); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = 'rgba(253,246,227,0.35)';
  rr(ctx, x - s / 2 + 10, y - s * 0.38 + 10, s - 20, 16, 8); ctx.fill();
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

function drawCoverMara(ctx) {
  // Mara big in the foreground, facing the player, waist at the waterline.
  const x = 305, feetY = 706, waistY = 541, shoulderY = 438;
  // Raincoat body
  ctx.fillStyle = '#e8a91c';
  ctx.beginPath();
  ctx.moveTo(x - 104, feetY); ctx.lineTo(x - 66, shoulderY);
  ctx.lineTo(x + 66, shoulderY); ctx.lineTo(x + 104, feetY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d1940f';
  ctx.beginPath();
  ctx.moveTo(x + 66, shoulderY); ctx.lineTo(x + 104, feetY);
  ctx.lineTo(x + 44, feetY); ctx.lineTo(x + 28, shoulderY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98a12';
  ctx.beginPath();
  ctx.moveTo(x - 38, shoulderY - 6); ctx.lineTo(x + 38, shoulderY - 6);
  ctx.lineTo(x, shoulderY + 54); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a86f08'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, shoulderY + 54); ctx.lineTo(x, feetY - 10); ctx.stroke();
  ctx.fillStyle = WOOD_D;
  [74, 104].forEach((dy) => {
    ctx.beginPath(); ctx.arc(x + 18, shoulderY + dy, 6, 0, Math.PI * 2); ctx.fill();
  });
  // Belt exactly at the 92 cm waterline
  ctx.fillStyle = '#8a5a12'; ctx.fillRect(x - 82, waistY - 12, 164, 22);
  ctx.fillStyle = BRASS; rr(ctx, x - 18, waistY - 10, 36, 18, 4); ctx.fill();
  // Left arm forward, flood chart held clear of the water
  ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 58, shoulderY + 24); ctx.lineTo(x - 104, waistY - 36); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x - 106, waistY - 38, 16, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x - 122, waistY - 42); ctx.rotate(-0.12);
  ctx.fillStyle = PAPER; rr(ctx, -56, -42, 112, 84, 5); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const px = -42 + i * 21, py = 24 - i * 11;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(42, -20, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'CHART', 0, -24, 18, WOOD_D, 'center', '900', 'Helvetica, Arial, sans-serif');
  ctx.restore();
  // Right arm raised, brass key up toward the gate locks
  ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.moveTo(x + 58, shoulderY + 24); ctx.lineTo(x + 124, shoulderY - 44); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x + 128, shoulderY - 48, 16, 0, Math.PI * 2); ctx.fill();
  drawKeyIcon(ctx, x + 130, shoulderY - 86, 48, '#6d430c');
  // Head facing the player: bun, side hair, determined face
  const hx = x, hy = shoulderY - 58;
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.arc(hx - 40, hy - 42, 21, 0, Math.PI * 2); ctx.fill();   // bun
  ctx.fillRect(hx - 54, hy - 30, 20, 96);                                       // left hair
  ctx.fillRect(hx + 34, hy - 30, 20, 96);                                       // right hair
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(hx, hy, 48, 0, Math.PI * 2); ctx.fill();             // face
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.arc(hx, hy - 16, 48, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillRect(hx - 52, hy - 22, 18, 74);
  ctx.fillRect(hx + 34, hy - 22, 18, 74);
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 30, hy - 12); ctx.lineTo(hx - 10, hy - 6); ctx.stroke();  // brows
  ctx.beginPath(); ctx.moveTo(hx + 30, hy - 12); ctx.lineTo(hx + 10, hy - 6); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(hx - 19, hy + 4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 19, hy + 4, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(hx - 4, hy + 20); ctx.stroke();        // nose
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(hx, hy + 26, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();   // set mouth
  ctx.fillStyle = 'rgba(220,120,90,0.45)';
  ctx.beginPath(); ctx.arc(hx - 30, hy + 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 30, hy + 20, 11, 0, Math.PI * 2); ctx.fill();
}

export function drawCoverScene(ctx, state) {
  const SANS = 'Helvetica, Arial, sans-serif';
  // Header: title + flood clock only
  ctx.fillStyle = WOOD_D; ctx.fillRect(0, 0, W, 88);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 84, W, 4);
  text(ctx, 'THE DROWNING STACKS', 28, 36, 52, PAPER, 'left', '900');
  text(ctx, 'MARA VOSS, ARCHIVIST  •  THE RIVER IS COMING IN', 30, 70, 17, '#e8cf9e', 'left', '700', SANS);
  const mm = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
  text(ctx, 'UNTIL THE STACKS DROWN', 958, 45, 15, '#e8cf9e', 'right', '900', SANS);
  ctx.fillStyle = RED; rr(ctx, 986, 8, 266, 72, 12); ctx.fill();
  text(ctx, `${mm}:${ss}`, 1119, 46, 60, '#fff7e8', 'center', '900', SANS);

  // One room, full frame
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, 88, W, 600);
  drawCoverShelf(ctx, 'left');
  drawCoverShelf(ctx, 'right');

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
  ctx.fillStyle = '#3d3a36';
  for (let i = 0; i < 11; i++) {
    const x = cx - gw / 2 + 30 + i * ((gw - 60) / 10);
    ctx.fillRect(x - 7, top + 10, 14, gh - 10);
  }
  ctx.fillRect(cx - gw / 2, top + 128, gw, 18);
  ctx.fillRect(cx - gw / 2, top + 300, gw, 18);
  // Chain sagging across the gate, three giant padlocks on it
  ctx.strokeStyle = '#2e2b28'; ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(cx - gw / 2 - 14, top + 168);
  ctx.quadraticCurveTo(cx, top + 248, cx + gw / 2 + 14, top + 168);
  ctx.stroke();
  drawCoverPadlock(ctx, cx - 148, top + 212, 118, true);
  drawCoverPadlock(ctx, cx, top + 226, 118, true);
  drawCoverPadlock(ctx, cx + 148, top + 212, 118, false);

  // Shelf marks 4-1-9-2, huge plaques on the shelf ends
  [['4', 155, 208, '1st'], ['1', 155, 388, '2nd'], ['9', W - 155, 208, '3rd'], ['2', W - 155, 388, '4th']]
    .forEach(([mark, x, y, order]) => {
      ctx.fillStyle = PAPER;
      rr(ctx, x - 48, y - 60, 96, 120, 10); ctx.fill();
      ctx.strokeStyle = BRASS_D; ctx.lineWidth = 6; ctx.stroke();
      text(ctx, mark, x, y + 4, 86, RED, 'center', '900');
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.arc(x + 40, y - 52, 17, 0, Math.PI * 2); ctx.fill();
      text(ctx, order, x + 40, y - 51, 13, '#fff7e8', 'center', '900', SANS);
    });
  // Name the shelf-mark code so it does not compete with the gate lock
  [['MAP VAULT CODE', 163], ['SHELF MARKS', W - 155]].forEach(([label, x]) => {
    ctx.fillStyle = RED; rr(ctx, x - 80, 276, 160, 30, 8); ctx.fill();
    text(ctx, label, x, 292, 15, '#fff7e8', 'center', '900', SANS);
  });

  drawCoverMara(ctx);

  // Floodwater at her waist, across the whole room
  const levelY = 688 - Math.min(140, state.waterLevelCm) * WATER_PX_PER_CM;
  const wgrad = ctx.createLinearGradient(0, levelY, 0, 688);
  wgrad.addColorStop(0, 'rgba(47,168,160,0.58)');
  wgrad.addColorStop(1, 'rgba(13,84,82,0.9)');
  ctx.fillStyle = wgrad;
  ctx.beginPath();
  ctx.moveTo(0, 688);
  for (let x = 0; x <= W; x += 16) ctx.lineTo(x, levelY + Math.sin(x / 46) * 4);
  ctx.lineTo(W, 688);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(225,255,250,0.98)'; ctx.lineWidth = 6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = levelY + Math.sin(x / 46) * 4;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,150,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = 36 + i * 42 + (i % 3) * 9;
    const y = levelY + 26 + (i % 3) * 24;
    if (y > 620) continue;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 24, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(253,246,227,0.92)';
  [[560, 44], [760, 66], [1010, 50]].forEach(([x, dy], i) => {
    ctx.save(); ctx.translate(x, levelY + dy); ctx.rotate((i - 1) * 0.16);
    ctx.fillRect(-28, -8, 56, 16); ctx.restore();
  });
  // Foam ring where the waterline crosses Mara's waist
  ctx.strokeStyle = 'rgba(240,255,252,0.95)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(305, levelY + 3, 104, 14, 0, 0.08 * Math.PI, 0.92 * Math.PI); ctx.stroke();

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
  for (let i = 0; i < 6; i++) {           // spokes
    const a = (i / 6) * Math.PI * 2 + 0.26;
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
  ctx.beginPath(); ctx.rect(vx - vr - 12, levelY + 2, (vr + 12) * 2, vy + vr + 12 - levelY);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,255,252,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(vx, levelY + 3, vr + 8, 11, 0, 0.06 * Math.PI, 0.94 * Math.PI); ctx.stroke();
  // Nameplate, same style as the keypad's
  ctx.fillStyle = '#173f3d'; rr(ctx, vx - 76, vy + 68, 152, 30, 8); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'SLUICE VALVE', vx, vy + 84, 16, '#fdf6e3', 'center', '900', SANS);

  // Big brass keypad on the gate frame, first two digits of the 3-digit
  // final gate code 739 entered — one dot left, not two.
  const kx = 872, ky = 498;
  ctx.fillStyle = BRASS; rr(ctx, kx - 76, ky - 96, 152, 192, 14); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#173f3d'; rr(ctx, kx - 58, ky - 80, 116, 44, 6); ctx.fill();
  text(ctx, '73·', kx, ky - 57, 34, '#7fe8dc', 'center', '900', 'monospace');
  const keyRows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['C', '0', '↵']];
  keyRows.forEach((row, r) => row.forEach((label, c) => {
    const bx = kx - 44 + c * 44, by = ky - 20 + r * 34;
    ctx.fillStyle = label === '↵' ? TEAL : PAPER;
    ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.fill();
    text(ctx, label, bx, by + 1, 20, label === '↵' ? '#ffffff' : INK, 'center', '900', SANS);
  }));
  // Nameplate under the keypad: this is the last gate lock (739), not the
  // 4-1-9-2 shelf code on the plaques.
  ctx.fillStyle = '#173f3d'; rr(ctx, kx - 88, ky + 98, 176, 32, 8); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'FINAL GATE LOCK', kx, ky + 115, 17, '#fdf6e3', 'center', '900', SANS);

  // The mechanic as one clean price strip
  ctx.fillStyle = '#173f3d'; ctx.fillRect(0, 634, W, 54);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 634, W, 4);
  text(ctx,
    `EVERY CLUE COSTS WATER — HINTS +${WATER_PRICES_CM.hint1}/+${WATER_PRICES_CM.hint2} cm · WRONG CODE +${WATER_PRICES_CM.wrongCode} cm · WATER ${Math.round(state.waterLevelCm)} cm AT HER WAIST`,
    W / 2, 662, 25, '#fdf6e3', 'center', '900', SANS);
}
