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
  ctx.fillStyle = '#e9d9b8'; ctx.fillRect(0, SCENE.y, W, SCENE.h);
  // The clue paper, huge and readable
  ctx.fillStyle = PAPER; rr(ctx, 36, 112, 664, 552, 14); ctx.fill();
  ctx.strokeStyle = BRASS_D; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'CLUE DESK — HIDDEN IN PLAIN SIGHT', 68, 148, 24, WOOD_D, 'left', '900', SANS);
  text(ctx, 'SHELF MARKS: 4 - 1 - 9 - 2', 68, 202, 43, RED, 'left', '900');
  wrapText(ctx, 'Painted on the shelf ends. The wall clock agrees: hands at 4:19, second hand on 2. One code, seen twice, is a code you can trust.',
    68, 246, 600, 27, 21, INK, '400', SANS);
  ctx.fillStyle = BRASS; ctx.fillRect(68, 330, 600, 4);
  text(ctx, 'THE CHAIN OF CLUES', 68, 360, 22, WOOD_D, 'left', '900', SANS);
  const chain = [
    '1  Shelf marks 4-1-9-2  →  opens the Map Vault',
    '2  Flood chart  →  prices every choice in water',
    '3  Microfilm FRAME 7  →  first number of the final code',
    '4  Pump gauge reads 3  →  second number',
    '5  Nine sluice rivets  →  third number.  Final gate lock: 7-3-9',
  ];
  chain.forEach((line, i) => text(ctx, line, 68, 396 + i * 34, 21, INK, 'left', '700', SANS));
  ctx.fillStyle = '#173f3d'; rr(ctx, 68, 554, 600, 96, 10); ctx.fill();
  text(ctx, 'EVERY CLUE COSTS WATER', 368, 578, 23, '#fdf6e3', 'center', '900', SANS);
  text(ctx, `HINT 1 -2:00 +${WATER_PRICES_CM.hint1} cm   •   HINT 2 -5:00 +${WATER_PRICES_CM.hint2} cm`,
    368, 606, 20, '#ff9d8a', 'center', '900', SANS);
  text(ctx, `WRONG CODE -3:00 +${WATER_PRICES_CM.wrongCode} cm   •   FAST DRAIN: vault floods`,
    368, 632, 20, '#ff9d8a', 'center', '900', SANS);
  // Valve pick-1-of-3, priced in minutes and water
  text(ctx, 'DRAIN VALVE — PICK 1 OF 3', 736, 124, 26, WOOD_D, 'left', '900', SANS);
  for (const card of VALVE_CARDS) {
    const chosen = state.valveChoice === card.choice.id;
    ctx.fillStyle = chosen ? '#d9efe9' : PAPER;
    rr(ctx, card.x, card.y, card.w, card.h, 14); ctx.fill();
    ctx.strokeStyle = chosen ? TEAL : WOOD; ctx.lineWidth = chosen ? 6 : 3; ctx.stroke();
    drawValveWheel(ctx, card.x + 52, card.y + 52, 34);
    text(ctx, card.choice.name, card.x + 104, card.y + 34, 30, INK, 'left', '900', SANS);
    text(ctx, card.choice.price, card.x + card.w - 24, card.y + 34, 34, RED, 'right', '900', SANS);
    text(ctx, card.choice.waterNote, card.x + card.w - 24, card.y + 68, 19, TEAL, 'right', '900', SANS);
    text(ctx, card.choice.consequence, card.x + 104, card.y + 94, 20, INK, 'left', '400', SANS);
    if (chosen) {
      ctx.fillStyle = TEAL; rr(ctx, card.x + card.w - 138, card.y - 13, 122, 26, 13); ctx.fill();
      text(ctx, '✓ CHOSEN', card.x + card.w - 77, card.y, 16, '#ffffff', 'center', '900', SANS);
    }
  }
  // Pump parts with consequences
  text(ctx, 'PUMP — INGRID HALVORSEN\'S PLATE', 736, 580, 20, WOOD_D, 'left', '900', SANS);
  PUMP_PARTS.forEach((p, i) => {
    const y = 610 + i * 0; // single summary line keeps the desk uncluttered
    void y;
    text(ctx, `${p.part}: ${p.status}`, 736 + [0, 168, 356][i], 616, 14, i === 2 ? TEAL : RED, 'left', '900', SANS);
  });
  wrapText(ctx, 'Seal weeps, impeller screams, gauge never lies. Fix what you can; pay for what you cannot.',
    736, 646, 500, 22, 17, INK, '400', SANS);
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
  const statusColor = { DRY: TEAL, FLOODING: RED, FLOODED: RED, LOCKED: '#8a6d3b', BYPASSED: '#8a6d3b', OPEN: TEAL, 'AT GATE': TEAL };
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
    if (state.staged && room.id === 'sluice-gate') status = 'AT GATE';
    ctx.fillStyle = PAPER; rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = room.hue; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = room.hue; rr(ctx, x, y, w, 52, 14); ctx.fill();
    ctx.fillRect(x, y + 30, w, 22);
    text(ctx, `${i + 1}. ${room.name}`, x + 18, y + 27, 21, PAPER, 'left', '900', SANS);
    ctx.fillStyle = statusColor[status]; rr(ctx, x + w - 128, y + 62, 110, 34, 17); ctx.fill();
    text(ctx, status, x + w - 73, y + 80, 18, '#ffffff', 'center', '900', SANS);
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
  text(ctx, 'clock stopped — she beat the river', 1036, 284, 18, '#bfe8e2', 'center', '400', SANS);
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
  ctx.fillStyle = BRASS; rr(ctx, 876, 544, 320, 84, 12); ctx.fill();
  const grade = gradeFor(state);
  text(ctx, grade, 1036, 587, grade.length > 18 ? 26 : 32, WOOD_D, 'center', '900', SANS);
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
