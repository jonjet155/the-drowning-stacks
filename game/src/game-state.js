// Game state: one object, fresh for a normal run or a staged screenshot.
// Identity mechanic: EVERY LIGHT COSTS OIL. oilLitres is the reserve
// left; oilPaid is the running bill, split by what bought the light.
// The lamp's rendered brightness is a direct function of oilLitres:
// as the reserve drains, the room visibly dims.

import { OIL_START_L } from './room-data.js';

export function createGameState() {
  return {
    view: 'room',            // room | clue | map | debrief
    cover: false,
    timeLeft: 30 * 60,       // 30:00 until the ship reaches the rocks
    oilLitres: OIL_START_L,  // 7.2 L in the reserve
    oilPaid: 0,              // litres spent on priced actions
    oilBreakdown: { hints: 0, wrongCodes: 0, fastSpin: 0 },
    inventory: [],
    selectedItem: null,
    flags: new Set(),
    solvedLocks: new Set(),  // tower-wide, for the progress cutaway
    foundClues: new Set(),
    doorLocks: { key: false, lens: false, code: false }, // the 3 giant locks
    hintsBought: 0,
    wrongCodes: 0,
    keypadOpen: false,
    keypadEntry: '',
    message: 'Tomas the keeper, locked in the lamp room. A ship is coming at the rocks.',
    radio: 'SHIP (radio): "Light, keeper — we cannot see the rocks!"',
    objective: 'Search the desk under the chart.',
    hover: null,
    shake: 0,
    ended: null,             // 'saved' | 'wrecked' | 'dark'
    staged: false,
    pose: 'crank',           // crank | pour | keypad | wave — keeper animation
    phase: 0,                // animation phase; frozen for staged shots
    tick: 0,
  };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function oilText(litres) {
  return `${litres.toFixed(1)} L`;
}

// 0.25 (a dying wick) .. 1 (full reserve). Drives lens glow, beam
// strength and the warm wash over the whole room.
export function lampBrightness(state) {
  return 0.25 + 0.75 * Math.max(0, Math.min(1, state.oilLitres / OIL_START_L));
}

export function doorLocksOpen(state) {
  return Object.values(state.doorLocks).filter(Boolean).length;
}

// Charge a priced action. `bill` is a key of oilBreakdown.
export function spendOil(state, litres, bill, why) {
  state.oilLitres = Math.max(0, Math.round((state.oilLitres - litres) * 10) / 10);
  state.oilPaid = Math.round((state.oilPaid + litres) * 10) / 10;
  if (bill) state.oilBreakdown[bill] = Math.round((state.oilBreakdown[bill] + litres) * 10) / 10;
  if (why) state.message = why;
  if (state.oilLitres <= 0 && !state.ended) state.ended = 'dark';
}

// Unpriced time: the ship closes on the rocks and the lamp sips oil
// (0.1 L per minute) just to stay lit. Never billed to oilPaid.
export function spendTime(state, seconds) {
  state.timeLeft = Math.max(0, state.timeLeft - seconds);
  state.oilLitres = Math.max(0, state.oilLitres - seconds * (0.1 / 60));
  if (state.timeLeft <= 0 && !state.ended) state.ended = 'wrecked';
  if (state.oilLitres <= 0 && !state.ended) state.ended = 'dark';
}
