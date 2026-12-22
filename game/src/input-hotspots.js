// Input: hotspots over the drawn lamp room, inventory slots, keypad modal,
// keyboard. Hovering names each thing; clicking acts on it.

import { LAYOUT } from './render-scene.js';
import { KEYPAD_KEYS, inventorySlots } from './render-panels.js';
import { activateHotspot, buyHint, submitKeypadCode, useInventoryItem, fastSpin } from './puzzle-logic.js';

// Rects match the cover/room drawing in render-scene.js.
export const ROOM_HOTSPOTS = [
  { id: 'chart', label: 'LOGBOOK CHART 7-3-8-1', x: LAYOUT.chart.x, y: LAYOUT.chart.y, w: LAYOUT.chart.w, h: LAYOUT.chart.h },
  { id: 'desk', label: 'DESK — SEARCH', x: 330, y: 540, w: 96, h: 72 },
  { id: 'crate', label: 'OIL CRATE', x: 440, y: 536, w: 96, h: 76 },
  { id: 'shelf', label: 'MATCHES TIN', x: 104, y: 470, w: 184, h: 44 },
  { id: 'window', label: 'WINDOW — TELESCOPE', x: LAYOUT.window.x + LAYOUT.window.w - 130, y: LAYOUT.window.y + LAYOUT.window.h - 70, w: 130, h: 84 },
  { id: 'lens', label: 'FRESNEL LENS — RELIGHT / SPIN', x: LAYOUT.lens.x - LAYOUT.lens.r, y: LAYOUT.lens.y - LAYOUT.lens.r, w: LAYOUT.lens.r * 2, h: LAYOUT.lens.r * 2 },
  { id: 'lock-key', label: 'LOCK 1 — BRASS KEY', x: LAYOUT.door.x + 12, y: LAYOUT.door.y + 140, w: 92, h: 150 },
  { id: 'lock-lens', label: 'LOCK 2 — LENS GEAR', x: LAYOUT.door.x + 116, y: LAYOUT.door.y + 140, w: 92, h: 150 },
  { id: 'lock-code', label: 'LOCK 3 — CODE 7381', x: LAYOUT.door.x + 220, y: LAYOUT.door.y + 140, w: 92, h: 150 },
  { id: 'keypad', label: 'KEYPAD', x: LAYOUT.keypad.x, y: LAYOUT.keypad.y, w: LAYOUT.keypad.w, h: LAYOUT.keypad.h },
  { id: 'stairs', label: 'SPIRAL STAIR — TOWER', x: 726, y: 470, w: 200, h: 142 },
];

function inside(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

export function hotspotAt(state, x, y) {
  if (state.keypadOpen) return null;
  if (state.view !== 'room') return null;
  // keypad/locks/lens first (they overlap the door/window rects)
  const order = ['keypad', 'lock-key', 'lock-lens', 'lock-code', 'lens', 'chart', 'window', 'desk', 'crate', 'shelf', 'stairs'];
  for (const id of order) {
    const spot = ROOM_HOTSPOTS.find((s) => s.id === id);
    if (spot && inside(x, y, spot)) return { ...spot, x, y };
  }
  return null;
}

export function handleClick(state, x, y, restart) {
  if (state.keypadOpen) {
    for (const k of KEYPAD_KEYS) {
      if (inside(x, y, k)) { pressKeypadKey(state, k.key); return; }
    }
    state.keypadOpen = false;
    return;
  }
  for (const slot of inventorySlots(state)) {
    if (inside(x, y, slot)) {
      if (slot.held) useInventoryItem(state, slot.item.id);
      else state.message = `No ${slot.item.name.toLowerCase()} yet. ${slot.item.use}`;
      return;
    }
  }
  if (state.view !== 'room') { state.view = 'room'; return; }
  const spot = hotspotAt(state, x, y);
  if (spot) activateHotspot(state, spot.id);
}

export function pressKeypadKey(state, key) {
  if (key === 'C') state.keypadEntry = '';
  else if (key === '⏎') { if (state.keypadEntry.length === 4) submitKeypadCode(state); }
  else if (state.keypadEntry.length < 4) {
    state.keypadEntry += key;
    if (state.keypadEntry.length === 4) submitKeypadCode(state);
  }
}

export function handleKey(state, key, restart) {
  if (state.keypadOpen) {
    if (/^[0-9]$/.test(key)) pressKeypadKey(state, key);
    else if (key === 'Backspace') state.keypadEntry = state.keypadEntry.slice(0, -1);
    else if (key === 'Enter') pressKeypadKey(state, '⏎');
    else if (key === 'Escape') state.keypadOpen = false;
    return;
  }
  const k = key.toLowerCase();
  if (k === 'r') restart();
  else if (k === 'h') buyHint(state);
  else if (k === 'c') state.view = state.view === 'clue' ? 'room' : 'clue';
  else if (k === 'm') state.view = state.view === 'map' ? 'room' : 'map';
  else if (k === 'f') fastSpin(state);
}
