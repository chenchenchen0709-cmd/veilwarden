// World generation for VEILWARDEN — a fixed, hand-laid-out star map so every
// playthrough (and every screenshot) explores the same Veil Nebula.
import { mulberry32, range } from './rng.js';

export const WORLD = { w: 4200, h: 3200 };

export const PLANET_DEFS = [
  {
    id: 'thalassa', name: 'THALASSA', kind: 'Ocean world',
    x: 900, y: 700, radius: 78, color: '#2ec4b6', dark: '#0d5a52',
    resource: 'Tidal Archive', blurb: 'Tidal archives beneath a world ocean.',
  },
  {
    id: 'cinder', name: 'CINDER', kind: 'Volcanic world',
    x: 3350, y: 820, radius: 66, color: '#ff5a3c', dark: '#6e1f10',
    resource: 'Magma Sample', blurb: 'Magma vents glow through cracked basalt.',
  },
  {
    id: 'verdant', name: 'VERDANT', kind: 'Jungle world',
    x: 3150, y: 2450, radius: 84, color: '#4ade80', dark: '#14532d',
    resource: 'Bio Signature', blurb: 'Bio-signatures bloom across a green canopy.',
  },
  {
    id: 'glaciem', name: 'GLACIEM', kind: 'Ice world',
    x: 820, y: 2550, radius: 70, color: '#a5d8ff', dark: '#274b63',
    resource: 'Cryo Vault', blurb: 'Cryo vaults sleep under blue ice.',
  },
  {
    id: 'aurelia', name: 'AURELIA', kind: 'Ringed gas giant',
    x: 2150, y: 480, radius: 128, color: '#f2c14e', dark: '#7a5a17',
    resource: 'Storm Core', blurb: 'A storm core churns inside golden bands.',
    rings: true,
  },
  {
    id: 'umbra', name: 'UMBRA', kind: 'Shadow world',
    x: 3650, y: 1750, radius: 72, color: '#b388ff', dark: '#3b2a63',
    resource: 'Dark Trace', blurb: 'A dark-matter trace hums in the twilight.',
  },
];

export const STATION = { x: 350, y: 350, radius: 46, dockRadius: 150 };
export const STAR = { x: 2100, y: 1600, radius: 92, danger: 330 };

export function generateWorld(seed = 20261204) {
  const rng = mulberry32(seed);

  const planets = PLANET_DEFS.map((d) => ({
    ...d,
    scanRadius: d.radius + 95,
    scanned: false,
    // Seeded surface patches so each planet has its own face.
    patches: Array.from({ length: 7 }, () => ({
      a: rng() * Math.PI * 2,
      r: range(rng, 0.15, 0.75),
      s: range(rng, 0.12, 0.3),
    })),
  }));

  // Three asteroid fields, plus a few loners.
  const asteroids = [];
  const fields = [
    { x: 1550, y: 1250, n: 16, spread: 320 },
    { x: 2650, y: 2050, n: 14, spread: 300 },
    { x: 3300, y: 1500, n: 10, spread: 240 },
  ];
  for (const f of fields) {
    for (let i = 0; i < f.n; i++) {
      asteroids.push(makeAsteroid(rng, f.x + range(rng, -f.spread, f.spread), f.y + range(rng, -f.spread, f.spread)));
    }
  }
  for (let i = 0; i < 6; i++) {
    asteroids.push(makeAsteroid(rng, range(rng, 300, 3900), range(rng, 300, 2900)));
  }

  // Pickups: salvage pods (credits), fuel canisters, data cores (relics).
  const pickups = [];
  const kinds = [
    ...Array(10).fill('salvage'),
    ...Array(8).fill('fuel'),
    ...Array(6).fill('core'),
  ];
  for (const kind of kinds) {
    let x, y, ok = false, tries = 0;
    while (!ok && tries++ < 60) {
      x = range(rng, 250, WORLD.w - 250);
      y = range(rng, 250, WORLD.h - 250);
      ok = Math.hypot(x - STAR.x, y - STAR.y) > STAR.danger + 120
        && planets.every((p) => Math.hypot(x - p.x, y - p.y) > p.radius + 140)
        && Math.hypot(x - STATION.x, y - STATION.y) > 260;
    }
    pickups.push({ kind, x, y, taken: false, phase: rng() * Math.PI * 2 });
  }

  // Nebula clouds (soft coloured blobs) and parallax stars.
  const nebulas = [
    { x: 700, y: 900, r: 620, color: '46, 120, 190' },
    { x: 3200, y: 600, r: 560, color: '150, 60, 140' },
    { x: 2400, y: 2600, r: 680, color: '30, 140, 110' },
    { x: 3800, y: 2400, r: 480, color: '190, 110, 40' },
    { x: 1500, y: 2100, r: 520, color: '80, 70, 180' },
  ];
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 200; i++) {
      stars.push({
        x: rng() * WORLD.w, y: rng() * WORLD.h,
        layer, r: range(rng, 0.6, 1.6 + (2 - layer) * 0.5),
        tw: rng() * Math.PI * 2,
      });
    }
  }

  return { planets, asteroids, pickups, nebulas, stars };
}

function makeAsteroid(rng, x, y) {
  const verts = [];
  const n = 8 + Math.floor(rng() * 4);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    verts.push({ a, r: range(rng, 0.65, 1) });
  }
  return {
    x, y,
    radius: range(rng, 13, 34),
    verts,
    rot: rng() * Math.PI * 2,
    spin: range(rng, -0.25, 0.25),
    vx: range(rng, -6, 6), vy: range(rng, -6, 6),
  };
}
