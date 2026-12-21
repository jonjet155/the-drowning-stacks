// The Drowning Stacks — world data.
// Scale, counted from this file: 6 rooms x 5 locks x 4 clues = 120 puzzle states.
// Every lock carries an id, a name, how it opens (code or key item), its clue and its price.
// Every clue carries an id, where it hides, what it says, and which lock it feeds.

const ROOM_DEFS = [
  {
    id: 'reading-hall', name: 'READING HALL', status: 'FLOODING', hue: '#8a5a33',
    consequence: 'Water over the reading desks — the shelf marks are still readable.',
    locks: [
      ['Gate chain', 'brass-key', 'The key floats on the archivist desk.', 'free'],
      ['Sluice keypad', 'code:4192', 'Shelf-end marks read 4 - 1 - 9 - 2.', 'wrong code -3:00 +9 cm'],
      ['Map cabinet', 'brass-key', 'Brass key, lower drawer.', 'free'],
      ['Microfilm safe', 'code:4192', 'Same shelf marks, turned twice.', 'wrong code -3:00 +9 cm'],
      ['Reading-room door', 'valve-handle', 'Needs the red valve wheel turned first.', 'free'],
    ],
    clues: [
      ['Shelf-end marks', 'Painted on the shelf ends, in plain sight.', 'SHELF MARKS: 4 - 1 - 9 - 2'],
      ['Wall clock', 'Hands stopped at 4:19, second hand on 2.', 'The clock agrees with the shelves.'],
      ['Desk blotter', 'Under the brass key.', 'Elias: sluice gate in seven minutes.'],
      ['Drowned catalogue', 'Floating by the desk.', 'Map Vault folios are paper. Paper drowns first.'],
    ],
  },
  {
    id: 'map-vault', name: 'MAP VAULT', status: 'OPEN', hue: '#6d7a4a',
    consequence: 'Dry for now — one fast drain and the folios are lost.',
    locks: [
      ['Vault door', 'code:4192', 'Reading Hall shelf marks.', 'wrong code -3:00 +9 cm'],
      ['Chart drawer', 'brass-key', 'Brass key fits every archive drawer.', 'free'],
      ['Flood-chart case', 'flood-chart', 'Take the chart before the water does.', 'free'],
      ['Surveyor locker', 'wrench', 'Pry it, or find the surveyor key.', 'free'],
      ['Vault vent', 'seal-ring', 'A seal ring stops the vent weeping.', 'free'],
    ],
    clues: [
      ['Flood chart', 'Pinned above the chart drawer.', 'FAST DRAIN floods this vault (+40 cm). SLOW SAFE: -6:00, +18 cm there.'],
      ['Tide table', 'Chalked on the vault wall.', 'Pump Gallery gauge reads 3 at safe pressure.'],
      ['Surveyor note', 'In the locker.', 'Ingrid: overdrive eats the seal. Water climbs faster.'],
      ['Folio index', 'On the reading stand.', 'Folios 1-40 live here. They cannot swim.'],
    ],
  },
  {
    id: 'microfilm-crypt', name: 'MICROFILM CRYPT', status: 'OPEN', hue: '#5a6d8a',
    consequence: 'Cold and dry — the reader lamp still works.',
    locks: [
      ['Crypt door', 'code:4192', 'Shelf marks again, backwards light.', 'wrong code -3:00 +9 cm'],
      ['Reel cabinet', 'brass-key', 'Brass key, third drawer down.', 'free'],
      ['Reader lamp', 'microfilm-reel', 'A reel in the reader lights the frame.', 'free'],
      ['Frame counter', 'code:7', 'The lit frame is numbered seven.', 'wrong code -3:00 +9 cm'],
      ['Crypt vent', 'seal-ring', 'Seal it before the crypt breathes water.', 'free'],
    ],
    clues: [
      ['Lit frame', 'On the microfilm reader.', 'FRAME 7: the Director counted rivets, not years.'],
      ['Reel label', 'Handwritten, Ingrid Halvorsen.', 'Final code is three numbers you already know.'],
      ['Crypt ledger', 'Chained to the reader.', 'First number: the frame you are looking at.'],
      ['Dust outline', 'Where a reel used to sit.', 'Someone took reel 8. Reel 7 stayed for you.'],
    ],
  },
  {
    id: 'pump-gallery', name: 'PUMP GALLERY', status: 'FLOODING', hue: '#8a4a3a',
    consequence: 'Seal weeping, impeller loud, gauge honest.',
    locks: [
      ['Gallery door', 'valve-handle', 'Turn the red wheel to equalise pressure.', 'free'],
      ['Pump seal', 'seal-ring', 'A fresh seal ring stops the weep.', 'free'],
      ['Impeller housing', 'wrench', 'Wrench off, impeller freed, housing on.', 'free'],
      ['Pressure gauge', 'code:3', 'Safe pressure reads 3 on the dial.', 'wrong code -3:00 +9 cm'],
      ['Drain valve', 'valve-choice', 'Pick one: fast, slow, or overdrive.', 'see prices'],
    ],
    clues: [
      ['Ingrid plate', 'Riveted to the pump, Ingrid Halvorsen.', 'SEAL weeps. IMPELLER screams. GAUGE never lies: 3.'],
      ['Valve tags', 'Tied to three wheels.', 'FAST -1:00 floods the vault / SLOW -6:00 +18 cm / OVERDRIVE +6 cm, seal leaks.'],
      ['Oil stain', 'Under the impeller housing.', 'Second number: the gauge at safe pressure.'],
      ['Chalk arrow', 'Pointing at the sluice.', 'Third number is counted, not read. Count rivets.'],
    ],
  },
  {
    id: 'sluice-gate', name: 'SLUICE GATE', status: 'LOCKED', hue: '#3a7a7d',
    consequence: 'Nine rivets on the gate wheel. The river is behind it.',
    locks: [
      ['Gate chain', 'brass-key', 'The first key opens the last chain.', 'free'],
      ['Gate keypad', 'code:4192', 'Shelf marks, one final time.', 'wrong code -3:00 +9 cm'],
      ['Gate wheel', 'valve-handle', 'Nine rivets. Count them: 9.', 'free'],
      ['Equaliser valve', 'valve-choice', 'Drain choice decides what survives.', 'see prices'],
      ['River door', 'code:739', 'Frame 7, gauge 3, rivets 9.', 'wrong code -3:00 +9 cm'],
    ],
    clues: [
      ['Gate rivets', 'Around the wheel, in plain sight.', 'Nine rivets. The third number is 9.'],
      ['Elias radio', 'Night guard, on the radio.', 'Mara — sluice gate in seven minutes.'],
      ['Waterline marks', 'Scratched on the gate frame.', 'Every wrong code raises the water 9 cm. -3:00.'],
      ['Mara notebook', 'In her own pocket.', '7 from film, 3 from gauge, 9 from rivets. 739.'],
    ],
  },
  {
    id: 'directors-strongroom', name: "DIRECTOR'S STRONGROOM", status: 'LOCKED', hue: '#7a5a8a',
    consequence: 'Dry, silent, and holding the archive charter.',
    locks: [
      ['Strongroom door', 'code:739', 'Frame, gauge, rivets — understood, not guessed.', 'wrong code -3:00 +9 cm'],
      ['Charter case', 'brass-key', 'The desk key, one last drawer.', 'free'],
      ['Director safe', 'code:4192', 'He used the shelf marks too.', 'wrong code -3:00 +9 cm'],
      ['Seal press', 'seal-ring', 'Stamp the charter before you run.', 'free'],
      ['Escape hatch', 'valve-handle', 'Wheel up, hatch open, river below.', 'free'],
    ],
    clues: [
      ['Charter', 'In the glass case.', 'The archive survives if its charter does.'],
      ['Director portrait', 'Eyes on the shelf marks.', 'He hid the code where everyone looks.'],
      ['Strongroom clock', 'Still ticking.', 'Time left is the only score that matters.'],
      ['Last ledger', 'Open on the desk.', 'Grade A is an archivist who saves paper and people.'],
    ],
  },
];

export const ROOMS = ROOM_DEFS.map((room) => ({
  ...room,
  locks: room.locks.map(([name, opensWith, clue, price], i) => ({
    id: `${room.id}-lock-${i + 1}`, name, opensWith, clue, price,
  })),
  clues: room.clues.map(([name, where, text], i) => ({
    id: `${room.id}-clue-${i + 1}`, name, where, text,
    feedsLock: `${room.id}-lock-${(i % room.locks.length) + 1}`,
  })),
}));

export const PUZZLE_STATE_COUNT =
  ROOMS.length * ROOMS[0].locks.length * ROOMS[0].clues.length; // 6 x 5 x 4 = 120

export const ITEMS = [
  { id: 'brass-key', label: 'BRASS KEY', icon: 'key' },
  { id: 'valve-handle', label: 'VALVE HANDLE', icon: 'wheel' },
  { id: 'microfilm-reel', label: 'MICROFILM REEL', icon: 'reel' },
  { id: 'flood-chart', label: 'FLOOD CHART', icon: 'chart' },
  { id: 'wrench', label: 'WRENCH', icon: 'wrench' },
  { id: 'seal-ring', label: 'SEAL RING', icon: 'ring' },
];

// Every valve choice is priced in minutes AND water. Fast drain is cheap here
// because it shoves the water next door: Map Vault +40 cm, folios lost.
export const VALVE_CHOICES = [
  { id: 'fast', name: 'FAST DRAIN', price: '-1:00', costSeconds: 60, waterCm: 0,
    waterNote: 'MAP VAULT +40 cm — FLOODS',
    consequence: 'Cheap here. The vault pays.' },
  { id: 'slow', name: 'SLOW SAFE', price: '-6:00', costSeconds: 360, waterCm: 18,
    waterNote: '+18 cm HERE',
    consequence: 'Folios survive. Minutes do not.' },
  { id: 'overdrive', name: 'PUMP OVERDRIVE', price: '-0:00', costSeconds: 0, waterCm: 6,
    waterNote: '+6 cm + SEAL LEAKS',
    consequence: 'Free minutes. Water climbs faster.' },
];

export const PUMP_PARTS = [
  { part: 'SEAL', status: 'WEEPING', consequence: 'Leaks faster every minute it is ignored.' },
  { part: 'IMPELLER', status: 'SCREAMING', consequence: 'Free it with the wrench or the pump stalls.' },
  { part: 'GAUGE', status: 'HONEST — 3', consequence: 'Safe pressure reads 3. It is the second number.' },
];

export const PRICES = { hint1: 120, hint2: 300, wrongCode: 180 };
// The water half of every price, at 3 cm per minute paid. One source of truth:
// cover gauge, clue-desk price list and debrief bill all read these numbers.
export const WATER_PRICES_CM = { hint1: 6, hint2: 15, wrongCode: 9 };
export const FAST_DRAIN_DISPLACED_CM = 40;
export const KEYPAD_CODE = '4192';
export const FINAL_CODE = '739';
