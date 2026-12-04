// Aurelia Drift — tuning constants. One place for every number that shapes how the game feels.
export const GAME_CONFIG = {
  worldWidth: 2600,
  worldHeight: 1800,
  viewWidth: 1280,
  viewHeight: 800,
  missionSeconds: 300, // 5:00 on the clock
  fuelMax: 100,
  thrustPower: 260, // px/s^2 of acceleration while thrusting
  thrustFuelPerSecond: 5.5,
  driftDamping: 0.12, // gentle drag so the ship never slides forever
  maxSpeed: 340,
  scanRange: 190, // px from a site's centre to scan it
  scanSeconds: 2.2, // how long a scan takes to complete
  dockRange: 120, // px from the station to refuel
  refuelPerSecond: 14,
  asteroidDamage: 9, // fuel lost on a rock hit
  totalSites: 8, // discoveries needed to complete the catalogue
  winScoreBonus: 500,
};

// Seeded random so ?scene= screenshots are deterministic frame for frame.
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function seededRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
