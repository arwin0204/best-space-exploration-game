// Aurelia Drift — scanning: get close, hold the scan, and the site answers with a discovery.
// A scan takes a couple of seconds and only works inside scan range; drifting away cancels it.
// Scanning is the heart of the game: it is the only way a site joins the catalogue.
import { GAME_CONFIG } from './config.js';
import { distance } from './world.js';

export function createScanner() {
  return {
    active: false,
    target: null, // planet being scanned
    progress: 0, // 0..1
    done: false,
  };
}

export function resetScanner(scanner) {
  scanner.active = false;
  scanner.target = null;
  scanner.progress = 0;
  scanner.done = false;
}

// Find the nearest unscanned site inside scan range of the ship.
export function nearestScannableSite(ship, planets) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of planets) {
    if (planet.scanned) continue;
    const d = distance(ship.x, ship.y, planet.x, planet.y) - planet.radius;
    if (d < GAME_CONFIG.scanRange && d < bestDist) {
      best = planet;
      bestDist = d;
    }
  }
  return best;
}

export function startScan(scanner, planet) {
  scanner.active = true;
  scanner.target = planet;
  scanner.progress = 0;
  scanner.done = false;
}

export function cancelScan(scanner) {
  scanner.active = false;
  scanner.target = null;
  scanner.progress = 0;
}

// Advance the scan; returns 'complete' when it finishes, 'cancelled' if the ship drifted
// out of range, or 'scanning' while it is still running.
export function updateScan(scanner, ship, dt) {
  if (!scanner.active || !scanner.target) return 'idle';
  const d = distance(ship.x, ship.y, scanner.target.x, scanner.target.y) - scanner.target.radius;
  if (d > GAME_CONFIG.scanRange + 40) {
    cancelScan(scanner);
    return 'cancelled';
  }
  scanner.progress += dt / GAME_CONFIG.scanSeconds;
  if (scanner.progress >= 1) {
    scanner.target.scanned = true;
    const finished = scanner.target;
    scanner.active = false;
    scanner.target = null;
    scanner.progress = 0;
    scanner.done = true;
    return { status: 'complete', planet: finished };
  }
  return 'scanning';
}
