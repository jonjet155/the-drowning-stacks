// Puzzle logic: the chained escape. Each room hands Mara the clue the next room needs.
// Reading Hall shelf marks -> Map Vault chart -> Microfilm frame 7 -> Pump gauge 3 ->
// Sluice rivets 9 -> final code 739, understood from three clues, never brute-forced.

import {
  ROOMS, VALVE_CHOICES, PRICES, WATER_PRICES_CM, FAST_DRAIN_DISPLACED_CM,
  KEYPAD_CODE, FINAL_CODE,
} from './room-data.js';
import { spendTime, raiseWater, formatClock } from './game-state.js';
import { playClick, playUnlock, playBuzz, playSplash } from './audio-feedback.js';

const has = (state, item) => state.inventory.includes(item);
function give(state, item) { if (!has(state, item)) state.inventory.push(item); }
function solve(state, roomId, n) { state.solvedLocks.add(`${roomId}-lock-${n}`); }
function clue(state, roomId, n) { state.foundClues.add(`${roomId}-clue-${n}`); }

export function buyHint(state) {
  const first = state.hintsBought === 0;
  const price = first ? PRICES.hint1 : PRICES.hint2;
  const waterCm = first ? WATER_PRICES_CM.hint1 : WATER_PRICES_CM.hint2;
  state.hintsBought += 1;
  state.hintBillSeconds += price;
  // Every clue costs water: the hint raises the live waterline by its cm price.
  spendTime(state, price, null, waterCm, 'hints');
  state.message = `HINT (-${formatClock(price)}, water +${waterCm} cm): ${state.objective}`;
  playSplash();
}

export function submitKeypadCode(state) {
  const wanted = state.keypadTarget === 'final' ? FINAL_CODE : KEYPAD_CODE;
  if (state.keypadEntry === wanted) {
    state.keypadOpen = false;
    state.keypadEntry = '';
    playUnlock();
    if (state.keypadTarget === 'final') {
      state.flags.add('strongroom-open');
      solve(state, 'directors-strongroom', 1);
      state.roomIndex = 5;
      state.view = 'room';
      state.objective = 'Take the charter, then open the escape hatch.';
      state.message = '739 — frame, gauge, rivets. The strongroom opens. You understood it.';
      state.radio = 'ELIAS REN (radio): "That click, Mara. That was the last lock."';
    } else {
      state.flags.add('map-vault-open');
      solve(state, 'reading-hall', 2);
      state.roomIndex = 1;
      state.view = 'room';
      state.objective = 'Read the flood chart. Take what paper you can save.';
      state.message = '4192. The Map Vault door sighs open.';
      state.radio = 'ELIAS REN (radio): "Vault open. Mind the folios, they cannot swim."';
    }
  } else {
    state.wrongCodes += 1;
    state.keypadEntry = '';
    state.shake = 14;
    spendTime(state, PRICES.wrongCode,
      `WRONG CODE -3:00, water +${WATER_PRICES_CM.wrongCode} cm. The river answers.`,
      WATER_PRICES_CM.wrongCode, 'wrongCodes');
    playBuzz();
  }
}

export function chooseValve(state, choiceId) {
  const choice = VALVE_CHOICES.find((c) => c.id === choiceId);
  if (!choice || state.valveChoice) return;
  state.valveChoice = choiceId;
  // The valve is priced in water too: slow/overdrive raise this room's level
  // and join the paid bill; fast drain shoves its water into the Map Vault.
  spendTime(state, choice.costSeconds, null, choice.waterCm, 'valve');
  solve(state, 'pump-gallery', 5);
  state.flags.add('sluice-open');
  if (choiceId === 'fast') {
    state.flags.add('folios-lost');
    state.valveDisplacedCm += FAST_DRAIN_DISPLACED_CM;
    raiseWater(state, FAST_DRAIN_DISPLACED_CM, 'map-vault');
    state.message = `FAST DRAIN -1:00. Map Vault +${FAST_DRAIN_DISPLACED_CM} cm — its folios are gone.`;
  } else if (choiceId === 'slow') {
    state.message = `SLOW SAFE -6:00, water +${choice.waterCm} cm here. Every folio survives.`;
  } else {
    state.flags.add('seal-leaking');
    state.message = `PUMP OVERDRIVE -0:00, water +${choice.waterCm} cm. The seal leaks from here on.`;
  }
  state.objective = 'Sluice Gate: count the rivets, then the final keypad.';
  state.radio = 'INGRID HALVORSEN (plate): "Whatever you picked, Mara, commit to it."';
  playSplash();
}

export function useInventoryItem(state, itemId) {
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  playClick();
  const room = ROOMS[state.roomIndex].id;
  if (itemId === 'brass-key' && room === 'map-vault' && !has(state, 'flood-chart')) {
    give(state, 'flood-chart'); solve(state, 'map-vault', 2);
    state.message = 'Chart drawer open. FLOOD CHART saved from the water.';
    state.objective = 'Microfilm Crypt: the reel cabinet wants the brass key too.';
    playUnlock();
  } else if (itemId === 'microfilm-reel' && room === 'microfilm-crypt') {
    state.flags.add('frame-7'); clue(state, 'microfilm-crypt', 1); solve(state, 'microfilm-crypt', 3);
    state.message = 'FRAME 7 lit: "the Director counted rivets, not years." First number: 7.';
    state.objective = 'Pump Gallery: read Ingrid\'s gauge. Second number waits there.';
    playUnlock();
  } else if (itemId === 'wrench' && room === 'pump-gallery') {
    state.flags.add('impeller-freed'); solve(state, 'pump-gallery', 3);
    state.message = 'Impeller freed. The screaming stops. The gauge reads 3 — second number.';
    state.objective = 'Choose a drain valve. Every clue costs water.';
    playUnlock();
  } else if (itemId === 'seal-ring' && room === 'pump-gallery') {
    state.flags.add('seal-fixed'); solve(state, 'pump-gallery', 2);
    state.message = 'Fresh seal ring. The weeping stops.';
    playUnlock();
  } else if (itemId === 'valve-handle' && room === 'sluice-gate') {
    state.flags.add('rivets-counted'); clue(state, 'sluice-gate', 1); solve(state, 'sluice-gate', 3);
    state.message = 'Nine rivets around the gate wheel. Third number: 9. Final code 739.';
    state.objective = 'Final keypad: 7 (frame) - 3 (gauge) - 9 (rivets).';
    playUnlock();
  }
}

export function activateHotspot(state, id) {
  playClick();
  const room = ROOMS[state.roomIndex].id;
  switch (id) {
    case 'desk':
      if (!has(state, 'brass-key')) {
        give(state, 'brass-key'); clue(state, 'reading-hall', 3);
        state.message = 'BRASS KEY, floating on the archivist desk.';
        state.objective = 'Read the shelf-end marks — they are in plain sight.';
      } else state.message = 'The desk blotter: "Elias: sluice gate in seven minutes."';
      break;
    case 'shelf-marks':
      clue(state, 'reading-hall', 1); clue(state, 'reading-hall', 2);
      state.flags.add('shelf-marks-read');
      state.message = 'SHELF MARKS: 4 - 1 - 9 - 2. The wall clock agrees: 4:19, second hand on 2.';
      state.objective = 'Enter 4192 on the brass keypad by the sluice gate.';
      break;
    case 'keypad':
      state.keypadOpen = true; state.keypadEntry = '';
      state.keypadTarget = room === 'sluice-gate' || room === 'directors-strongroom' ? 'final' : 'gate';
      state.message = state.keypadTarget === 'final'
        ? 'Final keypad. Three numbers you understand: frame, gauge, rivets.'
        : 'Brass keypad. Four digits. Wrong code: -3:00 and +9 cm of water.';
      break;
    case 'safe':
      if (!has(state, 'microfilm-reel')) {
        if (state.flags.has('shelf-marks-read')) {
          give(state, 'microfilm-reel'); solve(state, 'reading-hall', 4);
          state.message = 'Microfilm safe open (4192). MICROFILM REEL inside.';
        } else state.message = 'Microfilm safe. A 4-digit dial. The clue is in plain sight.';
      } else state.message = 'The safe is empty. The reel is yours.';
      break;
    case 'cabinet':
      if (!has(state, 'wrench')) {
        if (has(state, 'brass-key')) {
          give(state, 'wrench'); give(state, 'seal-ring'); solve(state, 'reading-hall', 3);
          state.message = 'Map cabinet open: WRENCH and a SEAL RING.';
        } else state.message = 'Map cabinet, locked. It wants a brass key.';
      } else state.message = 'Cabinet empty. Wrench and seal ring already taken.';
      break;
    case 'valve-wheel':
      if (!has(state, 'valve-handle')) {
        give(state, 'valve-handle'); solve(state, 'reading-hall', 5);
        state.flags.add('crypt-open'); state.flags.add('pump-open');
        state.message = 'Red VALVE HANDLE unscrewed. Pressure equalises — more doors give.';
        state.objective = 'Map Vault first: save the flood chart.';
      } else if (room === 'sluice-gate') useInventoryItem(state, 'valve-handle');
      else state.message = 'The red wheel turns freely now.';
      break;
    case 'gate-chain':
      if (has(state, 'brass-key')) {
        solve(state, room, 1); state.flags.add('chain-open');
        state.message = 'Chain unlocked with the brass key. The gate still wants its code.';
        playUnlock();
      } else state.message = 'A heavy chain and padlock. It wants a brass key.';
      break;
    case 'chart':
      clue(state, 'map-vault', 1); clue(state, 'map-vault', 2);
      state.view = 'clue';
      state.message = 'The flood chart prices every valve choice in minutes and water.';
      break;
    case 'reader':
      if (has(state, 'microfilm-reel')) useInventoryItem(state, 'microfilm-reel');
      else state.message = 'Microfilm reader, lamp warm, no reel loaded.';
      break;
    case 'pump':
      clue(state, 'pump-gallery', 1);
      state.view = 'clue';
      state.message = 'Ingrid Halvorsen\'s plate: seal, impeller, gauge — each with a consequence.';
      break;
    case 'rivets':
      clue(state, 'sluice-gate', 1); state.flags.add('rivets-counted');
      state.message = 'Count them: nine rivets. Third number: 9.';
      break;
    case 'charter':
      state.flags.add('charter-saved'); solve(state, 'directors-strongroom', 2);
      state.message = 'The archive charter, dry in your hands.';
      state.objective = 'Escape hatch: turn the wheel and climb.';
      playUnlock();
      break;
    case 'hatch':
      if (state.flags.has('charter-saved')) {
        state.ended = 'escaped'; state.view = 'debrief';
        playUnlock();
      } else state.message = 'The hatch wheel. Not without the charter.';
      break;
    case 'next-room': {
      const maxRoom = Math.min(5, [...state.flags].filter((f) => f.endsWith('-open')).length + 0);
      state.roomIndex = Math.min(5, state.roomIndex + 1);
      if (state.roomIndex > maxRoom && !state.staged) { /* rooms open by solving, travel is free once open */ }
      state.message = `${ROOMS[state.roomIndex].name}. ${ROOMS[state.roomIndex].consequence}`;
      break;
    }
    case 'prev-room':
      state.roomIndex = Math.max(0, state.roomIndex - 1);
      state.message = `${ROOMS[state.roomIndex].name}. ${ROOMS[state.roomIndex].consequence}`;
      break;
    default:
      state.message = 'Nothing but wet paper and brass.';
  }
}

export function gradeFor(state) {
  if (state.ended !== 'escaped' && !state.staged) return '—';
  // Honest grade: time is only part of it. Locks left drowned and clues
  // never found cost grade, so 20/30 locks with 07:42 to spare is a B+,
  // not an A — the archive remembers what the river took.
  const score = state.timeLeft / 60
    + state.solvedLocks.size * 0.55
    + state.foundClues.size * 0.35
    - state.wrongCodes * 0.8;
  if (score >= 27) return 'GRADE A — ARCHIVIST';
  if (score >= 23) return 'GRADE B+ — KEEPER';
  if (score >= 16) return 'GRADE B — KEEPER';
  return 'GRADE C — SURVIVOR';
}
