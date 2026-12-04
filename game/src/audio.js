// Aurelia Drift — sound: tiny WebAudio bleeps and a slow ambient pad, all synthesized.
// No audio files, no network: every sound is an oscillator built at run time.
// The pad starts on the first user gesture (restart/launch), per browser autoplay rules.
export function createAudio() {
  return {
    context: null,
    enabled: true,
    padNodes: null,
  };
}

function ensureContext(audio) {
  if (audio.context) return audio.context;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audio.context = new Ctor();
  return audio.context;
}

function blip(audio, frequency, duration, type, volume, slideTo) {
  if (!audio.enabled) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.05);
}

export function playThrustSound(audio) {
  blip(audio, 90, 0.18, 'sawtooth', 0.045, 70);
}

export function playScanSound(audio) {
  blip(audio, 660, 0.35, 'sine', 0.08, 1320);
}

export function playDiscoverySound(audio) {
  blip(audio, 523, 0.16, 'triangle', 0.12);
  setTimeout(() => blip(audio, 784, 0.22, 'triangle', 0.12), 130);
  setTimeout(() => blip(audio, 1046, 0.3, 'triangle', 0.1), 280);
}

export function playHitSound(audio) {
  blip(audio, 160, 0.25, 'square', 0.1, 60);
}

export function playClickSound(audio) {
  blip(audio, 880, 0.07, 'sine', 0.06);
}

export function playWinSound(audio) {
  [523, 659, 784, 1046, 1318].forEach((freq, i) => {
    setTimeout(() => blip(audio, freq, 0.35, 'triangle', 0.11), i * 150);
  });
}

export function playLoseSound(audio) {
  [392, 330, 262, 196].forEach((freq, i) => {
    setTimeout(() => blip(audio, freq, 0.4, 'sine', 0.09), i * 180);
  });
}

// A quiet two-note ambient pad that loops while the game runs.
export function startAmbientPad(audio) {
  if (!audio.enabled) return;
  const ctx = ensureContext(audio);
  if (!ctx || audio.padNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  gain.connect(ctx.destination);
  const oscA = ctx.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.value = 110;
  const oscB = ctx.createOscillator();
  oscB.type = 'sine';
  oscB.frequency.value = 164.8;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  oscA.connect(gain);
  oscB.connect(gain);
  oscA.start();
  oscB.start();
  lfo.start();
  audio.padNodes = { oscA, oscB, lfo, gain };
}

export function setAudioEnabled(audio, enabled) {
  audio.enabled = enabled;
  if (!enabled && audio.padNodes) {
    try { audio.padNodes.gain.gain.value = 0; } catch (e) { /* pad already stopped */ }
  } else if (enabled && audio.padNodes) {
    try { audio.padNodes.gain.gain.value = 0.035; } catch (e) { /* pad already stopped */ }
  }
}
