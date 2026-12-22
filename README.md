# THE LAST LIGHT

[![make.fun competition](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

An escape room in a storm lighthouse. Tomas the keeper is locked in the
lamp room in his yellow raincoat, the Fresnel lens is choked, and a ship
is coming straight at the rocks. The clue is in plain sight — the
logbook chart reads **7-3-8-1** (7 flashes, 3 bells, 8 gulls, 1 rock) —
and every light he buys is paid for from the same oil reserve that feeds
the lamp: **EVERY LIGHT COSTS OIL**.

## How to play

Serve the game and open it in desktop Chrome:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Click labelled hotspots** — desk, oil crate, matches tin, window,
  lens, the three giant door locks, keypad, spiral stair.
- **Click inventory to use it** — brass key, oil can, wick, matches,
  logbook, telescope.
- **Three door locks**: brass key, relit lens gear (wick + oil +
  matches), keypad code **7381**. Then spin the lens fast to turn the ship.
- **Oil prices** (reserve starts at 7.2 L): hint 1 **-0.6 L**, hint 2
  **-1.5 L**, wrong code **-0.9 L**, fast lens spin **-0.4 L**. The lamp
  also sips oil while it burns, and the room visibly dims as the
  reserve drains.
- Keys: **C** logbook, **M** tower cutaway, **H** hint (burns oil),
  **F** fast lens spin, **R** restart. The 30:00 ship clock is real.

## Honest scale, counted from the code

`game/src/room-data.js` defines the world as data:

- **6 floors** — Lamp Room, Watch Room, Oil Store, Keeper's Quarters,
  Workshop, Entry Hall
- **5 locks per floor = 30 locks**, each with an id, a kind and its oil price
- **4 clues per floor = 24 clues**, each feeding a lock
- **6 × 5 × 4 = 120 puzzle states**

The playable chain runs through the lamp room: desk → brass key +
logbook → crate → oil can + wick → matches → relight the lens → code
7381 → fast spin → the ship turns. Win, lose (ship wrecked or lamp
dark), and restart are all real.

## Source layout

| File | Job |
| --- | --- |
| `game/src/room-data.js` | 6 floors × 5 locks × 4 clues, items, oil prices |
| `game/src/game-state.js` | state, ship clock, oil reserve + brightness |
| `game/src/puzzle-logic.js` | the lamp-room chain, hints, keypad, fast spin |
| `game/src/render-scene.js` | one lamp room in a single frame, storm window, keeper |
| `game/src/render-panels.js` | oil strip, inventory, logbook POV, cutaway, debrief |
| `game/src/input-hotspots.js` | labelled hotspots, keyboard |
| `game/src/audio-feedback.js` | WebAudio clicks, unlock, wrong-code buzz |
| `game/src/staged-shots.js` | `?shot=1..4` frozen climax states for screenshots |
| `game/src/main.js` | entry point, real-time ship clock + oil sip |

No libraries, no network requests, no external assets — canvas and CSS only.
`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.
