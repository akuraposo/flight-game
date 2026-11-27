// Merpati Express — screenshot scenes behind ?shot=start|play|end.
// One file, one job: each scene plays the real rules forward from a fresh
// world for a fixed time, steered by a simple autopilot, so the frame is what
// a short flight really looks like and the same seed always gives the same frame.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, resetSortie, stepGame } from './missions.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 420;
const SAMPLE = 1 / 30;

/**
 * The autopilot: bank toward the next ring (or the runway when the rings are
 * done), pitch toward its height, and hold a cruise throttle.
 */
export function autopilotInput(state) {
  const plane = state.plane;
  const ring = state.rings[state.nextRing];
  let targetX = 0;
  let targetY = 120;
  let targetZ = 8300;
  if (ring) {
    targetX = ring.x;
    targetY = ring.y;
    targetZ = ring.z;
  }
  const dz = Math.max(60, targetZ - plane.z);
  const desiredHeading = (Math.atan2(targetX - plane.x, dz) * 180) / Math.PI;
  let headingError = desiredHeading - plane.heading;
  while (headingError > 180) headingError -= 360;
  while (headingError < -180) headingError += 360;
  const bank = Math.max(-1, Math.min(1, headingError / 18));
  const heightError = targetY - plane.altitude;
  let pitch = Math.max(-1, Math.min(1, heightError / 60));
  let throttleDelta = 0;
  if (plane.throttle < 0.72) throttleDelta = 1;
  else if (plane.throttle > 0.78) throttleDelta = -1;
  // On final approach: slow down, drop the flaps, aim for the numbers.
  if (!ring && plane.z > 7600) {
    throttleDelta = plane.speed > 42 ? -1 : 0;
    if (plane.altitude < 60) pitch = Math.max(-1, Math.min(1, (12 - plane.altitude) / 30));
  }
  return { bank, pitch, throttleDelta, flapsToggle: false };
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, state, sound) {
  const silent = { ...sound, started: false, muted: true };
  resetSortie(state, 0);
  if (name !== 'play' && name !== 'end') {
    state.screen = SCREEN_PLAY;
    for (let elapsed = 0; elapsed < START_SECONDS; elapsed += SAMPLE) {
      stepGame(state, autopilotInput(state), silent, SAMPLE);
      if (state.screen !== SCREEN_PLAY) break;
    }
    state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE };
  }
  state.screen = SCREEN_PLAY;
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let elapsed = 0; elapsed < limit; elapsed += SAMPLE) {
    if (state.screen !== SCREEN_PLAY) break;
    stepGame(state, autopilotInput(state), silent, SAMPLE);
  }
  return { screen: state.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}
