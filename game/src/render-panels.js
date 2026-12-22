// Panels and full-screen views: flood clock header, side panel, inventory strip,
// the clue desk (shot 2), the progress map (shot 3) and the debrief (shot 4).

import {
  ROOMS, ITEMS, VALVE_CHOICES, WATER_PRICES_CM,
} from './room-data.js';
import { formatClock, roomsOpen } from './game-state.js';
import { gradeFor } from './puzzle-logic.js';
import { W, H, SCENE, PANEL_X, rr, text, wrapText, tag, drawKeyIcon, drawValveWheel, drawPadlock } from './render-scene.js';

const CREAM = '#f7ecd4', PAPER = '#fdf6e3', WOOD = '#7a4a2a', WOOD_D = '#5d3620';
const BRASS = '#c9973f', BRASS_D = '#9a7227', TEAL = '#177e78', INK = '#33241a', RED = '#c23b2e';
const SANS = 'Helvetica, Arial, sans-serif';
// Deterministic pseudo-random for scene detail (same render every time).
const det = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
// Realism cohesion overlay: soft vignette + warm lamp glow, matching the
// cover pass. Kept light so no label loses contrast.
function detailOverlay(ctx, spray) {
  const vig = ctx.createRadialGradient(640, 400, 460, 640, 400, 880);
  vig.addColorStop(0, 'rgba(40,24,10,0)'); vig.addColorStop(1, 'rgba(40,24,10,0.16)');
  ctx.fillStyle = vig; ctx.fillRect(0, SCENE.y, W, SCENE.h);
  [[70, 130], [1210, 130]].forEach(([lx, ly]) => {
    const lamp = ctx.createRadialGradient(lx, ly, 8, lx, ly, 230);
    lamp.addColorStop(0, 'rgba(255,205,120,0.20)'); lamp.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = lamp; ctx.fillRect(lx - 230, SCENE.y, 460, 320);
  });
  if (spray) {
    ctx.fillStyle = 'rgba(235,255,252,0.8)';
    for (let i = 0; i < 44; i++) {
      const x = 40 + det(i * 29 + 9) * 1200;
      const y = 604 + det(i * 31 + 3) * 22;
      ctx.beginPath(); ctx.arc(x, y, 1.3 + det(i + 40) * 2.1, 0, Math.PI * 2); ctx.fill();
    }
    // Warm lamp reflections on the floor water
    for (let i = 0; i < 18; i++) {
      const x = 60 + det(i * 17 + 6) * 1140, y = 622 + det(i * 23) * 52;
      ctx.strokeStyle = `rgba(255,196,110,${0.25 + det(i + 60) * 0.3})`;
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 20 + det(i * 7) * 34, y + 1); ctx.stroke();
    }
  }
}

export const PANEL_BUTTONS = [
  { id: 'view-clue', label: 'CLUE DESK', x: PANEL_X + 18, y: 458, w: 110, h: 42 },
  { id: 'view-map', label: 'MAP', x: PANEL_X + 136, y: 458, w: 110, h: 42 },
  { id: 'hint', label: 'HINT', x: PANEL_X + 18, y: 508, w: 228, h: 42 },
  { id: 'prev-room', label: '◀ ROOM', x: PANEL_X + 18, y: 558, w: 110, h: 42 },
  { id: 'next-room', label: 'ROOM ▶', x: PANEL_X + 136, y: 558, w: 110, h: 42 },
];
export const VALVE_CARDS = VALVE_CHOICES.map((c, i) => ({
  id: `valve-${c.id}`, choice: c, x: 736, y: 150 + i * 138, w: 504, h: 122,
}));
export const KEYPAD_KEYS = [];
for (let i = 0; i < 9; i++) {
  KEYPAD_KEYS.push({ id: `digit-${i + 1}`, label: String(i + 1),
    x: 560 + (i % 3) * 86, y: 330 + Math.floor(i / 3) * 76, w: 74, h: 64 });
}
KEYPAD_KEYS.push({ id: 'digit-clear', label: 'CLEAR', x: 560, y: 558, w: 74, h: 64 });
KEYPAD_KEYS.push({ id: 'digit-0', label: '0', x: 646, y: 558, w: 74, h: 64 });
KEYPAD_KEYS.push({ id: 'digit-enter', label: 'OPEN', x: 732, y: 558, w: 74, h: 64 });

export function inventorySlots(state) {
  // Cover only: with the radio caption gone the slots take its line —
  // taller, wider, starting further left under a narrower INVENTORY
  // column. Every other view keeps the original geometry exactly.
  if (state && state.cover) {
    return ITEMS.map((item, i) => ({ item, x: 168 + i * 184, y: 714, w: 174, h: 74 }));
  }
  return ITEMS.map((item, i) => ({ item, x: 196 + i * 178, y: 726, w: 166, h: 62 }));
}

function drawItemIcon(ctx, icon, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  // v86: inventory icons as physical objects — contact shadow under
  // each, metal/paper shading, highlights. Same silhouettes.
  ctx.fillStyle = 'rgba(60,40,18,0.22)';
  ctx.beginPath(); ctx.ellipse(2, s * 0.72, s * 0.78, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  if (icon === 'key') {
    drawKeyIcon(ctx, -5, 2, s, 'rgba(90,62,18,0.55)');
    drawKeyIcon(ctx, -6, 0, s, BRASS_D);
    drawKeyIcon(ctx, -6, -1.5, s, 'rgba(255,222,150,0.5)');
  } else if (icon === 'wheel') drawValveWheel(ctx, 0, 0, s * 0.72);
  else if (icon === 'reel') {
    const steel = ctx.createRadialGradient(-s * 0.25, -s * 0.25, s * 0.1, 0, 0, s * 0.8);
    steel.addColorStop(0, '#93a5a9'); steel.addColorStop(0.6, '#5d6f73'); steel.addColorStop(1, '#37464a');
    ctx.fillStyle = steel;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.74, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c383c'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.68, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      const hx = Math.cos(a) * s * 0.4, hy = Math.sin(a) * s * 0.4;
      ctx.fillStyle = '#22303a';
      ctx.beginPath(); ctx.arc(hx, hy, s * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(hx, hy, s * 0.17, Math.PI * 0.15, Math.PI * 0.75); ctx.stroke();
    }
    ctx.fillStyle = BRASS;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.13, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'chart') {
    ctx.fillStyle = 'rgba(60,40,18,0.25)';
    rr(ctx, -s * 0.66, -s * 0.48, s * 1.4, s * 1.1, 4); ctx.fill();
    const paperGrad = ctx.createLinearGradient(0, -s * 0.55, 0, s * 0.55);
    paperGrad.addColorStop(0, '#fff8e6'); paperGrad.addColorStop(1, '#e6d5ac');
    ctx.fillStyle = paperGrad; rr(ctx, -s * 0.7, -s * 0.55, s * 1.4, s * 1.1, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(154,114,39,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(23,126,120,0.25)'; ctx.lineWidth = 1.2;
    for (let g = 1; g < 4; g++) {
      ctx.beginPath(); ctx.moveTo(-s * 0.7, -s * 0.55 + g * s * 0.275); ctx.lineTo(s * 0.7, -s * 0.55 + g * s * 0.275); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.7 + g * s * 0.35, -s * 0.55); ctx.lineTo(-s * 0.7 + g * s * 0.35, s * 0.55); ctx.stroke();
    }
    ctx.strokeStyle = TEAL; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const px = -s * 0.55 + i * s * 0.28, py = s * 0.35 - i * s * 0.18;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.arc(s * 0.57, -s * 0.37, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(s * 0.57 - 1.4, -s * 0.37 - 1.4, 1.5, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'wrench') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#46545a'; ctx.lineWidth = s * 0.32;
    ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.57); ctx.lineTo(s * 0.35, -s * 0.28); ctx.stroke();
    ctx.strokeStyle = '#8fa0a5'; ctx.lineWidth = s * 0.2;
    ctx.beginPath(); ctx.moveTo(-s * 0.52, s * 0.5); ctx.lineTo(s * 0.33, -s * 0.35); ctx.stroke();
    ctx.strokeStyle = '#46545a'; ctx.lineWidth = s * 0.24;
    ctx.beginPath(); ctx.arc(s * 0.48, -s * 0.42, s * 0.3, 0.6, Math.PI * 1.85); ctx.stroke();
    ctx.strokeStyle = '#aebfc4'; ctx.lineWidth = s * 0.11;
    ctx.beginPath(); ctx.arc(s * 0.46, -s * 0.44, s * 0.3, 0.75, Math.PI * 1.7); ctx.stroke();
  } else if (icon === 'ring') {
    ctx.strokeStyle = '#1f1d1a'; ctx.lineWidth = s * 0.38;
    ctx.beginPath(); ctx.arc(0, 1.5, s * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#3d3833'; ctx.lineWidth = s * 0.32;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = s * 0.1;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawHeader(ctx, state) {
  const headGrad = ctx.createLinearGradient(0, 0, 0, 88);
  headGrad.addColorStop(0, '#6d4023'); headGrad.addColorStop(1, WOOD_D);
  ctx.fillStyle = headGrad; ctx.fillRect(0, 0, W, 88);
  // Plank seams + wood grain + brass screws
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
  text(ctx, 'THE DROWNING STACKS', 28, 36, 46, PAPER, 'left', '900');
  // Same drowning-title waterline as the cover, for cohesion
  ctx.save();
  ctx.beginPath(); ctx.rect(24, 42, 600, 18); ctx.clip();
  text(ctx, 'THE DROWNING STACKS', 28, 36, 46, '#57c4ba', 'left', '900');
  ctx.restore();
  ctx.fillStyle = '#57c4ba';
  [[84, 9], [214, 12], [348, 8], [462, 11], [572, 9]].forEach(([dx, len]) => {
    ctx.beginPath();
    ctx.moveTo(dx, 50); ctx.quadraticCurveTo(dx + 4.5, 50 + len * 0.6, dx, 50 + len);
    ctx.quadraticCurveTo(dx - 4.5, 50 + len * 0.6, dx, 50);
    ctx.fill();
  });
  text(ctx, 'MARA VOSS, ARCHIVIST  •  SIX ROOMS  •  30 ARCHIVE LOCKS  •  THE RIVER IS COMING IN',
    30, 70, 16, '#e8cf9e', 'left', '700', SANS);
  // Giant flood clock, enamel bezel with shadow and glass sheen
  ctx.fillStyle = 'rgba(20,10,4,0.45)'; rr(ctx, 990, 15, 266, 68, 12); ctx.fill();
  const clockGrad = ctx.createLinearGradient(0, 10, 0, 78);
  clockGrad.addColorStop(0, '#d94f3d'); clockGrad.addColorStop(1, '#a02c1e');
  ctx.fillStyle = clockGrad; rr(ctx, 986, 10, 266, 68, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,190,0.5)'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, formatClock(state.timeLeft), 1119, 45, 56, '#fff7e8', 'center', '900', SANS);
  text(ctx, state.ended === 'escaped' || state.view === 'debrief' ? 'CLOCK STOPPED' : 'UNTIL THE STACKS DROWN',
    958, 45, 15, '#e8cf9e', 'right', '900', SANS);
  // Staged shots 2-3 only: where this moment sits against the drain,
  // tucked under the clock caption so the header layout never moves.
  if (state.clockLabel) {
    text(ctx, state.clockLabel, 958, 68, 14, '#f3c96b', 'right', '900', SANS);
  }
}

export function drawSidePanel(ctx, state) {
  ctx.fillStyle = CREAM; ctx.fillRect(PANEL_X, SCENE.y, W - PANEL_X, SCENE.h);
  ctx.fillStyle = BRASS; ctx.fillRect(PANEL_X, SCENE.y, 4, SCENE.h);
  const x = PANEL_X + 18, w = W - PANEL_X - 36;
  text(ctx, 'ESCAPE PROGRESS', x, 112, 18, WOOD_D, 'left', '900', SANS);
  const open = roomsOpen(state);
  text(ctx, `${open} / 6 ROOMS OPEN`, x, 144, 26, INK, 'left', '900', SANS);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < open ? TEAL : '#d8c9a8';
    rr(ctx, x + i * 39, 162, 33, 15, 7); ctx.fill();
  }
  text(ctx, `LOCKS SOLVED  ${state.solvedLocks.size} / 30`, x, 196, 19, INK, 'left', '900', SANS);
  text(ctx, `CLUES FOUND  ${state.foundClues.size} / 24`, x, 222, 19, INK, 'left', '900', SANS);
  // The water price list: every priced action, minutes and cm side by side.
  ctx.fillStyle = '#173f3d'; rr(ctx, x, 238, w, 132, 10); ctx.fill();
  text(ctx, 'WATER PRICE LIST', x + 12, 258, 16, '#7fe8dc', 'left', '900', SANS);
  const prices = [
    ['HINT 1', `-2:00  +${WATER_PRICES_CM.hint1} cm`],
    ['HINT 2', `-5:00  +${WATER_PRICES_CM.hint2} cm`],
    ['WRONG CODE', `-3:00  +${WATER_PRICES_CM.wrongCode} cm`],
    ['FAST DRAIN', 'vault +40 cm'],
  ];
  prices.forEach(([label, value], i) => {
    const y = 284 + i * 24;
    text(ctx, label, x + 12, y, 15, '#eafffb', 'left', '900', SANS);
    text(ctx, value, x + w - 12, y, 15, '#ff9d8a', 'right', '900', SANS);
  });
  ctx.fillStyle = PAPER; rr(ctx, x, 380, w, 68, 10); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'NEXT STEP', x + 12, 398, 15, RED, 'left', '900', SANS);
  wrapText(ctx, state.objective, x + 12, 420, w - 24, 20, 16, INK, '700', SANS);
  for (const b of PANEL_BUTTONS) {
    const label = b.id === 'hint'
      ? (state.hintsBought === 0
        ? `HINT -2:00 \u00B7 +${WATER_PRICES_CM.hint1} cm`
        : `HINT -5:00 \u00B7 +${WATER_PRICES_CM.hint2} cm`)
      : b.label;
    ctx.fillStyle = b.id === 'hint' ? '#f3dfae' : PAPER;
    rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = WOOD; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.w < 200 ? 18 : 20, INK, 'center', '900', SANS);
  }
  // Radio strip under the buttons
  ctx.fillStyle = '#173f3d'; rr(ctx, x, 610, w, 62, 10); ctx.fill();
  wrapText(ctx, state.radio.replace('ELIAS REN (radio): ', 'ELIAS: '),
    x + 12, 630, w - 24, 19, 15, '#eafffb', '700', SANS);
}

export function drawInventory(ctx, state) {
  // Cover: no message line — the price strip above now ends at 702
  // and the inventory takes the freed caption space (bigger slots
  // and 20px labels). Other views keep the original layout exactly.
  const cover = !!state.cover;
  const top = cover ? 702 : 688;
  const invGrad = ctx.createLinearGradient(0, top, 0, H);
  invGrad.addColorStop(0, '#6d4023'); invGrad.addColorStop(1, '#4a2a16');
  ctx.fillStyle = invGrad; ctx.fillRect(0, top, W, H - top);
  ctx.strokeStyle = 'rgba(46,26,12,0.5)'; ctx.lineWidth = 1.6;
  for (let g = 0; g < 4; g++) {
    ctx.beginPath();
    ctx.moveTo(0, top + 18 + g * 26);
    ctx.quadraticCurveTo(640, top + 16 + g * 26 + det(g + 80) * 4, W, top + 18 + g * 26);
    ctx.stroke();
  }
  ctx.fillStyle = BRASS; ctx.fillRect(0, top, W, 4);
  // Message line (never on the cover)
  if (!cover) text(ctx, state.message, 28, 708, 20, PAPER, 'left', '700', SANS);
  if (cover) {
    text(ctx, 'INVENTORY', 24, 738, 20, '#e8cf9e', 'left', '900', SANS);
    text(ctx, 'click to use', 24, 766, 15, '#cbb27e', 'left', '400', SANS);
  } else {
    text(ctx, 'INVENTORY', 28, 748, 17, '#e8cf9e', 'left', '900', SANS);
    text(ctx, 'click to use', 28, 774, 15, '#cbb27e', 'left', '400', SANS);
  }
  for (const slot of inventorySlots(state)) {
    const owned = state.inventory.includes(slot.item.id);
    const selected = state.selectedItem === slot.item.id;
    ctx.fillStyle = 'rgba(20,10,4,0.4)';
    rr(ctx, slot.x + 3, slot.y + 4, slot.w, slot.h, 10); ctx.fill();
    const slotGrad = ctx.createLinearGradient(0, slot.y, 0, slot.y + slot.h);
    if (selected) { slotGrad.addColorStop(0, '#f9e7ba'); slotGrad.addColorStop(1, '#ecd29a'); }
    else if (owned) { slotGrad.addColorStop(0, '#fffdf4'); slotGrad.addColorStop(1, '#efe0bc'); }
    else { slotGrad.addColorStop(0, 'rgba(253,246,227,0.16)'); slotGrad.addColorStop(1, 'rgba(253,246,227,0.16)'); }
    ctx.fillStyle = slotGrad;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.fill();
    if (selected) { ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.stroke(); }
    // v64: name the selection — the red outline alone never said why
    // this item is lit in each shot.
    if (selected) {
      if (cover) {
        ctx.fillStyle = RED; rr(ctx, slot.x + slot.w - 84, slot.y - 12, 80, 24, 12); ctx.fill();
        text(ctx, 'IN HAND', slot.x + slot.w - 44, slot.y + 1, 14, '#fff7e8', 'center', '900', SANS);
      } else {
        ctx.fillStyle = RED; rr(ctx, slot.x + slot.w - 74, slot.y - 15, 74, 22, 11); ctx.fill();
        text(ctx, 'IN HAND', slot.x + slot.w - 37, slot.y - 4, 13, '#fff7e8', 'center', '900', SANS);
      }
    }
    if (owned) {
      // The key icon is wider than the others: at size 26 its bow
      // crosses the slot's left border, so it stays at size 24.
      if (cover && slot.item.icon === 'key') drawItemIcon(ctx, slot.item.icon, slot.x + 32, slot.y + 37, 24);
      else if (cover) drawItemIcon(ctx, slot.item.icon, slot.x + 27, slot.y + 37, 26);
      else drawItemIcon(ctx, slot.item.icon, slot.x + 34, slot.y + 31, 24);
      const words = slot.item.label.split(' ');
      if (cover) {
        // 20px labels; MICROFILM (114px) just fits the 174px slot
        // from x+54, which is why the icon sits further left.
        if (words.length > 1) {
          text(ctx, words[0], slot.x + 54, slot.y + 25, 20, INK, 'left', '900', SANS);
          text(ctx, words.slice(1).join(' '), slot.x + 54, slot.y + 51, 20, INK, 'left', '900', SANS);
        } else text(ctx, slot.item.label, slot.x + 54, slot.y + 38, 20, INK, 'left', '900', SANS);
      } else if (words.length > 1) {
        text(ctx, words[0], slot.x + 66, slot.y + 20, 16, INK, 'left', '900', SANS);
        text(ctx, words.slice(1).join(' '), slot.x + 66, slot.y + 42, 16, INK, 'left', '900', SANS);
      } else text(ctx, slot.item.label, slot.x + 66, slot.y + 32, 16, INK, 'left', '900', SANS);
    } else {
      text(ctx, '?', slot.x + slot.w / 2, slot.y + (cover ? 38 : 32), cover ? 30 : 26,
        'rgba(253,246,227,0.4)', 'center', '900', SANS);
    }
  }
}

export function drawClueDesk(ctx, state) {
  // POV of the pump gallery: the clue is part of the room, not a panel.
  // Shelf ends carry the painted marks, the wall clock confirms them,
  // the chain of clues is a paper on Mara's desk, and the three drain
  // valves are wheels on the pipe wall with priced tags.
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, SCENE.y, W, SCENE.h);
  // Plaster/brick seams + damp stains behind the furniture
  ctx.strokeStyle = 'rgba(150,124,84,0.28)'; ctx.lineWidth = 2;
  for (let y = SCENE.y + 44; y < 612; y += 44) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = det(i * 13 + 1) * W, y = SCENE.y + 30 + det(i * 19) * 540;
    ctx.fillStyle = `rgba(120,96,58,${0.05 + det(i) * 0.07})`;
    ctx.beginPath(); ctx.ellipse(x, y, 26 + det(i * 3) * 60, 14 + det(i * 5) * 30, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#dcc493'; ctx.fillRect(0, SCENE.y, W, 26);
  // Flood water across the floor
  ctx.fillStyle = 'rgba(23,126,120,0.85)'; ctx.fillRect(0, 612, W, 76);
  ctx.strokeStyle = 'rgba(255,247,232,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.ellipse(90 + i * 145, 640 + (i % 3) * 14, 46, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Left: shelf wall, book spines, painted shelf marks on the beam
  ctx.fillStyle = WOOD; rr(ctx, 24, 104, 420, 452, 10); ctx.fill();
  ctx.fillStyle = '#8a5a34'; rr(ctx, 40, 120, 388, 420, 6); ctx.fill();
  const spineColors = ['#a63d2e', '#2e6f6a', '#c9973f', '#5d4a7a', '#7a4a2a', '#3f6b4f'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 138 + shelf * 118;
    if (shelf === 1) continue; // the painted beam shelf
    let bx = 56;
    for (let b = 0; b < 11; b++) {
      const bw = 24 + ((b * 7 + shelf * 3) % 12);
      ctx.fillStyle = spineColors[(b + shelf * 2) % spineColors.length];
      rr(ctx, bx, sy, bw, 92, 3); ctx.fill();
      ctx.fillStyle = 'rgba(30,16,8,0.32)'; ctx.fillRect(bx, sy + 2, 4, 88);
      ctx.fillStyle = 'rgba(255,244,214,0.20)'; ctx.fillRect(bx + bw / 2 - 2, sy + 4, 4, 84);
      ctx.fillStyle = 'rgba(30,16,8,0.30)';
      ctx.fillRect(bx + 1, sy + 20, bw - 2, 3); ctx.fillRect(bx + 1, sy + 68, bw - 2, 3);
      ctx.fillStyle = 'rgba(253,246,227,0.88)';
      ctx.fillRect(bx + 4, sy + 34, bw - 8, 22);
      ctx.fillStyle = 'rgba(90,58,28,0.8)';
      ctx.fillRect(bx + 7, sy + 40, bw - 14, 2.4); ctx.fillRect(bx + 7, sy + 47, bw - 14, 2.4);
      bx += bw + 7;
    }
    ctx.fillStyle = WOOD_D; ctx.fillRect(44, sy + 94, 380, 12);
  }
  // Painted beam: the clue in plain sight
  // v98: beam as a painted timber sign — shadow, aged gradient,
  // wood grain under the paint, corner screws, paint drips.
  ctx.fillStyle = 'rgba(40,24,10,0.35)'; rr(ctx, 50, 255, 380, 104, 8); ctx.fill();
  const beamGrad = ctx.createLinearGradient(0, 248, 0, 352);
  beamGrad.addColorStop(0, '#fff8e6'); beamGrad.addColorStop(1, '#e8d5a8');
  ctx.fillStyle = beamGrad; rr(ctx, 44, 248, 380, 104, 8); ctx.fill();
  ctx.save();
  rr(ctx, 44, 248, 380, 104, 8); ctx.clip();
  ctx.strokeStyle = 'rgba(146,104,52,0.30)'; ctx.lineWidth = 1.7;
  for (let g = 0; g < 6; g++) {
    ctx.beginPath();
    ctx.moveTo(44, 258 + g * 17 + det(g * 7) * 5);
    ctx.bezierCurveTo(170, 252 + g * 17, 300, 264 + g * 17, 424, 258 + g * 17 + det(g * 11) * 5);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(194,59,46,0.55)';
  [[150, 330, 16], [234, 334, 22], [318, 328, 13]].forEach(([dx, dy, len]) => {
    ctx.fillRect(dx, dy, 3.4, len);
    ctx.beginPath(); ctx.arc(dx + 1.7, dy + len, 3, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4;
  rr(ctx, 44, 248, 380, 104, 8); ctx.stroke();
  [[58, 338], [410, 338]].forEach(([sx, sy], si) => {
    const screw = ctx.createRadialGradient(sx - 1.5, sy - 1.5, 0.5, sx, sy, 7);
    screw.addColorStop(0, '#f2d488'); screw.addColorStop(1, '#7d5a18');
    ctx.fillStyle = screw;
    ctx.beginPath(); ctx.arc(sx, sy, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,48,10,0.85)'; ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(sx - 3.6, sy + (si % 2 ? 2.4 : -2.4));
    ctx.lineTo(sx + 3.6, sy + (si % 2 ? -2.4 : 2.4));
    ctx.stroke();
  });
  text(ctx, 'SHELF MARKS, PAINTED', 234, 274, 21, WOOD_D, 'center', '900', SANS);
  text(ctx, '4 - 1 - 9 - 2', 234, 321.5, 64, 'rgba(120,30,20,0.45)', 'center', '900');
  text(ctx, '4 - 1 - 9 - 2', 234, 320, 64, RED, 'center', '900');
  text(ctx, 'CLUE DESK — HIDDEN IN PLAIN SIGHT', 234, 125, 19, PAPER, 'center', '900', SANS);
  // Wall clock confirming the code: hands at 4:19, second hand on 2
  const cx = 566, cy = 214;
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(cx, cy, 80, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 9; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.fillStyle = WOOD_D;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(a) * 66, cy - Math.cos(a) * 66, i % 3 === 0 ? 5.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const hand = (angle, len, width, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(angle) * len, cy - Math.cos(angle) * len); ctx.stroke();
  };
  // v62: quarter numerals so the 4:19 reading is checkable at a glance
  text(ctx, '12', cx, cy - 52, 20, WOOD_D, 'center', '900', SANS);
  text(ctx, '3', cx + 55, cy + 1, 20, WOOD_D, 'center', '900', SANS);
  text(ctx, '6', cx, cy + 54, 20, WOOD_D, 'center', '900', SANS);
  text(ctx, '9', cx - 55, cy + 1, 20, WOOD_D, 'center', '900', SANS);
  hand((4 + 19 / 60) * Math.PI / 6, 42, 10, INK);  // hour hand near 4
  hand(19 * Math.PI / 30, 62, 7, INK);              // minute hand on 19
  hand(2 * Math.PI / 30, 68, 3.5, RED);             // second hand on 2
  ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
  // Clock glass: diagonal glint + soft wall shadow
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, 76, 0, Math.PI * 2); ctx.clip();
  const glass = ctx.createLinearGradient(cx - 76, cy - 76, cx + 32, cy + 76);
  glass.addColorStop(0, 'rgba(255,255,255,0.34)');
  glass.addColorStop(0.45, 'rgba(255,255,255,0.05)');
  glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass; ctx.fillRect(cx - 76, cy - 76, 152, 152);
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,64,36,0.35)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(cx + 5, cy + 7, 82, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  text(ctx, 'CLOCK AGREES 4:19', cx, cy + 108, 23, WOOD_D, 'center', '900', SANS);
  text(ctx, 'one code, seen twice', cx, cy + 138, 21, WOOD_D, 'center', '900', SANS);
  // Desk foreground with the chain-of-clues paper. R3 thumbnail pass:
  // paper, tiles and final-code strip enlarged; sublabels explicit
  // but still big, small captions removed, slogan/labels kept giant.
  ctx.fillStyle = WOOD_D; rr(ctx, 16, 592, 656, 34, 8); ctx.fill();
  ctx.strokeStyle = '#a97a4a'; ctx.lineWidth = 3;
  for (let d = 0; d < 2; d++) {
    const dx = 44 + d * 328;
    rr(ctx, dx, 600, 300, 20, 6); ctx.stroke();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dx + 120, 610); ctx.lineTo(dx + 180, 610); ctx.stroke();
    ctx.strokeStyle = '#a97a4a'; ctx.lineWidth = 3;
  }
  ctx.save();
  ctx.translate(344, 490); ctx.rotate(-0.012);
  // Stacked sheets under the chain paper, soft shadow, curled corner
  ctx.fillStyle = 'rgba(51,36,26,0.30)'; rr(ctx, -322, -96, 656, 208, 8); ctx.fill();
  ctx.fillStyle = '#e9d9b8'; rr(ctx, -332, -100, 656, 208, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(154,114,39,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  const paperGrad = ctx.createLinearGradient(-328, -104, 328, 104);
  paperGrad.addColorStop(0, '#fffdf4'); paperGrad.addColorStop(1, '#f3e5c8');
  ctx.fillStyle = paperGrad; rr(ctx, -328, -104, 656, 208, 8); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#e9d9b8';
  ctx.beginPath();
  ctx.moveTo(328, 68); ctx.lineTo(328, 104); ctx.lineTo(292, 104);
  ctx.quadraticCurveTo(314, 88, 328, 68);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(154,114,39,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'THE CHAIN OF CLUES', -304, -80, 27, WOOD_D, 'left', '900', SANS);
  text(ctx, 'ONE FINAL CODE', 304, -80, 23, RED, 'right', '900', SANS);
  // Five found-object tiles with arrows: giant digits, big labels,
  // explicit sublabels. The last three assemble the final code below.
  const tiles = [
    { top: 'SHELF', big: '4-1-9-2', sub: 'OPENS VAULT' },
    { top: 'CHART', big: '+cm', sub: 'PRICES IT' },
    { top: 'FRAME', big: '7', sub: 'FIRST' },
    { top: 'GAUGE', big: '3', sub: 'SECOND' },
    { top: 'RIVETS', big: '9', sub: 'THIRD' },
  ];
  tiles.forEach((tile, i) => {
    const tx = -316 + i * 128, ty = -56;
    ctx.fillStyle = i >= 2 ? '#f3dfae' : '#e9d9b8';
    rr(ctx, tx, ty, 120, 108, 10); ctx.fill();
    ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, `${i + 1} ${tile.top}`, tx + 60, ty + 22, 20, WOOD_D, 'center', '900', SANS);
    text(ctx, tile.big, tx + 60, ty + 60,
      tile.big.length > 3 ? 32 : tile.big === '+cm' ? 50 : 60,
      RED, 'center', '900', SANS);
    text(ctx, tile.sub, tx + 60, ty + 95, 15, WOOD_D, 'center', '900', SANS);
    // Spent finds carry a green check on the tile's top corner —
    // shelf code and chart have already done their work; 7, 3, 9
    // are still live. Corner placement keeps the explicit sublabel
    // (OPENS VAULT / PRICES IT) clear across the tile's full width.
    if (i < 2) {
      ctx.fillStyle = '#1e8a5a';
      ctx.beginPath(); ctx.arc(tx + 112, ty + 11, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(tx + 106, ty + 11); ctx.lineTo(tx + 110, ty + 16); ctx.lineTo(tx + 118, ty + 5);
      ctx.stroke();
    }
    if (i < 4) text(ctx, '\u203a', tx + 124, ty + 54, 28, BRASS_D, 'center', '900', SANS);
  });
  // Detective red string pinned across the five finds, sagging between
  // brass pins on each tile's top edge — the chain made literal
  // without crossing any label or digit.
  ctx.strokeStyle = RED; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const px = -316 + i * 128 + 60, py = -58;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(px - 64, py + 14, px, py);
  }
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const px = -316 + i * 128 + 60, py = -58;
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(253,246,227,0.9)';
    ctx.beginPath(); ctx.arc(px - 2, py - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#173f3d'; rr(ctx, -316, 62, 632, 36, 18); ctx.fill();
  text(ctx, 'FINAL GATE LOCK:  7 - 3 - 9', 0, 81, 30, '#fdf6e3', 'center', '900', SANS);
  ctx.restore();
  // Right: pipe wall with three valve wheels and priced tags —
  // giant names, time/water prices, one big flavor line per card.
  // Cards run 120 tall (prices stay 44px) so Ingrid's pump plate
  // fits as a big two-line strip under them, inside the wall.
  ctx.fillStyle = '#9db3ac'; rr(ctx, 688, 104, 568, 520, 10); ctx.fill();
  ctx.strokeStyle = '#46585e'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(70,88,94,0.45)'; ctx.lineWidth = 3;
  for (let px = 688 + 142; px < 1256; px += 142) {
    ctx.beginPath(); ctx.moveTo(px, 108); ctx.lineTo(px, 620); ctx.stroke();
  }
  for (let py = 104 + 130; py < 624; py += 130) {
    ctx.beginPath(); ctx.moveTo(692, py); ctx.lineTo(1252, py); ctx.stroke();
  }
  ctx.fillStyle = '#46585e';
  for (let rx = 712; rx <= 1232; rx += 104) for (let ry = 128; ry <= 600; ry += 118) {
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Header on a solid enamel nameplate screwed over the plate seams
  // and rivet row, so no pipework crosses the letters.
  ctx.fillStyle = '#173f3d'; rr(ctx, 752, 112, 440, 46, 8); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = BRASS;
  for (const sx of [768, 1176]) { ctx.beginPath(); ctx.arc(sx, 135, 5, 0, Math.PI * 2); ctx.fill(); }
  text(ctx, 'DRAIN VALVE \u2014 PICK 1 OF 3', 972, 136, 27, '#fdf6e3', 'center', '900', SANS);
  const flavor = {
    fast: 'Cheap here. Vault pays.',
    slow: "Folios live. Minutes don't.",
    overdrive: 'Free minutes. Water rises.',
  };
  VALVE_CHOICES.forEach((choice, i) => {
    const y = 174 + i * 128;
    const chosen = state.valveChoice === choice.id;
    ctx.strokeStyle = '#6d7a7d'; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(712, y + 60); ctx.lineTo(1232, y + 60); ctx.stroke();
    // Pipe realism: lit crown, shaded belly, flange rings, rust weep
    ctx.strokeStyle = 'rgba(240,248,250,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(716, y + 55); ctx.lineTo(1228, y + 55); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,42,46,0.5)';
    ctx.beginPath(); ctx.moveTo(716, y + 66); ctx.lineTo(1228, y + 66); ctx.stroke();
    [724, 820].forEach((fx) => {
      ctx.fillStyle = '#54666c'; rr(ctx, fx - 7, y + 41, 14, 38, 4); ctx.fill();
      ctx.strokeStyle = '#33434a'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = BRASS;
      [y + 50, y + 70].forEach((by) => {
        ctx.beginPath(); ctx.arc(fx, by, 3.2, 0, Math.PI * 2); ctx.fill();
      });
    });
    for (let rI = 0; rI < 5; rI++) {
      const rx = 730 + det(i * 31 + rI * 7) * 90;
      const len = 18 + det(rI + i) * 34;
      const rust = ctx.createLinearGradient(0, y + 67, 0, y + 67 + len);
      rust.addColorStop(0, 'rgba(146,74,32,0.42)'); rust.addColorStop(1, 'rgba(146,74,32,0)');
      ctx.fillStyle = rust; ctx.fillRect(rx, y + 67, 6, len);
    }
    drawValveWheel(ctx, 772, y + 60, 46);
    // price tag hanging from the pipe on a string, punched hole + ring
    ctx.strokeStyle = '#5d3620'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(846, y + 60); ctx.lineTo(848, y + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1218, y + 60); ctx.lineTo(1216, y + 10); ctx.stroke();
    ctx.save();
    ctx.translate(1032, y + 60); ctx.rotate(chosen ? -0.012 : 0.008); ctx.translate(-1032, -(y + 60));
    ctx.fillStyle = 'rgba(51,36,26,0.3)'; rr(ctx, 838, y + 6, 400, 120, 12); ctx.fill();
    // Price tags as aged paper — gradient, fibre specks, damp
    // bottom edge wicking up, brass eyelets with shading.
    const tagGrad = ctx.createLinearGradient(0, y, 0, y + 120);
    if (chosen) { tagGrad.addColorStop(0, '#e8f6f0'); tagGrad.addColorStop(1, '#bcdcd2'); }
    else { tagGrad.addColorStop(0, '#f9ecc4'); tagGrad.addColorStop(1, '#e3c98d'); }
    ctx.fillStyle = tagGrad;
    rr(ctx, 832, y, 400, 120, 12); ctx.fill();
    ctx.save();
    rr(ctx, 832, y, 400, 120, 12); ctx.clip();
    ctx.fillStyle = 'rgba(120,90,40,0.16)';
    for (let fI = 0; fI < 46; fI++) {
      ctx.fillRect(840 + det(i * 101 + fI * 7) * 384, y + 6 + det(fI * 13 + i) * 104, 3.2, 1.3);
    }
    const damp = ctx.createLinearGradient(0, y + 88, 0, y + 120);
    damp.addColorStop(0, 'rgba(23,126,120,0)'); damp.addColorStop(1, 'rgba(23,126,120,0.30)');
    ctx.fillStyle = damp; ctx.fillRect(832, y + 88, 400, 32);
    ctx.restore();
    ctx.strokeStyle = chosen ? TEAL : BRASS_D; ctx.lineWidth = chosen ? 6 : 4;
    rr(ctx, 832, y, 400, 120, 12); ctx.stroke();
    [848, 1216].forEach((ex) => {
      const eyelet = ctx.createRadialGradient(ex - 2, y + 12, 0.5, ex, y + 14, 8);
      eyelet.addColorStop(0, '#f2d488'); eyelet.addColorStop(0.7, '#c9973f'); eyelet.addColorStop(1, '#7d5a18');
      ctx.fillStyle = eyelet;
      ctx.beginPath(); ctx.arc(ex, y + 14, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3410';
      ctx.beginPath(); ctx.arc(ex, y + 14, 2.8, 0, Math.PI * 2); ctx.fill();
    });
    text(ctx, choice.name, 856, y + 33, choice.name.length > 11 ? 27 : 35, INK, 'left', '900', SANS);
    text(ctx, choice.price, 1212, y + 33, 44, RED, 'right', '900', SANS);
    text(ctx, choice.waterNote, 1212, y + 74, 24, TEAL, 'right', '900', SANS);
    text(ctx, flavor[choice.id], 856, y + 102, 22, INK, 'left', '700', SANS);
    ctx.restore();
    if (chosen) {
      ctx.fillStyle = TEAL; rr(ctx, 1088, y - 15, 140, 30, 15); ctx.fill();
      text(ctx, '\u2713 CHOSEN', 1158, y, 18, '#ffffff', 'center', '900', SANS);
    }
  });
  // v109: Mara alive in shot 2 — her raincoat sleeve reaches in from
  // the panel edge and grips the chosen FAST DRAIN wheel mid-turn,
  // motion arcs + spray droplets showing the turn. Live phase cycles
  // the grip angle; staged freezes it.
  {
    const phase = state.staged ? 1.15 : state.tick / 26;
    const gripA = -0.7 + Math.sin(phase) * 0.16;
    const hx = 772 + Math.cos(gripA) * 46, hy = 234 + Math.sin(gripA) * 46;
    ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    [58, 72].forEach((r) => {
      ctx.beginPath(); ctx.arc(772, 234, r, gripA - 0.85, gripA - 0.25); ctx.stroke();
    });
    ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 40;
    ctx.beginPath(); ctx.moveTo(702, 452);
    ctx.quadraticCurveTo(716, 320, hx, hy); ctx.stroke();
    ctx.strokeStyle = '#f0b52a'; ctx.lineWidth = 31;
    ctx.beginPath(); ctx.moveTo(706, 448);
    ctx.quadraticCurveTo(719, 318, hx, hy); ctx.stroke();
    ctx.strokeStyle = '#a86f08'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(714, 402); ctx.lineTo(742, 392); ctx.stroke(); // cuff
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath(); ctx.arc(hx, hy, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 3.5;
    [-8, 0, 8].forEach((dy) => {
      ctx.beginPath(); ctx.arc(hx, hy + dy, 13, -0.4 * Math.PI, 0.55 * Math.PI); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(235,255,252,0.95)';
    for (let i = 0; i < 14; i++) {
      const t = (det(i * 13 + 3) + phase * 0.22) % 1;
      const a = gripA - 0.4 - t * 1.1;
      ctx.beginPath();
      ctx.arc(772 + Math.cos(a) * (52 + t * 30), 234 + Math.sin(a) * (52 + t * 30),
        2.2 + det(i * 3) * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  detailOverlay(ctx, true);
  // Ingrid's pump plate, back as a big two-line brass strip under
  // the drain cards: it is the source of gauge 3 (the chain's
  // second number) and of the wrench / seal-ring work, so it reads
  // at thumbnail size, not as a caption. Drawn after the overlay
  // so no spray dot crosses its letters.
  const plateGrad = ctx.createLinearGradient(0, 558, 0, 618);
  plateGrad.addColorStop(0, '#f9ecc4'); plateGrad.addColorStop(1, '#e3c98d');
  ctx.fillStyle = 'rgba(51,36,26,0.3)'; rr(ctx, 710, 562, 536, 60, 10); ctx.fill();
  ctx.fillStyle = plateGrad; rr(ctx, 704, 558, 536, 60, 10); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = BRASS_D;
  for (const sx of [720, 1224]) for (const sy of [572, 604]) {
    ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, "INGRID'S PUMP \u00b7 SEAL WEEPING", 972, 575, 27, WOOD_D, 'center', '900', SANS);
  text(ctx, 'IMPELLER SCREAMING \u00b7 GAUGE 3', 972, 603, 27, RED, 'center', '900', SANS);
  // Mantra strip over the water, enlarged into the freed caption
  // space and drawn last so no reflection stroke crosses its text.
  ctx.fillStyle = '#173f3d'; rr(ctx, 60, 630, 1160, 52, 26); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `EVERY CLUE COSTS WATER \u00b7 HINT 1 -2:00 +${WATER_PRICES_CM.hint1} cm \u00b7 HINT 2 -5:00 +${WATER_PRICES_CM.hint2} cm \u00b7 WRONG CODE -3:00 +${WATER_PRICES_CM.wrongCode} cm`,
    640, 657, 23, '#fdf6e3', 'center', '900', SANS);
}

export function drawProgressMap(ctx, state) {
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, SCENE.y, W, SCENE.h);
  // Aged chart paper: fibre specks, faint fold lines, damp corner
  ctx.fillStyle = 'rgba(140,110,66,0.35)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(det(i * 7 + 2) * W, SCENE.y + det(i * 11 + 4) * SCENE.h, 2, 1.4);
  }
  ctx.strokeStyle = 'rgba(150,124,84,0.30)'; ctx.lineWidth = 2;
  [426, 853].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, SCENE.y); ctx.lineTo(x, SCENE.y + SCENE.h); ctx.stroke(); });
  const damp = ctx.createRadialGradient(1260, 680, 10, 1260, 680, 300);
  damp.addColorStop(0, 'rgba(90,110,80,0.22)'); damp.addColorStop(1, 'rgba(90,110,80,0)');
  ctx.fillStyle = damp; ctx.fillRect(960, 380, 320, 308);
  text(ctx, 'THE ARCHIVE — 6 ROOMS, 30 ARCHIVE LOCKS, 24 CLUES', 40, 114, 32, WOOD_D, 'left', '900');
  // Two large subtitle lines: the slogan carries the PAID bill (never
  // orphaned), then rooms / locks / drowned-bypassed. The icon legend
  // sits right of line 2, drawn with the exact grid icons at grid size,
  // so the 20/30 count is provable from the rows below.
  text(ctx, `EVERY CLUE COSTS WATER — PAID +${state.waterPaidCm} cm`,
    40, 146, 29, RED, 'left', '900', SANS);
  const locksTotal = ROOMS.reduce((n, r) => n + r.locks.length, 0);
  text(ctx, `${roomsOpen(state)}/6 ROOMS · ${state.solvedLocks.size}/${locksTotal} LOCKS · ${locksTotal - state.solvedLocks.size} DROWNED/BYPASSED`,
    40, 178, 27, INK, 'left', '900', SANS);
  // v107: no icon legend — per-room progress is big count chips now,
  // so the header right carries the clue total at the same scale.
  text(ctx, `${state.foundClues.size}/24 CLUES FOUND`, 1240, 178, 27, INK, 'right', '900', SANS);
  const statusColor = { DRY: TEAL, FLOODING: RED, FLOODED: RED, LOCKED: '#8a6d3b', BYPASSED: '#8a6d3b', OPEN: TEAL, 'MARA HERE': TEAL };
  // v34: the progress view is a cutaway map, not a card grid — each room
  // is drawn as a little room (shelves, chart board, reels, pump, gate,
  // safe) with the flood standing in it at its true cm height, so the
  // water bill is seen, not read. Numbers stay: status, lock/clue dots,
  // water cm chip, gate-lock badge.
  const spineColors = ['#a63d2e', '#2e6f6a', '#c9973f', '#5d4a7a', '#7a4a2a', '#3f6b4f'];
  const drawRoomScene = (room, x, y, w, h) => {
    // back wall with soft top light + floor
    const wallGrad = ctx.createLinearGradient(0, y, 0, y + h);
    wallGrad.addColorStop(0, '#f7ecd2'); wallGrad.addColorStop(1, '#e8d5ac');
    ctx.fillStyle = wallGrad; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(90,64,36,0.16)'; ctx.fillRect(x, y, 10, h); ctx.fillRect(x + w - 10, y, 10, h);
    ctx.fillStyle = '#d9c08f'; ctx.fillRect(x, y + h - 26, w, 26);
    ctx.fillStyle = 'rgba(122,74,42,0.35)';
    for (let i = 0; i < 6; i++) ctx.fillRect(x + 20 + i * 62, y + h - 26, 3, 26);
    const shelfWall = (sx, rows) => {
      ctx.fillStyle = WOOD; rr(ctx, sx, y + 14, 150, rows * 44, 6); ctx.fill();
      for (let r2 = 0; r2 < rows; r2++) {
        let bx = sx + 8;
        for (let b = 0; b < 6; b++) {
          const bw = 16 + ((b * 5 + r2 * 3) % 8);
          ctx.fillStyle = spineColors[(b + r2 * 2) % spineColors.length];
          rr(ctx, bx, y + 20 + r2 * 44, bw, 32, 2); ctx.fill();
          ctx.fillStyle = 'rgba(30,16,8,0.32)'; ctx.fillRect(bx, y + 21 + r2 * 44, 3, 30);
          ctx.fillStyle = 'rgba(253,246,227,0.85)';
          ctx.fillRect(bx + 4, y + 30 + r2 * 44, bw - 8, 9);
          ctx.fillStyle = 'rgba(30,16,8,0.30)';
          ctx.fillRect(bx + 1, y + 25 + r2 * 44, bw - 2, 2.4);
          ctx.fillRect(bx + 1, y + 44 + r2 * 44, bw - 2, 2.4);
          bx += bw + 5;
        }
        ctx.fillStyle = WOOD_D; ctx.fillRect(sx + 4, y + 52 + r2 * 44, 142, 6);
      }
    };
    if (room.id === 'reading-hall') {
      shelfWall(x + 16, 3);
      // reading desks with lamps
      for (let d = 0; d < 2; d++) {
        const dx = x + 196 + d * 88;
        ctx.fillStyle = WOOD_D; rr(ctx, dx, y + h - 62, 76, 12, 4); ctx.fill();
        ctx.fillRect(dx + 8, y + h - 50, 8, 24); ctx.fillRect(dx + 60, y + h - 50, 8, 24);
        ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(dx + 38, y + h - 62); ctx.lineTo(dx + 38, y + h - 92); ctx.stroke();
        ctx.fillStyle = '#f3c96b';
        ctx.beginPath(); ctx.arc(dx + 38, y + h - 98, 11, Math.PI, 0); ctx.fill();
        const lampGlow = ctx.createRadialGradient(dx + 38, y + h - 92, 4, dx + 38, y + h - 92, 52);
        lampGlow.addColorStop(0, 'rgba(255,220,140,0.5)');
        lampGlow.addColorStop(1, 'rgba(255,220,140,0)');
        ctx.fillStyle = lampGlow; ctx.fillRect(dx - 14, y + h - 144, 104, 104);
      }
    } else if (room.id === 'map-vault') {
      // chart board with the flood chart pinned
      ctx.fillStyle = WOOD; rr(ctx, x + 20, y + 16, 190, 118, 6); ctx.fill();
      ctx.fillStyle = PAPER; rr(ctx, x + 32, y + 28, 166, 94, 4); ctx.fill();
      // Clue source named large on the chart itself, above the flood line.
      text(ctx, 'FLOOD CHART', x + 115, y + 43, 20, WOOD_D, 'center', '900', SANS);
      ctx.strokeStyle = TEAL; ctx.lineWidth = 5; ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const px = x + 48 + i * 36, py = y + 110 - i * 13;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x + 192, y + 58, 7, 0, Math.PI * 2); ctx.fill();
      // folio stacks, drowning
      for (let f = 0; f < 3; f++) {
        const fx = x + 238 + f * 46;
        ctx.fillStyle = spineColors[f % spineColors.length];
        rr(ctx, fx, y + h - 78 + f * 8, 38, 52 - f * 8, 3); ctx.fill();
        ctx.fillStyle = 'rgba(253,246,227,0.8)'; ctx.fillRect(fx + 5, y + h - 68 + f * 8, 28, 5);
      }
    } else if (room.id === 'microfilm-crypt') {
      // reel shelves
      ctx.fillStyle = '#4a5a5e'; rr(ctx, x + 18, y + 16, 168, 96, 6); ctx.fill();
      for (let r2 = 0; r2 < 2; r2++) for (let c = 0; c < 4; c++) {
        const rx = x + 42 + c * 40, ry = y + 40 + r2 * 46;
        ctx.strokeStyle = '#d8e8e2'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(rx, ry, 15, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#d8e8e2'; ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2); ctx.fill();
      }
      // reader with lit frame 7
      ctx.fillStyle = WOOD_D; rr(ctx, x + 222, y + h - 66, 118, 14, 4); ctx.fill();
      ctx.fillRect(x + 234, y + h - 52, 10, 26); ctx.fillRect(x + 318, y + h - 52, 10, 26);
      ctx.fillStyle = '#173f3d'; rr(ctx, x + 196, y + 40, 112, 66, 8); ctx.fill();
      ctx.fillStyle = '#bfe8e2'; rr(ctx, x + 205, y + 49, 94, 48, 4); ctx.fill();
      // Clue source named large on the lit reader screen.
      text(ctx, 'FRAME 7', x + 252, y + 74, 21, '#173f3d', 'center', '900', SANS);
    } else if (room.id === 'pump-gallery') {
      // Clue source named large on the wall above the pump pipe.
      text(ctx, "INGRID'S PUMP", x + 125, y + 23, 20, WOOD_D, 'center', '900', SANS);
      // pump body + pipes + red wheel + gauge
      ctx.strokeStyle = '#6d7a7d'; ctx.lineWidth = 16;
      ctx.beginPath(); ctx.moveTo(x + 14, y + 44); ctx.lineTo(x + 250, y + 44); ctx.stroke();
      ctx.fillStyle = '#8a4a3a'; rr(ctx, x + 60, y + 62, 150, 76, 14); ctx.fill();
      ctx.strokeStyle = WOOD_D; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(x + 105, y + 100, 27, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = WOOD_D; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = RED; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 105, y + 100); ctx.lineTo(x + 118, y + 82); ctx.stroke();
      drawValveWheel(ctx, x + 296, y + 92, 40);
    } else if (room.id === 'sluice-gate') {
      // barred gate, river behind, nine rivets on the wheel
      ctx.fillStyle = '#2e6f6a'; rr(ctx, x + 96, y + 10, 210, h - 36, 40); ctx.fill();
      ctx.strokeStyle = 'rgba(255,247,232,0.5)'; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.ellipse(x + 150 + (i % 2) * 100, y + 46 + i * 30, 38, 6, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#241d18';
      for (let b = 0; b < 7; b++) ctx.fillRect(x + 114 + b * 30, y + 12, 12, h - 40);
      ctx.fillRect(x + 96, y + 58, 210, 10);
      drawValveWheel(ctx, x + 201, y + 92, 40);
      ctx.fillStyle = BRASS;
      for (let r2 = 0; r2 < 9; r2++) {
        const a = r2 * Math.PI * 2 / 9;
        ctx.beginPath(); ctx.arc(x + 201 + Math.cos(a) * 40, y + 92 + Math.sin(a) * 40, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      shelfWall(x + 8, 2);
    } else {
      // director's strongroom: safe door, charter inside, dry
      ctx.fillStyle = '#5d4a7a'; rr(ctx, x + 118, y + 12, 150, h - 38, 12); ctx.fill();
      ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x + 193, y + 78, 34, 0, Math.PI * 2); ctx.stroke();
      for (let sp = 0; sp < 3; sp++) {
        const a = sp * Math.PI * 2 / 3 + 0.5;
        ctx.beginPath(); ctx.moveTo(x + 193, y + 78);
        ctx.lineTo(x + 193 + Math.cos(a) * 34, y + 78 + Math.sin(a) * 34); ctx.stroke();
      }
      drawPadlock(ctx, x + 193, y + h - 52, 30);
      shelfWall(x + 8, 2);
    }
  };
  ROOMS.forEach((room, i) => {
    const x = 40 + (i % 3) * 408, y = 202 + Math.floor(i / 3) * 226, w = 384, h = 208;
    let status = i < roomsOpen(state) ? (room.status === 'LOCKED' ? 'OPEN' : room.status) : 'LOCKED';
    if (room.id === 'map-vault' && state.flags.has('folios-lost')) status = 'FLOODED';
    if (state.staged && room.id === 'directors-strongroom'
      && !state.flags.has('strongroom-open')) status = 'BYPASSED';
    if (state.staged && room.id === 'sluice-gate') status = 'MARA HERE';
    const cm = Math.round(state.roomWaterCm[room.id] ?? 0);
    // room shell: soft drop shadow, thick hue walls, header name band
    ctx.fillStyle = 'rgba(70,48,24,0.28)'; rr(ctx, x + 5, y + 7, w, h, 14); ctx.fill();
    ctx.fillStyle = PAPER; rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.save();
    rr(ctx, x, y, w, h, 14); ctx.clip();
    ctx.fillStyle = room.hue; ctx.fillRect(x, y, w, 50);
    // v88: header band as a riveted enamel plate — top light, bottom
    // shade, brass rivets, gold rule under the name.
    const headShade = ctx.createLinearGradient(0, y, 0, y + 50);
    headShade.addColorStop(0, 'rgba(255,246,220,0.30)');
    headShade.addColorStop(0.45, 'rgba(255,246,220,0)');
    headShade.addColorStop(1, 'rgba(30,18,8,0.32)');
    ctx.fillStyle = headShade; ctx.fillRect(x, y, w, 50);
    ctx.fillStyle = 'rgba(232,200,119,0.85)'; ctx.fillRect(x, y + 48, w, 2.4);
    [10, w - 10].forEach((rx) => {
      const rivet = ctx.createRadialGradient(x + rx - 1, y + 10, 0.5, x + rx, y + 12, 5);
      rivet.addColorStop(0, '#f2d488'); rivet.addColorStop(1, '#7d5a18');
      ctx.fillStyle = rivet;
      ctx.beginPath(); ctx.arc(x + rx, y + 12, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + rx, y + 39, 4.2, 0, Math.PI * 2); ctx.fill();
    });
    // Room name large enough for a thumbnail; only the long strongroom
    // name steps down a size so it never touches the card edge.
    text(ctx, `${i + 1}. ${room.name}`, x + 18, y + 26,
      room.name.length > 20 ? 23 : 26, PAPER, 'left', '900', SANS);
    if (status === 'MARA HERE') {
      text(ctx, 'MARA HERE', x + w - 18, y + 26, 19, '#ffe9a8', 'right', '900', SANS);
    }
    drawRoomScene(room, x, y + 50, w, h - 50);
    // the flood standing in the room, true cm height (120 cm = full)
    if (cm > 0) {
      const wh = Math.min(120, cm) / 120 * (h - 70);
      const wy = y + h - wh;
      ctx.fillStyle = 'rgba(23,126,120,0.62)';
      ctx.beginPath(); ctx.moveTo(x, y + h);
      for (let px = 0; px <= w; px += 24) ctx.lineTo(x + px, wy + Math.sin(px / 34 + i) * 3);
      ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,247,232,0.85)'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let px = 0; px <= w; px += 24) {
        const py = wy + Math.sin(px / 34 + i) * 3;
        px === 0 ? ctx.moveTo(x + px, py) : ctx.lineTo(x + px, py);
      }
      ctx.stroke();
      // Shimmer, foam flecks and bubbles in the standing flood
      ctx.lineCap = 'round';
      for (let sI = 0; sI < 12; sI++) {
        const sx2 = x + 18 + det(i * 41 + sI * 7) * (w - 70);
        const sy2 = wy + 10 + det(sI * 13 + i) * Math.max(8, wh - 24);
        ctx.strokeStyle = sI % 3 ? 'rgba(225,255,250,0.5)' : 'rgba(255,210,130,0.5)';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(sx2, sy2); ctx.lineTo(sx2 + 16 + det(sI) * 22, sy2 + 1); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(240,255,252,0.85)';
      for (let bI = 0; bI < 10; bI++) {
        const bx2 = x + 16 + det(i * 53 + bI * 11) * (w - 32);
        ctx.beginPath(); ctx.arc(bx2, wy + 4 + det(bI * 7) * 8, 1.6 + det(bI) * 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Mara wading at the gate — large, dark-outlined, head and yellow
    // coat clear of the icon rows so she reads at thumbnail size.
    if (status === 'MARA HERE') {
      // v110: Mara bigger and mid-wade — bob phase, arm reaching for
      // the gate lock, splash droplets at her waist.
      const phase = state.staged ? 1.15 : state.tick / 26;
      const mx = x + 64, my = y + h - 116 + Math.sin(phase * 2) * 3;
      ctx.save();
      ctx.translate(mx, my + 40); ctx.scale(1.22, 1.22); ctx.translate(-mx, -(my + 40));
      ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 17; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mx + 22, my + 34);
      ctx.quadraticCurveTo(mx + 62, my + 16, mx + 88, my - 6 + Math.sin(phase) * 5); ctx.stroke();
      ctx.strokeStyle = '#f0b52a'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(mx + 22, my + 32);
      ctx.quadraticCurveTo(mx + 60, my + 14, mx + 86, my - 7 + Math.sin(phase) * 5); ctx.stroke();
      ctx.fillStyle = '#f2c49b';
      ctx.beginPath(); ctx.arc(mx + 90, my - 7 + Math.sin(phase) * 5, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8a91c'; rr(ctx, mx - 29, my + 24, 58, 84, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(74,46,28,0.85)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#4a2e1c'; ctx.beginPath(); ctx.arc(mx - 23, my - 28, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(74,46,28,0.85)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = 'rgba(226,120,90,0.55)';
      ctx.beginPath(); ctx.arc(mx - 16, my + 10, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + 16, my + 10, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a2e1c'; ctx.beginPath(); ctx.arc(mx, my - 10, 27, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(mx - 30, my - 10, 11, 52); ctx.fillRect(mx + 19, my - 10, 11, 52);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(mx - 9, my + 3, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + 9, my + 3, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(235,255,252,0.95)';
      for (let i = 0; i < 12; i++) {
        const side = i % 2 ? 1 : -1;
        const t = (det(i * 13 + 3) + phase * 0.22) % 1;
        ctx.beginPath();
        ctx.arc(mx + side * (30 + t * 34), my + 62 - Math.sin(t * Math.PI) * 22,
          1.8 + det(i * 3) * 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = room.hue; ctx.lineWidth = 6; rr(ctx, x, y, w, h, 14); ctx.stroke();
    // Status pill + water chip, large and solid so both read over the
    // scene at thumbnail size. Icon meaning comes from the header legend.
    if (status !== 'MARA HERE') {
      ctx.fillStyle = statusColor[status]; rr(ctx, x + w - 152, y + 58, 138, 40, 20); ctx.fill();
      ctx.strokeStyle = 'rgba(253,246,227,0.9)'; ctx.lineWidth = 2.5; ctx.stroke();
      text(ctx, status, x + w - 83, y + 79, 21, '#ffffff', 'center', '900', SANS);
    }
    ctx.fillStyle = 'rgba(253,246,227,0.96)'; rr(ctx, x + w - 164, y + h - 52, 150, 42, 21); ctx.fill();
    ctx.strokeStyle = cm >= 60 ? RED : TEAL; ctx.lineWidth = 3.5; ctx.stroke();
    text(ctx, `WATER ${cm} cm`, x + w - 89, y + h - 30, 20, cm >= 60 ? RED : TEAL, 'center', '900', SANS);
    // v107: progress as two big count chips bottom-left instead of
    // nine small icons — CLUES n/4 over LOCKS n/5, readable shrunk.
    // Counts derive from the same solved/found sets, so totals stay
    // honest (20/30 locks, 18/24 clues across the six rooms).
    const gateCard = state.staged && room.id === 'sluice-gate';
    const cluesFound = room.clues.filter((c) => state.foundClues.has(c.id)).length;
    const locksSolved = room.locks.filter((l) => state.solvedLocks.has(l.id)).length;
    const chip = (cy, label, n, total, fill) => {
      ctx.fillStyle = fill; rr(ctx, x + 10, cy, 196, 42, 12); ctx.fill();
      ctx.strokeStyle = WOOD_D; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, `${label} ${n}/${total}`, x + 108, cy + 22, 24, '#ffffff', 'center', '900', SANS);
    };
    chip(y + h - 100, 'CLUES', cluesFound, room.clues.length,
      cluesFound === room.clues.length ? '#a97b1e' : '#8a6d3b');
    chip(y + h - 52, 'LOCKS', locksSolved, room.locks.length,
      locksSolved === room.locks.length ? TEAL : '#7a4a2a');
    if (gateCard) {
      ctx.fillStyle = '#173f3d'; rr(ctx, x + w - 210, y + 58, 196, 64, 12); ctx.fill();
      ctx.strokeStyle = BRASS; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = PAPER;
      ctx.beginPath(); ctx.arc(x + w - 176, y + 90, 23, 0, Math.PI * 2); ctx.fill();
      drawPadlock(ctx, x + w - 176, y + 89, 34);
      text(ctx, 'GATE LOCK', x + w - 144, y + 79, 20, PAPER, 'left', '900', SANS);
      text(ctx, '739 PENDING', x + w - 144, y + 104, 18, '#f3c96b', 'left', '900', SANS);
    }
  });
  // doors between neighbouring rooms: the route Mara walked
  ctx.fillStyle = WOOD_D;
  for (let r2 = 0; r2 < 2; r2++) for (let c = 0; c < 2; c++) {
    const dx = 40 + c * 408 + 384, dy = 202 + r2 * 226 + 104;
    ctx.fillRect(dx - 2, dy - 26, 28, 52);
    ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(dx + 12, dy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = WOOD_D;
  }
  // v59: red route chevrons on the doors Mara actually walked —
  // 1→2→3 across the top and 4→5 into the sluice gate; the strongroom door gets a red ✕ instead.
  ctx.strokeStyle = RED; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const chevron = (x, y, dir) => {
    ctx.beginPath();
    if (dir === 'right') { ctx.moveTo(x - 6, y - 13); ctx.lineTo(x + 8, y); ctx.lineTo(x - 6, y + 13); }
    else { ctx.moveTo(x - 13, y - 6); ctx.lineTo(x, y + 8); ctx.lineTo(x + 13, y - 6); }
    ctx.stroke();
  };
  chevron(436, 306, 'right'); chevron(844, 306, 'right');
  chevron(436, 532, 'right');
  ctx.beginPath();
  ctx.moveTo(838, 520); ctx.lineTo(862, 544);
  ctx.moveTo(862, 520); ctx.lineTo(838, 544);
  ctx.stroke();
  // Staged shot 3 only: label the clock arithmetic between shot 2 (14:42,
  // before the drain) and this moment (09:42, after it), so the missing
  // 5:00 is accounted for in pixels, not just in the staged-shots comment:
  // wrong code -3:00, fast drain -1:00, wading through the flood -1:00.
  // Sits in the empty strip between the card grid (ends y=636) and the
  // inventory footer (starts y=688); nothing else moves.
  if (state.staged) {
    ctx.fillStyle = '#173f3d'; rr(ctx, 200, 646, 880, 38, 19); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '14:42 - 3:00 WRONG CODE - 1:00 FAST DRAIN - 1:00 WADING = 09:42',
      640, 666, 26, '#fdf6e3', 'center', '900', SANS);
  }
  detailOverlay(ctx, false);
}

export function drawDebrief(ctx, state) {
  // v37: the debrief opens on the escape itself — daylight, the gate
  // swung open, Mara climbing out over the river — then the bill.
  // Every number from the old panel survives below the scene.
  const sky = ctx.createLinearGradient(0, SCENE.y, 0, 340);
  sky.addColorStop(0, '#bfe3e8'); sky.addColorStop(0.7, '#f3e2b8'); sky.addColorStop(1, '#f7ecd4');
  ctx.fillStyle = sky; ctx.fillRect(0, SCENE.y, W, 252);
  // sun + clouds
  // v99: sun as a glowing disc — radial gradient, tapered rays,
  // bright core; clouds get a warm rim on their sun side.
  const sunDisc = ctx.createRadialGradient(1116, 136, 6, 1130, 150, 44);
  sunDisc.addColorStop(0, '#fff3c4'); sunDisc.addColorStop(0.55, '#f7d67c'); sunDisc.addColorStop(1, '#eda83e');
  ctx.fillStyle = sunDisc; ctx.beginPath(); ctx.arc(1130, 150, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(237,168,62,0.75)'; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6 + 0.26;
    const len = i % 2 ? 62 : 76;
    ctx.lineWidth = i % 2 ? 4 : 6;
    ctx.beginPath();
    ctx.moveTo(1130 + Math.cos(a) * 52, 150 + Math.sin(a) * 52);
    ctx.lineTo(1130 + Math.cos(a) * len, 150 + Math.sin(a) * len);
    ctx.stroke();
  }
  const sunGlow = ctx.createRadialGradient(1130, 150, 20, 1130, 150, 190);
  sunGlow.addColorStop(0, 'rgba(255,224,150,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,224,150,0)');
  ctx.fillStyle = sunGlow; ctx.fillRect(940, SCENE.y, 340, 300);
  [[860, 132], [980, 108], [760, 168]].forEach(([x, y]) => {
    ctx.fillStyle = 'rgba(196,178,150,0.55)';
    ctx.beginPath(); ctx.ellipse(x, y + 7, 58, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(253,246,227,0.95)';
    ctx.beginPath(); ctx.ellipse(x, y, 58, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 34, y - 10, 38, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - 36, y - 6, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,140,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(x + 34, y - 10, 38, 14, 0, -0.9, 0.55); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, y, 58, 17, 0, -0.55, 0.35); ctx.stroke();
  });
  // far bank hills
  ctx.fillStyle = '#7d8a4a';
  ctx.beginPath(); ctx.moveTo(0, 340);
  ctx.quadraticCurveTo(240, 262, 520, 322);
  ctx.quadraticCurveTo(820, 262, 1280, 330);
  ctx.lineTo(1280, 340); ctx.closePath(); ctx.fill();
  // the archive mound + open sluice gate, centre-left
  ctx.fillStyle = '#8a6d4a';
  ctx.beginPath(); ctx.moveTo(300, 340);
  ctx.quadraticCurveTo(330, 150, 520, 138);
  ctx.quadraticCurveTo(710, 150, 740, 340);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d543a';
  for (let i = 0; i < 26; i++) {
    ctx.fillRect(330 + (i * 67) % 380, 176 + (i * 41) % 140, 26, 9);
  }
  // Mound realism: stone seams, cracks, grass tufts, hill texture
  ctx.strokeStyle = 'rgba(70,52,32,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const sx2 = 356 + i * 56;
    ctx.beginPath(); ctx.moveTo(sx2, 196 + (i % 3) * 18);
    ctx.lineTo(sx2 + (det(i * 7) - 0.5) * 22, 330); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(84,110,58,0.9)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const gx = 20 + det(i * 13 + 2) * 1240;
    const gy = 318 + det(i * 17) * 20 - Math.abs(gx - 640) * 0.012;
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2, gy - 8, gx + (det(i) - 0.4) * 10, gy - 13 - det(i * 3) * 8);
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const gx = 340 + det(i * 19 + 6) * 360, gy = 168 + det(i * 23) * 60;
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2, gy - 7, gx + (det(i + 30) - 0.4) * 9, gy - 12);
    ctx.stroke();
  }
  // gate arch: daylight through it, bars swung open both sides
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(452, 340); ctx.lineTo(452, 226);
  ctx.quadraticCurveTo(520, 168, 588, 226);
  ctx.lineTo(588, 340); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d3620'; ctx.lineWidth = 10; ctx.stroke();
  ctx.fillStyle = '#3d3a36';
  for (let b = 0; b < 4; b++) {
    ctx.save(); ctx.translate(452, 340); ctx.rotate(-0.5 + b * 0.04);
    ctx.fillRect(-5, -168, 8, 168); ctx.restore();
    ctx.save(); ctx.translate(588, 340); ctx.rotate(0.5 - b * 0.04);
    ctx.fillRect(-3, -168, 8, 168); ctx.restore();
  }
  // open padlock hanging on the gate
  drawPadlock(ctx, 612, 300, 44);
  ctx.strokeStyle = '#4a4642'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(612, 282, 15, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
  // steps down to the river + Mara climbing out, chart in hand
  ctx.fillStyle = '#9a8a72';
  for (let st = 0; st < 4; st++) ctx.fillRect(452 - st * 26, 340 - 14 - st * 2, 136 + st * 52, 14);
  const mx = 520, my = 232;
  // v111: Mara larger, climbing bob + key-arm wave phase (staged
  // freezes mid-wave), droplets shaken off her coat.
  const phase = state.staged ? 1.15 : state.tick / 26;
  ctx.save();
  ctx.translate(mx, my + 90 + Math.sin(phase * 2) * 3);
  ctx.scale(1.3, 1.3); ctx.rotate(Math.sin(phase) * 0.02);
  ctx.translate(-mx, -(my + 90));
  // v102: Mara at cover detail — same pose, size and layout, but wet
  // stranded hair, a shaded face, and a folded/stitched raincoat with
  // soft shadow, matching drawCoverMara's treatment.
  const maraShadow = ctx.createRadialGradient(mx, my + 52, 8, mx, my + 52, 74);
  maraShadow.addColorStop(0, 'rgba(70,44,20,0.34)');
  maraShadow.addColorStop(1, 'rgba(70,44,20,0)');
  ctx.fillStyle = maraShadow;
  ctx.beginPath(); ctx.ellipse(mx, my + 52, 66, 62, 0, 0, Math.PI * 2); ctx.fill();
  // Back hair: wet clumps with pointed dripping tips, swept to her left
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath();
  ctx.moveTo(mx - 24, my - 34);
  ctx.quadraticCurveTo(mx - 38, my - 6, mx - 34, my + 26);
  ctx.quadraticCurveTo(mx - 30, my + 44, mx - 25, my + 52);
  ctx.quadraticCurveTo(mx - 22, my + 34, mx - 20, my + 20);
  ctx.lineTo(mx + 20, my + 20);
  ctx.quadraticCurveTo(mx + 24, my + 40, mx + 28, my + 50);
  ctx.quadraticCurveTo(mx + 34, my + 22, mx + 32, my - 8);
  ctx.quadraticCurveTo(mx + 28, my - 34, mx, my - 38);
  ctx.quadraticCurveTo(mx - 14, my - 38, mx - 24, my - 34);
  ctx.closePath(); ctx.fill();
  // Raincoat body, cylindrical shading like the cover: lit left flank,
  // warm core, shaded right side, wet band below the belt.
  const coatGrad = ctx.createLinearGradient(mx - 26, 0, mx + 26, 0);
  coatGrad.addColorStop(0, '#f5c33c');
  coatGrad.addColorStop(0.38, '#e8a91c');
  coatGrad.addColorStop(0.78, '#cf8f10');
  coatGrad.addColorStop(1, '#a86f08');
  ctx.fillStyle = coatGrad; rr(ctx, mx - 26, my + 24, 52, 66, 14); ctx.fill();
  ctx.save(); rr(ctx, mx - 26, my + 24, 52, 66, 14); ctx.clip();
  ctx.fillStyle = 'rgba(146,96,10,0.45)';
  ctx.beginPath();
  ctx.moveTo(mx - 26, my + 74);
  ctx.quadraticCurveTo(mx, my + 82, mx + 26, my + 72);
  ctx.lineTo(mx + 26, my + 90); ctx.lineTo(mx - 26, my + 90);
  ctx.closePath(); ctx.fill();
  // Fold lines + sheen, swept like the cover coat
  ctx.strokeStyle = 'rgba(120,72,6,0.65)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  [[-16, 36, -20, 86], [-4, 44, -7, 88], [15, 38, 19, 84]].forEach(([dx1, y1, dx2, y2]) => {
    ctx.beginPath(); ctx.moveTo(mx + dx1, my + y1);
    ctx.quadraticCurveTo(mx + dx1 - 3, my + (y1 + y2) / 2, mx + dx2, my + y2); ctx.stroke();
  });
  ctx.strokeStyle = 'rgba(255,226,150,0.6)'; ctx.lineWidth = 3;
  [[-20, 34, -23, 78], [9, 36, 12, 80]].forEach(([dx1, y1, dx2, y2]) => {
    ctx.beginPath(); ctx.moveTo(mx + dx1, my + y1);
    ctx.quadraticCurveTo(mx + dx1 - 2, my + (y1 + y2) / 2, mx + dx2, my + y2); ctx.stroke();
  });
  ctx.restore();
  // Arms: shaded sleeve under a lit sleeve, cuff at each wrist
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(mx + 22, my + 40); ctx.lineTo(mx + 58, my + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx - 22, my + 40); ctx.lineTo(mx - 48, my + 70); ctx.stroke();
  ctx.strokeStyle = '#f0b52a'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(mx + 21, my + 38); ctx.lineTo(mx + 55, my + 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx - 23, my + 38); ctx.lineTo(mx - 47, my + 67); ctx.stroke();
  ctx.strokeStyle = '#c98a12'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(mx + 50, my + 15); ctx.lineTo(mx + 56, my + 9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx - 42, my + 62); ctx.lineTo(mx - 47, my + 68); ctx.stroke();
  // Hands with finger grooves (key fist right, chart hand left)
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(mx + 58, my + 5, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx - 49, my + 71, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 1.8;
  [-3.5, 0, 3.5].forEach((dy) => {
    ctx.beginPath(); ctx.arc(mx + 58, my + 5 + dy, 5.5, -0.4 * Math.PI, 0.55 * Math.PI); ctx.stroke();
  });
  // Bun with wet strand arcs, as on the cover
  ctx.fillStyle = '#4a2e1c'; ctx.beginPath(); ctx.arc(mx - 23, my - 29, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(253,246,227,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(mx - 23, my - 29, 8, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,78,44,0.8)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(mx - 23, my - 29, 10.5, Math.PI * 0.7, Math.PI * 1.7); ctx.stroke();
  ctx.beginPath(); ctx.arc(mx - 23, my - 29, 5.5, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
  // Neck + ears, then the face with soft side shading like the cover
  ctx.fillStyle = '#e8b088'; ctx.fillRect(mx - 7, my + 18, 14, 14);
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(mx - 26, my + 3, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 26, my + 3, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(mx, my, 27, 29, 0, 0, Math.PI * 2); ctx.fill();
  const faceShade = ctx.createLinearGradient(mx - 27, my, mx + 27, my);
  faceShade.addColorStop(0, 'rgba(160,90,50,0)');
  faceShade.addColorStop(1, 'rgba(160,90,50,0.20)');
  ctx.fillStyle = faceShade;
  ctx.beginPath(); ctx.ellipse(mx, my, 27, 29, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(226,120,90,0.5)';
  ctx.beginPath(); ctx.arc(mx - 16, my + 11, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 16, my + 11, 6, 0, Math.PI * 2); ctx.fill();
  // Fringe + side locks as wet clumps, not slabs
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.ellipse(mx - 2, my - 15, 28, 19, -0.1, Math.PI * 0.98, Math.PI * 2.02); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx - 27, my - 12);
  ctx.quadraticCurveTo(mx - 30, my + 18, mx - 23, my + 42);
  ctx.quadraticCurveTo(mx - 18, my + 16, mx - 19, my - 8);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx + 26, my - 13);
  ctx.quadraticCurveTo(mx + 29, my + 14, mx + 23, my + 38);
  ctx.quadraticCurveTo(mx + 18, my + 12, mx + 19, my - 9);
  ctx.closePath(); ctx.fill();
  // Wet strands over the fringe and down the locks
  ctx.strokeStyle = 'rgba(122,78,44,0.85)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const sx0 = mx - 21 + i * 7, sy0 = my - 29 + det(i * 3 + 40) * 5;
    ctx.beginPath(); ctx.moveTo(sx0, sy0);
    ctx.quadraticCurveTo(sx0 + 3, sy0 + 11, sx0 + 1 + det(i + 40) * 4, sy0 + 21);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(46,26,14,0.85)'; ctx.lineWidth = 2.2;
  [[-25, -6, -27, 30], [24, -7, 26, 26], [-18, -24, -21, -2], [17, -25, 19, -3]]
    .forEach(([dx1, dy1, dx2, dy2]) => {
      ctx.beginPath(); ctx.moveTo(mx + dx1, my + dy1);
      ctx.quadraticCurveTo(mx + dx1 - 2, my + (dy1 + dy2) / 2, mx + dx2, my + dy2);
      ctx.stroke();
    });
  // Relaxed raised brows; eyes with whites, iris, lashes like the cover
  ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx - 17, my - 11); ctx.quadraticCurveTo(mx - 10, my - 16, mx - 3, my - 13); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx + 17, my - 11); ctx.quadraticCurveTo(mx + 10, my - 16, mx + 3, my - 13); ctx.stroke();
  [-9, 9].forEach((dx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(mx + dx, my + 2, 6, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath(); ctx.arc(mx + dx, my + 3, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(mx + dx, my + 3, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(mx + dx - 1.3, my + 1.5, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    [-4, 0, 4].forEach((lx) => {
      ctx.beginPath(); ctx.moveTo(mx + dx + lx, my - 3);
      ctx.lineTo(mx + dx + lx * 1.3, my - 6.5); ctx.stroke();
    });
  });
  // Nose shading + relieved open smile with teeth
  ctx.strokeStyle = '#c98a5e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(mx + 1, my + 7); ctx.lineTo(mx - 2, my + 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,120,74,0.8)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(mx - 3, my + 15);
  ctx.quadraticCurveTo(mx, my + 17, mx + 4, my + 15); ctx.stroke();
  ctx.fillStyle = '#7a2e22';
  ctx.beginPath(); ctx.ellipse(mx, my + 20, 8, 5.5, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 6.5, my + 19.5, 13, 3);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(mx, my + 15, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Collar flaps, placket and buttons, as on the cover coat
  ctx.fillStyle = '#c98a12';
  ctx.beginPath();
  ctx.moveTo(mx - 15, my + 26); ctx.lineTo(mx + 15, my + 26);
  ctx.lineTo(mx + 1, my + 46); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx - 15, my + 26); ctx.lineTo(mx - 26, my + 36);
  ctx.lineTo(mx - 12, my + 44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#a86f08'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(mx + 1, my + 46); ctx.lineTo(mx + 1, my + 88); ctx.stroke();
  ctx.fillStyle = WOOD_D;
  [57, 80].forEach((dy) => {
    ctx.beginPath(); ctx.arc(mx + 9, my + dy, 3.2, 0, Math.PI * 2); ctx.fill();
  });
  // Pocket flaps with buttons, matching the cover
  [[-23, 48], [8, 48]].forEach(([dx, py]) => {
    ctx.fillStyle = '#d1940f'; rr(ctx, mx + dx, my + py, 15, 8, 3); ctx.fill();
    ctx.strokeStyle = '#a86f08'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = WOOD_D;
    ctx.beginPath(); ctx.arc(mx + dx + 7.5, my + py + 4, 2, 0, Math.PI * 2); ctx.fill();
  });
  // Coat stitching + belt with holes, matching the cover Mara
  ctx.strokeStyle = 'rgba(146,96,10,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(mx - 20, my + 34); ctx.lineTo(mx - 22, my + 86); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx + 20, my + 34); ctx.lineTo(mx + 22, my + 86); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#8a5a12'; ctx.fillRect(mx - 26, my + 62, 52, 9);
  ctx.fillStyle = BRASS; rr(ctx, mx - 8, my + 63, 16, 7, 2); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(40,24,8,0.85)';
  [-19, -13, 13, 19].forEach((dx) => {
    ctx.beginPath(); ctx.arc(mx + dx, my + 66.5, 1.6, 0, Math.PI * 2); ctx.fill();
  });
  // Rain droplets beading on hair and shoulders, as on the cover
  ctx.fillStyle = 'rgba(235,255,252,0.9)';
  for (let i = 0; i < 16; i++) {
    const dx = -26 + det(i * 7 + 60) * 52, dy = -32 + det(i * 11 + 65) * 58;
    if (dy > -14 && dy < 30) continue;             // keep face + collar clean
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, 1 + det(i + 60) * 1.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save(); ctx.translate(mx - 66, my + 84); ctx.rotate(-0.14);
  ctx.fillStyle = PAPER; rr(ctx, -34, -24, 68, 48, 4); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 4; ctx.beginPath();
  ctx.moveTo(-24, 14); ctx.lineTo(20, -14); ctx.stroke();
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(22, -15, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // v55: the brass key raised in triumph in her free hand — the same
  // hero object as the cover, now in daylight.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5d3a08'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(mx + 58, my + 2, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx + 62, my - 6); ctx.lineTo(mx + 78, my - 44); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx + 78, my - 44); ctx.lineTo(mx + 94, my - 40);
  ctx.moveTo(mx + 74, my - 30); ctx.lineTo(mx + 88, my - 26);
  ctx.stroke();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(mx + 58, my + 2, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx + 62, my - 6); ctx.lineTo(mx + 78, my - 44); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx + 78, my - 44); ctx.lineTo(mx + 94, my - 40);
  ctx.moveTo(mx + 74, my - 30); ctx.lineTo(mx + 88, my - 26);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,246,200,0.95)';
  ctx.beginPath();
  const gx = mx + 98, gy = my - 48, gr = 14;
  ctx.moveTo(gx, gy - gr); ctx.quadraticCurveTo(gx, gy, gx + gr, gy);
  ctx.quadraticCurveTo(gx, gy, gx, gy + gr); ctx.quadraticCurveTo(gx, gy, gx - gr, gy);
  ctx.quadraticCurveTo(gx, gy, gx, gy - gr); ctx.fill();
  // Droplets shaken off as she climbs, on phase-driven arcs
  ctx.fillStyle = 'rgba(235,255,252,0.95)';
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const t = (det(i * 13 + 80) + phase * 0.22) % 1;
    ctx.beginPath();
    ctx.arc(mx + side * (34 + t * 40), my + 70 - Math.sin(t * Math.PI) * 30,
      1.6 + det(i * 3 + 80) * 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // river across the bottom of the scene
  const river = ctx.createLinearGradient(0, 316, 0, 340);
  river.addColorStop(0, 'rgba(47,168,160,0.85)'); river.addColorStop(1, 'rgba(13,84,82,0.95)');
  ctx.fillStyle = river; ctx.fillRect(0, 318, W, 22);
  ctx.strokeStyle = 'rgba(255,247,232,0.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath(); ctx.ellipse(70 + i * 108, 329 + (i % 2) * 5, 34, 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // title on the sky, grade stamp on the right
  text(ctx, 'WHAT HAPPENED', 40, 140, 58, WOOD_D, 'left', '900');
  text(ctx, 'Mara Voss got out.', 42, 188, 27, INK, 'left', '700', SANS);
  text(ctx, 'The river got the rest.', 42, 220, 27, INK, 'left', '700', SANS);
  text(ctx, `TIME LEFT ${formatClock(state.timeLeft)}`, 42, 268, 30, RED, 'left', '900', SANS);
  text(ctx, 'daylight above the sluice', 42, 298, 18, WOOD_D, 'left', '700', SANS);
  const grade = gradeFor(state);
  ctx.save(); ctx.translate(1028, 268); ctx.rotate(-0.06);
  // v87: grade plaque as a screwed brass plate — shadow, brushed
  // gradient, corner screws, embossed lettering.
  ctx.fillStyle = 'rgba(50,32,12,0.35)';
  rr(ctx, -190, -32, 392, 80, 14); ctx.fill();
  const plaqueGrad = ctx.createLinearGradient(0, -40, 0, 40);
  plaqueGrad.addColorStop(0, '#e0b45e'); plaqueGrad.addColorStop(0.5, BRASS); plaqueGrad.addColorStop(1, '#a67c2e');
  ctx.fillStyle = plaqueGrad; rr(ctx, -196, -40, 392, 80, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,236,180,0.4)'; ctx.lineWidth = 1.4;
  for (let sLine = 0; sLine < 7; sLine++) {
    ctx.beginPath();
    ctx.moveTo(-188, -32 + sLine * 11 + det(sLine * 31) * 4);
    ctx.lineTo(188, -34 + sLine * 11 + det(sLine * 17) * 4);
    ctx.stroke();
  }
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 5;
  rr(ctx, -196, -40, 392, 80, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,200,0.65)'; ctx.lineWidth = 1.8;
  rr(ctx, -188, -32, 376, 64, 10); ctx.stroke();
  [[-180, -26], [180, -26], [-180, 26], [180, 26]].forEach(([sx, sy], si) => {
    const screw = ctx.createRadialGradient(sx - 1.5, sy - 1.5, 0.5, sx, sy, 7);
    screw.addColorStop(0, '#f2d488'); screw.addColorStop(1, '#7d5a18');
    ctx.fillStyle = screw;
    ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,48,10,0.85)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx - 4, sy + (si % 2 ? 2.6 : -2.6));
    ctx.lineTo(sx + 4, sy + (si % 2 ? -2.6 : 2.6));
    ctx.stroke();
  });
  text(ctx, grade, 0, 3.5, grade.length > 16 ? 30 : 38, 'rgba(255,240,195,0.75)', 'center', '900', SANS);
  text(ctx, grade, 0, 2, grade.length > 16 ? 30 : 38, WOOD_D, 'center', '900', SANS);
  ctx.restore();
  // below the scene: the five steps left, the bill right
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, 340, W, SCENE.y + SCENE.h - 340);
  // v93: debrief panels as physical boards — drop shadows, paper and
  // enamel gradients, fibre specks, brass rivets.
  ctx.fillStyle = 'rgba(70,48,24,0.30)'; rr(ctx, 42, 363, 742, 286, 14); ctx.fill();
  const stepsGrad = ctx.createLinearGradient(0, 356, 0, 642);
  stepsGrad.addColorStop(0, '#fff8e6'); stepsGrad.addColorStop(1, '#ecd9ae');
  ctx.fillStyle = stepsGrad; rr(ctx, 36, 356, 742, 286, 14); ctx.fill();
  ctx.save();
  rr(ctx, 36, 356, 742, 286, 14); ctx.clip();
  ctx.fillStyle = 'rgba(120,90,40,0.14)';
  for (let fI = 0; fI < 130; fI++) {
    ctx.fillRect(48 + det(fI * 7 + 3) * 718, 364 + det(fI * 13 + 5) * 270, 3.4, 1.3);
  }
  ctx.restore();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4;
  rr(ctx, 36, 356, 742, 286, 14); ctx.stroke();
  // Thumbnail hierarchy: five short lines at 31px instead of five long
  // ones at 20px — the whole story reads at 320px wide.
  const steps = [
    'Shelf marks 4-1-9-2, clock agrees',
    'Map Vault chart priced the drain first',
    'Microfilm frame 7 · gauge 3 · rivets 9 → 739',
    'Valve handle turned · 739 opened the gate',
    '20/30 locks opened · 10 left drowned',
  ];
  steps.forEach((step, i) => {
    const cy = 391 + i * 45;
    ctx.fillStyle = 'rgba(60,40,18,0.30)';
    ctx.beginPath(); ctx.arc(102, cy + 3, 19, 0, Math.PI * 2); ctx.fill();
    const medallion = ctx.createRadialGradient(93, cy - 7, 2, 100, cy, 20);
    medallion.addColorStop(0, '#3aa79e'); medallion.addColorStop(1, '#0f5a55');
    ctx.fillStyle = medallion;
    ctx.beginPath(); ctx.arc(100, cy, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(100, cy, 17.2, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
    text(ctx, String(i + 1), 100, cy + 1, 21, '#fff', 'center', '900', SANS);
    text(ctx, step, 136, cy + 1, 31, INK, 'left', '700', SANS);
  });
  const bill = state.waterPaidBreakdown;
  ctx.fillStyle = '#173f3d'; rr(ctx, 56, 594, 702, 40, 10); ctx.fill();
  const parts = [`hints +${bill.hints}`, `wrong +${bill.wrongCodes}`];
  if (bill.valve > 0) parts.push(`valve +${bill.valve}`);
  text(ctx, `EVERY CLUE COSTS WATER — ${parts.join(' · ')} = +${state.waterPaidCm} cm`,
    407, 615, parts.length > 2 ? 19 : 22, '#ff9d8a', 'center', '900', SANS);
  // stats panel
  ctx.fillStyle = 'rgba(30,40,36,0.35)'; rr(ctx, 808, 363, 442, 286, 14); ctx.fill();
  const billGrad = ctx.createLinearGradient(0, 356, 0, 642);
  billGrad.addColorStop(0, '#1f524e'); billGrad.addColorStop(1, '#102e2c');
  ctx.fillStyle = billGrad; rr(ctx, 802, 356, 442, 286, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,200,119,0.55)'; ctx.lineWidth = 2.4;
  rr(ctx, 802, 356, 442, 286, 14); ctx.stroke();
  [[820, 374], [1226, 374], [820, 624], [1226, 624]].forEach(([rx, ry]) => {
    const rivet = ctx.createRadialGradient(rx - 1.5, ry - 1.5, 0.5, rx, ry, 6);
    rivet.addColorStop(0, '#f2d488'); rivet.addColorStop(1, '#7d5a18');
    ctx.fillStyle = rivet;
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(191,232,226,0.16)'; ctx.lineWidth = 1.6;
  for (let rI = 0; rI < 4; rI++) {
    ctx.beginPath(); ctx.moveTo(838, 411 + rI * 41); ctx.lineTo(1208, 411 + rI * 41); ctx.stroke();
  }
  const rows = [
    ['HINT BILL', `-${formatClock(state.hintBillSeconds)}`],
    ['WATER PAID', `+${state.waterPaidCm} cm`],
    ['WRONG CODES', String(state.wrongCodes)],
    ['ARCHIVE LOCKS', `${state.solvedLocks.size} / 30`],
    ['CLUES FOUND', `${state.foundClues.size} / 24`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 838, 390 + i * 41, 22, '#bfe8e2', 'left', '900', SANS);
    text(ctx, value, 1208, 390 + i * 41, 32, '#fff7e8', 'right', '900', SANS);
  });
  // Two big payoff lines under the bill: where the fast drain went,
  // and the tools that did the work and came out with her.
  text(ctx, state.valveDisplacedCm > 0
    ? `FAST DRAIN +${state.valveDisplacedCm} cm · MAP VAULT`
    : 'NO FLOODING · PAPER SURVIVED',
  1023, 594, 22, '#eafffb', 'center', '900', SANS);
  const toolsHeld = [['wrench', 'WRENCH'], ['seal-ring', 'SEAL RING']]
    .filter(([id]) => state.inventory.includes(id)).map(([, name]) => name);
  text(ctx, toolsHeld.length ? `${toolsHeld.join(' + ')} DID IT` : 'TOOLS LEFT BEHIND',
    1023, 622, 22, '#bfe8e2', 'center', '900', SANS);
  if (state.staged) {
    ctx.fillStyle = '#173f3d'; rr(ctx, 310, 650, 660, 32, 16); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '09:42 - 2:00 FINAL GATE LOCK = 07:42 CLOCK STOPPED',
      640, 667, 23, '#fdf6e3', 'center', '900', SANS);
  }
  // Sun sparkle on the river + reeds at the bank (scene side only)
  ctx.strokeStyle = 'rgba(255,240,190,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = 30 + det(i * 17 + 8) * 1180, y = 322 + det(i * 23 + 2) * 14;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16 + det(i * 7) * 30, y + 1); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(64,110,62,0.85)'; ctx.lineWidth = 3.4;
  for (let i = 0; i < 22; i++) {
    const x = (i < 11 ? 4 + det(i * 13 + 5) * 22 : 716 + det(i * 13 + 5) * 70);
    const h = 26 + det(i * 3) * 34;
    ctx.beginPath(); ctx.moveTo(x, 344);
    ctx.quadraticCurveTo(x + 4, 344 - h * 0.6, x + (det(i) - 0.3) * 20, 344 - h);
    ctx.stroke();
  }
  detailOverlay(ctx, false);
}

export function drawKeypadModal(ctx, state) {
  ctx.fillStyle = 'rgba(51,36,26,0.55)'; ctx.fillRect(0, SCENE.y, W, SCENE.h);
  ctx.fillStyle = PAPER; rr(ctx, 500, 150, 380, 510, 18); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, state.keypadTarget === 'final' ? 'FINAL KEYPAD' : 'BRASS KEYPAD', 690, 192, 30, WOOD_D, 'center', '900', SANS);
  text(ctx, state.keypadTarget === 'final' ? 'frame · gauge · rivets' : 'shelf marks, in plain sight',
    690, 226, 18, INK, 'center', '400', SANS);
  ctx.fillStyle = '#173f3d'; rr(ctx, 560, 252, 260, 58, 10); ctx.fill();
  text(ctx, (state.keypadEntry || '').padEnd(state.keypadTarget === 'final' ? 3 : 4, '·'),
    690, 282, 40, '#7fe8dc', 'center', '900', 'monospace');
  for (const key of KEYPAD_KEYS) {
    ctx.fillStyle = key.id === 'digit-enter' ? TEAL : '#f3dfae';
    rr(ctx, key.x, key.y, key.w, key.h, 12); ctx.fill();
    ctx.strokeStyle = WOOD; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, key.label, key.x + key.w / 2, key.y + key.h / 2 + 1,
      key.label.length > 1 ? 17 : 30, key.id === 'digit-enter' ? '#fff' : INK, 'center', '900', SANS);
  }
  text(ctx, `wrong code: -3:00 and +${WATER_PRICES_CM.wrongCode} cm of water`, 690, 648, 17, RED, 'center', '900', SANS);
}

export function drawHoverLabel(ctx, state) {
  if (!state.hover) return;
  tag(ctx, state.hover.label, Math.min(1150, Math.max(130, state.hover.x)), Math.max(120, state.hover.y - 34));
}
