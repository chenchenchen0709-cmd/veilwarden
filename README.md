[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/chenchenchen0709-cmd/veilwarden/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/chenchenchen0709-cmd/veilwarden/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# VEILWARDEN — Chart the Unmapped

A complete, original space exploration game built for make.fun's
**"Make the best space exploration game"** bounty ($175 USDC, 50 places paid).

- Bounty: https://make.fun/bounty/best-space-exploration-game-20261204-1200
- Opens: **Fri Dec 4, 2026, 12:00 UTC** · Ends: **Mon Dec 7, 2026, 12:00 UTC**
- Payout: 1st $35, 2nd $20, 3rd $14, 4th $11, 5th $7, 6th–7th $5, 8th–10th $4,
  11th–14th $3, 15th–32nd $2, 33rd–50th $1. $175 USDC is locked in escrow.
- Judging: an AI judge compares entries two at a time by their screenshots
  and an outline of their source. The top 10 games are playable on makefun.gg.

## The game

Pilot the survey ship **Kestrel** across a hand-mapped star system, the
Veil Nebula. Scan all **six worlds** (Thalassa, Cinder, Verdant, Glaciem,
Aurelia, Umbra), recover **six data cores**, dodge asteroid fields and the
solar flares of the star Solas, and dock home at Haven Station before your
fuel runs out.

- **Fly:** WASD / arrow keys thrust, or click anywhere to set an autopilot
  waypoint. The ship has real inertia — plan your burns.
- **Scan:** fly inside a planet's scan ring and **hold E** (or hold the mouse
  button) until the scan completes. Each survey pays +60 salvage credits and
  is written into the mission log.
- **Collect:** salvage pods (+25 cr), fuel canisters (+30 fuel), data cores
  (+40 cr, 6 to find).
- **Survive:** asteroids cost 9 hull, Solas's flare zone burns 7 hull/sec,
  fuel drains while thrusting. Dock at Haven Station to refuel and repair.
- **Win:** scan all six planets, recover all six data cores, then dock at
  Haven Station. Score = salvage + survey bonus + core bonus + speed bonus.
- **Sound:** synthesized WebAudio bleeps, M to mute. P pauses, R restarts.

Everything is drawn in code (canvas 2D, no image/audio assets, no network
requests at runtime, no libraries). The world is seeded, so every load
explores the same Veil.

## Play it locally

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. Requires Node 22.18+.

Staged states (used for the screenshots, deterministic):

- `?shot=1` title screen
- `?shot=2` mid-exploration, scanning Verdant (3 worlds surveyed)
- `?shot=3` hot scan of Cinder, hull worn, fuel low
- `?shot=4` mission complete, docked at Haven Station

## Repository layout

```
main.ts                  hand-in program: copies game/ + screenshots/ to
                         /output and writes dossier.json (Node 22, stdlib only)
serve.ts                 tiny static server for local play
vendor/makefun-game.ts   make.fun's dossier library, unchanged from the kit
game/                    the playable game (static files, offline)
  index.html
  src/main.js            bootstrap + game loop
  src/sim.js             physics, scanning, collecting, hazards, win/lose
  src/render.js          all drawing: nebula, planets, HUD, log, minimap
  src/world.js           seeded star-map generation
  src/input.js           keyboard + mouse
  src/audio.js           synthesized sound effects
  src/shots.js           deterministic screenshot staging
  src/rng.js             seeded RNG
screenshots/              4 real renders of the game's own code (first is cover)
transcripts/             build-session transcript
LICENSE                  MIT
```

## Verify the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/game, out/screenshots and out/dossier.json; exits non-zero
# with a reason if any dossier cap is refused
```

## How Ethan submits (do this AFTER Dec 4, 2026 12:00 UTC)

**Do NOT create the repo before the bounty opens — the repo must be
created after Dec 4, 2026 12:00 UTC.**

1. **Create the GitHub repo** (public, owned by your own GitHub account,
   which already exists): name it e.g. `veilwarden`. Do not push anything
   until after 12:00 UTC on Dec 4.
2. **Push these files** to the repo's default branch (all of them, including
   `main.ts`, `vendor/`, `game/`, `screenshots/`, `LICENSE`, `README.md`):
   ```sh
   cd veilwarden
   git init
   git add .
   git commit -m "VEILWARDEN — space exploration game for make.fun"
   git branch -M main
   git remote add origin https://github.com/<your-username>/veilwarden.git
   git push -u origin main
   ```
3. **Submit on make.fun**: open the bounty page, submit the repo link, and
   give your **Solana wallet public address** (create a wallet first if you
   don't have one — **never share the seed phrase or private key**; only the
   public address). Winners claim USDC from escrow after results are posted.
4. At most 10 submissions a day, 20 in all; the last submission before the
   Dec 7, 12:00 UTC deadline is the final entry.

## Honest expectation

Comparable game bounties drew 1,700–19,000 entries. A complete, polished
game with strong screenshots plausibly lands in the paid top 50 ($1–$7
modal, $4–$35 in the top 10). Treat this as a 3-day, low-stakes shot — not
a $175 job.
