// Aurelia Drift — the star system: the sun, planets, moons, the station, the asteroid belt
// and the background stars. All names, colours and flavour text are original to this game.
import { makeSeededRandom } from './config.js';

export const STAR = { x: 1300, y: 900, radius: 96, name: 'Aurelia', colour: '#ffb347' };

export function buildWorld(seed = 7) {
  const rand = makeSeededRandom(seed);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rand() * 2600,
      y: rand() * 1800,
      r: 0.6 + rand() * 1.7,
      twinkle: rand() * Math.PI * 2,
      colour: rand() < 0.12 ? '#ffd166' : rand() < 0.2 ? '#9fd8ff' : '#ffffff',
    });
  }

  // Eight survey sites: four planets, two moons, a derelict station and a comet.
  const planets = [
    {
      id: 'thalassa', name: 'Thalassa', kind: 'Ocean World', x: 430, y: 420, radius: 74,
      colour: '#2e86c1', accent: '#7dffd4', ring: false,
      resource: 'he3', yieldAmount: 22, score: 120,
      blurb: 'A blue ocean world. Helium-3 drifts in its high clouds — scoop it while the seas sing.',
      found: 'Thalassa’s clouds hold rich Helium-3. The oceans below glow with drifting light.',
      scanned: false,
    },
    {
      id: 'cinder', name: 'Cinder', kind: 'Volcanic World', x: 2080, y: 380, radius: 62,
      colour: '#c0392b', accent: '#ff9a3d', ring: false,
      resource: 'ti', yieldAmount: 26, score: 120,
      blurb: 'A scorched volcanic world. Titanium veins cool in its lava fields — mine them fast.',
      found: 'Cinder’s lava fields hide pure Titanium veins, cooling into harvestable seams.',
    },
    {
      id: 'verdis', name: 'Verdis', kind: 'Jungle World', x: 560, y: 1380, radius: 84,
      colour: '#27ae60', accent: '#a8ff7a', ring: true,
      resource: 'data', yieldAmount: 30, score: 140,
      blurb: 'A green jungle world under a thin ring. Ancient spores carry biological samples.',
      found: 'Verdis spores are alive with strange biology — a priceless sample for the archive.',
    },
    {
      id: 'kestrel-station', name: 'Kestrel Station', kind: 'Waystation', x: 1300, y: 300, radius: 46,
      colour: '#8e9bb0', accent: '#ffd166', ring: false, station: true,
      resource: 'fuel', yieldAmount: 0, score: 60,
      blurb: 'Home base. Dock here to refuel — the only fuel depot in the Aurelia system.',
      found: 'Kestrel Station refuelled the ship and shared its survey charts.',
    },
    {
      id: 'mira', name: 'Mira', kind: 'Ice Moon', x: 2240, y: 1330, radius: 44,
      colour: '#aed6f1', accent: '#eaf7ff', ring: false,
      resource: 'he3', yieldAmount: 18, score: 110,
      blurb: 'A frozen moon of pale ice. Helium-3 is trapped in its cracked glaciers.',
      found: 'Mira’s glaciers crack open to reveal frozen Helium-3 pockets.',
    },
    {
      id: 'ferra', name: 'Ferra', kind: 'Rust Moon', x: 950, y: 700, radius: 38,
      colour: '#b9773f', accent: '#ffb347', ring: false,
      resource: 'ti', yieldAmount: 20, score: 110,
      blurb: 'A small rust-red moon. Titanium dust coats its craters like orange snow.',
      found: 'Ferra’s craters are dusted with Titanium — easy pickings for a careful pilot.',
    },
    {
      id: 'wreck', name: 'The Lumen Wreck', kind: 'Derelict Ship', x: 1750, y: 1000, radius: 40,
      colour: '#7f8c8d', accent: '#ff6b5e', ring: false,
      resource: 'data', yieldAmount: 34, score: 160,
      blurb: 'A silent derelict adrift for decades. Its black box still holds survey data.',
      found: 'The Lumen Wreck’s black box survived! Decades of lost survey data recovered.',
    },
    {
      id: 'comet', name: 'Comet Halcyon', kind: 'Comet', x: 380, y: 950, radius: 30,
      colour: '#85c1e9', accent: '#b8f1ff', ring: false,
      resource: 'data', yieldAmount: 26, score: 150,
      blurb: 'A bright comet sweeping through the system. Its tail carries rare frozen samples.',
      found: 'Comet Halcyon’s tail yielded frozen samples older than the Aurelia system itself.',
    },
  ];

  // Every site starts unscanned; the scanner flips this when a scan completes.
  for (const planet of planets) planet.scanned = false;

  // Asteroid belt: a drifting ring of hazards between the inner worlds and the outer ones.
  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 560 + rand() * 170;
    asteroids.push({
      x: STAR.x + Math.cos(angle) * radius,
      y: STAR.y + Math.sin(angle) * radius * 0.78,
      r: 7 + rand() * 13,
      angle: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 0.9,
      speed: 6 + rand() * 10,
      orbit: radius,
      phase: angle,
    });
  }

  // Nebula puffs: soft coloured clouds that make the map read as deep space.
  const nebulae = [];
  const nebulaColours = ['rgba(90,40,160,0.20)', 'rgba(20,90,140,0.20)', 'rgba(160,50,90,0.16)', 'rgba(30,120,90,0.16)'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rand() * 2600, y: rand() * 1800,
      r: 180 + rand() * 260,
      colour: nebulaColours[i % nebulaColours.length],
    });
  }

  return { stars, planets, asteroids, nebulae };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
