// Aurelia Drift — input: keyboard thrust and mouse course-setting.
// WASD/arrows steer and thrust; a click picks a site to fly to, or scans when already close.
import { GAME_CONFIG } from './config.js';

export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    clickedAt: null, // {x, y} in canvas pixels, consumed by main.js
  };
}

// WASD steers and thrusts; S is the scan key (down-thrust is ArrowDown only),
// so one key never has to do two jobs at once.
const KEY_MAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function bindInput(input, canvas, callbacks) {
  window.addEventListener('keydown', (event) => {
    const field = KEY_MAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyS' && callbacks.onScan) callbacks.onScan();
    if (event.code === 'KeyM' && callbacks.onMute) callbacks.onMute();
    if (event.code === 'KeyR' && callbacks.onRestart) callbacks.onRestart();
    if (event.code === 'Enter' && callbacks.onConfirm) callbacks.onConfirm();
  });
  window.addEventListener('keyup', (event) => {
    const field = KEY_MAP[event.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = GAME_CONFIG.viewWidth / rect.width;
    const scaleY = GAME_CONFIG.viewHeight / rect.height;
    input.clickedAt = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
    if (callbacks.onClick) callbacks.onClick();
  });
}
