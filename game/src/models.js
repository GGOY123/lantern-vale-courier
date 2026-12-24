// Lantern Vale — every 3D model as flat-shaded polygons: courier character,
// sail-cart vehicle, five landmarks, village houses, pines and quest props.
// Each builder queues polygons into render.js; positions are world units.

import { PALETTE } from './config.js';
import { pushPoly, shade, sunState } from './render.js';
import { heightAt } from './world.js';

function rot(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [x * c + z * s, -x * s + z * c];
}

// Axis-aligned box rotated by yaw. Local +z is the model's front.
export function queueBox(cx, cy, cz, w, h, d, yaw, color, opts = {}) {
  const x = w / 2, y = h / 2, z = d / 2;
  const corners = [
    [-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z],
    [-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z],
  ].map(([lx, ly, lz]) => {
    const [rx, rz] = rot(lx, lz, yaw);
    return [cx + rx, cy + ly, cz + rz];
  });
  const faces = [
    { idx: [4, 5, 6, 7], f: 1.12 }, { idx: [3, 2, 6, 7], f: 0.98 },
    { idx: [1, 0, 4, 5], f: 0.72 }, { idx: [2, 1, 5, 6], f: 0.84 },
    { idx: [0, 3, 7, 4], f: 0.9 },
  ];
  for (const face of faces) {
    pushPoly(face.idx.map(i => corners[i]), shade(color, face.f * (0.55 + sunState().daylight * 0.5)), opts);
  }
}

// Prism roof: ridge along local z.
export function queueRoof(cx, cy, cz, w, h, d, yaw, color) {
  const x = w / 2, z = d / 2;
  const local = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [0, h, -z], [0, h, z]];
  const pts = local.map(([lx, ly, lz]) => {
    const [rx, rz] = rot(lx, lz, yaw);
    return [cx + rx, cy + ly, cz + rz];
  });
  const day = 0.55 + sunState().daylight * 0.5;
  pushPoly([pts[0], pts[3], pts[5], pts[4]], shade(color, 0.95 * day));
  pushPoly([pts[2], pts[1], pts[4], pts[5]], shade(color, 0.78 * day));
  pushPoly([pts[3], pts[2], pts[5]], shade(color, 0.88 * day));
  pushPoly([pts[1], pts[0], pts[4]], shade(color, 0.7 * day));
}

// Tapered cylinder (lighthouse, tower, trunk) with optional stripe bands.
export function queueCylinder(cx, baseY, cz, rBottom, rTop, h, color, opts = {}) {
  const sides = opts.sides ?? 10;
  const bands = opts.bands ?? 1;
  const day = 0.55 + sunState().daylight * 0.5;
  for (let b = 0; b < bands; b++) {
    const y0 = baseY + (h * b) / bands, y1 = baseY + (h * (b + 1)) / bands;
    const r0 = rBottom + (rTop - rBottom) * (b / bands);
    const r1 = rBottom + (rTop - rBottom) * ((b + 1) / bands);
    const bandColor = opts.stripe && b % 2 === 1 ? opts.stripe : color;
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
      const facing = 0.72 + 0.4 * Math.max(0, Math.cos(a0 + 0.6));
      pushPoly([
        [cx + Math.sin(a0) * r0, y0, cz + Math.cos(a0) * r0],
        [cx + Math.sin(a1) * r0, y0, cz + Math.cos(a1) * r0],
        [cx + Math.sin(a1) * r1, y1, cz + Math.cos(a1) * r1],
        [cx + Math.sin(a0) * r1, y1, cz + Math.cos(a0) * r1],
      ], shade(bandColor, facing * day));
    }
  }
  const cap = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    cap.push([cx + Math.sin(a) * rTop, baseY + h, cz + Math.cos(a) * rTop]);
  }
  pushPoly(cap, shade(opts.capColor ?? color, 1.1 * day));
}

export function queueCone(cx, baseY, cz, r, h, color, sides = 9) {
  const day = 0.55 + sunState().daylight * 0.5;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
    const facing = 0.7 + 0.42 * Math.max(0, Math.cos(a0 + 0.6));
    pushPoly([
      [cx + Math.sin(a0) * r, baseY, cz + Math.cos(a0) * r],
      [cx + Math.sin(a1) * r, baseY, cz + Math.cos(a1) * r],
      [cx, baseY + h, cz],
    ], shade(color, facing * day));
  }
}

// Flat disc facing a yaw (clock face, wheels, balloon roundel).
export function queueDisc(cx, cy, cz, r, yaw, color, opts = {}) {
  const pts = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const [rx, rz] = rot(Math.cos(a) * r, 0, yaw);
    pts.push([cx + rx, cy + Math.sin(a) * r, cz + rz]);
  }
  pushPoly(pts, color, opts);
}

export function queuePine(pine) {
  const s = pine.s;
  queueCylinder(pine.x, pine.h - 0.4, pine.z, 0.55 * s, 0.4 * s, 3.6 * s, PALETTE.trunk, { sides: 5 });
  queueCone(pine.x, pine.h + 2.4 * s, pine.z, 3.4 * s, 7.6 * s, PALETTE.pineDark, 7);
  queueCone(pine.x, pine.h + 6.8 * s, pine.z, 2.2 * s, 6.0 * s, PALETTE.pineLight, 7);
}

export function queueRock(rock) {
  queueBox(rock.x, rock.h + rock.s * 0.5, rock.z, rock.s * 2.2, rock.s * 1.5, rock.s * 1.8, rock.rot, PALETTE.rock);
  queueBox(rock.x + rock.s * 0.5, rock.h + rock.s * 1.15, rock.z, rock.s * 1.3, rock.s, rock.s * 1.2, rock.rot + 0.7, PALETTE.cliff);
}

export function queueHouse(house) {
  const base = house.h - 0.6;
  queueBox(house.x, base + 3.4, house.z, house.w, 6.8, house.d, house.rot, house.wall);
  queueRoof(house.x, base + 6.8, house.z, house.w + 1.6, 4.4, house.d + 1.6, house.rot, house.roof);
  const [dx, dz] = rot(0, house.d / 2 + 0.15, house.rot);
  queueBox(house.x + dx, base + 2.2, house.z + dz, 2.0, 4.4, 0.3, house.rot, PALETTE.trunk);
  for (const side of [-1, 1]) {
    const [wx, wz] = rot(side * house.w * 0.28, house.d / 2 + 0.15, house.rot);
    queueBox(house.x + wx, base + 4.3, house.z + wz, 1.7, 1.7, 0.3, house.rot, PALETTE.lanternGlow, { glow: true });
  }
}

export function queueBeaconPost(beacon, lit) {
  queueCylinder(beacon.x, beacon.h - 0.3, beacon.z, 0.32, 0.26, 4.6, PALETTE.trunk, { sides: 6 });
  queueBox(beacon.x, beacon.h + 5.1, beacon.z, 1.15, 1.15, 1.15, 0.4,
    lit ? PALETTE.lanternGlow : '#9a8a70', lit ? { glow: true } : {});
  queueCone(beacon.x, beacon.h + 5.7, beacon.z, 1.05, 1.0, PALETTE.roofRed, 6);
}

// The courier: teal coat, red cap, glowing lantern backpack, swinging limbs.
// pose: { legSwing, armSwing, carrying, bob } in radians / flags.
export function queueCourier(x, y, z, heading, pose) {
  const at = (lx, ly, lz) => {
    const [rx, rz] = rot(lx, lz, heading);
    return [x + rx, y + ly, z + rz];
  };
  const legL = Math.sin(pose.legSwing) * 1.15, legR = Math.sin(pose.legSwing + Math.PI) * 1.15;
  for (const [side, swing] of [[-0.62, legL], [0.62, legR]]) {
    const hip = at(side, 3.1, 0), foot = at(side, 0.35, swing);
    const mid = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2, (hip[2] + foot[2]) / 2];
    queueBox(mid[0], mid[1], mid[2], 0.85, 3.0, 0.95, heading, '#4a4a63');
    queueBox(foot[0], foot[1], foot[2], 0.95, 0.55, 1.7, heading, '#33302e');
  }
  const bob = pose.bob ?? 0;
  queueBox(x, y + 5.1 + bob, z, 2.7, 3.9, 1.7, heading, PALETTE.coatTeal);          // coat
  const belt = at(0, 3.6 + bob, 0);
  queueBox(belt[0], belt[1], belt[2], 2.85, 0.7, 1.85, heading, PALETTE.coatTrim); // belt
  const scarf = at(0, 7.15 + bob, 0.25);
  queueBox(scarf[0], scarf[1], scarf[2], 2.2, 0.85, 1.9, heading, PALETTE.hatRed); // scarf
  queueBox(x, y + 8.35 + bob, z, 2.05, 2.1, 2.0, heading, PALETTE.skin);           // head
  queueCylinder(x, y + 9.25 + bob, z, 1.85, 1.85, 0.42, PALETTE.hatRed, { sides: 10 }); // cap brim
  queueCone(x, y + 9.55 + bob, z, 1.35, 1.7, PALETTE.hatRed, 10);                  // cap top
  const pack = at(0, 5.6 + bob, -1.45);
  queueBox(pack[0], pack[1], pack[2], 2.1, 3.0, 1.1, heading, PALETTE.parcel);     // backpack
  const lamp = at(0, 6.1 + bob, -2.25);
  queueBox(lamp[0], lamp[1], lamp[2], 1.25, 1.6, 0.8, heading, PALETTE.lanternGlow, { glow: true });
  const armSwing = pose.carrying ? 0 : pose.armSwing;
  for (const side of [-1, 1]) {
    const swing = Math.sin(armSwing + (side > 0 ? 0 : Math.PI)) * 0.95;
    const shoulder = at(side * 1.75, 6.7 + bob, 0);
    const hand = pose.carrying ? at(side * 1.05, 4.7 + bob, 1.75) : at(side * 1.95, 3.9 + bob, swing);
    const mid = [(shoulder[0] + hand[0]) / 2, (shoulder[1] + hand[1]) / 2, (shoulder[2] + hand[2]) / 2];
    queueBox(mid[0], mid[1], mid[2], 0.8, 3.0, 0.85, heading, PALETTE.coatTeal);
    queueBox(hand[0], hand[1], hand[2], 0.75, 0.75, 0.75, heading, PALETTE.skin);
  }
  if (pose.carrying) {
    const parcel = at(0, 5.15 + bob, 1.95);
    queueBox(parcel[0], parcel[1], parcel[2], 2.5, 2.1, 1.9, heading, PALETTE.parcel);
    queueBox(parcel[0], parcel[1] + 0.15, parcel[2], 2.62, 0.42, 2.02, heading, PALETTE.coatTrim);
  }
}

// Sail-cart vehicle: wooden hull, mast and billowing sail, three disc wheels,
// front lantern. pose: { sailPhase, wheelSpin, pitch }
export function queueSailCart(x, y, z, heading, pose) {
  const at = (lx, ly, lz) => {
    const [rx, rz] = rot(lx, lz, heading);
    return [x + rx, y + ly, z + rz];
  };
  queueBox(x, y + 2.0, z, 4.6, 1.7, 8.6, heading, PALETTE.cartWood);               // hull
  const prow = at(0, 2.5, 4.9);
  queueBox(prow[0], prow[1], prow[2], 3.2, 1.5, 2.2, heading, PALETTE.cartWood);
  const bench = at(0, 3.15, -1.6);
  queueBox(bench[0], bench[1], bench[2], 4.0, 0.55, 2.4, heading, PALETTE.parcel);
  const mastBase = at(0, 2.6, 1.3);
  queueCylinder(mastBase[0], mastBase[1], mastBase[2], 0.3, 0.22, 11.5, PALETTE.trunk, { sides: 7 });
  const billow = Math.sin(pose.sailPhase) * 0.9;
  const sailTop = at(0, 13.6, 1.3), sailFoot = at(0, 4.1, 1.3), sailBack = at(3.4 + billow, 5.2, -4.6);
  pushPoly([sailTop, sailFoot, sailBack], shade(PALETTE.sail, 1.02), { line: '#d8c49a' });
  const sailBackMirror = at(-3.4 - billow, 5.2, -4.6);
  pushPoly([sailTop, sailBackMirror, sailFoot], shade('#ffe9bd', 0.97), { line: '#d8c49a' });
  pushPoly([sailTop, sailBack, at(1.9, 9.4, -3.4)], shade('#ffe3ae', 0.96), { line: '#d8c49a' });
  const stripeA = at(0, 10.6, 0.4), stripeB = at(2.4 + billow * 0.55, 8.6, -3.2);
  pushPoly([stripeA, at(0, 9.2, 0.9), stripeB], PALETTE.hatRed, { glow: true });
  const flagWave = Math.sin(pose.sailPhase * 2.4) * 0.5;
  pushPoly([at(0, 14.3, 1.3), at(0, 12.9, 1.3), at(3.6, 13.6 + flagWave, -0.6)],
    PALETTE.hatRed, { glow: true });
  for (const [lx, lz, r] of [[-2.7, 2.6, 1.9], [2.7, 2.6, 1.9], [0, -3.6, 1.5]]) {
    const wheel = at(lx, r, lz);
    queueDisc(wheel[0], wheel[1], wheel[2], r, heading + Math.PI / 2, '#5d4026');
    queueDisc(wheel[0], wheel[1], wheel[2], r * 0.42, heading + Math.PI / 2, PALETTE.coatTrim);
  }
  const lamp = at(0, 4.3, 5.6);
  queueBox(lamp[0], lamp[1], lamp[2], 1.2, 1.5, 0.9, heading, PALETTE.lanternGlow, { glow: true });
  const crates = at(-1.1, 3.7, -3.6);
  queueBox(crates[0], crates[1], crates[2], 2.0, 1.8, 2.0, heading + 0.25, PALETTE.parcel);
}

// Floating star shard: two pyramids, spinning, always glowing.
export function queueShard(x, y, z, spin) {
  const r = 1.55, top = [x, y + 2.5, z], bottom = [x, y - 2.5, z];
  const ring = [];
  for (let i = 0; i < 4; i++) {
    const a = spin + (i / 4) * Math.PI * 2;
    ring.push([x + Math.sin(a) * r, y, z + Math.cos(a) * r]);
  }
  for (let i = 0; i < 4; i++) {
    pushPoly([ring[i], ring[(i + 1) % 4], top], shade(PALETTE.shard, 0.9 + i * 0.09), { glow: true });
    pushPoly([ring[(i + 1) % 4], ring[i], bottom], shade(PALETTE.shard, 0.62 + i * 0.07), { glow: true });
  }
}

// Vertical light pillar marking the current task target, readable across the vale.
export function queueBeaconPillar(x, baseY, z, timeSeconds) {
  const pulse = 0.30 + Math.sin(timeSeconds * 2.6) * 0.10;
  for (let i = 0; i < 4; i++) {
    const a0 = (i / 4) * Math.PI * 2 + timeSeconds * 0.35;
    const a1 = ((i + 1) / 4) * Math.PI * 2 + timeSeconds * 0.35;
    pushPoly([
      [x + Math.sin(a0) * 3.4, baseY, z + Math.cos(a0) * 3.4],
      [x + Math.sin(a1) * 3.4, baseY, z + Math.cos(a1) * 3.4],
      [x + Math.sin(a1) * 2.0, baseY + 64, z + Math.cos(a1) * 2.0],
      [x + Math.sin(a0) * 2.0, baseY + 64, z + Math.cos(a0) * 2.0],
    ], PALETTE.beacon, { alpha: pulse, glow: true });
  }
  queueShard(x, baseY + 12 + Math.sin(timeSeconds * 2.2) * 1.4, z, timeSeconds * 1.8);
}
