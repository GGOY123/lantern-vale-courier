// Lantern Vale — the five landmarks that pull the courier across the island:
// clock-tower village, lighthouse, windmill, sunken arch and balloon dock.
// Each holds a lantern that lights when the courier arrives.

import { PALETTE, LANDMARKS } from './config.js';
import { heightAt } from './world.js';
import { queueBox, queueRoof, queueCylinder, queueCone, queueDisc } from './models.js';
import { pushPoly, shade } from './render.js';

function lanternAt(x, y, z, lit) {
  queueBox(x, y, z, 2.0, 2.6, 2.0, 0.3, lit ? PALETTE.lanternGlow : '#8a7a5f',
    lit ? { glow: true } : {});
  queueCone(x, y + 1.35, z, 1.8, 1.7, PALETTE.roofRed, 6);
}

export function queueClockTower(lit, timeSeconds) {
  const l = LANDMARKS[0], base = heightAt(l.x, l.z) - 0.5;
  queueBox(l.x, base + 13, l.z, 11, 27, 11, 0, PALETTE.wallStone);
  queueBox(l.x, base + 27.5, l.z, 13.5, 2.2, 13.5, 0, PALETTE.wallCream);
  queueCone(l.x, base + 28.6, l.z, 9.6, 11, PALETTE.roofBlue, 4);
  queueDisc(l.x, base + 21.5, l.z + 5.7, 4.1, 0, '#fff8e6', { glow: true });
  queueDisc(l.x, base + 21.5, l.z + 5.85, 3.55, 0, PALETTE.coatTeal);
  const hourA = timeSeconds * 0.02, minA = timeSeconds * 0.24;
  pushPoly([[l.x, base + 21.5, l.z + 6.0],
            [l.x + Math.sin(hourA) * 2.0, base + 21.5 + Math.cos(hourA) * 2.0, l.z + 6.0],
            [l.x + 0.35, base + 21.5, l.z + 6.0]], '#fff8e6', { glow: true });
  pushPoly([[l.x, base + 21.5, l.z + 6.0],
            [l.x + Math.sin(minA) * 3.0, base + 21.5 + Math.cos(minA) * 3.0, l.z + 6.0],
            [l.x - 0.3, base + 21.5, l.z + 6.0]], PALETTE.coatTrim, { glow: true });
  queueBox(l.x, base + 3.4, l.z + 5.7, 3.6, 6.8, 0.5, 0, PALETTE.trunk);
  for (const wy of [9, 15]) queueBox(l.x, base + wy, l.z + 5.7, 2.0, 2.8, 0.5, 0, PALETTE.lanternGlow, { glow: true });
  lanternAt(l.x + 8.5, base + 6.4, l.z + 8.5, lit);
  queueCylinder(l.x + 8.5, base, l.z + 8.5, 0.4, 0.34, 5.4, PALETTE.trunk, { sides: 6 });
  // Market stalls with striped awnings around the square.
  for (const [sx, sz, rot] of [[-18, 66, 0.3], [18, 68, -0.3], [-20, 30, 1.2], [20, 28, -1.1]]) {
    const sb = heightAt(sx, sz);
    queueBox(sx, sb + 1.8, sz, 7, 3.6, 4.6, rot, PALETTE.cartWood);
    queueRoof(sx, sb + 4.6, sz, 8.4, 2.2, 6.0, rot, PALETTE.hatRed);
    queueBox(sx, sb + 3.9, sz, 7.4, 0.5, 5.2, rot, PALETTE.sail);
  }
}

export function queueLighthouse(lit, timeSeconds) {
  const l = LANDMARKS[1], base = heightAt(l.x, l.z) - 0.5;
  queueCylinder(l.x, base, l.z, 7.5, 5.2, 38, '#f6f1e4', { sides: 12, bands: 5, stripe: PALETTE.hatRed });
  queueCylinder(l.x, base + 38, l.z, 6.4, 6.4, 2.0, PALETTE.cliff, { sides: 12 });
  queueCylinder(l.x, base + 40, l.z, 3.6, 3.6, 5.2, PALETTE.lanternGlow, { sides: 10 });
  queueCone(l.x, base + 45.2, l.z, 5.2, 6.4, PALETTE.hatRed, 10);
  queueBox(l.x, base + 3.2, l.z + 7.2, 3.2, 6.4, 0.6, 0, PALETTE.trunk);
  // Rotating light beams, translucent, sweeping the sea.
  const beamA = timeSeconds * 0.45;
  for (const flip of [0, Math.PI]) {
    const a = beamA + flip;
    const tipX = l.x + Math.sin(a) * 150, tipZ = l.z + Math.cos(a) * 150;
    pushPoly([[l.x, base + 42.6, l.z], [tipX, base + 26, tipZ - 13], [tipX, base + 26, tipZ + 13]],
      PALETTE.beacon, { alpha: 0.16, glow: true });
  }
  lanternAt(l.x - 11, base + 6.4, l.z + 9, lit);
  queueCylinder(l.x - 11, base, l.z + 9, 0.4, 0.34, 5.4, PALETTE.trunk, { sides: 6 });
}

export function queueWindmill(lit, timeSeconds) {
  const l = LANDMARKS[2], base = heightAt(l.x, l.z) - 0.5;
  queueCylinder(l.x, base, l.z, 8.6, 6.0, 26, PALETTE.wallCream, { sides: 10 });
  queueCone(l.x, base + 26, l.z, 8.2, 8.5, PALETTE.roofRed, 10);
  queueBox(l.x, base + 3.2, l.z + 8.2, 3.4, 6.4, 0.6, 0, PALETTE.trunk);
  queueBox(l.x, base + 15, l.z + 6.9, 2.4, 3.0, 0.6, 0, PALETTE.lanternGlow, { glow: true });
  const hubY = base + 24.5, hubZ = l.z + 7.6;
  queueDisc(l.x, hubY, hubZ, 1.7, 0, PALETTE.trunk);
  for (let blade = 0; blade < 4; blade++) {
    const a = timeSeconds * 0.55 + (blade * Math.PI) / 2;
    const tipX = l.x + Math.sin(a) * 17, tipY = hubY + Math.cos(a) * 17;
    const sideX = Math.cos(a) * 2.6, sideY = -Math.sin(a) * 2.6;
    pushPoly([[l.x, hubY, hubZ], [tipX + sideX, tipY + sideY, hubZ], [tipX, tipY, hubZ]],
      shade(PALETTE.sail, 1.0), { line: '#c9b18a' });
    pushPoly([[l.x, hubY, hubZ], [tipX, tipY, hubZ], [tipX - sideX, tipY - sideY, hubZ]],
      shade('#ffe9bd', 0.94), { line: '#c9b18a' });
  }
  lanternAt(l.x + 12, base + 6.4, l.z + 10, lit);
  queueCylinder(l.x + 12, base, l.z + 10, 0.4, 0.34, 5.4, PALETTE.trunk, { sides: 6 });
}

export function queueSunkenArch(lit, timeSeconds) {
  const l = LANDMARKS[3];
  // Stone arch rising from the lake: segmented half-torus on two pillars.
  const segments = 13, radius = 21, tube = 3.6;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI, a1 = ((i + 1) / segments) * Math.PI;
    const p = (a, dy, dz) => [l.x + Math.cos(a) * radius, 1 + Math.sin(a) * radius + dy, l.z + dz];
    const tone = i % 2 ? PALETTE.wallStone : PALETTE.rock;
    pushPoly([p(a0, -tube, -tube), p(a1, -tube, -tube), p(a1, tube, -tube), p(a0, tube, -tube)], shade(tone, 0.82));
    pushPoly([p(a0, tube, -tube), p(a1, tube, -tube), p(a1, tube, tube), p(a0, tube, tube)], shade(tone, 1.08));
    pushPoly([p(a0, -tube, tube), p(a1, -tube, tube), p(a1, tube, tube), p(a0, tube, tube)], shade(tone, 0.95));
  }
  for (const side of [-1, 1]) {
    queueBox(l.x + side * radius, 0.5, l.z, 8, 7, 9, side * 0.2, PALETTE.cliff);
  }
  const bob = Math.sin(timeSeconds * 1.4) * 0.8;
  lanternAt(l.x, 25.5 + bob * 0.3, l.z, lit);   // lantern hangs at the arch crown
  // Wooden jetty from the south shore toward the arch.
  for (let i = 0; i < 7; i++) {
    const jx = l.x + 6, jz = l.z + 30 - i * 4.4;
    queueBox(jx, 2.1, jz, 5.2, 0.55, 4.6, 0.06, PALETTE.cartWood);
    queueCylinder(jx - 2.2, -1.5, jz, 0.42, 0.42, 3.8, PALETTE.trunk, { sides: 6 });
    queueCylinder(jx + 2.2, -1.5, jz, 0.42, 0.42, 3.8, PALETTE.trunk, { sides: 6 });
  }
}

export function queueBalloonDock(lit, timeSeconds) {
  const l = LANDMARKS[4], base = heightAt(l.x, l.z) - 0.5;
  // Dock platform, crates, mooring posts.
  queueBox(l.x, base + 1.2, l.z, 30, 2.4, 24, 0.25, PALETTE.cartWood);
  for (const [cx, cz] of [[-11, -7], [12, 6], [-12, 8], [10, -8]]) {
    queueBox(l.x + cx, base + 3.6, l.z + cz, 4.2, 4.2, 4.2, cx * 0.05, PALETTE.parcel);
  }
  for (const [cx, cz] of [[-14, 0], [14, 0], [0, -11], [0, 11]]) {
    queueCylinder(l.x + cx, base + 2.2, l.z + cz, 0.5, 0.42, 5.6, PALETTE.trunk, { sides: 6 });
  }
  // The balloon: striped sphere bands, basket, ropes, gentle bob and sway.
  const bob = Math.sin(timeSeconds * 0.7) * 1.6;
  const sway = Math.sin(timeSeconds * 0.45) * 2.2;
  const bx = l.x + sway, by = base + 34 + bob, bz = l.z;
  const bands = 7;
  for (let b = 0; b < bands; b++) {
    const phi0 = (b / bands) * Math.PI, phi1 = ((b + 1) / bands) * Math.PI;
    const r0 = Math.sin(phi0) * 13, r1 = Math.sin(phi1) * 13;
    const y0 = by + Math.cos(phi0) * 15, y1 = by + Math.cos(phi1) * 15;
    const color = b % 2 ? PALETTE.sail : PALETTE.hatRed;
    const sides = 12;
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
      pushPoly([
        [bx + Math.sin(a0) * r0, y0, bz + Math.cos(a0) * r0],
        [bx + Math.sin(a1) * r0, y0, bz + Math.cos(a1) * r0],
        [bx + Math.sin(a1) * r1, y1, bz + Math.cos(a1) * r1],
        [bx + Math.sin(a0) * r1, y1, bz + Math.cos(a0) * r1],
      ], shade(color, 0.74 + 0.36 * Math.max(0, Math.cos(a0 + 0.6))));
    }
  }
  queueBox(bx, by - 19.5, bz, 6.4, 5.2, 6.4, sway * 0.03, PALETTE.cartWood);   // basket
  for (const [rx, rz] of [[-4.6, -4.6], [4.6, -4.6], [4.6, 4.6], [-4.6, 4.6]]) {
    pushPoly([[bx + rx, by - 11, bz + rz], [bx + rx * 0.62, by - 17, bz + rz * 0.62],
              [bx + rx * 0.62 + 0.3, by - 17, bz + rz * 0.62]], '#6b4a2c');
  }
  lanternAt(l.x - 16, base + 8.6, l.z + 12, lit);
  queueCylinder(l.x - 16, base, l.z + 12, 0.4, 0.34, 7.6, PALETTE.trunk, { sides: 6 });
}

// Queue all five landmarks; litMap: { landmarkId: boolean }.
export function queueLandmarks(litMap, timeSeconds) {
  queueClockTower(!!litMap.clocktower, timeSeconds);
  queueLighthouse(!!litMap.lighthouse, timeSeconds);
  queueWindmill(!!litMap.windmill, timeSeconds);
  queueSunkenArch(!!litMap.arch, timeSeconds);
  queueBalloonDock(!!litMap.balloon, timeSeconds);
}
