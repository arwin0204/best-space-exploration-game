// Aurelia Drift — the discovery log: every finding the survey records, newest first,
// capped so the panel stays readable. The log is what proves the exploration happened.
// Entries are HTML-safe by construction: only the game's own fixed strings go in.
export function createLog(maxEntries = 7) {
  return { entries: [], maxEntries };
}

export function resetLog(log) {
  log.entries = [];
}

// missionClockSeconds counts down from the mission length; format it as M:SS for the log.
export function formatClock(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function addLogEntry(log, text, clockSecondsLeft) {
  log.entries.unshift({ text, time: formatClock(clockSecondsLeft) });
  if (log.entries.length > log.maxEntries) log.entries.length = log.maxEntries;
  return log.entries[0];
}

export function discoveryEntry(planet, yieldLine) {
  return `<b>${planet.name}</b> — ${planet.found} ${yieldLine}`;
}
