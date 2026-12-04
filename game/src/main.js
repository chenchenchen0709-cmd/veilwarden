// VEILWARDEN — bootstrap and game loop.
// Open game/index.html in a desktop browser (serve with `node serve.ts`);
// add ?shot=1..4 to load a staged state for screenshots.
import { generateWorld } from './world.js';
import { createState, update } from './sim.js';
import { draw } from './render.js';
import { createInput } from './input.js';
import { Sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = generateWorld();
const state = createState(world);
const input = createInput(canvas);
const sfx = new Sfx();

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const staged = shot >= 1 && shot <= 4;
if (staged) applyShot(state, world, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
  last = now;
  // In staged (screenshot) mode the simulation is frozen so the frame the
  // screenshot catches is exactly the staged state.
  if (!staged) update(state, world, input, sfx, dt);
  draw(ctx, state, world, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handle for automated play-testing.
window.__veilwarden = { state, world };
