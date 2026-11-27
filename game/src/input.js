// Merpati Express — input: keyboard and mouse.
// One file, one job: it turns keys, mouse movement, the wheel and clicks into
// one small input object the flight model reads every step.

export const KEY_ENTER = 'Enter';
export const KEY_RESTART = 'KeyR';
export const KEY_PAUSE = 'KeyP';
export const KEY_MUTE = 'KeyM';
export const KEY_COCKPIT = 'KeyC';
export const KEY_FLAPS = 'KeyF';

/** A fresh input state: nothing pressed, mouse centred. */
export function createInput() {
  return {
    keys: new Set(),
    mouseX: 0.5,
    mouseActive: false,
    wheelDelta: 0,
    flapsToggle: false,
    pressed: new Set(),
  };
}

/** Read the keys the player holds into the flight-model input shape. */
export function readFlightInput(input) {
  const keys = input.keys;
  const bankKeys = (keys.has('ArrowLeft') || keys.has('KeyA') ? -1 : 0) + (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0);
  const pitchKeys = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) + (keys.has('ArrowDown') || keys.has('KeyS') ? -1 : 0);
  const throttleKeys = (keys.has('Equal') || keys.has('NumpadAdd') ? 1 : 0) + (keys.has('Minus') || keys.has('NumpadSubtract') ? -1 : 0);
  let bank = bankKeys;
  let pitch = pitchKeys;
  if (input.mouseActive) {
    bank = (input.mouseX - 0.5) * 2;
    pitch = Math.max(pitch, 0);
  }
  const throttleDelta = throttleKeys + input.wheelDelta;
  input.wheelDelta = 0;
  const flapsToggle = input.flapsToggle;
  input.flapsToggle = false;
  return { bank, pitch, throttleDelta, flapsToggle };
}

/** Attach keyboard and mouse listeners to `canvas`; returns a detach function. */
export function attachInput(canvas, input, callbacks) {
  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) {
      input.pressed.add(event.code);
      if (event.code === KEY_FLAPS) input.flapsToggle = true;
      if (callbacks.onKey) callbacks.onKey(event.code);
    }
    input.keys.add(event.code);
  }
  function onKeyUp(event) {
    input.keys.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) / rect.width;
    input.mouseActive = true;
  }
  function onWheel(event) {
    event.preventDefault();
    input.wheelDelta += event.deltaY < 0 ? 0.6 : -0.6;
  }
  function onMouseDown(event) {
    if (event.button === 0) input.flapsToggle = true;
    if (callbacks.onClick) callbacks.onClick(event);
  }
  function onMouseLeave() {
    input.mouseActive = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseleave', onMouseLeave);
  return function detachInput() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('mouseleave', onMouseLeave);
  };
}

/** True once when the key was pressed since the last check, then cleared. */
export function consumePress(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}
