// Aurelia Drift — rendering: the whole star map on one canvas, drawn every frame.
// Camera follows the ship; the HUD is DOM (see index.html) so numbers stay crisp.
import { GAME_CONFIG } from './config.js';
import { STAR } from './world.js';

export function createCamera() {
  return { x: 0, y: 0 };
}

export function updateCamera(camera, ship) {
  const targetX = ship.x - GAME_CONFIG.viewWidth / 2;
  const targetY = ship.y - GAME_CONFIG.viewHeight / 2;
  camera.x += (targetX - camera.x) * 0.12;
  camera.y += (targetY - camera.y) * 0.12;
  camera.x = Math.max(-80, Math.min(GAME_CONFIG.worldWidth - GAME_CONFIG.viewWidth + 80, camera.x));
  camera.y = Math.max(-80, Math.min(GAME_CONFIG.worldHeight - GAME_CONFIG.viewHeight + 80, camera.y));
}

function drawStarfield(ctx, world, camera, time) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, GAME_CONFIG.viewWidth, GAME_CONFIG.viewHeight);
  for (const nebula of world.nebulae) {
    const sx = nebula.x - camera.x;
    const sy = nebula.y - camera.y;
    if (sx < -nebula.r || sx > GAME_CONFIG.viewWidth + nebula.r) continue;
    if (sy < -nebula.r || sy > GAME_CONFIG.viewHeight + nebula.r) continue;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, nebula.r);
    grad.addColorStop(0, nebula.colour);
    grad.addColorStop(1, 'rgba(4,6,15,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, nebula.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of world.stars) {
    const sx = star.x - camera.x;
    const sy = star.y - camera.y;
    if (sx < -4 || sx > GAME_CONFIG.viewWidth + 4 || sy < -4 || sy > GAME_CONFIG.viewHeight + 4) continue;
    const alpha = 0.55 + 0.45 * Math.sin(time * 0.001 + star.twinkle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.colour;
    ctx.beginPath();
    ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, camera, time) {
  const sx = STAR.x - camera.x;
  const sy = STAR.y - camera.y;
  const pulse = 1 + 0.03 * Math.sin(time * 0.0012);
  const glow = ctx.createRadialGradient(sx, sy, STAR.radius * 0.4, sx, sy, STAR.radius * 2.6);
  glow.addColorStop(0, 'rgba(255,179,71,0.55)');
  glow.addColorStop(0.5, 'rgba(255,120,40,0.18)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - 18, sy - 18, 8, sx, sy, STAR.radius * pulse);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.6, '#ffb347');
  body.addColorStop(1, '#ff7a1a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, STAR.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AURELIA', sx, sy + STAR.radius + 24);
}

function drawPlanet(ctx, planet, camera, time, scannedPulse) {
  const sx = planet.x - camera.x;
  const sy = planet.y - camera.y;
  if (sx < -220 || sx > GAME_CONFIG.viewWidth + 220 || sy < -220 || sy > GAME_CONFIG.viewHeight + 220) return;

  // Orbit guide ring around the sun, so the map reads as a system at a glance.
  ctx.strokeStyle = 'rgba(127,196,232,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(STAR.x - camera.x, STAR.y - camera.y, Math.hypot(planet.x - STAR.x, planet.y - STAR.y), 0, Math.PI * 2);
  ctx.stroke();

  if (planet.id === 'comet') {
    // Halcyon's glowing tail streams away from the sun.
    const tailAngle = Math.atan2(sy - (STAR.y - camera.y), sx - (STAR.x - camera.x));
    const tail = ctx.createLinearGradient(sx, sy, sx + Math.cos(tailAngle) * 130, sy + Math.sin(tailAngle) * 130);
    tail.addColorStop(0, 'rgba(184,241,255,0.55)');
    tail.addColorStop(1, 'rgba(184,241,255,0)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(tailAngle) * 130, sy + Math.sin(tailAngle) * 130);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  if (planet.ring) {
    ctx.strokeStyle = 'rgba(168,255,122,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, planet.radius * 1.55, planet.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(sx - planet.radius * 0.35, sy - planet.radius * 0.35, planet.radius * 0.1, sx, sy, planet.radius);
  grad.addColorStop(0, planet.accent);
  grad.addColorStop(0.45, planet.colour);
  grad.addColorStop(1, '#0a1226');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
  ctx.fill();

  // Surface markings: craters / seas / lava cracks, seeded per planet so they never move.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  const marks = planet.id.length * 3 + 5;
  for (let i = 0; i < marks; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const rr = planet.radius * (0.25 + ((i * 37) % 60) / 100);
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr, planet.radius * 0.09 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  if (planet.station) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx - 4, sy - planet.radius - 22, 8, 14);
  }

  // Scanned sites get a green tick ring; unscanned ones get a pulsing beacon ring.
  if (planet.scanned) {
    ctx.strokeStyle = '#7dffd4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7dffd4';
    ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', sx + planet.radius + 14, sy - planet.radius - 4);
  } else {
    const pulse = 0.45 + 0.35 * Math.sin(time * 0.004 + planet.x);
    ctx.strokeStyle = `rgba(255,209,102,${pulse})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), sx, sy + planet.radius + 26);
  ctx.fillStyle = '#9cc8e6';
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  ctx.fillText(planet.kind, sx, sy + planet.radius + 43);
}

function drawAsteroids(ctx, world, camera, time) {
  ctx.fillStyle = '#8a7a68';
  for (const rock of world.asteroids) {
    const sx = rock.x - camera.x;
    const sy = rock.y - camera.y;
    if (sx < -40 || sx > GAME_CONFIG.viewWidth + 40 || sy < -40 || sy > GAME_CONFIG.viewHeight + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.angle + time * 0.0002 * rock.spin);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = rock.r * (0.75 + ((i * 29) % 40) / 100);
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawShip(ctx, ship, camera, time) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);

  if (ship.thrusting) {
    const flicker = 16 + Math.random() * 12;
    const flame = ctx.createLinearGradient(0, 14, 0, 14 + flicker + 18);
    flame.addColorStop(0, '#ffe08a');
    flame.addColorStop(0.5, '#ff9a3d');
    flame.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 14);
    ctx.lineTo(0, 14 + flicker + 16);
    ctx.lineTo(6, 14);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a slim survey dart with cyan trim and a gold nose.
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#2ec4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, -8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Target line to the autopilot destination.
  if (ship.target) {
    ctx.strokeStyle = 'rgba(255,209,102,0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ship.target.x - camera.x, ship.target.y - camera.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawScanBeam(ctx, scanner, ship, camera) {
  if (!scanner.active || !scanner.target) return;
  const tx = scanner.target.x - camera.x;
  const ty = scanner.target.y - camera.y;
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const grad = ctx.createLinearGradient(sx, sy, tx, ty);
  grad.addColorStop(0, 'rgba(125,255,212,0.8)');
  grad.addColorStop(1, 'rgba(125,255,212,0.1)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  const angle = -Math.PI / 2 + scanner.progress * Math.PI * 2;
  ctx.strokeStyle = '#7dffd4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(tx, ty, scanner.target.radius + 20, -Math.PI / 2, angle);
  ctx.stroke();
  ctx.fillStyle = '#7dffd4';
  ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.round(scanner.progress * 100)}%`, tx, ty - scanner.target.radius - 32);
}

function drawMinimap(ctx, world, ship) {
  const w = 190;
  const h = 132;
  const x0 = GAME_CONFIG.viewWidth - w - 16;
  const y0 = GAME_CONFIG.viewHeight - h - 16;
  const sx = w / GAME_CONFIG.worldWidth;
  const sy = h / GAME_CONFIG.worldHeight;
  ctx.fillStyle = 'rgba(6,18,38,0.85)';
  ctx.strokeStyle = 'rgba(110,190,240,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(x0 + STAR.x * sx, y0 + STAR.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of world.planets) {
    ctx.fillStyle = planet.scanned ? '#7dffd4' : planet.colour;
    ctx.beginPath();
    ctx.arc(x0 + planet.x * sx, y0 + planet.y * sy, planet.station ? 4 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#2ec4ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x0 + ship.x * sx, y0 + ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7fc4e8';
  ctx.font = '10px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SYSTEM MAP', x0 + 8, y0 + 13);
}

export function renderFrame(ctx, state, time) {
  const { world, ship, scanner, camera } = state;
  updateCamera(camera, ship);
  drawStarfield(ctx, world, camera, time);
  drawSun(ctx, camera, time);
  for (const planet of world.planets) drawPlanet(ctx, planet, camera, time);
  drawAsteroids(ctx, world, camera, time);
  drawScanBeam(ctx, scanner, ship, camera);
  drawShip(ctx, ship, camera, time);
  drawMinimap(ctx, world, ship);
}
