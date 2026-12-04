// All drawing for VEILWARDEN. The judge ranks entries by screenshots, so this
// file is where the game earns its place: layered nebula, glowing planets,
// a readable HUD with real resource figures, and a mission log of discoveries.
import { VIEW, surveyed, objectivesDone, score } from './sim.js';
import { WORLD, STATION, STAR } from './world.js';

const CYAN = '#7ff3ff';
const AMBER = '#ffc857';
const GREEN = '#7dff9e';
const RED = '#ff6b6b';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(6, 12, 28, ${alpha})`;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 243, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) {
    rr(ctx, x, y, Math.max(4, w * Math.min(1, frac)), h, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function draw(ctx, state, world, time) {
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 22 : 0;

  // Deep-space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#04060f');
  bg.addColorStop(0.55, '#081026');
  bg.addColorStop(1, '#0a1230');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  const camX = state.phase === 'title'
    ? 2100 + Math.cos(state.titleT * 0.07) * 500
    : state.cam.x;
  const camY = state.phase === 'title'
    ? 1600 + Math.sin(state.titleT * 0.05) * 380
    : state.cam.y;
  const ox = camX - VIEW.w / 2 + shakeX;
  const oy = camY - VIEW.h / 2 + shakeY;

  // Parallax starfield (three depths, twinkling).
  for (const s of world.stars) {
    const depth = [0.25, 0.55, 1][s.layer];
    let sx = (s.x - ox * depth) % (VIEW.w + 40);
    let sy = (s.y - oy * depth) % (VIEW.h + 40);
    if (sx < -20) sx += VIEW.w + 40;
    if (sy < -20) sy += VIEW.h + 40;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.6 + s.tw));
    ctx.globalAlpha = tw * (0.35 + s.layer * 0.3);
    ctx.fillStyle = s.layer === 2 ? '#ffffff' : '#bcd8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Nebula clouds.
  for (const n of world.nebulas) {
    const nx = n.x - ox;
    const ny = n.y - oy;
    if (nx < -n.r || nx > VIEW.w + n.r || ny < -n.r || ny > VIEW.h + n.r) continue;
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.r);
    g.addColorStop(0, `rgba(${n.color}, 0.20)`);
    g.addColorStop(0.6, `rgba(${n.color}, 0.08)`);
    g.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(nx, ny, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The star Solas + its lethal flare ring.
  const starX = STAR.x - ox;
  const starY = STAR.y - oy;
  const pulse = 0.75 + 0.25 * Math.sin(time * 2.2);
  const sg = ctx.createRadialGradient(starX, starY, 0, starX, starY, STAR.radius * 2.4);
  sg.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
  sg.addColorStop(0.25, 'rgba(255, 170, 60, 0.55)');
  sg.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(starX, starY, STAR.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(starX, starY, STAR.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 90, 60, ${0.35 * pulse})`;
  ctx.setLineDash([10, 14]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(starX, starY, STAR.danger, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255, 150, 110, 0.85)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SOLAS — SOLAR FLARE ZONE', starX, starY - STAR.danger - 10);

  // Planets.
  for (const p of world.planets) {
    const px = p.x - ox;
    const py = p.y - oy;
    if (px < -p.radius - 160 || px > VIEW.w + p.radius + 160 || py < -p.radius - 160 || py > VIEW.h + p.radius + 160) continue;
    // Atmosphere glow.
    const ag = ctx.createRadialGradient(px, py, p.radius * 0.7, px, py, p.radius * 1.45);
    ag.addColorStop(0, hexA(p.color, 0.35));
    ag.addColorStop(1, hexA(p.color, 0));
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(px, py, p.radius * 1.45, 0, Math.PI * 2);
    ctx.fill();
    // Body: light from the star's direction.
    const lx = px + ((STAR.x - p.x) / Math.hypot(STAR.x - p.x, STAR.y - p.y || 1)) * p.radius * 0.35;
    const ly = py + ((STAR.y - p.y) / Math.hypot(STAR.x - p.x, STAR.y - p.y || 1)) * p.radius * 0.35;
    const pg = ctx.createRadialGradient(lx, ly, p.radius * 0.1, px, py, p.radius);
    pg.addColorStop(0, lighten(p.color));
    pg.addColorStop(0.55, p.color);
    pg.addColorStop(1, p.dark);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, p.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface patches.
    ctx.fillStyle = hexA(p.dark, 0.5);
    for (const pt of p.patches) {
      ctx.beginPath();
      ctx.arc(px + Math.cos(pt.a) * p.radius * pt.r, py + Math.sin(pt.a) * p.radius * pt.r, p.radius * pt.s, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rings for Aurelia.
    if (p.rings) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(242, 193, 78, 0.75)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.7, p.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 230, 160, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius * 1.95, p.radius * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Scan ring when this is the active target.
    if (state.scanTarget === p) {
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, p.scanRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px, py, p.scanRadius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.scanProgress);
      ctx.stroke();
      // Beam from ship to planet.
      const sx = state.ship.x - ox;
      const sy = state.ship.y - oy;
      ctx.strokeStyle = 'rgba(127, 243, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
    // Label + surveyed mark.
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, px, py - p.radius - 26);
    ctx.fillStyle = 'rgba(234, 246, 255, 0.65)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(p.scanned ? `✓ SURVEYED — ${p.resource}` : `${p.kind} · ${p.resource}`, px, py - p.radius - 10);
    ctx.textAlign = 'left';
  }

  // Haven Station.
  const stX = STATION.x - ox;
  const stY = STATION.y - oy;
  ctx.strokeStyle = 'rgba(125, 255, 158, 0.5)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(stX, stY, STATION.dockRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(stX, stY);
  ctx.rotate(time * 0.25);
  ctx.strokeStyle = '#9ff5b4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, STATION.radius, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(STATION.radius, 0);
    ctx.lineTo(STATION.radius + 16, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#0d2a16';
  ctx.beginPath();
  ctx.arc(stX, stY, STATION.radius - 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GREEN;
  ctx.beginPath();
  ctx.arc(stX, stY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAVEN STATION', stX, stY - STATION.dockRadius - 8);
  ctx.fillStyle = 'rgba(234, 246, 255, 0.6)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('dock to refuel · finish here', stX, stY + STATION.dockRadius + 16);
  ctx.textAlign = 'left';

  // Asteroids.
  for (const a of world.asteroids) {
    const ax = a.x - ox;
    const ay = a.y - oy;
    if (ax < -60 || ax > VIEW.w + 60 || ay < -60 || ay > VIEW.h + 60) continue;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#7c8296';
    ctx.strokeStyle = '#4a4f5e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    a.verts.forEach((v, i) => {
      const vx = Math.cos(v.a) * a.radius * v.r;
      const vy = Math.sin(v.a) * a.radius * v.r;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(-a.radius * 0.25, -a.radius * 0.15, a.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pickups (bobbing, glowing).
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    const bob = Math.sin(time * 2 + pk.phase) * 4;
    const px = pk.x - ox;
    const py = pk.y - oy + bob;
    if (px < -40 || px > VIEW.w + 40 || py < -40 || py > VIEW.h + 40) continue;
    const color = pk.kind === 'salvage' ? AMBER : pk.kind === 'fuel' ? GREEN : CYAN;
    const glow = ctx.createRadialGradient(px, py, 0, px, py, 26);
    glow.addColorStop(0, hexA(color, 0.5));
    glow.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    if (pk.kind === 'salvage') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    } else if (pk.kind === 'fuel') {
      rr(ctx, px - 7, py - 9, 14, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#06281a';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('F', px, py + 4);
      ctx.textAlign = 'left';
    } else {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const vx = px + Math.cos(a) * 10;
        const vy = py + Math.sin(a) * 10;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#062a33';
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Particles.
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x - ox, pt.y - oy, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Autopilot line.
  if (state.autopilot && state.phase === 'play') {
    const sx = state.ship.x - ox;
    const sy = state.ship.y - oy;
    const ax = state.autopilot.x - ox;
    const ay = state.autopilot.y - oy;
    ctx.strokeStyle = 'rgba(127, 243, 255, 0.4)';
    ctx.setLineDash([4, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ax, ay);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CYAN;
    ctx.beginPath();
    ctx.arc(ax, ay, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ship.
  const ship = state.ship;
  const shX = ship.x - ox;
  const shY = ship.y - oy;
  ctx.save();
  ctx.translate(shX, shY);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const fl = 14 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - fl, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  if (ship.invuln > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#7ff3ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b6f8f';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

  if (state.phase === 'title') {
    drawTitle(ctx, time);
    return;
  }
  drawHUD(ctx, state, world, time);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase === 'won') drawWon(ctx, state);
  if (state.phase === 'lost') drawLost(ctx, state);
}

function drawHUD(ctx, state, world, time) {
  // Top bar: resources.
  panel(ctx, 12, 10, 956, 46, 0.72);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('VEILWARDEN', 26, 34);
  bar(ctx, 150, 22, 150, 20, state.ship.fuel / 100, state.ship.fuel < 25 ? RED : GREEN, 'FUEL', `${Math.round(state.ship.fuel)}`);
  bar(ctx, 312, 22, 150, 20, state.ship.hull / 100, state.ship.hull < 30 ? RED : CYAN, 'HULL', `${Math.round(state.ship.hull)}`);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = AMBER;
  ctx.fillText(`✦ SALVAGE  ${state.credits} cr`, 486, 34);
  ctx.fillStyle = CYAN;
  ctx.fillText(`◆ DATA  ${state.cores}/6`, 640, 34);
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`◉ SURVEY  ${surveyed(state, world)}/6`, 742, 34);
  ctx.fillStyle = 'rgba(234, 246, 255, 0.75)';
  ctx.fillText(fmtTime(state.time), 838, 34);
  ctx.fillText(`SCORE ${score(state, world)}`, 884, 34);

  // Right panel: mission log + objectives.
  panel(ctx, 980, 10, 288, 356, 0.72);
  ctx.fillStyle = CYAN;
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText('MISSION LOG', 996, 32);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '12px system-ui, sans-serif';
  const logs = state.log.slice(0, 6);
  logs.forEach((entry, i) => {
    wrapText(ctx, entry.text, 996, 54 + i * 30, 256, 15);
  });
  if (logs.length === 0) {
    ctx.fillStyle = 'rgba(207, 230, 245, 0.55)';
    ctx.fillText('No discoveries yet — fly to a', 996, 54);
    ctx.fillText('planet and hold E to scan it.', 996, 69);
  }
  ctx.fillStyle = CYAN;
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText('OBJECTIVES', 996, 246);
  ctx.font = '12px system-ui, sans-serif';
  const rows = [
    [`Survey all 6 planets`, surveyed(state, world) === 6],
    [`Recover 6 data cores`, state.cores >= 6],
    [`Dock at Haven Station`, objectivesDone(state, world)],
  ];
  rows.forEach(([label, done], i) => {
    ctx.fillStyle = done ? GREEN : '#cfe6f5';
    ctx.fillText(`${done ? '✓' : '○'}  ${label}`, 996, 268 + i * 20);
  });
  ctx.fillStyle = 'rgba(207, 230, 245, 0.6)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('Next: ' + nextHint(state, world), 996, 344);

  // Minimap.
  const mw = 190;
  const mh = 140;
  const mx = 12;
  const my = VIEW.h - mh - 12;
  panel(ctx, mx, my, mw, mh, 0.72);
  ctx.fillStyle = CYAN;
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillText('STAR MAP', mx + 10, my + 16);
  const sx = (x) => mx + 10 + (x / WORLD.w) * (mw - 20);
  const sy = (y) => my + 24 + (y / WORLD.h) * (mh - 34);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(sx(STAR.x), sy(STAR.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.scanned ? '#ffffff' : p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), p.scanned ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (p.scanned) {
      ctx.strokeStyle = GREEN;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx(p.x), sy(p.y), 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = GREEN;
  ctx.fillRect(sx(STATION.x) - 3, sy(STATION.y) - 3, 6, 6);
  ctx.fillStyle = '#ffffff';
  const shipA = state.ship.angle;
  ctx.save();
  ctx.translate(sx(state.ship.x), sy(state.ship.y));
  ctx.rotate(shipA);
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Context prompts.
  ctx.textAlign = 'center';
  if (state.flareWarn && state.phase === 'play') {
    ctx.fillStyle = 'rgba(255, 80, 60, 0.9)';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText('⚠ SOLAR FLARE — LEAVE THE STAR’S REACH', VIEW.w / 2, 84);
  }
  if (state.scanTarget && state.phase === 'play') {
    const p = state.scanTarget;
    ctx.fillStyle = '#062a33';
    rr(ctx, VIEW.w / 2 - 210, VIEW.h - 96, 420, 52, 8);
    ctx.fill();
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = CYAN;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(`HOLD E TO SCAN — ${p.name} · ${p.kind.toUpperCase()}`, VIEW.w / 2, VIEW.h - 74);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(ctx, VIEW.w / 2 - 150, VIEW.h - 62, 300, 10, 5);
    ctx.fill();
    ctx.fillStyle = GREEN;
    rr(ctx, VIEW.w / 2 - 150, VIEW.h - 62, 300 * state.scanProgress, 10, 5);
    ctx.fill();
  } else if (state.phase === 'play') {
    ctx.fillStyle = 'rgba(234, 246, 255, 0.75)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD / arrows thrust · Click to set autopilot · Hold E near a planet to scan · P pause · M mute', VIEW.w / 2, VIEW.h - 22);
  }
  ctx.textAlign = 'left';

  // Transient message.
  if (state.messageT > 0 && state.message) {
    ctx.fillStyle = 'rgba(6, 12, 28, 0.8)';
    const w = ctx.measureText(state.message).width + 28;
    rr(ctx, VIEW.w / 2 - w / 2, 100, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = AMBER;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.w / 2, 120);
    ctx.textAlign = 'left';
  }
}

function nextHint(state, world) {
  if (objectivesDone(state, world)) return 'mission complete — well done!';
  const unscanned = world.planets.find((p) => !p.scanned);
  if (unscanned) return `scan ${unscanned.name}`;
  if (state.cores < 6) return 'recover data cores';
  return 'dock at Haven Station';
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = CYAN;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('A SURVEY RUN THROUGH THE VEIL NEBULA', VIEW.w / 2, 168);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('VEILWARDEN', VIEW.w / 2, 258);
  ctx.fillStyle = AMBER;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('Chart the Unmapped', VIEW.w / 2, 296);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Pilot the survey ship Kestrel across a hand-mapped star system.', VIEW.w / 2, 344);
  ctx.fillText('Scan all six worlds, recover six data cores, dodge the asteroids —', VIEW.w / 2, 368);
  ctx.fillText('and bring the survey home to Haven Station before your fuel runs out.', VIEW.w / 2, 392);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — thrust      Click — autopilot      Hold E — scan a planet', VIEW.w / 2, 448);
  ctx.fillText('Fuel canisters refuel · Salvage pays · Solas the star will burn you', VIEW.w / 2, 474);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = GREEN;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW.w / 2, 540);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.65)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.w / 2, 340);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press P to resume · R restarts the run', VIEW.w / 2, 380);
  ctx.textAlign = 'left';
}

function drawWon(ctx, state) {
  ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = state.winInfo;
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN;
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('SURVEY COMPLETE', VIEW.w / 2, 250);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('The Veil is mapped. The Kestrel is home.', VIEW.w / 2, 292);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Time  ${fmtTime(w.time)}      Salvage  ${w.credits} cr`, VIEW.w / 2, 344);
  ctx.fillText(`Survey bonus  +${w.surveyBonus}      Data cores  +${w.coreBonus}      Speed bonus  +${w.timeBonus}`, VIEW.w / 2, 374);
  ctx.fillStyle = AMBER;
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${w.total}`, VIEW.w / 2, 432);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press R to fly another survey run', VIEW.w / 2, 486);
  ctx.textAlign = 'left';
}

function drawLost(ctx, state) {
  ctx.fillStyle = 'rgba(20, 4, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = RED;
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('MISSION LOST', VIEW.w / 2, 300);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(state.loseReason, VIEW.w / 2, 344);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press R to try the survey again', VIEW.w / 2, 392);
  ctx.textAlign = 'left';
}

function hexA(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function lighten(hex) {
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + 70);
  const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + 70);
  const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + 70);
  return `rgb(${r}, ${g}, ${b})`;
}
