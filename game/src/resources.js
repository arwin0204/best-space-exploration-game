// Aurelia Drift — resources: what the survey collects and what it is worth.
// Helium-3 and Titanium are cargo; Samples are catalogue data; Score is the pilot's rank.
export function createResources() {
  return { he3: 0, ti: 0, data: 0, score: 0, discovered: 0 };
}

export function resetResources(resources) {
  resources.he3 = 0;
  resources.ti = 0;
  resources.data = 0;
  resources.score = 0;
  resources.discovered = 0;
}

// Bank one site's yield into the cargo hold. Returns a human-readable summary line.
export function collectYield(resources, planet) {
  let line = '';
  if (planet.resource === 'he3') {
    resources.he3 += planet.yieldAmount;
    line = `+${planet.yieldAmount} Helium-3`;
  } else if (planet.resource === 'ti') {
    resources.ti += planet.yieldAmount;
    line = `+${planet.yieldAmount} Titanium`;
  } else if (planet.resource === 'data') {
    resources.data += planet.yieldAmount;
    line = `+${planet.yieldAmount} Samples`;
  } else if (planet.resource === 'fuel') {
    line = 'Refuelled at Kestrel Station';
  }
  resources.score += planet.score;
  resources.discovered += 1;
  return line;
}

export function resourceLabel(resource) {
  if (resource === 'he3') return 'Helium-3';
  if (resource === 'ti') return 'Titanium';
  if (resource === 'data') return 'Samples';
  return 'Fuel';
}

// Total cargo units hauled home — the pilot's haul, shown on the end screen.
export function totalCargo(resources) {
  return resources.he3 + resources.ti + resources.data;
}
