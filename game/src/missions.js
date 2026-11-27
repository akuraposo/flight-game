// Merpati Express — missions: sorties, rings, scoring, winning and losing.
// One file, one job: it owns the game state, flies the sortie forward one step,
// and decides when a ring is flown, a sortie is won, or the flight is over.

import { SORTIES, SCORE, RING, FUEL, RUNWAY } from './config.js';
import { createAircraft, stepAircraft, EVENT_CRASHED, EVENT_DITCHED, EVENT_LANDED, EVENT_NONE } from './aircraft.js';
import { playRingChime, playCrashThud, playLandingFanfare } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

/** A fresh game: title screen, first sortie, best score from storage. */
export function createGameState() {
  const state = {
    screen: SCREEN_TITLE,
    sortieIndex: 0,
    sortie: SORTIES[0],
    rings: [],
    nextRing: 0,
    plane: createAircraft(),
    score: 0,
    best: 0,
    time: 0,
    message: '',
    messageUntil: 0,
    messageColour: '#ffe9a8',
    outcome: '',
    endTitle: '',
    endLine: '',
    endHint: '',
    landingBonus: 0,
    cockpit: false,
    paused: false,
  };
  try {
    state.best = Number(window.localStorage.getItem('merpati-best') || 0) || 0;
  } catch (error) {
    state.best = 0;
  }
  resetSortie(state, 0);
  return state;
}

/** Set the game up for sortie `index`, keeping the running score. */
export function resetSortie(state, index) {
  state.sortieIndex = index;
  state.sortie = SORTIES[index];
  state.rings = state.sortie.rings.map((ring) => ({ ...ring, passed: false }));
  state.nextRing = 0;
  state.plane = createAircraft();
  state.time = 0;
  state.landingBonus = 0;
  state.outcome = '';
  showMessage(state, state.sortie.brief, 5, '#ffe9a8');
}

/** Show a centre message for `seconds` seconds. */
export function showMessage(state, text, seconds, colour) {
  state.message = text;
  state.messageUntil = state.time + seconds;
  state.messageColour = colour || '#ffe9a8';
}

/**
 * Fly one step of the sortie. Returns true while the sortie is still flying.
 * Handles rings, landing, crashing, ditching and running out of fuel.
 */
export function stepGame(state, input, sound, dt) {
  if (state.screen !== SCREEN_PLAY || state.paused) return true;
  state.time += dt;
  const plane = state.plane;
  const event = stepAircraft(plane, input, state.sortie.wind, dt);
  checkNextRing(state, sound);
  if (event === EVENT_LANDED) return finishLanding(state, sound);
  if (event === EVENT_CRASHED) return finishFlight(state, sound, 'crashed');
  if (event === EVENT_DITCHED) return finishFlight(state, sound, 'ditched');
  if (plane.fuel <= 0 && plane.altitude <= 0.5 && !plane.airborne && plane.speed < 8) {
    return finishFlight(state, sound, 'fuel');
  }
  if (plane.z > RUNWAY.zEnd + 400) return finishFlight(state, sound, 'overshot');
  return true;
}

/** The next ring counts when the plane passes within its circle. */
function checkNextRing(state, sound) {
  const ring = state.rings[state.nextRing];
  if (!ring) return;
  const plane = state.plane;
  const dx = plane.x - ring.x;
  const dy = plane.altitude - ring.y;
  const dz = plane.z - ring.z;
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (distance < RING.radius + 6) {
    ring.passed = true;
    state.nextRing += 1;
    state.score += SCORE.ring;
    plane.fuel = Math.min(100, plane.fuel + FUEL.ringBonus);
    playRingChime(sound);
    if (state.nextRing >= state.rings.length) {
      showMessage(state, 'ALL RINGS FLOWN — LAND ON RUNWAY 09', 6, '#7CFC9A');
    } else {
      showMessage(state, `RING ${state.nextRing} +${SCORE.ring}  ·  FUEL +${FUEL.ringBonus}%`, 2.5, '#7CFC9A');
    }
  }
}

/** A good landing: score it, then the next sortie or the final win. */
function finishLanding(state, sound) {
  const plane = state.plane;
  playLandingFanfare(sound);
  const gentle = plane.verticalSpeed >= -2 && plane.speed < 38;
  state.landingBonus = SCORE.landing + (gentle ? SCORE.perfectLanding : 0);
  state.score += state.landingBonus;
  if (state.nextRing < state.rings.length) {
    // Landed early with rings unflown: the sortie counts, the rings do not.
    state.outcome = 'landed';
    state.endTitle = 'LANDED — SORTIE INCOMPLETE';
    state.endLine = `You landed with ${state.rings.length - state.nextRing} ring(s) still unflown.`;
    state.endHint = 'Press ENTER to fly the sortie again · R to restart';
    endGame(state);
    return false;
  }
  state.score += SCORE.sortieBonus;
  if (state.sortieIndex + 1 < SORTIES.length) {
    state.outcome = 'landed';
    state.endTitle = `SORTIE ${state.sortieIndex + 1} COMPLETE`;
    state.endLine = 'A clean landing. The next sortie is waiting on the ramp.';
    state.endHint = 'Press ENTER for the next sortie';
    endGame(state);
    return false;
  }
  state.outcome = 'complete';
  state.endTitle = 'ALL MAIL DELIVERED!';
  state.endLine = 'Three sorties, every ring, three landings. The islands are yours, captain.';
  state.endHint = 'Press ENTER to fly again';
  endGame(state);
  return false;
}

/** A flight that ends badly: crash, ditch, fuel or overshoot. */
function finishFlight(state, sound, reason) {
  playCrashThud(sound);
  state.outcome = reason;
  if (reason === 'crashed') {
    state.endTitle = 'CRASHED';
    state.endLine = 'The hills are higher than they look. Walk away, learn, fly again.';
  } else if (reason === 'ditched') {
    state.endTitle = 'DITCHED IN THE SEA';
    state.endLine = 'The mail got wet, but you are floating. The rescue boat is on its way.';
  } else if (reason === 'fuel') {
    state.endTitle = 'OUT OF FUEL';
    state.endLine = 'The tank ran dry on the ground. Rings give fuel — fly them.';
  } else {
    state.endTitle = 'OVERSHOT THE FIELD';
    state.endLine = 'You flew past runway 09. Turn around sooner next time.';
  }
  state.endHint = 'Press ENTER to try again · R to restart';
  endGame(state);
  return false;
}

function endGame(state) {
  state.screen = SCREEN_OVER;
  if (state.score > state.best) {
    state.best = state.score;
    try {
      window.localStorage.setItem('merpati-best', String(state.best));
    } catch (error) {
      // A private window never keeps the best score, and that is fine.
    }
  }
}

/** What ENTER does on the end screen: next sortie, retry, or fly again. */
export function advanceAfterEnd(state) {
  if (state.outcome === 'complete') {
    state.score = 0;
    resetSortie(state, 0);
    state.screen = SCREEN_PLAY;
    return;
  }
  if (state.outcome === 'landed' && state.nextRing >= state.rings.length && state.sortieIndex + 1 < SORTIES.length) {
    resetSortie(state, state.sortieIndex + 1);
    state.screen = SCREEN_PLAY;
    return;
  }
  resetSortie(state, state.sortieIndex);
  state.screen = SCREEN_PLAY;
}
