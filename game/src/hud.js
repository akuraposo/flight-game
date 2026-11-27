// Merpati Express — HUD and screens: the instruments and the words.
// One file, one job: it draws the lit instruments (altitude, speed, heading,
// fuel, throttle), the score and messages, the title screen, the cockpit
// dashboard and the end-of-sortie screens.

import { VIEW, SCORE } from './config.js';

const PANEL = 'rgba(10, 18, 30, 0.72)';
const PANEL_EDGE = 'rgba(255, 201, 60, 0.55)';
const LIT = '#ffe9a8';
const GREEN = '#34d17b';
const RED = '#ff5a4e';

/** Draw every instrument over the flying scene. */
export function drawHud(ctx, state, time) {
  const plane = state.plane;
  drawCompass(ctx, plane.heading);
  drawScorePanel(ctx, state);
  drawFuelGauge(ctx, plane.fuel);
  drawAltitudeTape(ctx, plane.altitude);
  drawSpeedTape(ctx, plane);
  drawThrottleBar(ctx, plane);
  drawFlags(ctx, plane, state);
  drawMessage(ctx, state, time);
  if (state.cockpit) drawCockpitPanel(ctx, plane, state);
  drawLowFuelWarning(ctx, plane, time);
}

/** A heading strip across the top, with the cardinal points and the nose marker. */
function drawCompass(ctx, heading) {
  const centre = VIEW.width / 2;
  const top = 14;
  ctx.fillStyle = PANEL;
  roundRectPath(ctx, centre - 220, top, 440, 34, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  roundRectPath(ctx, centre - 220, top, 440, 34, 8);
  ctx.clip();
  ctx.fillStyle = LIT;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  const points = [
    { angle: 0, label: 'N' },
    { angle: 45, label: 'NE' },
    { angle: 90, label: 'E' },
    { angle: 135, label: 'SE' },
    { angle: 180, label: 'S' },
    { angle: 225, label: 'SW' },
    { angle: 270, label: 'W' },
    { angle: 315, label: 'NW' },
    { angle: 360, label: 'N' },
  ];
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    let offset = point.angle - heading;
    while (offset > 180) offset -= 360;
    while (offset < -180) offset += 360;
    const x = centre + offset * 3.4;
    if (x < centre - 230 || x > centre + 230) continue;
    ctx.fillText(point.label, x, top + 22);
    ctx.fillRect(x - 0.5, top + 28, 1, 5);
  }
  ctx.restore();
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath();
  ctx.moveTo(centre, top + 34);
  ctx.lineTo(centre - 6, top + 26);
  ctx.lineTo(centre + 6, top + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = LIT;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`${Math.round(((heading % 360) + 360) % 360)}°`, centre, top + 48);
}

/** Score, sortie name and rings flown, top left. */
function drawScorePanel(ctx, state) {
  ctx.fillStyle = PANEL;
  roundRectPath(ctx, 16, 14, 250, 76, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = LIT;
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`SCORE ${state.score}`, 30, 42);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText(state.sortie.name, 30, 64);
  ctx.fillText(`Rings ${state.nextRing} / ${state.rings.length}   ·   ${formatTime(state.time)}`, 30, 82);
}

/** Fuel bar, top right, turning red as the tank runs dry. */
function drawFuelGauge(ctx, fuel) {
  const x = VIEW.width - 236;
  ctx.fillStyle = PANEL;
  roundRectPath(ctx, x, 14, 220, 52, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#cfe3f5';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', x + 14, 34);
  ctx.fillStyle = fuel < 25 ? RED : GREEN;
  ctx.fillRect(x + 62, 24, 140 * (fuel / 100), 12);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x + 62, 24, 140, 12);
  ctx.fillStyle = LIT;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(fuel)}%`, x + 208, 35);
}

/** Altitude tape on the left edge, in feet, with a lit marker. */
function drawAltitudeTape(ctx, altitudeMetres) {
  const feet = Math.round(altitudeMetres * 3.28084);
  const centreY = VIEW.height / 2;
  ctx.fillStyle = PANEL;
  roundRectPath(ctx, 16, centreY - 90, 92, 180, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = LIT;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ALT ft', 26, centreY - 70);
  ctx.font = 'bold 24px monospace';
  ctx.fillText(String(feet), 26, centreY - 40);
  ctx.strokeStyle = 'rgba(255,233,168,0.5)';
  ctx.beginPath();
  ctx.moveTo(26, centreY - 24);
  ctx.lineTo(98, centreY - 24);
  ctx.stroke();
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('ALT m', 26, centreY - 6);
  ctx.fillText(`${Math.max(0, Math.round(altitudeMetres))} m`, 26, centreY + 14);
  ctx.fillText('V/S', 26, centreY + 40);
}

/** Airspeed tape on the right edge, in knots, with a stall warning band. */
function drawSpeedTape(ctx, plane) {
  const speed = plane.speed;
  const knots = Math.round(speed * 1.94384);
  const centreY = VIEW.height / 2;
  ctx.fillStyle = PANEL;
  roundRectPath(ctx, VIEW.width - 108, centreY - 90, 92, 180, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = LIT;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SPD kt', VIEW.width - 98, centreY - 70);
  ctx.font = 'bold 24px monospace';
  ctx.fillText(String(knots), VIEW.width - 98, centreY - 40);
  ctx.fillStyle = speed < 58 && plane.airborne ? RED : '#cfe3f5';
  ctx.font = '12px sans-serif';
  if (speed < 58 && plane.airborne) ctx.fillText('STALL!', VIEW.width - 98, centreY - 6);
  else ctx.fillText('cruise', VIEW.width - 98, centreY - 6);
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('THR', VIEW.width - 98, centreY + 14);
}

/** Throttle lever at the bottom right, with flaps and gear lamps. */
function drawThrottleBar(ctx, plane) {
  const x = VIEW.width - 236;
  const y = VIEW.height - 66;
  ctx.fillStyle = PANEL;
  roundRectPath(ctx, x, y, 220, 50, 8);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#cfe3f5';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('THROTTLE', x + 14, y + 20);
  ctx.fillStyle = '#ffc93c';
  ctx.fillRect(x + 92, y + 12, 110 * plane.throttle, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(x + 92, y + 12, 110, 10);
  ctx.fillStyle = LIT;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(plane.throttle * 100)}%`, x + 208, y + 21);
  ctx.textAlign = 'left';
  ctx.fillStyle = plane.flaps ? GREEN : '#cfe3f5';
  ctx.fillText(`FLAPS ${plane.flaps ? 'DOWN' : 'UP'}`, x + 14, y + 40);
}

/** Small lamps: airborne, flaps, damage state. */
function drawFlags(ctx, plane, state) {
  const y = VIEW.height - 40;
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = plane.airborne ? GREEN : '#cfe3f5';
  ctx.fillText(plane.airborne ? '● AIRBORNE' : '○ ON GROUND', 16, y);
  ctx.fillStyle = plane.damage > 50 ? RED : plane.damage > 0 ? '#ffc93c' : GREEN;
  ctx.fillText(`HULL ${Math.round(100 - plane.damage)}%`, 130, y);
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText(state.cockpit ? 'C: chase view' : 'C: cockpit view', 240, y);
}

/** The centre message line: ring bonuses, warnings, sortie briefs. */
function drawMessage(ctx, state, time) {
  if (!state.message || time > state.messageUntil) return;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 18, 30, 0.6)';
  const width = ctx.measureText(state.message).width + 36;
  roundRectPath(ctx, VIEW.width / 2 - width / 2, 84, width, 44, 10);
  ctx.fill();
  ctx.fillStyle = state.messageColour || LIT;
  ctx.fillText(state.message, VIEW.width / 2, 114);
}

/** A blinking LOW FUEL banner when the tank is nearly dry. */
function drawLowFuelWarning(ctx, plane, time) {
  if (plane.fuel > 25 || Math.floor(time * 2) % 2 === 0) return;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = RED;
  ctx.fillText('⚠ LOW FUEL — FLY THE NEXT RING OR LAND ⚠', VIEW.width / 2, 150);
}

/** The cockpit view: a lit dashboard along the bottom of the screen. */
function drawCockpitPanel(ctx, plane, state) {
  const y = VIEW.height - 170;
  ctx.fillStyle = 'rgba(16, 22, 32, 0.94)';
  ctx.fillRect(0, y, VIEW.width, 170);
  ctx.fillStyle = '#2a3242';
  ctx.fillRect(0, y, VIEW.width, 4);
  // Three round gauges: airspeed, altimeter, heading.
  drawGauge(ctx, 170, y + 84, 62, Math.round(plane.speed * 1.94384), 240, 'KT');
  drawGauge(ctx, 330, y + 84, 62, Math.round(plane.altitude * 3.28084), 12000, 'FT');
  drawGauge(ctx, 490, y + 84, 62, Math.round(((plane.heading % 360) + 360) % 360), 360, 'HDG');
  ctx.fillStyle = LIT;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MERPATI EXPRESS · PK-MRP', 600, y + 40);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText(`Throttle ${Math.round(plane.throttle * 100)}%   Fuel ${Math.round(plane.fuel)}%   Score ${state.score}`, 600, y + 66);
  ctx.fillText(`Rings ${state.nextRing}/${state.rings.length}   ${state.sortie.name}`, 600, y + 90);
  // Lit warning lamps.
  drawLamp(ctx, 620, y + 122, plane.fuel < 25, 'LOW FUEL');
  drawLamp(ctx, 740, y + 122, plane.damage > 50, 'HULL');
  drawLamp(ctx, 830, y + 122, plane.speed < 58 && plane.airborne, 'STALL');
  drawLamp(ctx, 920, y + 122, plane.flaps, 'FLAPS');
}

/** One round gauge with a needle and a lit face. */
function drawGauge(ctx, x, y, radius, value, max, label) {
  ctx.fillStyle = '#0c1420';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffc93c';
  ctx.lineWidth = 2;
  ctx.stroke();
  const fraction = Math.max(0, Math.min(1, value / max));
  const angle = -Math.PI * 0.75 + fraction * Math.PI * 1.5;
  ctx.strokeStyle = LIT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * (radius - 10), y + Math.sin(angle) * (radius - 10));
  ctx.stroke();
  ctx.fillStyle = LIT;
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(value), x, y + 6);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText(label, x, y + radius - 8);
}

/** One warning lamp: lit amber when on, dim when off. */
function drawLamp(ctx, x, y, on, label) {
  ctx.fillStyle = on ? '#ffb02e' : '#3a4556';
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 14, y + 4);
}

/** The title screen: the game at its best, over the flying scene. */
export function drawTitleScreen(ctx, state, time) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText('MERPATI EXPRESS', VIEW.width / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px sans-serif';
  ctx.fillText('An island courier flight game', VIEW.width / 2, 232);
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '17px sans-serif';
  ctx.fillText('Thread the golden rings, mind your fuel, and bring her home to runway 09.', VIEW.width / 2, 268);

  ctx.fillStyle = PANEL;
  roundRectPath(ctx, VIEW.width / 2 - 330, 310, 660, 200, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = LIT;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '↑ / W  throttle up      ↓ / S  throttle down',
    '← → / A D  bank and turn      Mouse: steer, wheel: throttle',
    'F / click  flaps for landing      C  cockpit view      P  pause',
    'Fly every ring, then land gently on runway 09.',
    'Three sorties: harbour, mountain pass, storm delivery.',
  ];
  for (let index = 0; index < lines.length; index += 1) ctx.fillText(lines[index], VIEW.width / 2 - 300, 344 + index * 32);
  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER to fly — 1, 2 or 3 picks a sortie', VIEW.width / 2, 560);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Best score: ${state.best}   ·   ${state.sortie.name}`, VIEW.width / 2, 592);
}

/** The pause screen. */
export function drawPauseScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#cfe3f5';
  ctx.fillText('Press P to keep flying · R to restart the sortie', VIEW.width / 2, VIEW.height / 2 + 30);
}

/** The end of a sortie or of the whole game: score, reasons, next step. */
export function drawEndScreen(ctx, state) {
  ctx.fillStyle = 'rgba(8, 14, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const won = state.outcome === 'complete' || state.outcome === 'landed';
  ctx.fillStyle = won ? '#7CFC9A' : '#ff8a7a';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(state.endTitle, VIEW.width / 2, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText(state.endLine, VIEW.width / 2, 254);
  ctx.fillStyle = PANEL;
  roundRectPath(ctx, VIEW.width / 2 - 280, 300, 560, 190, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = LIT;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`SCORE  ${state.score}`, VIEW.width / 2, 340);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cfe3f5';
  const rows = [
    `Rings flown: ${state.nextRing} × ${SCORE.ring} = ${state.nextRing * SCORE.ring}`,
    `Landing bonus: ${state.landingBonus}`,
    `Time: ${formatTime(state.time)}`,
  ];
  for (let index = 0; index < rows.length; index += 1) ctx.fillText(rows[index], VIEW.width / 2, 376 + index * 30);
  const pulse = 0.65 + Math.sin(state.time * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(state.endHint, VIEW.width / 2, 540);
  ctx.globalAlpha = 1;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function roundRectPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}
