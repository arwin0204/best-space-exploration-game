// Aurelia Drift — the survey ship: thrust, drift, fuel burn and collision with asteroids.
import { GAME_CONFIG } from './config.js';

export function createShip() {
  return {
    x: 1300, y: 560, // starts just below Kestrel Station
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose points up
    fuel: GAME_CONFIG.fuelMax,
    thrusting: false,
    target: null, // planet the autopilot is steering toward, or null
    invulnerableUntil: 0,
  };
}

export function resetShip(ship) {
  const fresh = createShip();
  Object.assign(ship, fresh);
}

// Steer the ship: keyboard thrust rotates and pushes the nose; mouse autopilot steers
// toward the clicked site; either way the ship keeps drifting (Newtonian feel).
export function updateShip(ship, input, dt, nowMs) {
  ship.thrusting = false;
  let ax = 0;
  let ay = 0;

  if (input.left) ship.angle -= 2.9 * dt;
  if (input.right) ship.angle += 2.9 * dt;

  const wantThrust = input.up || input.down || ship.target !== null;
  if (input.up) {
    ax += Math.cos(ship.angle) * GAME_CONFIG.thrustPower;
    ay += Math.sin(ship.angle) * GAME_CONFIG.thrustPower;
    ship.thrusting = true;
  }
  if (input.down) {
    ax -= Math.cos(ship.angle) * GAME_CONFIG.thrustPower * 0.55;
    ay -= Math.sin(ship.angle) * GAME_CONFIG.thrustPower * 0.55;
    ship.thrusting = true;
  }

  if (ship.target) {
    const dx = ship.target.x - ship.x;
    const dy = ship.target.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const arrive = ship.target.radius + 92;
    if (dist < arrive) {
      ship.target = null; // arrived: cut the autopilot, keep drifting
    } else {
      const desired = Math.atan2(dy, dx);
      let diff = desired - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
      const power = GAME_CONFIG.thrustPower * 0.85;
      ax += Math.cos(ship.angle) * power;
      ay += Math.sin(ship.angle) * power;
      ship.thrusting = true;
    }
  }

  if (wantThrust && ship.thrusting && ship.fuel > 0) {
    ship.fuel = Math.max(0, ship.fuel - GAME_CONFIG.thrustFuelPerSecond * dt);
  }
  if (ship.fuel <= 0) {
    ax = 0; ay = 0; ship.thrusting = false;
  }

  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const drag = Math.max(0, 1 - GAME_CONFIG.driftDamping * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > GAME_CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * GAME_CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * GAME_CONFIG.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft world edge: bounce back instead of flying off the map. The bounce keeps
  // some speed so it feels like a ricochet, not a wall stop.
  const margin = 40;
  if (ship.x < margin) { ship.x = margin; ship.vx = Math.abs(ship.vx) * 0.6; }
  if (ship.x > GAME_CONFIG.worldWidth - margin) { ship.x = GAME_CONFIG.worldWidth - margin; ship.vx = -Math.abs(ship.vx) * 0.6; }
  if (ship.y < margin) { ship.y = margin; ship.vy = Math.abs(ship.vy) * 0.6; }
  if (ship.y > GAME_CONFIG.worldHeight - margin) { ship.y = GAME_CONFIG.worldHeight - margin; ship.vy = -Math.abs(ship.vy) * 0.6; }

  return ship;
}

// Asteroid hits cost fuel and knock the ship; a short invulnerability window avoids double hits.
export function checkAsteroidHits(ship, asteroids, nowMs) {
  if (nowMs < ship.invulnerableUntil) return null;
  for (const rock of asteroids) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.r + 14) {
      ship.fuel = Math.max(0, ship.fuel - GAME_CONFIG.asteroidDamage);
      ship.vx = (ship.x - rock.x) / Math.max(1, d) * 190;
      ship.vy = (ship.y - rock.y) / Math.max(1, d) * 190;
      ship.invulnerableUntil = nowMs + 1200;
      return rock;
    }
  }
  return null;
}
