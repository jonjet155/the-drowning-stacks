// THE LAST LIGHT — world as data. Honest scale, counted here:
// 6 lighthouse floors x 5 locks = 30 locks, 6 x 4 = 24 clues,
// 6 x 5 x 4 = 120 puzzle states. The playable chain is the lamp room:
// logbook chart 7-3-8-1, brass key, wick + matches + oil, three door
// locks, then one fast lens spin to turn the ship off the rocks.
//
// Identity mechanic: EVERY LIGHT COSTS OIL. All prices in litres,
// charged against the one oil reserve that also feeds the lamp.

export const OIL_START_L = 7.2;
export const OIL_PRICES_L = {
  hint1: 0.6,      // first hint burns 0.6 L
  hint2: 1.5,      // second hint burns 1.5 L
  wrongCode: 0.9,  // a wrong keypad code burns 0.9 L
  fastSpin: 0.4,   // spinning the lens fast burns 0.4 L
};
export const DOOR_CODE = '7381'; // 7 flashes, 3 bells, 8 gulls, 1 rock

export const ITEMS = [
  { id: 'brass-key', name: 'BRASS KEY', use: 'Opens the first door lock.' },
  { id: 'oil-can', name: 'OIL CAN', use: 'Tops up the lamp reservoir.' },
  { id: 'wick', name: 'WICK', use: 'A fresh wick for the lamp.' },
  { id: 'matches', name: 'MATCHES', use: 'Relights the lamp.' },
  { id: 'logbook', name: 'LOGBOOK', use: 'The chart reads 7-3-8-1.' },
  { id: 'telescope', name: 'TELESCOPE', use: 'Watch the ship and the rocks.' },
];

// Top floor first, as drawn in the cutaway (shot 3).
const FLOOR_DEFS = [
  { id: 'lamp-room', name: 'LAMP ROOM', job: 'lens, iron door' },
  { id: 'watch-room', name: 'WATCH ROOM', job: 'logbook, chart' },
  { id: 'oil-store', name: 'OIL STORE', job: 'oil, wicks' },
  { id: 'quarters', name: "KEEPER'S QUARTERS", job: 'bunk, radio' },
  { id: 'workshop', name: 'WORKSHOP', job: 'gears, tools' },
  { id: 'entry-hall', name: 'ENTRY HALL', job: 'storm door' },
];

const LOCK_KINDS = ['brass key', 'keypad code', 'lens gear', 'iron latch', 'storm bolt'];
const CLUE_KINDS = ['logbook note', 'chart mark', 'scratched tally', 'brass plaque'];

export const FLOORS = FLOOR_DEFS.map((floor, fi) => ({
  ...floor,
  locks: LOCK_KINDS.map((kind, li) => ({
    id: `${floor.id}-lock-${li + 1}`,
    name: `${floor.name} lock ${li + 1}`,
    kind,
    priceL: [0, OIL_PRICES_L.wrongCode, OIL_PRICES_L.fastSpin, 0, 0][li],
  })),
  clues: CLUE_KINDS.map((kind, ci) => ({
    id: `${floor.id}-clue-${ci + 1}`,
    name: `${floor.name} ${kind}`,
    kind,
    feeds: `${floor.id}-lock-${(ci % 5) + 1}`,
  })),
  index: fi,
}));

export const LOCK_COUNT = FLOORS.reduce((n, f) => n + f.locks.length, 0); // 30
export const CLUE_COUNT = FLOORS.reduce((n, f) => n + f.clues.length, 0); // 24
export const PUZZLE_STATE_COUNT = FLOORS.length * 5 * 4; // 120

export const HINTS = [
  'HINT 1: The logbook chart is the door code — 7 flashes, 3 bells, 8 gulls, 1 rock.',
  'HINT 2: Brass key, then wick + oil + matches, then 7381. Spin the lens fast last.',
];
