// The Drowning Stacks — entry point. Canvas game, no network, no libraries.
// Normal play: 60:00 flood clock, water rising in real time. ?shot=1..4 freezes the climax.

import { createGameState, spendTime } from './game-state.js';
import { drawRoomScene, drawCoverScene, W, H } from './render-scene.js';
import {
  drawHeader, drawSidePanel, drawInventory, drawClueDesk,
  drawProgressMap, drawDebrief, drawKeypadModal, drawHoverLabel,
} from './render-panels.js';
import { hotspotAt, handleClick, handleKey } from './input-hotspots.js';
import { applyStagedShot } from './staged-shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

let state = createGameState();
const shotParam = Number(new URLSearchParams(location.search).get('shot'));
if (shotParam >= 1 && shotParam <= 4) applyStagedShot(state, shotParam);

function restart() {
  state = createGameState();
}

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = toGameCoords(event);
  state.hover = hotspotAt(state, x, y);
  canvas.style.cursor = state.hover ? 'pointer' : 'default';
});
canvas.addEventListener('click', (event) => {
  const { x, y } = toGameCoords(event);
  handleClick(state, x, y, restart);
});
window.addEventListener('keydown', (event) => handleKey(state, event.key, restart));

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  state.tick += 1;
  if (!state.staged && !state.ended) {
    // The flood clock is real: 60:00, and the water climbs with it.
    const leakRate = state.flags.has('seal-leaking') ? 1.4 : 1;
    spendTime(state, dt * leakRate);
    if (state.ended === 'drowned') {
      state.view = 'debrief';
      state.message = 'The stacks drowned. The charter is pulp. Press R to try again.';
    }
  }
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    state.shake *= 0.82;
    if (state.shake < 0.4) state.shake = 0;
  }
  if (state.cover) drawCoverScene(ctx, state);
  else drawHeader(ctx, state);
  if (state.cover) { /* cover draws header + full-frame room itself */ }
  else if (state.view === 'room') { drawRoomScene(ctx, state); drawSidePanel(ctx, state); }
  else if (state.view === 'clue') drawClueDesk(ctx, state);
  else if (state.view === 'map') drawProgressMap(ctx, state);
  else if (state.view === 'debrief') drawDebrief(ctx, state);
  drawInventory(ctx, state);
  if (state.keypadOpen) drawKeypadModal(ctx, state);
  drawHoverLabel(ctx, state);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for headless play tests.
window.__drowningStacks = { get state() { return state; }, handleClick, restart };
