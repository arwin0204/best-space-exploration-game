// Aurelia Drift — screenshot scenes: deterministic starting states for ?scene=.
// The game itself owns these presets, so every screenshot is a real render of real play:
// title shows the opening card, explore a busy mid-flight map, discover a scan landing,
// complete the finished catalogue. Seeded and fixed, so the same URL always shows the same frame.
import { GAME_CONFIG } from './config.js';
import { collectYield } from './resources.js';
import { addLogEntry, discoveryEntry } from './discovery-log.js';

function findPlanet(world, id) {
  return world.planets.find((planet) => planet.id === id);
}

function markDiscovered(state, id, clockLeft) {
  const planet = findPlanet(state.world, id);
  if (!planet || planet.scanned) return;
  planet.scanned = true;
  const yieldLine = collectYield(state.resources, planet);
  addLogEntry(state.log, discoveryEntry(planet, yieldLine), clockLeft);
}

export function applyScene(state, scene) {
  const { ship, world, resources, log } = state;
  if (scene === 'title') {
    state.phase = 'title';
    ship.x = 1300; ship.y = 560; ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
    state.camera.x = 660; state.camera.y = 160;
    state.timeLeft = GAME_CONFIG.missionSeconds;
    return;
  }
  if (scene === 'explore') {
    state.phase = 'playing';
    markDiscovered(state, 'thalassa', 242);
    markDiscovered(state, 'ferra', 226);
    markDiscovered(state, 'kestrel-station', 210);
    ship.x = 1180; ship.y = 820; ship.vx = 60; ship.vy = -30; ship.angle = -0.6;
    ship.target = findPlanet(world, 'verdis');
    ship.fuel = 71;
    state.timeLeft = 198;
    state.camera.x = 540; state.camera.y = 420;
    return;
  }
  if (scene === 'discover') {
    state.phase = 'playing';
    markDiscovered(state, 'thalassa', 242);
    markDiscovered(state, 'cinder', 226);
    markDiscovered(state, 'mira', 210);
    markDiscovered(state, 'ferra', 196);
    markDiscovered(state, 'verdis', 180);
    ship.x = 1780; ship.y = 940; ship.vx = 12; ship.vy = 6; ship.angle = 0.4;
    ship.fuel = 54;
    state.timeLeft = 162;
    state.camera.x = 1140; state.camera.y = 540;
    state.scanner.active = true;
    state.scanner.target = findPlanet(world, 'wreck');
    state.scanner.progress = 0.62;
    addLogEntry(state.log, 'Scanner locked on <b>The Lumen Wreck</b> — black box signal detected…', 162);
    return;
  }
  if (scene === 'complete') {
    state.phase = 'won';
    for (const planet of world.planets) markDiscovered(state, planet.id, 96);
    ship.x = 1300; ship.y = 560; ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2;
    ship.fuel = 38;
    state.timeLeft = 96;
    resources.score += GAME_CONFIG.winScoreBonus;
    state.camera.x = 660; state.camera.y = 160;
  }
}

export function sceneTitle(scene) {
  if (scene === 'explore') return 'EXPLORE';
  if (scene === 'discover') return 'DISCOVER';
  if (scene === 'complete') return 'COMPLETE';
  return 'TITLE';
}
