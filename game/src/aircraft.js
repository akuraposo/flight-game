// Merpati Express — the aircraft: how it flies and how it looks.
// One file, one job: the flight model (throttle, bank, pitch, stall, wind) and
// the chase-view drawing of the little red-and-cream courier plane.

import { PLANE, FUEL, RUNWAY, START_STRIP } from './config.js';
import { terrainHeightAt, overRunway } from './terrain.js';

export const EVENT_NONE = 0;
export const EVENT_CRASHED = 1;
export const EVENT_DITCHED = 2;
export const EVENT_LANDED = 4;

/** A fresh aircraft at the start of a sortie, sitting on the home strip. */
export function createAircraft() {
  return {
    x: 0,
    z: START_STRIP.zStart + 120,
    altitude: 0,
    speed: 0,
    heading: 0,
    pitch: 0,
    bank: 0,
    throttle: 0,
    fuel: FUEL.start,
    damage: 0,
    flaps: false,
    airborne: false,
    verticalSpeed: 0,
    propAngle: 0,
  };
}

/**
 * Fly the aircraft one step. `input` carries bank (-1..1), pitch (-1..1),
 * throttleDelta (-1..1) and flapsToggle; `wind` is the sortie crosswind in m/s.
 * Returns an event flag: crashed, ditched, landed, or none.
 */
export function stepAircraft(plane, input, wind, dt) {
  plane.throttle = clamp(plane.throttle + input.throttleDelta * 0.55 * dt, 0, 1);
  if (input.flapsToggle) plane.flaps = !plane.flaps;

  const targetBank = input.bank * PLANE.maxBank;
  plane.bank += clamp(targetBank - plane.bank, -PLANE.bankRate * dt, PLANE.bankRate * dt);
  const targetPitch = input.pitch * PLANE.maxPitch;
  plane.pitch += clamp(targetPitch - plane.pitch, -PLANE.pitchRate * dt, PLANE.pitchRate * dt);

  const flapDrag = plane.flaps ? 0.82 : 1;
  const targetSpeed = (PLANE.minSpeed + plane.throttle * (PLANE.maxSpeed - PLANE.minSpeed)) * flapDrag;
  const accel = plane.speed < targetSpeed ? 14 : 9;
  plane.speed += clamp(targetSpeed - plane.speed, -accel * dt, accel * dt);

  // The bank turns the nose; the turn tightens with speed.
  const turnRate = (plane.bank / PLANE.maxBank) * (plane.speed / PLANE.maxSpeed) * 26;
  plane.heading += turnRate * dt;
  if (plane.heading > 180) plane.heading -= 360;
  if (plane.heading < -180) plane.heading += 360;

  // Below flying speed the wing gives up and the nose drops; with no fuel the
  // plane can only glide down, never climb.
  let pitch = plane.pitch;
  if (plane.speed < PLANE.stallSpeed && plane.airborne) pitch = -9;
  if (plane.fuel <= 0 && plane.airborne) pitch = Math.min(pitch, -4);
  const climb = plane.speed * Math.sin((pitch * Math.PI) / 180);
  plane.verticalSpeed = climb;
  plane.altitude = Math.max(0, plane.altitude + climb * dt);

  const headingRad = (plane.heading * Math.PI) / 180;
  const forward = plane.speed * dt;
  plane.z += Math.cos(headingRad) * forward;
  plane.x += Math.sin(headingRad) * forward + wind * dt * 0.35;
  plane.propAngle += plane.speed * dt * 0.9;

  // Lift-off: the wheels leave the ground once the wing is flying.
  if (!plane.airborne && plane.speed > 34 && plane.pitch > 2) plane.airborne = true;
  if (!plane.airborne) plane.altitude = 0;
  // Rolling off the end of the home strip still on the ground means the sea.
  if (!plane.airborne && plane.z > START_STRIP.zEnd + 10) return EVENT_DITCHED;

  // Fuel burns with the throttle; an empty tank means a glide, not a fall.
  plane.fuel = Math.max(0, plane.fuel - (FUEL.idleBurn + plane.throttle * FUEL.fullBurn) * dt);
  if (plane.fuel <= 0 && plane.throttle > 0) plane.throttle = 0;

  // Overspeed shakes the airframe apart a little at a time.
  if (plane.speed > PLANE.maxSpeed - 2) plane.damage = Math.min(100, plane.damage + 1.6 * dt);

  const ground = terrainHeightAt(plane.x, plane.z);
  // Only a plane that is sinking (or level) can meet the ground: one climbing
  // away from it has just lifted off and is still inches above the strip.
  if (plane.altitude <= ground + 0.5 && plane.airborne && plane.verticalSpeed <= 0.1) {
    if (overRunway(plane.x, plane.z) && plane.speed <= PLANE.maxLandingSpeed && plane.verticalSpeed >= -PLANE.maxLandingSink) {
      plane.altitude = 0;
      plane.airborne = false;
      return EVENT_LANDED;
    }
    if (ground <= 0.5) return EVENT_DITCHED;
    return EVENT_CRASHED;
  }
  if (plane.damage >= 100) return EVENT_CRASHED;
  return EVENT_NONE;
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/**
 * Draw the courier plane from behind, banking with `plane.bank` and bobbing
 * gently with `time`. The canvas is already centred on the plane's position.
 */
export function drawAircraft(ctx, plane, time, scale) {
  const bankRad = (plane.bank * Math.PI) / 180;
  const bob = Math.sin(time * 2.1) * 2 * scale;
  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(bankRad * 0.85);

  const wing = 150 * scale;
  const body = 66 * scale;

  // Main wings, cream above and red below, with a slight dihedral.
  ctx.fillStyle = '#f3e2c2';
  ctx.beginPath();
  ctx.moveTo(-wing, 26 * scale);
  ctx.lineTo(-body * 0.5, 8 * scale);
  ctx.lineTo(body * 0.5, 8 * scale);
  ctx.lineTo(wing, 26 * scale);
  ctx.lineTo(wing * 0.94, 38 * scale);
  ctx.lineTo(-wing * 0.94, 38 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(-wing, 26 * scale);
  ctx.lineTo(-wing * 0.94, 38 * scale);
  ctx.lineTo(wing * 0.94, 38 * scale);
  ctx.lineTo(wing, 26 * scale);
  ctx.lineTo(wing * 0.82, 30 * scale);
  ctx.lineTo(-wing * 0.82, 30 * scale);
  ctx.closePath();
  ctx.fill();

  // Fuselage: a rounded red body with a cream stripe and lit windows.
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -body * 0.5, -58 * scale, body, 96 * scale, 26 * scale);
  ctx.fill();
  ctx.fillStyle = '#f3e2c2';
  ctx.fillRect(-body * 0.5, -6 * scale, body, 12 * scale);
  ctx.fillStyle = '#ffe9a8';
  for (let index = -1; index <= 1; index += 1) {
    ctx.beginPath();
    ctx.arc(index * 18 * scale, -34 * scale, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail fin and stabilisers.
  ctx.fillStyle = '#a93226';
  ctx.beginPath();
  ctx.moveTo(-16 * scale, -52 * scale);
  ctx.lineTo(0, -104 * scale);
  ctx.lineTo(16 * scale, -52 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f3e2c2';
  ctx.beginPath();
  ctx.moveTo(-52 * scale, -44 * scale);
  ctx.lineTo(-14 * scale, -50 * scale);
  ctx.lineTo(14 * scale, -50 * scale);
  ctx.lineTo(52 * scale, -44 * scale);
  ctx.lineTo(46 * scale, -34 * scale);
  ctx.lineTo(-46 * scale, -34 * scale);
  ctx.closePath();
  ctx.fill();

  // Navigation lights: red on the left wingtip, green on the right, white tail.
  const blink = Math.sin(time * 5) > 0;
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-wing + 4 * scale, 30 * scale, 5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#34d17b';
  ctx.beginPath();
  ctx.arc(wing - 4 * scale, 30 * scale, 5 * scale, 0, Math.PI * 2);
  ctx.fill();
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -100 * scale, 4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Propeller wash shimmer ahead of the tail, and the registration on the fin.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 30 * scale, 26 * scale, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.max(9, 11 * scale)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('PK-MRP', 0, -64 * scale);

  ctx.restore();
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
