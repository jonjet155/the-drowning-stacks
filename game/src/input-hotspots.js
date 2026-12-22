// Input: labelled hotspots over the drawn room, panel buttons, inventory, keypad.
// Hovering names the thing; clicking acts on it. Keyboard digits drive the keypad.

import { SCENE } from './render-scene.js';
import { PANEL_BUTTONS, VALVE_CARDS, KEYPAD_KEYS, inventorySlots } from './render-panels.js';
import { activateHotspot, useInventoryItem, buyHint, submitKeypadCode, chooseValve } from './puzzle-logic.js';

const baseY = SCENE.y + SCENE.h;

// Rectangles match where render-scene.js draws each prop.
// Order matters: small precise props (keypad, valve, chain) win over the
// broad shelf-mark areas they overlap.
export const ROOM_HOTSPOTS = [
  { id: 'keypad', label: 'BRASS KEYPAD', x: 690, y: 330, w: 100, h: 170 },
  { id: 'valve-wheel', label: 'RED VALVE WHEEL', x: 816, y: 242, w: 136, h: 136 },
  { id: 'gate-chain', label: 'GATE CHAIN + PADLOCK', x: 420, y: 360, w: 180, h: 110 },
  { id: 'shelf-marks', label: 'SHELF-END MARKS 4 · 1 · 9 · 2', x: 226, y: 190, w: 120, h: 300 },
  { id: 'shelf-marks', label: 'SHELF-END MARKS 4 · 1 · 9 · 2', x: 670, y: 190, w: 120, h: 300 },
  { id: 'desk', label: 'ARCHIVIST DESK', x: 300, y: baseY - 210, w: 330, h: 170 },
  { id: 'safe', label: 'MICROFILM SAFE', x: 60, y: baseY - 210, w: 190, h: 170 },
  { id: 'cabinet', label: 'MAP CABINET', x: 750, y: baseY - 224, w: 210, h: 180 },
  { id: 'chart', label: 'FLOOD CHART / CLUE DESK', x: 340, y: 150, w: 340, h: 120 },
  { id: 'reader', label: 'MICROFILM READER', x: 120, y: 150, w: 200, h: 120 },
  { id: 'pump', label: 'PUMP — INGRID\'S PLATE', x: 700, y: 150, w: 240, h: 120 },
  { id: 'rivets', label: 'COUNT THE GATE RIVETS', x: 440, y: 250, w: 140, h: 90 },
  { id: 'charter', label: 'ARCHIVE CHARTER', x: 340, y: baseY - 320, w: 330, h: 100 },
  { id: 'hatch', label: 'ESCAPE HATCH WHEEL', x: 620, y: 160, w: 160, h: 160 },
];

const inside = (spot, x, y) => x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h;

export function hotspotAt(state, x, y) {
  if (state.keypadOpen) {
    const key = KEYPAD_KEYS.find((k) => inside(k, x, y));
    return key ? { ...key, label: `KEY ${key.label}` } : null;
  }
  for (const slot of inventorySlots(state)) {
    if (inside(slot, x, y) && state.inventory.includes(slot.item.id)) {
      return { id: `item-${slot.item.id}`, label: `USE ${slot.item.label}`, x, y };
    }
  }
  if (state.view === 'room') {
    const button = PANEL_BUTTONS.find((b) => inside(b, x, y));
    if (button) return { ...button, x, y };
    const spot = ROOM_HOTSPOTS.find((s) => inside(s, x, y));
    return spot ? { ...spot, x, y } : null;
  }
  if (state.view === 'clue') {
    const card = VALVE_CARDS.find((c) => inside(c, x, y));
    if (card) return { id: card.id, label: `${card.choice.name} ${card.choice.price}`, x, y };
    return { id: 'view-room', label: 'BACK TO THE ROOM', x, y };
  }
  return { id: 'view-room', label: state.view === 'debrief' ? 'PLAY AGAIN' : 'BACK TO THE ROOM', x, y };
}

export function handleClick(state, x, y, restart) {
  const spot = hotspotAt(state, x, y);
  if (!spot) return;
  const id = spot.id;
  if (state.keypadOpen) {
    if (id.startsWith('digit-')) {
      const digit = id.slice(6);
      if (digit === 'clear') state.keypadEntry = '';
      else if (digit === 'enter') submitKeypadCode(state);
      else if (state.keypadEntry.length < (state.keypadTarget === 'final' ? 3 : 4)) {
        state.keypadEntry += digit;
        if (state.keypadEntry.length === (state.keypadTarget === 'final' ? 3 : 4)) submitKeypadCode(state);
      }
    }
    return;
  }
  if (id.startsWith('item-')) { useInventoryItem(state, id.slice(5)); return; }
  if (id.startsWith('valve-')) { chooseValve(state, id.slice(6)); return; }
  switch (id) {
    case 'view-clue': state.view = 'clue'; break;
    case 'view-map': state.view = 'map'; break;
    case 'view-room':
      if (state.view === 'debrief' && state.ended) restart();
      else state.view = 'room';
      break;
    case 'hint': buyHint(state); break;
    case 'prev-room': case 'next-room': activateHotspot(state, id); break;
    default: activateHotspot(state, id);
  }
}

export function handleKey(state, key, restart) {
  if (state.keypadOpen) {
    if (/^[0-9]$/.test(key)) {
      const max = state.keypadTarget === 'final' ? 3 : 4;
      if (state.keypadEntry.length < max) {
        state.keypadEntry += key;
        if (state.keypadEntry.length === max) submitKeypadCode(state);
      }
    } else if (key === 'Backspace') state.keypadEntry = state.keypadEntry.slice(0, -1);
    else if (key === 'Escape') state.keypadOpen = false;
    return;
  }
  if (key === 'm' || key === 'M') state.view = state.view === 'map' ? 'room' : 'map';
  else if (key === 'c' || key === 'C') state.view = state.view === 'clue' ? 'room' : 'clue';
  else if (key === 'h' || key === 'H') buyHint(state);
  else if (key === 'ArrowRight') activateHotspot(state, 'next-room');
  else if (key === 'ArrowLeft') activateHotspot(state, 'prev-room');
  else if (key === 'r' || key === 'R') restart();
}
