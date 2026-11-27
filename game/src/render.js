// Merpati Express — rendering: the world the pilot sees.
// One file, one job: it projects world points onto the screen, paints the sky,
// sea, islands, runway and rings in one style, and draws the plane over them.

import { VIEW, RING, RUNWAY } from './config.js';
import { ISLANDS, CLOUDS, BUOYS } from './terrain.js';
import { drawAircraft } from './aircraft.js';

const FOCAL = VIEW.height * 1.1;

/** Where the horizon sits on screen for the plane's pitch. */
export function horizonYFor(plane) {
  return VIEW.height * 0.46 + plane.pitch * 6;
}

/**
 * Project a world point into screen space from the plane's seat.
 * Returns null when the point is behind the camera.
 */
export function projectPoint(plane, x, y, z) {
  const headingRad = (plane.heading * Math.PI) / 180;
  const dx = x - plane.x;
  const dz = z - plane.z;
  const forward = dx * Math.sin(headingRad) + dz * Math.cos(headingRad);
  if (forward < 8) return null;
  const right = dx * Math.cos(headingRad) - dz * Math.sin(headingRad);
  const scale = FOCAL / forward;
  const horizon = horizonYFor(plane);
  return {
    x: VIEW.width / 2 + right * scale,
    y: horizon - (y - plane.altitude) * scale,
    scale,
    forward,
  };
}

/** Paint the whole flying scene: sky, sea, islands, runway, rings, then the plane. */
export function drawWorld(ctx, state, time) {
  const plane = state.plane;
  const horizon = horizonYFor(plane);
  const bankRad = (plane.bank * Math.PI) / 180;

  ctx.save();
  ctx.translate(VIEW.width / 2, horizon);
  ctx.rotate(-bankRad * 0.28);
  ctx.translate(-VIEW.width / 2, -horizon);

  drawSky(ctx, horizon, time);
  drawSea(ctx, horizon, plane, time);
  drawClouds(ctx, plane, horizon, true);
  drawIslands(ctx, plane, horizon);
  drawRunway(ctx, plane, horizon);
  drawBuoys(ctx, plane, horizon);
  drawRings(ctx, state, horizon);
  drawClouds(ctx, plane, horizon, false);
  ctx.restore();

  const planeScale = 1 + plane.speed / 260;
  ctx.save();
  ctx.translate(VIEW.width / 2, VIEW.height * 0.74);
  drawAircraft(ctx, plane, time, planeScale);
  ctx.restore();

  drawNextRingPointer(ctx, state, horizon);
}

/** A dusk sky: gold at the horizon, deep blue above, with a low sun. */
function drawSky(ctx, horizon, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, horizon + 4);
  gradient.addColorStop(0, '#1d3a6e');
  gradient.addColorStop(0.55, '#4a7fb5');
  gradient.addColorStop(0.85, '#f2b25c');
  gradient.addColorStop(1, '#ffd98a');
  ctx.fillStyle = gradient;
  ctx.fillRect(-80, -80, VIEW.width + 160, horizon + 84);

  // The sun, low over the sea, with a soft halo.
  const sunX = VIEW.width * 0.68;
  const sunY = horizon - 130;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  halo.addColorStop(0.4, 'rgba(255, 180, 90, 0.35)');
  halo.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
}

/** The sea below the horizon, with a glittering sun path and slow swell. */
function drawSea(ctx, horizon, plane, time) {
  const gradient = ctx.createLinearGradient(0, horizon, 0, VIEW.height);
  gradient.addColorStop(0, '#e8955a');
  gradient.addColorStop(0.12, '#3f6d8f');
  gradient.addColorStop(0.5, '#25567a');
  gradient.addColorStop(1, '#173d5c');
  ctx.fillStyle = gradient;
  ctx.fillRect(-80, horizon, VIEW.width + 160, VIEW.height - horizon + 80);

  // Sun glitter: a shimmering path under the sun.
  ctx.fillStyle = 'rgba(255, 220, 140, 0.28)';
  for (let index = 0; index < 26; index += 1) {
    const depth = index / 26;
    const y = horizon + 12 + depth * depth * (VIEW.height - horizon);
    const width = 30 + depth * 260;
    const wobble = Math.sin(time * 1.4 + index * 2.3) * 26 * depth;
    ctx.fillRect(VIEW.width * 0.68 - width / 2 + wobble, y, width, 2.5 + depth * 3);
  }
}

/** Soft clouds, far ones behind the islands and near ones drifting past. */
function drawClouds(ctx, plane, horizon, far) {
  for (let index = 0; index < CLOUDS.length; index += 1) {
    const cloud = CLOUDS[index];
    const projected = projectPoint(plane, cloud.x, cloud.y, cloud.z);
    if (!projected) continue;
    const isFar = projected.forward > 2500;
    if (isFar !== far) continue;
    const size = cloud.size * projected.scale;
    if (size < 4 || size > 900) continue;
    ctx.fillStyle = far ? 'rgba(255, 244, 224, 0.75)' : 'rgba(255, 250, 238, 0.92)';
    drawCloudPuff(ctx, projected.x, projected.y, size, cloud.puff);
  }
}

function drawCloudPuff(ctx, x, y, size, seed) {
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * 0.34, 0, 0, Math.PI * 2);
  ctx.ellipse(x - size * 0.45, y + size * 0.08, size * 0.6, size * 0.26, 0, 0, Math.PI * 2);
  ctx.ellipse(x + size * 0.45, y + size * 0.06, size * 0.62, size * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Islands as green hills with a sand rim and, on some, a little town. */
function drawIslands(ctx, plane, horizon) {
  const visible = [];
  for (let index = 0; index < ISLANDS.length; index += 1) {
    const island = ISLANDS[index];
    const projected = projectPoint(plane, island.x, 0, island.z);
    if (!projected || projected.forward > 9500) continue;
    visible.push({ island, projected });
  }
  visible.sort((a, b) => b.projected.forward - a.projected.forward);
  for (let index = 0; index < visible.length; index += 1) {
    const { island, projected } = visible[index];
    const radius = island.radius * projected.scale;
    if (radius < 3) continue;
    const y = horizon + plane.altitude * projected.scale;
    // Sand rim, then the green hill, then a darker crest.
    ctx.fillStyle = '#e8d29a';
    ctx.beginPath();
    ctx.ellipse(projected.x, y, radius, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d8a4a';
    ctx.beginPath();
    ctx.ellipse(projected.x, y - radius * 0.06, radius * 0.94, radius * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#476b38';
    ctx.beginPath();
    ctx.ellipse(projected.x, y - radius * 0.16, radius * 0.55, radius * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    if (island.town && radius > 26) {
      ctx.fillStyle = '#f5ead0';
      for (let dot = 0; dot < 6; dot += 1) {
        const offset = (dot - 2.5) * radius * 0.22;
        ctx.fillRect(projected.x + offset, y - radius * 0.14 - (dot % 2) * 4, 5, 4);
      }
      // A lighthouse on the town islands, white with a red top.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(projected.x + radius * 0.5, y - radius * 0.42, 4, radius * 0.28);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(projected.x + radius * 0.5, y - radius * 0.46, 4, 5);
    }
  }
}

/** The runway: a converging strip of tarmac with lights and a centreline. */
function drawRunway(ctx, plane, horizon) {
  const leftNear = projectPoint(plane, RUNWAY.x - RUNWAY.halfWidth, 0, RUNWAY.zStart);
  const rightNear = projectPoint(plane, RUNWAY.x + RUNWAY.halfWidth, 0, RUNWAY.zStart);
  const leftFar = projectPoint(plane, RUNWAY.x - RUNWAY.halfWidth, 0, RUNWAY.zEnd);
  const rightFar = projectPoint(plane, RUNWAY.x + RUNWAY.halfWidth, 0, RUNWAY.zEnd);
  if (!leftNear && !rightNear && !leftFar && !rightFar) return;
  const points = [leftNear, rightNear, rightFar, leftFar].filter(Boolean);
  if (points.length < 3) return;
  ctx.fillStyle = '#3a3f46';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) ctx.lineTo(points[index].x, points[index].y);
  ctx.closePath();
  ctx.fill();
  // Centreline dashes, one every 150 metres of runway.
  ctx.fillStyle = '#f5f0dc';
  for (let z = RUNWAY.zStart + 60; z < RUNWAY.zEnd; z += 150) {
    const a = projectPoint(plane, RUNWAY.x, 0, z);
    const b = projectPoint(plane, RUNWAY.x, 0, z + 70);
    if (!a || !b) continue;
    const width = Math.max(1.5, 3 * a.scale);
    ctx.fillRect(a.x - width / 2, b.y, width, a.y - b.y);
  }
  // Threshold lights and the big white 09.
  const threshold = projectPoint(plane, RUNWAY.x, 0, RUNWAY.zStart + 30);
  if (threshold && threshold.scale > 0.02) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(12, 90 * threshold.scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('09', threshold.x, threshold.y - 8);
  }
  ctx.fillStyle = '#7CFC00';
  for (let z = RUNWAY.zStart; z <= RUNWAY.zEnd; z += 300) {
    const left = projectPoint(plane, RUNWAY.x - RUNWAY.halfWidth - 6, 0, z);
    const right = projectPoint(plane, RUNWAY.x + RUNWAY.halfWidth + 6, 0, z);
    if (left) {
      ctx.beginPath();
      ctx.arc(left.x, left.y, Math.max(1.5, 2.5 * left.scale), 0, Math.PI * 2);
      ctx.fill();
    }
    if (right) {
      ctx.beginPath();
      ctx.arc(right.x, right.y, Math.max(1.5, 2.5 * right.scale), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Harbour buoys: small orange markers bobbing on the water. */
function drawBuoys(ctx, plane, horizon) {
  ctx.fillStyle = '#ff7f2a';
  for (let index = 0; index < BUOYS.length; index += 1) {
    const buoy = BUOYS[index];
    const projected = projectPoint(plane, buoy.x, 0, buoy.z);
    if (!projected || projected.forward > 6000) continue;
    const y = horizon + plane.altitude * projected.scale;
    ctx.beginPath();
    ctx.arc(projected.x, y, Math.max(1.5, 2.2 * projected.scale), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The target rings: gold for the next one, white for the rest, green once flown. */
function drawRings(ctx, state, horizon) {
  const rings = state.rings;
  const order = rings.map((ring, index) => ({ ring, index })).sort((a, b) => b.ring.z - a.ring.z);
  for (let entry = 0; entry < order.length; entry += 1) {
    const { ring, index } = order[entry];
    const projected = projectPoint(state.plane, ring.x, ring.y, ring.z);
    if (!projected || projected.forward > 8000) continue;
    const radius = RING.radius * projected.scale;
    if (radius < 2) continue;
    const passed = index < state.nextRing;
    const isNext = index === state.nextRing;
    ctx.lineWidth = Math.max(2, radius * 0.14);
    ctx.strokeStyle = passed ? 'rgba(52, 209, 123, 0.9)' : isNext ? '#ffc93c' : 'rgba(255, 255, 255, 0.85)';
    if (isNext) {
      ctx.shadowColor = '#ffc93c';
      ctx.shadowBlur = 18;
    }
    ctx.beginPath();
    ctx.ellipse(projected.x, projected.y, radius, radius * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    if (isNext && radius > 14) {
      ctx.fillStyle = '#ffc93c';
      ctx.font = `bold ${Math.max(11, radius * 0.34)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(projected.forward)} m`, projected.x, projected.y - radius - 8);
    }
  }
}

/** A gold arrow at the screen edge pointing at the next ring when it is off-screen. */
function drawNextRingPointer(ctx, state, horizon) {
  const ring = state.rings[state.nextRing];
  if (!ring) return;
  const projected = projectPoint(state.plane, ring.x, ring.y, ring.z);
  if (!projected) return;
  const onScreen = projected.x > 70 && projected.x < VIEW.width - 70 && projected.y > 90 && projected.y < VIEW.height - 120;
  if (onScreen) return;
  const x = Math.max(60, Math.min(VIEW.width - 60, projected.x));
  const y = Math.max(90, Math.min(VIEW.height - 140, projected.y));
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath();
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x + 12, y + 8);
  ctx.lineTo(x - 12, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`RING ${state.nextRing + 1} · ${Math.round(projected.forward)} m`, x, y + 26);
}
