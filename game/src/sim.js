// Simulation for VEILWARDEN: ship physics, scanning, collecting, hazards,
// docking, win/lose. Rendering lives in render.js; this file only moves numbers.
import { WORLD, STATION, STAR } from './world.js';

export const VIEW = { w: 1280, h: 720 };
const SCAN_TIME = 2.5;
const MAX_SPEED = 340;

export function createState(world) {
  return {
    phase: 'title', // title | play | paused | won | lost
    time: 0,
    ship: {
      x: STATION.x + 150, y: STATION.y + 130,
      vx: 0, vy: 0, angle: -Math.PI / 4,
      fuel: 100, hull: 100, invuln: 0, thrusting: false,
    },
    credits: 0,
    cores: 0,
    scanTarget: null,
    scanProgress: 0,
    scanTickAcc: 0,
    autopilot: null,
    log: [],
    message: '',
    messageT: 0,
    shake: 0,
    particles: [],
    cam: { x: STATION.x, y: STATION.y },
    titleT: 0,
    winInfo: null,
    loseReason: '',
    flareWarn: false,
    docked: false,
    prev: { p: false, m: false, r: false },
  };
}

export function surveyed(state, world) {
  return world.planets.filter((p) => p.scanned).length;
}

export function objectivesDone(state, world) {
  return surveyed(state, world) === world.planets.length && state.cores >= 6;
}

export function score(state, world) {
  return state.credits + surveyed(state, world) * 100 + state.cores * 50;
}

export function addLog(state, text) {
  state.log.unshift({ t: state.time, text });
  if (state.log.length > 9) state.log.pop();
}

export function say(state, text, dur = 2.5) {
  state.message = text;
  state.messageT = dur;
}

export function burst(state, x, y, color, n = 14, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.6 + Math.random() * 0.5, maxLife: 1.1, color, size: 1.5 + Math.random() * 2,
    });
  }
  if (state.particles.length > 300) state.particles.splice(0, state.particles.length - 300);
}

function edge(state, input, name) {
  const down = input.keys.has(name);
  const was = state.prev[name];
  state.prev[name] = down;
  return down && !was;
}

export function update(state, world, input, sfx, dt) {
  // Pause / mute / restart edges work in every phase.
  if (edge(state, input, 'm')) {
    sfx.muted = !sfx.muted;
    say(state, sfx.muted ? 'SOUND MUTED' : 'SOUND ON', 1.2);
  }
  if (state.phase === 'title') {
    state.titleT += dt;
    if (input.consumeKey() || input.consumeClick()) {
      sfx.ensure();
      state.phase = 'play';
      addLog(state, 'Launched from Haven Station. Survey the six worlds of the Veil.');
      addLog(state, 'Objective: scan every planet, recover 6 data cores, dock home.');
    }
    return;
  }
  if (state.phase === 'paused') {
    if (edge(state, input, 'p') || edge(state, input, 'escape')) state.phase = 'play';
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (input.keys.has('r')) {
      const fresh = createState(world);
      Object.assign(state, fresh);
      state.phase = 'play';
      addLog(state, 'New survey run. The Veil is waiting.');
    }
    return;
  }

  // ---- play ----
  if (edge(state, input, 'p') || edge(state, input, 'escape')) {
    state.phase = 'paused';
    return;
  }

  const ship = state.ship;
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);
  state.shake = Math.max(0, state.shake - dt * 1.8);
  ship.invuln = Math.max(0, ship.invuln - dt);

  // Thrust input (WASD / arrows). Any thrust key cancels autopilot.
  let tx = 0, ty = 0;
  if (input.down('w', 'arrowup')) ty -= 1;
  if (input.down('s', 'arrowdown')) ty += 1;
  if (input.down('a', 'arrowleft')) tx -= 1;
  if (input.down('d', 'arrowright')) tx += 1;
  if (tx !== 0 || ty !== 0) state.autopilot = null;

  // Mouse click sets an autopilot waypoint.
  if (input.consumeClick()) {
    const wx = state.cam.x - VIEW.w / 2 + input.mouse.clickX;
    const wy = state.cam.y - VIEW.h / 2 + input.mouse.clickY;
    state.autopilot = { x: Math.max(40, Math.min(WORLD.w - 40, wx)), y: Math.max(40, Math.min(WORLD.h - 40, wy)) };
    sfx.ensure();
  }

  if (state.autopilot) {
    const dx = state.autopilot.x - ship.x;
    const dy = state.autopilot.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) {
      state.autopilot = null;
    } else {
      tx = dx / d;
      ty = dy / d;
    }
  }

  const thrusting = (tx !== 0 || ty !== 0) && ship.fuel > 0;
  ship.thrusting = thrusting;
  if (thrusting) {
    const len = Math.hypot(tx, ty) || 1;
    const ax = (tx / len) * 300;
    const ay = (ty / len) * 300;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.angle = Math.atan2(ty, tx);
    ship.fuel = Math.max(0, ship.fuel - 1.35 * dt);
    // Exhaust particles.
    if (Math.random() < 0.7) {
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16,
        vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30,
        life: 0.35, maxLife: 0.35, color: '#ffb347', size: 2,
      });
    }
  } else {
    ship.fuel = Math.max(0, ship.fuel - 0.1 * dt);
  }

  // Drag + speed cap + move.
  const drag = Math.exp(-0.45 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > MAX_SPEED) {
    ship.vx = (ship.vx / sp) * MAX_SPEED;
    ship.vy = (ship.vy / sp) * MAX_SPEED;
  }
  ship.x = Math.max(30, Math.min(WORLD.w - 30, ship.x + ship.vx * dt));
  ship.y = Math.max(30, Math.min(WORLD.h - 30, ship.y + ship.vy * dt));
  if (sp > 25) ship.angle = Math.atan2(ship.vy, ship.vx);

  // ---- scanning ----
  let target = null;
  let best = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    if (d < p.scanRadius && d < best) { best = d; target = p; }
  }
  state.scanTarget = target;
  const scanning = target && (input.down('e') || input.mouse.down);
  if (scanning) {
    state.scanProgress += dt / SCAN_TIME;
    state.scanTickAcc += dt;
    if (state.scanTickAcc > 0.45) {
      state.scanTickAcc = 0;
      sfx.scanTick();
    }
    if (Math.random() < 0.4) {
      const a = Math.random() * Math.PI * 2;
      state.particles.push({
        x: target.x + Math.cos(a) * target.radius * 0.8,
        y: target.y + Math.sin(a) * target.radius * 0.8,
        vx: (target.x - ship.x) * 0.02, vy: (target.y - ship.y) * 0.02,
        life: 0.5, maxLife: 0.5, color: target.color, size: 1.8,
      });
    }
    if (state.scanProgress >= 1) {
      target.scanned = true;
      state.scanProgress = 0;
      state.credits += 60;
      burst(state, target.x, target.y, target.color, 22, 170);
      sfx.scanDone();
      addLog(state, `Surveyed ${target.name} — ${target.resource} secured (+60 cr).`);
    }
  } else {
    state.scanProgress = Math.max(0, state.scanProgress - dt * 0.4);
  }

  // ---- pickups ----
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    const d = Math.hypot(ship.x - pk.x, ship.y - pk.y);
    if (d < 50) {
      pk.taken = true;
      if (pk.kind === 'salvage') {
        state.credits += 25;
        sfx.pickup();
        addLog(state, 'Salvage pod recovered (+25 cr).');
        burst(state, pk.x, pk.y, '#ffc857', 10, 90);
      } else if (pk.kind === 'fuel') {
        ship.fuel = Math.min(100, ship.fuel + 30);
        sfx.pickup();
        addLog(state, 'Fuel canister siphoned (+30 fuel).');
        burst(state, pk.x, pk.y, '#7dff9e', 10, 90);
      } else {
        state.cores += 1;
        state.credits += 40;
        sfx.core();
        addLog(state, `Data core ${state.cores}/6 recovered (+40 cr).`);
        burst(state, pk.x, pk.y, '#7ff3ff', 16, 120);
      }
    }
  }

  // ---- asteroids ----
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 20 || a.x > WORLD.w - 20) a.vx *= -1;
    if (a.y < 20 || a.y > WORLD.h - 20) a.vy *= -1;
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.radius + 14 && ship.invuln <= 0) {
      ship.hull = Math.max(0, ship.hull - 9);
      ship.invuln = 1.2;
      state.shake = 0.4;
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx += nx * 200;
      ship.vy += ny * 200;
      sfx.alarm();
      addLog(state, 'Hull breach — asteroid impact (-9 hull).');
      burst(state, ship.x, ship.y, '#ff6b6b', 12, 150);
    }
  }

  // ---- the star Solas: a beautiful, lethal furnace ----
  const ds = Math.hypot(ship.x - STAR.x, ship.y - STAR.y);
  state.flareWarn = ds < STAR.danger;
  if (state.flareWarn) {
    ship.hull = Math.max(0, ship.hull - 7 * dt);
    if (Math.random() < dt * 0.5) addLog(state, 'Warning — solar flare scorching the hull.');
  }

  // ---- Haven Station: dock to refuel / repair, or to finish ----
  const dd = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
  state.docked = dd < STATION.dockRadius;
  if (state.docked) {
    if (objectivesDone(state, world)) {
      const timeBonus = Math.max(0, 600 - Math.floor(state.time));
      state.winInfo = {
        time: state.time,
        credits: state.credits,
        surveyBonus: surveyed(state, world) * 100,
        coreBonus: state.cores * 50,
        timeBonus,
        total: score(state, world) + timeBonus,
      };
      state.phase = 'won';
      sfx.win();
      addLog(state, 'Docked at Haven Station. Survey complete — the Veil is mapped.');
      return;
    }
    ship.fuel = Math.min(100, ship.fuel + 30 * dt);
    ship.hull = Math.min(100, ship.hull + 10 * dt);
    state.message = 'DOCKED AT HAVEN STATION — REFUELLING & REPAIRING';
    state.messageT = 0.3;
  }

  // ---- fuel / hull warnings and loss ----
  if (ship.fuel < 25 && ship.fuel > 0 && Math.random() < dt * 0.3) {
    say(state, 'LOW FUEL — find a canister or dock at Haven Station', 2);
  }
  if (ship.fuel <= 0) {
    state.phase = 'lost';
    state.loseReason = 'Out of fuel — the Kestrel drifts dark in the Veil.';
    sfx.lose();
    return;
  }
  if (ship.hull <= 0) {
    state.phase = 'lost';
    state.loseReason = 'Hull destroyed — the survey run ends here.';
    sfx.lose();
    return;
  }

  // ---- particles + camera ----
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  const tx2 = Math.max(VIEW.w / 2, Math.min(WORLD.w - VIEW.w / 2, ship.x));
  const ty2 = Math.max(VIEW.h / 2, Math.min(WORLD.h - VIEW.h / 2, ship.y));
  state.cam.x += (tx2 - state.cam.x) * Math.min(1, dt * 5);
  state.cam.y += (ty2 - state.cam.y) * Math.min(1, dt * 5);
}
