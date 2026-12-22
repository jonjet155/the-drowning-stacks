// Staged screenshot states (?shot=1..4): the climax, in clock order.
// Oil story, consistent across all four shots:
//   start 7.2 L
//   shot 2 (logbook POV) 14:42 — hints bought 0.6 + 1.5 = 2.1 paid,
//     oil 5.1 L left, pouring oil into the lamp.
//   shot 3 (tower cutaway) 11:42 — one wrong code burned 0.9 L,
//     oil 4.2 L left, door 2 of 3 open, code lock left.
//   shot 1 (cover) 09:42 — entering 738· on the keypad, oil 4.2 L.
//   shot 4 (debrief) 07:42 — code opened, fast spin burned 0.4 L,
//     oil 3.8 L left, paid 3.4 L total, ship turned.
//   7.2 - 0.6 - 1.5 - 0.9 - 0.4 = 3.8. The arithmetic closes.
// Tower story: 20/30 locks open, 18/24 clues found, spread per floor
// [2,5,4,4,3,2] locks and [3,4,3,3,3,2] clues (lamp room last lock
// is the code lock; the other floors' locks fell on the way up).

import { FLOORS, OIL_PRICES_L } from './room-data.js';

export function applyStagedShot(state, shot) {
  state.staged = true;
  state.phase = 2.35; // frozen animation phase: crank mid-turn, beam on ship
  state.inventory = ['brass-key', 'oil-can', 'wick', 'matches', 'logbook', 'telescope'];
  state.flags = new Set(['desk-searched', 'crate-open']);
  state.doorLocks = { key: true, lens: true, code: false };
  state.hintsBought = 2;
  state.wrongCodes = 1;
  state.oilBreakdown = {
    hints: OIL_PRICES_L.hint1 + OIL_PRICES_L.hint2, // 2.1
    wrongCodes: OIL_PRICES_L.wrongCode,             // 0.9
    fastSpin: 0,
  };
  state.oilPaid = 3.0;
  state.oilLitres = 4.2;
  state.timeLeft = 9 * 60 + 42;
  state.objective = 'Final lock: code 7-3-8-1.';
  state.message = '';
  const solvedPerFloor = [2, 5, 4, 4, 3, 2]; // 20
  const cluesPerFloor = [3, 4, 3, 3, 3, 2];  // 18
  FLOORS.forEach((floor, i) => {
    floor.locks.slice(0, solvedPerFloor[i]).forEach((lock) => state.solvedLocks.add(lock.id));
    if (i === 0) { // lamp room: key + lens locks open, code lock still shut
      state.solvedLocks.delete('lamp-room-lock-2');
      state.solvedLocks.add('lamp-room-lock-3');
    }
    floor.clues.slice(0, cluesPerFloor[i]).forEach((clue) => state.foundClues.add(clue.id));
  });

  if (shot === 1) {
    state.view = 'room'; state.cover = true;
    state.pose = 'crank'; // turning the lens, brass key raised
    state.keypadEntry = '738';
    state.selectedItem = 'brass-key';
  }
  if (shot === 2) {
    state.view = 'clue';
    state.timeLeft = 14 * 60 + 42;
    state.oilLitres = 5.1;               // 7.2 - 2.1 hints
    state.oilPaid = 2.1;
    state.oilBreakdown.wrongCodes = 0;  // wrong code not yet burned
    state.wrongCodes = 0;
    state.doorLocks = { key: true, lens: false, code: false };
    state.pose = 'pour';
    state.selectedItem = 'logbook';
  }
  if (shot === 3) {
    state.view = 'map';
    state.timeLeft = 11 * 60 + 42;
    state.pose = 'crank';
    state.selectedItem = 'oil-can';
  }
  if (shot === 4) {
    state.view = 'debrief';
    state.ended = 'saved';
    state.timeLeft = 7 * 60 + 42;
    state.doorLocks = { key: true, lens: true, code: true };
    state.solvedLocks.add('lamp-room-lock-2'); // 21/30 after the code lock
    state.oilBreakdown.fastSpin = OIL_PRICES_L.fastSpin; // 0.4
    state.oilPaid = 3.4;
    state.oilLitres = 3.8;               // 7.2 - 3.4
    state.pose = 'wave';
    state.selectedItem = 'telescope';
  }
  return state;
}
