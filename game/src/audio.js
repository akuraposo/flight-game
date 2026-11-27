// Merpati Express — sound: everything synthesised, nothing downloaded.
// One file, one job: a WebAudio engine hum that follows the throttle, a chime
// for each ring, a thud for a crash and a little fanfare for a landing.

/** A sound board; silent until the player first presses a key or clicks. */
export function createSoundBoard() {
  return {
    context: null,
    engine: null,
    engineGain: null,
    muted: false,
    started: false,
  };
}

/** Start the audio graph on the player's first gesture; safe to call twice. */
export function startAudio(board) {
  if (board.started) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    board.context = context;
    const oscillator = context.createOscillator();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 55;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = context.createGain();
    gain.gain.value = 0.0;
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    board.engine = oscillator;
    board.engineGain = gain;
    board.started = true;
  } catch (error) {
    board.started = false;
  }
}

/** Follow the throttle and speed with the engine's pitch and volume. */
export function updateEngineSound(board, throttle, speed, airborne) {
  if (!board.started || !board.context || board.muted) return;
  const target = airborne ? 0.045 + throttle * 0.05 : 0.02 + throttle * 0.03;
  board.engineGain.gain.setTargetAtTime(target, board.context.currentTime, 0.1);
  board.engine.frequency.setTargetAtTime(52 + throttle * 46 + speed * 0.35, board.context.currentTime, 0.1);
}

/** Play one short tone: the building block of the chime and the fanfare. */
export function playTone(board, frequency, startAt, duration, type, volume) {
  if (!board.started || !board.context || board.muted) return;
  try {
    const oscillator = board.context.createOscillator();
    oscillator.type = type || 'sine';
    oscillator.frequency.value = frequency;
    const gain = board.context.createGain();
    gain.gain.setValueAtTime(0.0001, board.context.currentTime + startAt);
    gain.gain.exponentialRampToValueAtTime(volume || 0.16, board.context.currentTime + startAt + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, board.context.currentTime + startAt + duration);
    oscillator.connect(gain);
    gain.connect(board.context.destination);
    oscillator.start(board.context.currentTime + startAt);
    oscillator.stop(board.context.currentTime + startAt + duration + 0.05);
  } catch (error) {
    // A missing audio device never stops the game.
  }
}

/** Two bright notes when the plane threads a ring. */
export function playRingChime(board) {
  playTone(board, 880, 0, 0.22, 'sine', 0.2);
  playTone(board, 1318, 0.09, 0.3, 'sine', 0.16);
}

/** A low thud when the plane hits the ground or the sea. */
export function playCrashThud(board) {
  playTone(board, 70, 0, 0.5, 'triangle', 0.3);
  playTone(board, 48, 0.08, 0.6, 'sine', 0.26);
}

/** A short rising fanfare when the wheels touch the runway. */
export function playLandingFanfare(board) {
  playTone(board, 523, 0, 0.18, 'triangle', 0.18);
  playTone(board, 659, 0.14, 0.18, 'triangle', 0.18);
  playTone(board, 784, 0.28, 0.34, 'triangle', 0.2);
}
