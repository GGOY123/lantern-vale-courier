// Lantern Vale — keyboard and mouse input: WASD movement keys, mouse-drag
// camera orbit, wheel zoom, and one-shot action keys queued for main.js.

export const keys = new Set();
export const actions = [];       // 'mount' | 'jump' | 'map' | 'pause' | 'reset' | 'mute' | 'start'
export const mouse = { dragging: false, dx: 0, dy: 0, wheel: 0 };

const ACTION_KEYS = {
  KeyE: 'mount', Space: 'jump', KeyM: 'map', KeyP: 'pause',
  KeyR: 'reset', KeyN: 'mute', Enter: 'start',
};

export function initInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    const action = ACTION_KEYS[event.code];
    if (action) actions.push(action);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (event) => {
    mouse.dragging = true;
    mouse.lastX = event.clientX;
    mouse.lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!mouse.dragging) return;
    mouse.dx += event.clientX - mouse.lastX;
    mouse.dy += event.clientY - mouse.lastY;
    mouse.lastX = event.clientX;
    mouse.lastY = event.clientY;
  });
  const endDrag = () => { mouse.dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (event) => {
    mouse.wheel += Math.sign(event.deltaY);
    event.preventDefault();
  }, { passive: false });
}

// Movement intent in camera space: forward/strafe each in [-1, 1].
export function moveIntent() {
  let forward = 0, strafe = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
  return { forward, strafe, sprint: keys.has('ShiftLeft') || keys.has('ShiftRight') };
}

export function drainActions() {
  return actions.splice(0, actions.length);
}

export function drainMouse() {
  const out = { dx: mouse.dx, dy: mouse.dy, wheel: mouse.wheel };
  mouse.dx = 0; mouse.dy = 0; mouse.wheel = 0;
  return out;
}
