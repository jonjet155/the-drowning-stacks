// Staged screenshot states (?shot=1..4): the climax, in clock order.
// Shot 2 (clue desk, before the drain) 14:42 → shot 3 (progress, after
// the drain) 09:42 → cover/debrief 07:42, clock stopped. The gaps are
// the priced story: 14:42 − wrong code 3:00 − fast drain 1:00 − 1:00 of
// travel = 09:42; 09:42 − 2:00 opening the last gate lock = 07:42.
// Water bill, consistent across all four shots: hint 1 (-2:00, +6 cm) and
// hint 2 (-5:00, +15 cm) = hint bill -07:00, +21 cm; one wrong code
// (-3:00, +9 cm); total paid water here 21 + 9 = +30 cm. The fast drain
// separately shoved +40 cm into the Map Vault and drowned its folios.
// Lock story, consistent across all four shots: the cover's three giant
// padlocks are the sluice-gate locks (two open, one left — the last,
// 739, being entered on the keypad as 73· at 07:42), matching shots
// 2-3, which have one gate lock left — 739.
// The 30 archive locks are separate: 20 solved, 10 left drowned or
// bypassed. Mara escapes through the sluice gate, not by opening all 30.

import { ROOMS, WATER_PRICES_CM, FAST_DRAIN_DISPLACED_CM } from './room-data.js';

export function applyStagedShot(state, shot) {
  state.staged = true;
  state.timeLeft = 7 * 60 + 42;   // 07:42
  state.waterLevelCm = 92;        // waist-high on Mara
  state.roomWaterCm = {
    'reading-hall': 74, 'map-vault': 84, 'microfilm-crypt': 12,
    'pump-gallery': 68, 'sluice-gate': 92, 'directors-strongroom': 0,
  };
  state.waterPaidBreakdown = {
    hints: WATER_PRICES_CM.hint1 + WATER_PRICES_CM.hint2,   // 6 + 15 = 21
    wrongCodes: WATER_PRICES_CM.wrongCode,                  // 9
    valve: 0,
  };
  state.waterPaidCm = state.waterPaidBreakdown.hints
    + state.waterPaidBreakdown.wrongCodes;                  // 21 + 9 = 30
  state.valveDisplacedCm = FAST_DRAIN_DISPLACED_CM;         // Map Vault +40
  state.inventory = ['brass-key', 'valve-handle', 'microfilm-reel', 'flood-chart', 'wrench', 'seal-ring'];
  state.flags = new Set([
    'shelf-marks-read', 'chain-open', 'map-vault-open', 'crypt-open', 'pump-open',
    'sluice-open', 'frame-7', 'impeller-freed', 'rivets-counted', 'folios-lost',
  ]); // 5 of 6 rooms open; one gate lock (739) left, strongroom bypassed
  state.valveChoice = 'fast';
  state.hintsBought = 2;
  state.hintBillSeconds = 7 * 60; // hint 1 (-2:00) + hint 2 (-5:00) = -7:00
  state.wrongCodes = 1;
  state.objective = 'Final gate lock: 7 (frame) - 3 (gauge) - 9 (rivets).';
  state.radio = 'ELIAS REN (radio): "Mara — sluice gate in seven minutes."';
  state.message = 'One gate lock left (739). Ten archive locks stay drowned or bypassed.';
  // Solved locks and found clues, spread honestly across the rooms she has cleared.
  const solvedPerRoom = [5, 4, 4, 4, 3, 0];
  const cluesPerRoom = [4, 4, 3, 4, 3, 0];
  ROOMS.forEach((room, i) => {
    room.locks.slice(0, solvedPerRoom[i]).forEach((lock) => state.solvedLocks.add(lock.id));
    room.clues.slice(0, cluesPerRoom[i]).forEach((clue) => state.foundClues.add(clue.id));
  });
  if (shot === 1) {
    state.view = 'room'; state.roomIndex = 0; state.cover = true;
    // Cover moment: at the gate at 09:42 entering 73·; opening the last
    // gate lock costs the final 2:00, stopping the clock at 07:42.
    state.timeLeft = 9 * 60 + 42;
    state.selectedItem = 'brass-key';
    // No radio caption under the cover: it disagreed with the 09:42
    // clock, and its line now feeds the enlarged price strip and
    // inventory labels — the thumbnail hierarchy is the caption.
    state.message = '';
  }
  if (shot === 2) {
    state.view = 'clue'; state.roomIndex = 3;
    state.timeLeft = 14 * 60 + 42;  // 14:42, before the drain decision
    state.clockLabel = 'BEFORE THE DRAIN';
    state.selectedItem = 'flood-chart';
    // No caption under the clue desk: the enlarged mantra strip is the
    // one bottom line, and the chain + drain cards say the rest.
    state.message = '';
  }
  if (shot === 3) {
    state.view = 'map'; state.roomIndex = 0;
    state.timeLeft = 9 * 60 + 42;   // 09:42, after the drain
    state.clockLabel = 'AFTER THE DRAIN';
    state.selectedItem = 'valve-handle';
    // No caption under the map: the clock-arithmetic strip is the one
    // bottom line, and the gate-lock badge + subtitle already say the rest.
    state.message = '';
  }
  if (shot === 4) {
    state.view = 'debrief';
    state.ended = 'escaped';
    // Out through the sluice gate: the strongroom and its charter stay
    // behind with the other bypassed locks — 20/30 archive locks solved.
    state.selectedItem = 'wrench';
    // No caption under the debrief: WHAT HAPPENED and the bill say it
    // all, and the clock-arithmetic strip is the one bottom line.
    state.message = '';
    state.radio = 'ELIAS REN (radio): "Mara? Mara — I can see daylight on you."';
  }
  return state;
}
