// Deterministic screenshot staging: ?shot=1..4 loads the game into a fixed,
// photogenic state through the real simulation objects — no mock rendering.
// The screenshots in screenshots/ are real renders of these states.
import { addLog, burst } from './sim.js';
import { STATION } from './world.js';

function takePickups(state, world, kind, n) {
  let taken = 0;
  for (const pk of world.pickups) {
    if (taken >= n) break;
    if (pk.kind === kind && !pk.taken) {
      pk.taken = true;
      taken++;
    }
  }
}

function scanPlanets(state, world, ids) {
  for (const id of ids) {
    const p = world.planets.find((pl) => pl.id === id);
    if (p) p.scanned = true;
  }
}

function setLog(state, entries) {
  // addLog unshifts, so add oldest first to end newest-first on screen.
  for (const e of entries) addLog(state, e);
}

export function applyShot(state, world, n) {
  state.phase = 'play';
  if (n === 1) {
    state.phase = 'title';
    state.titleT = 12;
    return;
  }

  if (n === 2) {
    // Mid-exploration: scanning VERDANT, three worlds already surveyed.
    const verdant = world.planets.find((p) => p.id === 'verdant');
    scanPlanets(state, world, ['thalassa', 'aurelia', 'glaciem']);
    takePickups(state, world, 'core', 2);
    takePickups(state, world, 'salvage', 3);
    takePickups(state, world, 'fuel', 1);
    state.cores = 2;
    state.credits = 145;
    state.time = 214;
    state.ship.x = verdant.x - 190;
    state.ship.y = verdant.y + 70;
    state.ship.vx = 40;
    state.ship.vy = -12;
    state.ship.angle = 0.3;
    state.ship.fuel = 68;
    state.ship.hull = 84;
    state.scanTarget = verdant;
    state.scanProgress = 0.6;
    state.cam.x = state.ship.x;
    state.cam.y = state.ship.y;
    setLog(state, [
      'Launched from Haven Station. Survey the six worlds of the Veil.',
      'Surveyed THALASSA — Tidal Archive secured (+60 cr).',
      'Surveyed AURELIA — Storm Core secured (+60 cr).',
      'Surveyed GLACIEM — Cryo Vault secured (+60 cr).',
      'Data core 2/6 recovered (+40 cr).',
      'Salvage pod recovered (+25 cr).',
    ]);
    burst(state, verdant.x, verdant.y, verdant.color, 10, 90);
    return;
  }

  if (n === 3) {
    // Hot scan: deep into CINDER's survey, hull worn, fuel low, asteroids near.
    const cinder = world.planets.find((p) => p.id === 'cinder');
    scanPlanets(state, world, ['thalassa', 'verdant', 'glaciem', 'aurelia']);
    takePickups(state, world, 'core', 4);
    takePickups(state, world, 'salvage', 5);
    takePickups(state, world, 'fuel', 2);
    state.cores = 4;
    state.credits = 230;
    state.time = 402;
    state.ship.x = cinder.x - 150;
    state.ship.y = cinder.y + 45;
    state.ship.vx = 30;
    state.ship.vy = 0;
    state.ship.angle = 0.15;
    state.ship.fuel = 41;
    state.ship.hull = 62;
    state.scanTarget = cinder;
    state.scanProgress = 0.85;
    state.cam.x = state.ship.x;
    state.cam.y = state.ship.y;
    setLog(state, [
      'Surveyed VERDANT — Bio Signature secured (+60 cr).',
      'Surveyed AURELIA — Storm Core secured (+60 cr).',
      'Data core 4/6 recovered (+40 cr).',
      'Hull breach — asteroid impact (-9 hull).',
      'Fuel canister siphoned (+30 fuel).',
      'Scanning CINDER — hold steady…',
    ]);
    burst(state, cinder.x, cinder.y, cinder.color, 12, 100);
    return;
  }

  if (n === 4) {
    // Mission complete: docked at Haven Station, survey finished.
    scanPlanets(state, world, ['thalassa', 'cinder', 'verdant', 'glaciem', 'aurelia', 'umbra']);
    takePickups(state, world, 'core', 6);
    takePickups(state, world, 'salvage', 8);
    takePickups(state, world, 'fuel', 3);
    state.cores = 6;
    state.credits = 480;
    state.time = 462;
    state.ship.x = STATION.x + 60;
    state.ship.y = STATION.y + 40;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -0.6;
    state.ship.fuel = 100;
    state.ship.hull = 100;
    state.cam.x = STATION.x + 100;
    state.cam.y = STATION.y + 60;
    const timeBonus = Math.max(0, 600 - Math.floor(state.time));
    state.winInfo = {
      time: state.time,
      credits: state.credits,
      surveyBonus: 600,
      coreBonus: 300,
      timeBonus,
      total: state.credits + 600 + 300 + timeBonus,
    };
    state.phase = 'won';
    setLog(state, [
      'Surveyed UMBRA — Dark Trace secured (+60 cr).',
      'Data core 6/6 recovered (+40 cr).',
      'All six worlds surveyed. Returning to Haven Station.',
      'Docked at Haven Station. Survey complete — the Veil is mapped.',
    ]);
  }
}
