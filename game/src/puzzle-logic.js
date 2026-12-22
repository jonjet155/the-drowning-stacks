// Puzzle logic: the lamp-room chain. Desk -> brass key + logbook;
// crate -> oil can + wick; shelf -> matches; window -> telescope.
// Three giant door locks: brass key, relit lens gear, keypad 7381
// (7 flashes, 3 bells, 8 gulls, 1 rock — on the chart in plain sight).
// With the door open, one fast lens spin (0.4 L) turns the ship away.
// Every priced action burns oil from the same reserve that feeds the lamp.

import { OIL_PRICES_L, DOOR_CODE, HINTS } from './room-data.js';
import { spendOil, doorLocksOpen } from './game-state.js';
import { playClick, playUnlock, playBuzz } from './audio-feedback.js';

function give(state, itemId) {
  if (!state.inventory.includes(itemId)) state.inventory.push(itemId);
}
function has(state, itemId) { return state.inventory.includes(itemId); }

function afterLock(state) {
  const open = doorLocksOpen(state);
  if (open === 3) {
    state.objective = 'Door open! Spin the lens FAST (F) to turn the ship.';
    state.message = 'All three locks open. Now spin the lens fast — 0.4 L — and warn the ship.';
  } else {
    state.objective = `Door locks open: ${open} of 3.`;
  }
}

export function buyHint(state) {
  if (state.hintsBought >= 2) { state.message = 'No more hints. The chart says 7-3-8-1.'; return; }
  const price = state.hintsBought === 0 ? OIL_PRICES_L.hint1 : OIL_PRICES_L.hint2;
  state.hintsBought += 1;
  spendOil(state, price, 'hints',
    `${HINTS[state.hintsBought - 1]} (-${price.toFixed(1)} L of oil)`);
  playClick();
}

export function submitKeypadCode(state) {
  if (state.keypadEntry === DOOR_CODE) {
    state.keypadOpen = false;
    state.keypadEntry = '';
    if (!state.doorLocks.code) {
      state.doorLocks.code = true;
      state.solvedLocks.add('lamp-room-lock-2');
      playUnlock();
      state.message = '7381. The code lock snaps open.';
      afterLock(state);
    }
  } else {
    state.wrongCodes += 1;
    state.keypadEntry = '';
    state.shake = 9;
    playBuzz();
    spendOil(state, OIL_PRICES_L.wrongCode, 'wrongCodes',
      `Wrong code. The lamp flares and burns ${OIL_PRICES_L.wrongCode.toFixed(1)} L.`);
  }
}

export function fastSpin(state) {
  if (doorLocksOpen(state) < 3) {
    state.message = 'The lens gear is chained by the door locks. Open all three first.';
    return;
  }
  if (state.ended) return;
  spendOil(state, OIL_PRICES_L.fastSpin, 'fastSpin',
    `The lens whips round — ${OIL_PRICES_L.fastSpin.toFixed(1)} L — and the beam rakes the ship.`);
  state.pose = 'crank';
  state.ended = 'saved';
  state.view = 'debrief';
  playUnlock();
}

export function useInventoryItem(state, itemId) {
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  playClick();
  if (itemId === 'logbook') { state.view = 'clue'; state.message = 'Logbook: 7 flashes, 3 bells, 8 gulls, 1 rock.'; }
  if (itemId === 'telescope') state.message = 'Through the telescope: the ship, the rocks, no time.';
  if (itemId === 'brass-key') state.message = 'Brass key in hand. Click the first door lock.';
}

export function activateHotspot(state, id) {
  if (state.ended) return;
  switch (id) {
    case 'desk':
      give(state, 'brass-key'); give(state, 'logbook');
      state.flags.add('desk-searched');
      state.objective = 'Open the crate by the stairs.';
      state.message = 'Desk drawer: a brass key and the logbook. The chart above reads 7-3-8-1.';
      playClick(); break;
    case 'chart':
      state.foundClues.add('lamp-room-clue-2');
      state.message = 'Chart in plain sight: 7 flashes, 3 bells, 8 gulls, 1 rock.';
      playClick(); break;
    case 'crate':
      give(state, 'oil-can'); give(state, 'wick');
      state.flags.add('crate-open');
      state.objective = 'Take the matches from the shelf.';
      state.message = 'Crate: an oil can and a fresh wick.';
      playClick(); break;
    case 'shelf':
      give(state, 'matches');
      state.objective = 'Relight the lamp: click the lens.';
      state.message = 'Matches, dry in a tin. Now the lamp.';
      playClick(); break;
    case 'window':
      give(state, 'telescope');
      state.message = 'Telescope by the window. The ship is closer than it should be.';
      playClick(); break;
    case 'lens':
      if (doorLocksOpen(state) === 3) { fastSpin(state); break; }
      if (state.doorLocks.lens) { state.message = 'The lens turns true now, gear lock open.'; break; }
      if (has(state, 'wick') && has(state, 'oil-can') && has(state, 'matches')) {
        state.pose = 'pour';
        state.doorLocks.lens = true;
        state.solvedLocks.add('lamp-room-lock-3');
        playUnlock();
        state.message = 'Wick fitted, oil poured, match struck. The lens gear lock releases.';
        afterLock(state);
      } else {
        state.message = 'The lamp is choked: it needs a wick, oil and a match.';
      }
      break;
    case 'lock-key':
      if (state.doorLocks.key) { state.message = 'First lock: open.'; break; }
      if (has(state, 'brass-key')) {
        state.doorLocks.key = true;
        state.solvedLocks.add('lamp-room-lock-1');
        playUnlock();
        state.message = 'The brass key turns. First lock open.';
        afterLock(state);
      } else state.message = 'A brass lock. The key must be in the desk.';
      break;
    case 'lock-lens':
      activateHotspot(state, 'lens'); break;
    case 'keypad':
    case 'lock-code':
      if (state.doorLocks.code) { state.message = 'Code lock: open. 7381.'; break; }
      state.keypadOpen = true; state.keypadEntry = '';
      state.pose = 'keypad';
      playClick(); break;
    case 'stairs':
      state.view = 'map';
      state.message = 'Six floors below the storm. The lamp room is the one that matters.';
      break;
    default: break;
  }
}

export function gradeFor(state) {
  if (state.ended !== 'saved') return 'THE LIGHT FAILED';
  if (state.oilPaid <= 1.0) return 'KEEPER OF THE LIGHT';
  if (state.oilPaid <= 3.4) return 'THE SHIP TURNED';
  return 'SAVED, BARELY LIT';
}
