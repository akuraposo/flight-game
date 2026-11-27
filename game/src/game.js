// Merpati Express — the game loop: screens, keys, time and drawing.
// One file, one job: it owns the canvas, steps the sortie, answers the keys
// and paints the world, the HUD and the screens, frame after frame.

import { VIEW, STEP } from './config.js';
import { drawWorld } from './render.js';
import {
  drawHud,
  drawTitleScreen,
  drawPauseScreen,
  drawEndScreen,
} from './hud.js';
import {
  createGameState,
  resetSortie,
  stepGame,
  advanceAfterEnd,
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_OVER,
} from './missions.js';
import { createInput, attachInput, readFlightInput, consumePress } from './input.js';
import { createSoundBoard, startAudio, updateEngineSound } from './audio.js';
import { stageShot } from './shots.js';

/** Start the game on `canvas`; returns the state for the screenshot scenes. */
export function startGame(canvas, shotName) {
  const ctx = canvas.getContext('2d');
  const state = createGameState();
  const input = createInput();
  const sound = createSoundBoard();
  let shot = null;
  if (shotName) shot = stageShot(shotName, state, sound);

  attachInput(canvas, input, {
    onKey: () => startAudio(sound),
    onClick: () => startAudio(sound),
  });

  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    handleKeys(state, input, sound);
    if (state.screen === SCREEN_PLAY && !state.paused) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        stepGame(state, readFlightInput(input), sound, STEP);
        accumulator -= STEP;
        if (state.screen !== SCREEN_PLAY) break;
      }
    }
    updateEngineSound(sound, state.plane.throttle, state.plane.speed, state.plane.airborne);
    paint(ctx, state, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { state, shot };
}

/** Keys that work on every screen: start, pause, restart, mute, cockpit. */
function handleKeys(state, input, sound) {
  if (consumePress(input, 'KeyM')) sound.muted = !sound.muted;
  if (consumePress(input, 'KeyC')) state.cockpit = !state.cockpit;
  if (state.screen === SCREEN_TITLE) {
    if (consumePress(input, 'Digit1')) resetSortie(state, 0);
    if (consumePress(input, 'Digit2')) resetSortie(state, 1);
    if (consumePress(input, 'Digit3')) resetSortie(state, 2);
    if (consumePress(input, 'Enter')) {
      state.screen = SCREEN_PLAY;
      state.time = 0;
    }
    return;
  }
  if (state.screen === SCREEN_PLAY) {
    if (consumePress(input, 'KeyP')) state.paused = !state.paused;
    if (consumePress(input, 'KeyR')) {
      resetSortie(state, state.sortieIndex);
      state.paused = false;
    }
    return;
  }
  if (state.screen === SCREEN_OVER) {
    if (consumePress(input, 'Enter')) advanceAfterEnd(state);
    if (consumePress(input, 'KeyR')) {
      resetSortie(state, state.sortieIndex);
      state.screen = SCREEN_PLAY;
    }
  }
}

/** Paint one frame: the world, then the HUD, then the screen on top. */
function paint(ctx, state, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, state, time);
  if (state.screen === SCREEN_TITLE) {
    drawTitleScreen(ctx, state, time);
    return;
  }
  drawHud(ctx, state, time);
  if (state.paused && state.screen === SCREEN_PLAY) drawPauseScreen(ctx, state);
  if (state.screen === SCREEN_OVER) drawEndScreen(ctx, state);
}
