// Staged screenshot states (?shot=1..4): the climax moment, frozen.
// Clock 07:42 in every shot; the debrief clock is stopped at 07:42.
// Water bill, consistent across all four shots: hint 1 (-2:00, +6 cm) and
// hint 2 (-5:00, +15 cm) = hint bill -07:00, +21 cm; one wrong code
// (-3:00, +9 cm); total paid water here 21 + 9 = +30 cm. The fast drain
// separately shoved +40 cm into the Map Vault and drowned its folios.

import { ROOMS, WATER_PRICES_CM, FAST_DRAIN_DISPLACED_CM } from './room-data.js';

export function applyStagedShot(state, shot) {
  state.staged = true;
  state.timeLeft = 7 * 60 + 42;   // 07:42
  state.waterLevelCm = 92;        // waist-high on Mara
  state.roomWaterCm = {
    'reading-hall': 92, 'map-vault': 84, 'microfilm-crypt': 12,
    'pump-gallery': 68, 'sluice-gate': 74, 'directors-strongroom': 0,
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
  ]); // 5 of 6 rooms open; the strongroom is the last lock
  state.valveChoice = 'fast';
  state.hintsBought = 2;
  state.hintBillSeconds = 7 * 60; // hint 1 (-2:00) + hint 2 (-5:00) = -7:00
  state.wrongCodes = 1;
  state.objective = 'Final keypad: 7 (frame) - 3 (gauge) - 9 (rivets).';
  state.radio = 'ELIAS REN (radio): "Mara — sluice gate in seven minutes."';
  state.message = 'Five rooms open. One lock left. The water is at her waist.';
  // Solved locks and found clues, spread honestly across the rooms she has cleared.
  const solvedPerRoom = [5, 4, 4, 4, 3, 0];
  const cluesPerRoom = [4, 4, 3, 4, 3, 0];
  ROOMS.forEach((room, i) => {
    room.locks.slice(0, solvedPerRoom[i]).forEach((lock) => state.solvedLocks.add(lock.id));
    room.clues.slice(0, cluesPerRoom[i]).forEach((clue) => state.foundClues.add(clue.id));
  });
  if (shot === 1) { state.view = 'room'; state.roomIndex = 0; }
  if (shot === 2) { state.view = 'clue'; state.roomIndex = 3; }
  if (shot === 3) { state.view = 'map'; state.roomIndex = 0; }
  if (shot === 4) {
    state.view = 'debrief';
    state.ended = 'escaped';
    state.flags.add('strongroom-open');
    state.flags.add('charter-saved');
    state.message = 'Out, with the charter dry and 07:42 to spare.';
    state.radio = 'ELIAS REN (radio): "Mara? Mara — I can see daylight on you."';
  }
  return state;
}
