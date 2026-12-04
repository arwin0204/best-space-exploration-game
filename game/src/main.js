// Aurelia Drift — main: the game loop, phases, clicks, scanning, win/lose and the HUD.
// Boot: build the world, wire input and audio, then run requestAnimationFrame forever.
import { GAME_CONFIG } from './config.js';
import { buildWorld, distance, STAR } from './world.js';
import { createShip, resetShip, updateShip, checkAsteroidHits } from './ship.js';
import { createResources, resetResources, collectYield, resourceLabel } from './resources.js';
import { createScanner, resetScanner, nearestScannableSite, startScan, updateScan } from './scan.js';
import { createLog, resetLog, addLogEntry, discoveryEntry, formatClock } from './discovery-log.js';
import { createCamera, renderFrame } from './render.js';
import {
  createAudio, playThrustSound, playScanSound, playDiscoverySound, playHitSound,
  playClickSound, playWinSound, playLoseSound, startAmbientPad, setAudioEnabled,
} from './audio.js';
import { createInput, bindInput } from './input.js';
import { applyScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const el = {
  fuel: document.getElementById('stat-fuel'),
  he3: document.getElementById('stat-he3'),
  ti: document.getElementById('stat-ti'),
  data: document.getElementById('stat-data'),
  score: document.getElementById('stat-score'),
  time: document.getElementById('stat-time'),
  progress: document.getElementById('obj-progress'),
  fill: document.getElementById('obj-fill'),
  logList: document.getElementById('log-list'),
  targetName: document.getElementById('target-name'),
  targetInfo: document.getElementById('target-info'),
  targetDist: document.getElementById('target-dist'),
  toast: document.getElementById('hud-toast'),
  overlay: document.getElementById('overlay'),
  overlayKicker: document.getElementById('overlay-kicker'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayBody: document.getElementById('overlay-body'),
  overlayStats: document.getElementById('overlay-stats'),
  overlayButton: document.getElementById('overlay-button'),
  status: document.getElementById('status'),
  btnScan: document.getElementById('btn-scan'),
  btnSound: document.getElementById('btn-sound'),
  btnRestart: document.getElementById('btn-restart'),
};

const state = {
  phase: 'title', // title | playing | won | lost
  world: buildWorld(7),
  ship: createShip(),
  resources: createResources(),
  scanner: createScanner(),
  log: createLog(7),
  camera: createCamera(),
  timeLeft: GAME_CONFIG.missionSeconds,
  elapsed: 0,
  toastUntil: 0,
  thrustSoundAt: 0,
};
const input = createInput();
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene') || params.get('shot') || '';

function showToast(message, ms = 2600) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  state.toastUntil = performance.now() + ms;
}

function showOverlay(kicker, title, body, statsHtml, buttonLabel) {
  el.overlayKicker.textContent = kicker;
  el.overlayTitle.textContent = title;
  el.overlayBody.innerHTML = body;
  el.overlayStats.innerHTML = statsHtml;
  el.overlayButton.textContent = buttonLabel;
  el.overlay.classList.remove('hidden');
}

function hideOverlay() {
  el.overlay.classList.add('hidden');
}

function statsHtml() {
  return `<div>DISCOVERED<b>${state.resources.discovered} / ${GAME_CONFIG.totalSites}</b></div>` +
    `<div>SCORE<b>${state.resources.score}</b></div>` +
    `<div>HELIUM-3<b>${state.resources.he3}</b></div>` +
    `<div>TITANIUM<b>${state.resources.ti}</b></div>` +
    `<div>SAMPLES<b>${state.resources.data}</b></div>`;
}

function showTitle() {
  state.phase = 'title';
  showOverlay(
    'AURELIA SYSTEM · SURVEY MISSION',
    'AURELIA DRIFT',
    'Pilot the survey ship <b>Kestrel-9</b> across the Aurelia star system. ' +
      'Scan all <b>8 sites</b> — ocean worlds, volcanic moons, a derelict wreck and a comet — ' +
      'before your fuel or your 5-minute window runs out. Asteroids hurt. ' +
      'Kestrel Station refuels you. Every discovery changes the route home.',
    statsHtml(),
    'LAUNCH SURVEY',
  );
}

function showEnd(won) {
  state.phase = won ? 'won' : 'lost';
  if (won) {
    playWinSound(audio);
    showOverlay(
      'CATALOGUE COMPLETE',
      'SYSTEM CHARTED!',
      'All 8 sites of the Aurelia system are in the archive. Helium-3, Titanium and the lost ' +
        'data of the Lumen Wreck are on their way home. The Kestrel-9 is a legend of the survey corps.',
      statsHtml(),
      'FLY AGAIN',
    );
  } else {
    playLoseSound(audio);
    const reason = state.timeLeft <= 0
      ? 'The 5-minute survey window closed with sites still uncharted.'
      : 'The tanks ran dry, adrift between the worlds.';
    showOverlay(
      'MISSION FAILED',
      'SURVEY INCOMPLETE',
      `${reason} The catalogue holds <b>${state.resources.discovered} of ${GAME_CONFIG.totalSites}</b> sites. ` +
        'Refuel at Kestrel Station, plan a tighter route, and fly again.',
      statsHtml(),
      'TRY AGAIN',
    );
  }
}

function restartGame() {
  state.world = buildWorld(7);
  resetShip(state.ship);
  resetResources(state.resources);
  resetScanner(state.scanner);
  resetLog(state.log);
  state.timeLeft = GAME_CONFIG.missionSeconds;
  state.elapsed = 0;
  state.phase = 'playing';
  hideOverlay();
  addLogEntry(state.log, 'Survey launched from <b>Kestrel Station</b>. 8 sites to catalogue — good hunting, pilot.', state.timeLeft);
  el.status.textContent = 'Survey launched. 8 sites to catalogue.';
  startAmbientPad(audio);
}

function tryScan() {
  if (state.phase !== 'playing' || state.scanner.active) return;
  const site = nearestScannableSite(state.ship, state.world.planets);
  if (!site) {
    showToast('NO SITE IN SCAN RANGE — FLY CLOSER');
    return;
  }
  startScan(state.scanner, site);
  playScanSound(audio);
  showToast(`SCANNING ${site.name.toUpperCase()}…`);
  el.status.textContent = `Scanning ${site.name}.`;
}

function handleClick() {
  if (state.phase !== 'playing') return;
  const click = input.clickedAt;
  if (!click) return;
  input.clickedAt = null;
  // Convert the click from screen pixels to world coordinates.
  const worldX = click.x + state.camera.x;
  const worldY = click.y + state.camera.y;

  // A click on a site sets course; a second click on the same site, already close, scans it.
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.world.planets) {
    const d = distance(worldX, worldY, planet.x, planet.y);
    if (d < planet.radius + 26 && d < bestDist) {
      best = planet;
      bestDist = d;
    }
  }
  if (!best) return;
  playClickSound(audio);
  const close = distance(state.ship.x, state.ship.y, best.x, best.y) - best.radius < GAME_CONFIG.scanRange;
  if (close && !best.scanned) {
    tryScan();
    return;
  }
  state.ship.target = best;
  showToast(`COURSE SET — ${best.name.toUpperCase()}`);
  el.targetName.textContent = best.name.toUpperCase();
  el.targetInfo.textContent = `${best.kind} — ${best.blurb}`;
}

function updateTargetPanel() {
  const target = state.ship.target;
  const near = nearestScannableSite(state.ship, state.world.planets);
  if (near) {
    el.targetName.textContent = `${near.name.toUpperCase()} — IN RANGE`;
    el.targetInfo.textContent = `${near.kind} — press SCAN or click the planet. ${near.scanned ? 'Already catalogued.' : near.blurb}`;
    el.targetDist.textContent = '';
    return;
  }
  if (target) {
    const d = Math.round(distance(state.ship.x, state.ship.y, target.x, target.y));
    el.targetName.textContent = target.name.toUpperCase();
    el.targetInfo.textContent = `${target.kind} — ${target.blurb}`;
    el.targetDist.textContent = `Distance: ${d} km · Fuel burn while thrusting`;
    return;
  }
  el.targetName.textContent = 'NO TARGET';
  el.targetInfo.textContent = 'Click a planet, moon or station to set course.';
  el.targetDist.textContent = '';
}

function renderLog() {
  el.logList.innerHTML = state.log.entries
    .map((entry) => `<li><span class="log-time">${entry.time}</span>${entry.text}</li>`)
    .join('');
}

function renderHud() {
  el.fuel.textContent = Math.round(state.ship.fuel);
  el.fuel.classList.toggle('low', state.ship.fuel < 25);
  el.he3.textContent = state.resources.he3;
  el.ti.textContent = state.resources.ti;
  el.data.textContent = state.resources.data;
  el.score.textContent = state.resources.score;
  el.time.textContent = formatClock(state.timeLeft);
  el.time.classList.toggle('low', state.timeLeft < 60);
  el.progress.textContent = `Discovered ${state.resources.discovered} / ${GAME_CONFIG.totalSites} sites`;
  el.fill.style.width = `${(state.resources.discovered / GAME_CONFIG.totalSites) * 100}%`;
  const near = nearestScannableSite(state.ship, state.world.planets);
  el.btnScan.disabled = state.phase !== 'playing' || !near || state.scanner.active;
  renderLog();
}

function dockAtStation(dt) {
  const station = state.world.planets.find((planet) => planet.station);
  if (!station) return;
  const d = distance(state.ship.x, state.ship.y, station.x, station.y) - station.radius;
  if (d < GAME_CONFIG.dockRange && state.ship.fuel < GAME_CONFIG.fuelMax) {
    state.ship.fuel = Math.min(GAME_CONFIG.fuelMax, state.ship.fuel + GAME_CONFIG.refuelPerSecond * dt);
    if (!station.scanned) {
      station.scanned = true;
      const yieldLine = collectYield(state.resources, station);
      addLogEntry(state.log, discoveryEntry(station, yieldLine), state.timeLeft);
      playDiscoverySound(audio);
      showToast('KESTREL STATION — REFUELLED & CHARTED');
    }
  }
}

function tick(now) {
  const dt = Math.min(0.05, (now - (tick.last ?? now)) / 1000 || 0.016);
  tick.last = now;

  // In a ?scene= screenshot the frame is frozen: the clock, the scan and the
  // asteroids hold still so the same URL always renders the same picture.
  if (state.phase === 'playing' && !scene) {
    state.elapsed += dt;
    state.timeLeft = Math.max(0, GAME_CONFIG.missionSeconds - state.elapsed);

    updateShip(state.ship, input, dt, now);
    if (state.ship.thrusting && now - state.thrustSoundAt > 260) {
      playThrustSound(audio);
      state.thrustSoundAt = now;
    }
    dockAtStation(dt);

    const scanResult = updateScan(state.scanner, state.ship, dt);
    if (scanResult && scanResult.status === 'complete') {
      const planet = scanResult.planet;
      const yieldLine = collectYield(state.resources, planet);
      addLogEntry(state.log, discoveryEntry(planet, yieldLine), state.timeLeft);
      playDiscoverySound(audio);
      showToast(`DISCOVERED — ${planet.name.toUpperCase()} · ${yieldLine.toUpperCase()}`);
      el.status.textContent = `Discovered ${planet.name}: ${yieldLine}.`;
      state.ship.target = null;
      if (state.resources.discovered >= GAME_CONFIG.totalSites) {
        state.resources.score += GAME_CONFIG.winScoreBonus;
        renderHud();
        renderFrame(ctx, state, now);
        showEnd(true);
        requestAnimationFrame(tick);
        return;
      }
    } else if (scanResult === 'cancelled') {
      showToast('SCAN LOST — DRIFTED OUT OF RANGE');
    }

    const hit = checkAsteroidHits(state.ship, state.world.asteroids, now);
    if (hit) {
      playHitSound(audio);
      showToast('ASTEROID STRIKE — FUEL -9');
      addLogEntry(state.log, 'Asteroid strike! Hull held, but the tanks took a hit.', state.timeLeft);
    }

    if (state.timeLeft <= 0 || state.ship.fuel <= 0) {
      renderHud();
      renderFrame(ctx, state, now);
      showEnd(false);
      requestAnimationFrame(tick);
      return;
    }
  }

  // Asteroids drift along their orbits while playing (frozen for ?scene= shots).
  if (!scene) {
    for (const rock of state.world.asteroids) {
      rock.phase += (rock.speed / rock.orbit) * dt;
      rock.x = STAR.x + Math.cos(rock.phase) * rock.orbit;
      rock.y = STAR.y + Math.sin(rock.phase) * rock.orbit * 0.78;
    }
  }

  if (state.toastUntil && now > state.toastUntil) {
    el.toast.classList.add('hidden');
    state.toastUntil = 0;
  }

  updateTargetPanel();
  renderHud();
  renderFrame(ctx, state, now);
  requestAnimationFrame(tick);
}

bindInput(input, canvas, {
  onScan: tryScan,
  onMute: () => {
    setAudioEnabled(audio, !audio.enabled);
    el.btnSound.textContent = audio.enabled ? 'SOUND: ON' : 'SOUND: OFF';
  },
  onRestart: () => { if (state.phase !== 'title') restartGame(); },
  onConfirm: () => { if (state.phase === 'title' || state.phase === 'won' || state.phase === 'lost') restartGame(); },
  onClick: handleClick,
});

el.overlayButton.addEventListener('click', () => {
  playClickSound(audio);
  restartGame();
});
el.btnScan.addEventListener('click', tryScan);
el.btnSound.addEventListener('click', () => {
  setAudioEnabled(audio, !audio.enabled);
  el.btnSound.textContent = audio.enabled ? 'SOUND: ON' : 'SOUND: OFF';
});
el.btnRestart.addEventListener('click', restartGame);

// Deterministic screenshot scenes take over before the first frame.
if (scene) {
  applyScene(state, scene);
  if (scene === 'complete') {
    showOverlay(
      'CATALOGUE COMPLETE',
      'SYSTEM CHARTED!',
      'All 8 sites of the Aurelia system are in the archive. Helium-3, Titanium and the lost ' +
        'data of the Lumen Wreck are on their way home. The Kestrel-9 is a legend of the survey corps.',
      statsHtml(),
      'FLY AGAIN',
    );
  } else if (scene === 'title') {
    showTitle();
  } else {
    hideOverlay();
  }
  renderHud();
  renderFrame(ctx, state, performance.now());
  requestAnimationFrame(tick);
} else {
  showTitle();
  renderHud();
  renderFrame(ctx, state, performance.now());
  requestAnimationFrame(tick);
}
