// Game state: one object, created fresh for a normal run or a staged screenshot.
// Identity mechanic: EVERY CLUE COSTS WATER. Priced actions (hints, wrong codes,
// valve choices) cost minutes AND raise the waterline by a stated number of cm.
// waterLevelCm is the live level in Mara's room and drives the rendered waterline;
// waterPaidCm is the running bill for the debrief, split by what bought the water.

import { ROOMS } from './room-data.js';

export const ROOM_WATER_START_CM = {
  'reading-hall': 24, 'map-vault': 4, 'microfilm-crypt': 2,
  'pump-gallery': 30, 'sluice-gate': 36, 'directors-strongroom': 0,
};

export function createGameState() {
  return {
    view: 'room',            // room | clue | map | debrief
    roomIndex: 0,
    timeLeft: 3600,          // 60:00 on the flood clock
    waterLevelCm: ROOM_WATER_START_CM['reading-hall'],
    roomWaterCm: { ...ROOM_WATER_START_CM },
    waterPaidCm: 0,          // cm of water Mara paid for in her own rooms
    waterPaidBreakdown: { hints: 0, wrongCodes: 0, valve: 0 },
    valveDisplacedCm: 0,     // cm a fast drain shoved into another room
    inventory: [],
    selectedItem: null,
    flags: new Set(),
    solvedLocks: new Set(),
    foundClues: new Set(),
    hintsBought: 0,
    hintBillSeconds: 0,
    wrongCodes: 0,
    valveChoice: null,
    keypadOpen: false,
    keypadEntry: '',
    keypadTarget: 'gate',
    message: 'Mara Voss, archivist. The river is in the stacks. Find a way out.',
    radio: 'ELIAS REN (radio): "Mara — water in the Reading Hall."',
    objective: 'Search the archivist desk.',
    hover: null,
    shake: 0,
    flash: 0,
    ended: null,             // 'escaped' | 'drowned'
    staged: false,
    tick: 0,
  };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function roomsOpen(state) {
  // Reading Hall starts open; each solved gate opens one more room.
  let open = 1;
  for (const flag of ['map-vault-open', 'crypt-open', 'pump-open', 'sluice-open', 'strongroom-open']) {
    if (state.flags.has(flag)) open += 1;
  }
  return Math.min(6, open);
}

// Spend flood-clock seconds. A priced action passes its exact water price in cm
// (3 cm per minute: hint 1 -2:00 = +6 cm, hint 2 -5:00 = +15 cm, wrong code
// -3:00 = +9 cm, slow drain -6:00 = +18 cm); that water is billed to
// waterPaidCm under `bill`. Unpriced time (the river itself, ticking) raises
// the level slowly and is never billed as paid water.
export function spendTime(state, seconds, why, waterCm = null, bill = null) {
  state.timeLeft = Math.max(0, state.timeLeft - seconds);
  const riseCm = waterCm === null ? seconds * 0.02 : waterCm;
  raiseWater(state, riseCm);
  if (waterCm !== null && bill) {
    state.waterPaidCm += waterCm;
    state.waterPaidBreakdown[bill] += waterCm;
  }
  if (why) state.message = why;
  if (state.timeLeft <= 0 && !state.ended) state.ended = 'drowned';
}

export function raiseWater(state, cm, roomId = null) {
  if (roomId) {
    state.roomWaterCm[roomId] = Math.min(140, (state.roomWaterCm[roomId] ?? 0) + cm);
    return;
  }
  state.waterLevelCm = Math.min(140, state.waterLevelCm + cm);
  const here = ROOMS[state.roomIndex]?.id;
  if (here) state.roomWaterCm[here] = Math.max(state.roomWaterCm[here] ?? 0, state.waterLevelCm);
}
