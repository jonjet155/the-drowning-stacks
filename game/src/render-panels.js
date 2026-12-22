// Panels and full-screen views: flood clock header, side panel, inventory strip,
// the clue desk (shot 2), the progress map (shot 3) and the debrief (shot 4).

import {
  ROOMS, ITEMS, VALVE_CHOICES, PUMP_PARTS, PUZZLE_STATE_COUNT, WATER_PRICES_CM,
} from './room-data.js';
import { formatClock, roomsOpen } from './game-state.js';
import { gradeFor } from './puzzle-logic.js';
import { W, H, SCENE, PANEL_X, rr, text, wrapText, tag, drawKeyIcon, drawValveWheel, drawPadlock } from './render-scene.js';

const CREAM = '#f7ecd4', PAPER = '#fdf6e3', WOOD = '#7a4a2a', WOOD_D = '#5d3620';
const BRASS = '#c9973f', BRASS_D = '#9a7227', TEAL = '#177e78', INK = '#33241a', RED = '#c23b2e';
const SANS = 'Helvetica, Arial, sans-serif';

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

export function inventorySlots() {
  return ITEMS.map((item, i) => ({ item, x: 196 + i * 178, y: 726, w: 166, h: 62 }));
}

function drawItemIcon(ctx, icon, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  if (icon === 'key') drawKeyIcon(ctx, -6, 0, s, BRASS_D);
  else if (icon === 'wheel') drawValveWheel(ctx, 0, 0, s * 0.72);
  else if (icon === 'reel') {
    ctx.strokeStyle = '#4a5a5e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#4a5a5e';
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      ctx.beginPath(); ctx.arc(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4, s * 0.17, 0, Math.PI * 2); ctx.fill();
    }
  } else if (icon === 'chart') {
    ctx.fillStyle = PAPER; rr(ctx, -s * 0.7, -s * 0.55, s * 1.4, s * 1.1, 4); ctx.fill();
    ctx.strokeStyle = TEAL; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const px = -s * 0.55 + i * s * 0.28, py = s * 0.35 - i * s * 0.18;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (icon === 'wrench') {
    ctx.strokeStyle = '#6d7a7d'; ctx.lineWidth = s * 0.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.55); ctx.lineTo(s * 0.35, -s * 0.3); ctx.stroke();
    ctx.lineWidth = s * 0.2;
    ctx.beginPath(); ctx.arc(s * 0.48, -s * 0.42, s * 0.3, 0.6, Math.PI * 1.85); ctx.stroke();
  } else if (icon === 'ring') {
    ctx.strokeStyle = '#2e2b28'; ctx.lineWidth = s * 0.34;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawHeader(ctx, state) {
  ctx.fillStyle = WOOD_D; ctx.fillRect(0, 0, W, 88);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 84, W, 4);
  text(ctx, 'THE DROWNING STACKS', 28, 36, 46, PAPER, 'left', '900');
  text(ctx, 'MARA VOSS, ARCHIVIST  •  SIX ROOMS  •  30 ARCHIVE LOCKS  •  THE RIVER IS COMING IN',
    30, 70, 16, '#e8cf9e', 'left', '700', SANS);
  // Giant flood clock
  ctx.fillStyle = RED; rr(ctx, 986, 10, 266, 68, 12); ctx.fill();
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
  ctx.fillStyle = WOOD_D; ctx.fillRect(0, 688, W, H - 688);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 688, W, 4);
  // Message line
  text(ctx, state.message, 28, 708, 20, PAPER, 'left', '700', SANS);
  text(ctx, 'INVENTORY', 28, 748, 17, '#e8cf9e', 'left', '900', SANS);
  text(ctx, 'click to use', 28, 774, 15, '#cbb27e', 'left', '400', SANS);
  for (const slot of inventorySlots()) {
    const owned = state.inventory.includes(slot.item.id);
    const selected = state.selectedItem === slot.item.id;
    ctx.fillStyle = selected ? '#f3dfae' : owned ? PAPER : 'rgba(253,246,227,0.16)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.fill();
    if (selected) { ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.stroke(); }
    if (owned) {
      drawItemIcon(ctx, slot.item.icon, slot.x + 34, slot.y + 31, 24);
      const words = slot.item.label.split(' ');
      if (words.length > 1) {
        text(ctx, words[0], slot.x + 66, slot.y + 20, 16, INK, 'left', '900', SANS);
        text(ctx, words.slice(1).join(' '), slot.x + 66, slot.y + 42, 16, INK, 'left', '900', SANS);
      } else text(ctx, slot.item.label, slot.x + 66, slot.y + 32, 16, INK, 'left', '900', SANS);
    } else {
      text(ctx, '?', slot.x + slot.w / 2, slot.y + 32, 26, 'rgba(253,246,227,0.4)', 'center', '900', SANS);
    }
  }
}

export function drawClueDesk(ctx, state) {
  // POV of the pump gallery: the clue is part of the room, not a panel.
  // Shelf ends carry the painted marks, the wall clock confirms them,
  // the chain of clues is a paper on Mara's desk, and the three drain
  // valves are wheels on the pipe wall with priced tags.
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, SCENE.y, W, SCENE.h);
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
      ctx.fillStyle = 'rgba(253,246,227,0.75)';
      ctx.fillRect(bx + 4, sy + 14, bw - 8, 5);
      bx += bw + 7;
    }
    ctx.fillStyle = WOOD_D; ctx.fillRect(44, sy + 94, 380, 12);
  }
  // Painted beam: the clue in plain sight
  ctx.fillStyle = PAPER; rr(ctx, 44, 248, 380, 104, 8); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'SHELF MARKS, PAINTED ON THE SHELF ENDS', 234, 272, 16, WOOD_D, 'center', '900', SANS);
  text(ctx, '4 - 1 - 9 - 2', 234, 316, 58, RED, 'center', '900');
  text(ctx, 'CLUE DESK — HIDDEN IN PLAIN SIGHT', 234, 126, 17, PAPER, 'center', '900', SANS);
  // Wall clock confirming the code: hands at 4:19, second hand on 2
  const cx = 566, cy = 216;
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = WOOD_D; ctx.lineWidth = 8; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.fillStyle = WOOD_D;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(a) * 60, cy - Math.cos(a) * 60, i % 3 === 0 ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const hand = (angle, len, width, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(angle) * len, cy - Math.cos(angle) * len); ctx.stroke();
  };
  hand((4 + 19 / 60) * Math.PI / 6, 38, 9, INK);   // hour hand near 4
  hand(19 * Math.PI / 30, 56, 6, INK);              // minute hand on 19
  hand(2 * Math.PI / 30, 62, 3, RED);               // second hand on 2
  ctx.fillStyle = BRASS; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'THE CLOCK AGREES: 4:19', cx, cy + 98, 18, WOOD_D, 'center', '900', SANS);
  text(ctx, 'one code, seen twice', cx, cy + 122, 16, INK, 'center', '400', SANS);
  // Desk foreground with the chain-of-clues paper
  ctx.fillStyle = WOOD_D; rr(ctx, 24, 596, 640, 48, 8); ctx.fill();
  // Desk front: two drawers with brass pulls, so the foreground reads
  // as furniture in the room, not an empty band.
  for (let d = 0; d < 2; d++) {
    const dx = 52 + d * 312;
    ctx.strokeStyle = '#a97a4a'; ctx.lineWidth = 3;
    rr(ctx, dx, 606, 284, 30, 6); ctx.stroke();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dx + 112, 621); ctx.lineTo(dx + 172, 621); ctx.stroke();
  }
  ctx.fillStyle = WOOD; rr(ctx, 24, 584, 640, 22, 8); ctx.fill();
  ctx.save();
  ctx.translate(344, 486); ctx.rotate(-0.012);
  ctx.fillStyle = PAPER; rr(ctx, -308, -86, 616, 172, 8); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'THE CHAIN OF CLUES', -284, -60, 21, WOOD_D, 'left', '900', SANS);
  const chain = [
    '1  Shelf marks 4-1-9-2  →  opens the Map Vault',
    '2  Flood chart  →  prices every choice in water',
    '3  Microfilm FRAME 7  →  first number of the final code',
    '4  Pump gauge reads 3  →  second number',
    '5  Nine sluice rivets  →  third number.  Final gate lock: 7-3-9',
  ];
  chain.forEach((line, i) => text(ctx, line, -284, -30 + i * 26, 19, INK, 'left', '700', SANS));
  ctx.restore();
  // Right: pipe wall with three valve wheels and priced tags
  ctx.fillStyle = '#cbb27e'; rr(ctx, 688, 104, 568, 452, 10); ctx.fill();
  ctx.strokeStyle = WOOD; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'DRAIN VALVE — PICK 1 OF 3', 972, 132, 25, WOOD_D, 'center', '900', SANS);
  VALVE_CHOICES.forEach((choice, i) => {
    const y = 160 + i * 128;
    const chosen = state.valveChoice === choice.id;
    ctx.strokeStyle = '#6d7a7d'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(712, y + 52); ctx.lineTo(1232, y + 52); ctx.stroke();
    drawValveWheel(ctx, 772, y + 52, 42);
    ctx.fillStyle = chosen ? '#d9efe9' : PAPER;
    rr(ctx, 832, y, 400, 104, 12); ctx.fill();
    ctx.strokeStyle = chosen ? TEAL : WOOD; ctx.lineWidth = chosen ? 6 : 3; ctx.stroke();
    text(ctx, choice.name, 852, y + 28, 27, INK, 'left', '900', SANS);
    text(ctx, choice.price, 1212, y + 28, 32, RED, 'right', '900', SANS);
    text(ctx, choice.waterNote, 1212, y + 60, 18, TEAL, 'right', '900', SANS);
    text(ctx, choice.consequence, 852, y + 84, 18, INK, 'left', '400', SANS);
    if (chosen) {
      ctx.fillStyle = TEAL; rr(ctx, 1096, y - 13, 122, 26, 13); ctx.fill();
      text(ctx, '✓ CHOSEN', 1157, y, 16, '#ffffff', 'center', '900', SANS);
    }
  });
  // Pump plate under the valves
  ctx.fillStyle = '#f3dfae'; rr(ctx, 688, 560, 568, 84, 10); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'PUMP — INGRID HALVORSEN\'S PLATE', 712, 582, 18, WOOD_D, 'left', '900', SANS);
  PUMP_PARTS.forEach((p, i) => {
    text(ctx, `${p.part}: ${p.status}`, 712 + [0, 172, 352][i], 612, 14,
      i === 2 ? TEAL : RED, 'left', '900', SANS);
  });
  // Mantra strip over the water
  ctx.fillStyle = '#173f3d'; rr(ctx, 130, 648, 1020, 34, 17); ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `EVERY CLUE COSTS WATER · HINT 1 -2:00 +${WATER_PRICES_CM.hint1} cm · HINT 2 -5:00 +${WATER_PRICES_CM.hint2} cm · WRONG CODE -3:00 +${WATER_PRICES_CM.wrongCode} cm`,
    640, 666, 17, '#fdf6e3', 'center', '900', SANS);
}

export function drawProgressMap(ctx, state) {
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, SCENE.y, W, SCENE.h);
  text(ctx, 'THE ARCHIVE — 6 ROOMS, 30 ARCHIVE LOCKS, 24 CLUES', 40, 126, 34, WOOD_D, 'left', '900');
  // Staged climax: name the abandoned locks for what they are — drowned or
  // bypassed (✕ below) — so 20/30 solved never reads as "one lock left".
  text(ctx, state.staged
    ? `EVERY CLUE COSTS WATER • ${roomsOpen(state)} of 6 rooms reached`
      + ` • paid water +${state.waterPaidCm} cm`
      + ` • ${state.solvedLocks.size}/30 archive locks solved`
      + ` • ✕ ${30 - state.solvedLocks.size} drowned/bypassed`
    : `EVERY CLUE COSTS WATER  •  ${roomsOpen(state)} of 6 rooms open`
      + `  •  paid water +${state.waterPaidCm} cm  •  ${PUZZLE_STATE_COUNT} puzzle states`,
    40, 162, 20, INK, 'left', '700', SANS);
  const statusColor = { DRY: TEAL, FLOODING: RED, FLOODED: RED, LOCKED: '#8a6d3b', BYPASSED: '#8a6d3b', OPEN: TEAL, 'MARA HERE': TEAL };
  ROOMS.forEach((room, i) => {
    const x = 40 + (i % 3) * 408, y = 188 + Math.floor(i / 3) * 238, w = 384, h = 216;
    let status = i < roomsOpen(state) ? (room.status === 'LOCKED' ? 'OPEN' : room.status) : 'LOCKED';
    // The fast drain's bill lands here: a flooded vault, folios lost.
    if (room.id === 'map-vault' && state.flags.has('folios-lost')) status = 'FLOODED';
    // Staged climax: she leaves through the sluice gate, so the dry
    // strongroom is not "still to do" — it is bypassed, charter and all.
    if (state.staged && room.id === 'directors-strongroom'
      && !state.flags.has('strongroom-open')) status = 'BYPASSED';
    // Staged climax: she is AT the sluice gate, not through it — the
    // final gate lock 739 below is still pending, so OPEN would lie.
    if (state.staged && room.id === 'sluice-gate') status = 'MARA HERE';
    ctx.fillStyle = PAPER; rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = room.hue; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = room.hue; rr(ctx, x, y, w, 52, 14); ctx.fill();
    ctx.fillRect(x, y + 30, w, 22);
    text(ctx, `${i + 1}. ${room.name}`, x + 18, y + 27, 21, PAPER, 'left', '900', SANS);
    if (status === 'MARA HERE') {
      text(ctx, 'MARA HERE', x + w - 18, y + 27, 17, '#ffe9a8', 'right', '900', SANS);
      // Mara herself, wading: hair, face, yellow coat above the waterline
      const mx = x + w - 134, my = y + 27;
      ctx.fillStyle = '#f2c14e'; rr(ctx, mx - 11, my + 2, 22, 16, 6); ctx.fill();
      ctx.fillStyle = '#f6c9a0'; ctx.beginPath(); ctx.arc(mx, my - 6, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a2f22'; ctx.beginPath(); ctx.arc(mx, my - 10, 10, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(mx - 11, my - 10, 5, 16); ctx.fillRect(mx + 6, my - 10, 5, 16);
    } else {
      ctx.fillStyle = statusColor[status]; rr(ctx, x + w - 128, y + 62, 110, 34, 17); ctx.fill();
      text(ctx, status, x + w - 73, y + 80, 18, '#ffffff', 'center', '900', SANS);
    }
    // Staged Sluice Gate: the five dots are this room's ARCHIVE locks
    // (3 solved, 2 bypassed — part of the 20 solved + 10 drowned/bypassed
    // total); the final gate lock 739 is separate and drawn below as its
    // own gold padlock badge, so no ✕ dot can be mistaken for it.
    const gateCard = state.staged && room.id === 'sluice-gate';
    // 5 lock dots, 4 clue dots
    text(ctx, gateCard ? 'ARCHIVE' : 'LOCKS', x + 18, y + 80, gateCard ? 15 : 16, WOOD_D, 'left', '900', SANS);
    room.locks.forEach((lock, j) => {
      const solved = state.solvedLocks.has(lock.id);
      // Staged climax: unsolved archive locks are abandoned to the flood
      // (✕ drowned/bypassed), not padlocks still waiting to be opened.
      const abandoned = state.staged && !solved;
      const dotX = x + 96 + j * 34 + (gateCard ? 6 : 0);
      ctx.fillStyle = solved ? TEAL : abandoned ? '#d8e8e2' : '#e3d3ac';
      ctx.beginPath(); ctx.arc(dotX, y + 80, 13, 0, Math.PI * 2); ctx.fill();
      if (solved) text(ctx, '✓', dotX, y + 81, 16, '#fff', 'center', '900', SANS);
      else if (abandoned) text(ctx, '✕', dotX, y + 81, 16, RED, 'center', '900', SANS);
      else drawPadlock(ctx, dotX, y + 82, 17);
    });
    text(ctx, 'CLUES', x + 18, y + 118, 16, WOOD_D, 'left', '900', SANS);
    room.clues.forEach((clue, j) => {
      const found = state.foundClues.has(clue.id);
      ctx.fillStyle = found ? BRASS : '#e3d3ac';
      rr(ctx, x + 84 + j * 40, y + 104, 30, 28, 5); ctx.fill();
      text(ctx, found ? '✓' : '?', x + 99 + j * 40, y + 119, 17, found ? '#fff' : WOOD_D, 'center', '900', SANS);
    });
    const consequence = room.id === 'map-vault' && state.flags.has('folios-lost')
      ? 'Fast drain flooded it — folios 1–40 lost to the water.'
      : room.consequence;
    wrapText(ctx, consequence, x + 18, y + 150, w - 36, 23, 19, INK, '400', SANS);
    if (gateCard) {
      // Archive tally for this card, beside the short second consequence
      // line; the gate lock itself is the separate badge by the clues.
      const archiveSolved = room.locks.filter((lock) => state.solvedLocks.has(lock.id)).length;
      text(ctx, `archive: ${archiveSolved} solved, ${room.locks.length - archiveSolved} bypassed`,
        x + w - 18, y + 173, 15, WOOD_D, 'right', '900', SANS);
      ctx.fillStyle = '#173f3d'; rr(ctx, x + 240, y + 99, 126, 42, 10); ctx.fill();
      ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = PAPER;
      ctx.beginPath(); ctx.arc(x + 259, y + 120, 15, 0, Math.PI * 2); ctx.fill();
      drawPadlock(ctx, x + 259, y + 119, 24);
      text(ctx, 'GATE LOCK', x + 273, y + 112, 15, PAPER, 'left', '900', SANS);
      text(ctx, '739 PENDING', x + 273, y + 130, 14, '#f3c96b', 'left', '900', SANS);
    }
    // Live water level for this room, in cm, as a bar against a 120 cm scale
    const cm = Math.round(state.roomWaterCm[room.id] ?? 0);
    text(ctx, `WATER ${cm} cm`, x + 18, y + 196, 17, cm >= 60 ? RED : TEAL, 'left', '900', SANS);
    ctx.fillStyle = '#d8e8e2'; rr(ctx, x + 132, y + 187, w - 150, 16, 8); ctx.fill();
    if (cm > 0) {
      ctx.fillStyle = cm >= 60 ? RED : TEAL;
      rr(ctx, x + 132, y + 187, Math.max(16, (w - 150) * Math.min(120, cm) / 120), 16, 8); ctx.fill();
    }
  });
  // Staged shot 3 only: label the clock arithmetic between shot 2 (14:42,
  // before the drain) and this moment (09:42, after it), so the missing
  // 5:00 is accounted for in pixels, not just in the staged-shots comment:
  // wrong code -3:00, fast drain -1:00, wading through the flood -1:00.
  // Sits in the empty strip between the card grid (ends y=642) and the
  // inventory footer (starts y=688); nothing else moves.
  if (state.staged) {
    ctx.fillStyle = '#173f3d'; rr(ctx, 230, 650, 820, 32, 16); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '14:42 - 3:00 WRONG CODE - 1:00 FAST DRAIN - 1:00 WADING = 09:42',
      640, 667, 23, '#fdf6e3', 'center', '900', SANS);
  }
}

export function drawDebrief(ctx, state) {
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, SCENE.y, W, SCENE.h);
  ctx.fillStyle = PAPER; rr(ctx, 36, 112, 760, 552, 14); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'WHAT HAPPENED', 68, 158, 56, WOOD_D, 'left', '900');
  text(ctx, 'Mara Voss got out. The river got the rest.', 68, 202, 23, INK, 'left', '400', SANS);
  const steps = [
    'Shelf marks 4-1-9-2 — in plain sight, confirmed by the clock',
    'Map Vault chart priced the drain before she touched a valve',
    'Microfilm frame 7, pump gauge 3, nine sluice rivets → 739',
    '739 opened the last gate lock — the strongroom stayed shut',
    '20 of 30 archive locks opened; 10 left drowned or bypassed',
  ];
  steps.forEach((step, i) => {
    ctx.fillStyle = TEAL; ctx.beginPath(); ctx.arc(92, 250 + i * 48, 17, 0, Math.PI * 2); ctx.fill();
    text(ctx, String(i + 1), 92, 251 + i * 48, 19, '#fff', 'center', '900', SANS);
    text(ctx, step, 126, 251 + i * 48, 21, INK, 'left', '700', SANS);
  });
  // The water bill, summed live from the breakdown: hints + wrong codes
  // (+ valve, if she paid here) = total paid cm. Fast drain bills the vault.
  const bill = state.waterPaidBreakdown;
  // Staged shot 4 only: lift the water bill 22px so the closing clock
  // arithmetic fits under it as a strip in the same style as shot 3's,
  // accounting for the last gap (09:42 progress -> 07:42 clock stopped:
  // 2:00 opening the final gate lock). Nothing else moves.
  const lift = state.staged ? 22 : 0;
  ctx.fillStyle = '#173f3d'; rr(ctx, 68, 502 - lift, 696, 142, 12); ctx.fill();
  text(ctx, `WATER YOU PAID FOR: +${state.waterPaidCm} cm HERE`, 92, 534 - lift, 27, '#fdf6e3', 'left', '900', SANS);
  const parts = [`hints +${bill.hints} cm`, `wrong code +${bill.wrongCodes} cm`];
  if (bill.valve > 0) parts.push(`valve +${bill.valve} cm`);
  text(ctx, `EVERY CLUE COSTS WATER — ${parts.join(', ')}`, 92, 572 - lift, 20, '#ff9d8a', 'left', '900', SANS);
  text(ctx, state.valveDisplacedCm > 0
    ? `Fast drain sent +${state.valveDisplacedCm} cm into the Map Vault: folios 1–40 lost.`
    : 'No room was flooded to save minutes. Paper survived.',
  92, 606 - lift, 20, '#eafffb', 'left', '400', SANS);
  if (state.staged) {
    ctx.fillStyle = '#173f3d'; rr(ctx, 86, 628, 660, 32, 16); ctx.fill();
    ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '09:42 - 2:00 FINAL GATE LOCK = 07:42 CLOCK STOPPED',
      416, 645, 23, '#fdf6e3', 'center', '900', SANS);
  }
  // Grade panel
  ctx.fillStyle = '#173f3d'; rr(ctx, 828, 112, 416, 552, 14); ctx.fill();
  text(ctx, 'TIME LEFT', 1036, 168, 22, '#7fe8dc', 'center', '900', SANS);
  text(ctx, formatClock(state.timeLeft), 1036, 232, 84, '#fff7e8', 'center', '900', SANS);
  text(ctx, 'daylight above the sluice — she beat the river', 1036, 284, 18, '#bfe8e2', 'center', '400', SANS);
  ctx.fillStyle = 'rgba(255,247,232,0.25)'; ctx.fillRect(876, 316, 320, 3);
  const rows = [
    ['HINT BILL', `-${formatClock(state.hintBillSeconds)}`],
    ['WATER PAID', `+${state.waterPaidCm} cm`],
    ['WRONG CODES', String(state.wrongCodes)],
    ['ARCHIVE LOCKS', `${state.solvedLocks.size} / 30`],
    ['CLUES FOUND', `${state.foundClues.size} / 24`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 876, 350 + i * 40, 20, '#bfe8e2', 'left', '900', SANS);
    text(ctx, value, 1196, 350 + i * 40, 24, '#fff7e8', 'right', '900', SANS);
  });
  text(ctx, 'wrench freed the impeller · seal ring held the pump', 1036, 531, 13, '#bfe8e2', 'center', '700', SANS);
  ctx.fillStyle = BRASS; rr(ctx, 876, 544, 320, 84, 12); ctx.fill();
  const grade = gradeFor(state);
  text(ctx, grade, 1036, 587, grade.length > 16 ? 24 : 32, WOOD_D, 'center', '900', SANS);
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
