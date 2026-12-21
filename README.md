# THE DROWNING STACKS

[![make.fun competition](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/jonjet155/the-drowning-stacks/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/jonjet155/the-drowning-stacks/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

An escape room in a flooding underground city archive. Mara Voss, archivist,
has 60:00 before the river takes the stacks. The clue is hidden in plain
sight — shelf-end marks **4 - 1 - 9 - 2**, confirmed by the stopped wall
clock — and every room hands her the clue the next room needs. The final
code is three numbers she understands, never guesses: microfilm **frame 7**,
pump **gauge 3**, nine sluice **rivets**.

Night guard Elias Ren talks her through it on the radio; pump engineer
Ingrid Halvorsen left her warnings riveted to the machinery.

## How to play

Serve the game and open it in desktop Chrome:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Click labelled hotspots** — desk, shelf marks, safe, cabinet, valve
  wheel, keypad. Hovering names each thing.
- **Click inventory to use it** in the room where it belongs.
- **Keypads** take mouse clicks or typed digits. A wrong code costs
  **-3:00** and the water rises.
- **Hints cost minutes**: hint 1 **-2:00**, hint 2 **-5:00**.
- **Drain valve, pick 1 of 3**: FAST DRAIN **-1:00** (Map Vault folios
  drown), SLOW SAFE **-6:00** (everything survives), PUMP OVERDRIVE
  **-0:00** (seal leaks, water +40%/min in the Pump Gallery).
- Keys: **C** clue desk, **M** archive map, **H** hint, **←/→** rooms,
  **R** restart. The 60:00 flood clock is real, and the water climbs with it.

## Honest scale, counted from the code

`game/src/room-data.js` defines the world as data:

- **6 rooms** — Reading Hall, Map Vault, Microfilm Crypt, Pump Gallery,
  Sluice Gate, Director's Strongroom
- **5 locks per room = 30 locks**, each with an id, a name, how it opens
  (code or key item), its clue and its price
- **4 clues per room = 24 clues**, each with where it hides, what it says,
  and which lock it feeds
- **6 × 5 × 4 = 120 puzzle states**

The playable chain runs through all six rooms: shelf marks → flood chart →
frame 7 → gauge 3 → nine rivets → final code 739 → charter → escape hatch.
Win, lose (the stacks drown), and restart are all real.

## Source layout

| File | Job |
| --- | --- |
| `game/src/room-data.js` | 6 rooms × 5 locks × 4 clues, items, valve prices |
| `game/src/game-state.js` | state, flood clock, time spending |
| `game/src/puzzle-logic.js` | the chained escape, hints, keypads, valve choice |
| `game/src/render-scene.js` | one room in a single frame, floodwater |
| `game/src/render-panels.js` | clock header, side panel, inventory, clue desk, map, debrief |
| `game/src/input-hotspots.js` | labelled hotspots, keyboard |
| `game/src/audio-feedback.js` | WebAudio clicks, unlock, wrong-code buzz |
| `game/src/staged-shots.js` | `?shot=1..4` frozen climax states for screenshots |
| `game/src/main.js` | entry point, real-time flood clock |

No libraries, no network requests, no external assets — canvas and CSS only.
`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.
