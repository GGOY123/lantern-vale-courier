// Lantern Vale — software 3D renderer on Canvas2D: camera projection, a
// painter's-algorithm polygon pipeline with fog, sky, sea and terrain mesh.
// Models (models.js) push world polygons here; nothing draws itself directly.

import { WORLD, TUNING, PALETTE } from './config.js';
import { heightAt, terrainColor, mixHex, rgbToHex, hash2 } from './world.js';

export const view = {
  width: 1280, height: 720, focal: 760,
  camX: 0, camY: 30, camZ: 150, yaw: Math.PI, pitch: 0.34,
  timeOfDay: WORLD.startTimeOfDay,
};

let polys = [];
const shadeCache = new Map();

export function setViewport(w, h) {
  view.width = w; view.height = h;
  view.focal = h * 1.06;
}

// Sun direction and sky colours follow the day cycle.
export function sunState() {
  const t = view.timeOfDay;
  const ang = (t - 0.25) * Math.PI * 2;               // sunrise east, noon high
  const elev = Math.sin(ang);
  return {
    dir: [Math.cos(ang) * 0.8, Math.max(0.12, elev), -0.45],
    elev,
    daylight: Math.min(1, Math.max(0.16, elev * 1.6 + 0.35)),
    horizon: elev < 0.28 ? '#ffb37a' : PALETTE.skyHorizon,
    top: elev < 0.1 ? '#27436e' : PALETTE.skyTop,
  };
}

export function shade(color, factor) {
  const key = color + '|' + factor.toFixed(2);
  if (shadeCache.has(key)) return shadeCache.get(key);
  const hex = rgbToHex(color);
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  const out = `rgb(${r},${g},${b})`;
  if (shadeCache.size > 4000) shadeCache.clear();
  shadeCache.set(key, out);
  return out;
}

function cameraBasis() {
  const sy = Math.sin(view.yaw), cy = Math.cos(view.yaw);
  const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  const F = [sy * cp, -sp, cy * cp];
  const R = [cy, 0, -sy];
  const U = [F[1] * R[2] - F[2] * R[1], F[2] * R[0] - F[0] * R[2], F[0] * R[1] - F[1] * R[0]];
  return { F, R, U: U[1] < 0 ? U.map(v => -v) : U };
}

let basis = cameraBasis();
export function beginFrame() {
  polys = [];
  basis = cameraBasis();
}

// Project one world point; returns [screenX, screenY, depth] or null if behind.
export function project(x, y, z) {
  const dx = x - view.camX, dy = y - view.camY, dz = z - view.camZ;
  const depth = dx * basis.F[0] + dy * basis.F[1] + dz * basis.F[2];
  if (depth < 1.2) return null;
  const rx = dx * basis.R[0] + dy * basis.R[1] + dz * basis.R[2];
  const uy = dx * basis.U[0] + dy * basis.U[1] + dz * basis.U[2];
  return [view.width / 2 + (rx / depth) * view.focal,
          view.height / 2 - (uy / depth) * view.focal, depth];
}

// Queue a world polygon. opts: alpha, glow (skip fog/shade), line (stroke colour).
export function pushPoly(points, color, opts = {}) {
  const screen = [];
  let depthSum = 0;
  for (const [x, y, z] of points) {
    const p = project(x, y, z);
    if (!p) return;
    screen.push(p);
    depthSum += p[2];
  }
  const depth = depthSum / points.length;
  if (depth > TUNING.fogFar + 260) return;
  let fill = color;
  if (!opts.glow) {
    const fogT = Math.min(1, Math.max(0, (depth - TUNING.fogNear) / (TUNING.fogFar - TUNING.fogNear)));
    if (fogT > 0) fill = mixHex(rgbToHex(color), sunState().horizon, fogT * 0.82);
  }
  polys.push({ screen, depth, fill, alpha: opts.alpha ?? 1, line: opts.line });
}

// Draw every queued polygon far-to-near.
export function flushPolys(ctx) {
  polys.sort((a, b) => b.depth - a.depth);
  for (const poly of polys) {
    ctx.globalAlpha = poly.alpha;
    ctx.fillStyle = poly.fill;
    ctx.beginPath();
    ctx.moveTo(poly.screen[0][0], poly.screen[0][1]);
    for (let i = 1; i < poly.screen.length; i++) ctx.lineTo(poly.screen[i][0], poly.screen[i][1]);
    ctx.closePath();
    ctx.fill();
    if (poly.line) { ctx.strokeStyle = poly.line; ctx.lineWidth = 1.4; ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  polys = [];
}

// Sky gradient, sun disc, drifting billboard clouds and distant birds.
export function drawSky(ctx, timeSeconds) {
  const sun = sunState();
  const grad = ctx.createLinearGradient(0, 0, 0, view.height * 0.72);
  grad.addColorStop(0, sun.top);
  grad.addColorStop(0.55, sun.elev < 0.28 ? '#e8a37c' : PALETTE.skyMid);
  grad.addColorStop(1, sun.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.width, view.height);
  const sunWorld = [view.camX + sun.dir[0] * 900, view.camY + sun.dir[1] * 620, view.camZ + sun.dir[2] * 900];
  const sp = project(...sunWorld);
  if (sp) {
    const glow = ctx.createRadialGradient(sp[0], sp[1], 8, sp[0], sp[1], 190);
    glow.addColorStop(0, 'rgba(255,243,196,0.95)');
    glow.addColorStop(0.25, 'rgba(255,214,140,0.45)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sp[0] - 200, sp[1] - 200, 400, 400);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(sp[0], sp[1], 25, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 26; i++) {
    const cx = ((hash2(i, 7) * 1400 - 700 + timeSeconds * (2 + hash2(i, 3) * 3)) % 1500) - 750;
    const cz = hash2(i, 11) * 1300 - 650;
    const cy = 150 + hash2(i, 5) * 90;
    const p = project(view.camX + cx, cy, view.camZ + cz);
    if (!p || p[2] > 1100) continue;
    const s = Math.min(150, 26000 / p[2]);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    for (const [ox, oy, r] of [[0, 0, 1], [-0.8, 0.14, 0.66], [0.85, 0.16, 0.72], [0.2, -0.28, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(p[0] + ox * s, p[1] + oy * s * 0.5, s * r, s * r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(38,54,72,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const bx = ((timeSeconds * 14 + i * 173) % 1300) - 650;
    const bz = -320 + (i % 4) * 90;
    const p = project(view.camX + bx, 96 + Math.sin(timeSeconds + i) * 5, view.camZ + bz);
    if (!p) continue;
    const flap = Math.sin(timeSeconds * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(p[0] - 11, p[1] + flap); ctx.lineTo(p[0], p[1]);
    ctx.lineTo(p[0] + 11, p[1] + flap); ctx.stroke();
  }
}

const heightCache = new Map();
function cachedHeight(x, z) {
  const key = x.toFixed(1) + ',' + z.toFixed(1);
  let h = heightCache.get(key);
  if (h === undefined) { h = heightAt(x, z); heightCache.set(key, h); }
  return h;
}

// Terrain mesh in three LOD rings around the focus, plus the sea plane.
// Quads join the same polygon queue as models, so hills occlude correctly.
export function queueTerrain(focusX, focusZ) {
  heightCache.clear();
  const sun = sunState();
  const rings = [
    { step: 5, inner: 0, outer: 95 },
    { step: 10, inner: 95, outer: 195 },
    { step: 20, inner: 195, outer: 435 },
  ];
  for (const { step, inner, outer } of rings) {
    const x0 = Math.floor((focusX - outer) / step) * step;
    const z0 = Math.floor((focusZ - outer) / step) * step;
    for (let x = x0; x < focusX + outer; x += step) {
      for (let z = z0; z < focusZ + outer; z += step) {
        const cx = x + step / 2, cz = z + step / 2;
        const cheb = Math.max(Math.abs(cx - focusX), Math.abs(cz - focusZ));
        if (cheb < inner || cheb >= outer) continue;
        const h00 = cachedHeight(x, z), h10 = cachedHeight(x + step, z);
        const h11 = cachedHeight(x + step, z + step), h01 = cachedHeight(x, z + step);
        const hc = (h00 + h10 + h11 + h01) / 4;
        if (hc < WORLD.waterLevel - 2.6 && cheb > 60) continue; // sea plane covers deep water
        const nx = (h00 + h01 - h10 - h11) / (2 * step);
        const nz = (h00 + h10 - h01 - h11) / (2 * step);
        const light = 0.72 + 0.38 * Math.max(0, (nx * sun.dir[0] + sun.dir[1] + nz * sun.dir[2]) /
          Math.hypot(nx, 1, nz)) * sun.daylight;
        pushPoly(
          [[x, h00, z], [x + step, h10, z], [x + step, h11, z + step], [x, h01, z + step]],
          shade(terrainColor(cx, cz, hc), light));
      }
    }
  }
  // Sea: coarse grid to the horizon, gentle two-tone checker for movement.
  const step = 84, outer = 1008;
  const x0 = Math.floor((focusX - outer) / step) * step;
  const z0 = Math.floor((focusZ - outer) / step) * step;
  for (let x = x0; x < focusX + outer; x += step) {
    for (let z = z0; z < focusZ + outer; z += step) {
      const cx = x + step / 2, cz = z + step / 2;
      if (Math.hypot(cx - focusX, cz - focusZ) > outer) continue;
      const tone = (Math.floor(x / step) + Math.floor(z / step)) % 2 === 0
        ? PALETTE.seaDeep : PALETTE.seaShallow;
      pushPoly([[x, WORLD.waterLevel, z], [x + step, WORLD.waterLevel, z],
                [x + step, WORLD.waterLevel, z + step], [x, WORLD.waterLevel, z + step]],
               shade(tone, 0.92 + sun.daylight * 0.14));
    }
  }
}
