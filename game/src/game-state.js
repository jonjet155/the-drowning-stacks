// Game state: one object, created fresh for a normal run or a staged screenshot.

export function createGameState() {
  return {
    view: 'room',            // room | clue | map | debrief
    roomIndex: 0,
    timeLeft: 3600,          // 60:00 on the flood clock
    water: 0.18,             // fraction of the room under water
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

export function spendTime(state, seconds, why) {
  state.timeLeft = Math.max(0, state.timeLeft - seconds);
  state.water = Math.min(0.92, state.water + seconds / 3600 * 0.55);
  if (why) state.message = why;
  if (state.timeLeft <= 0 && !state.ended) state.ended = 'drowned';
}
