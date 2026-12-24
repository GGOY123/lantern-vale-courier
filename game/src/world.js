// Lantern Vale — the island itself: analytic terrain height, ground colour,
// deterministic scatter (pines, rocks, houses) and route geometry.
// Pure functions only, so node tests can verify the world without a browser.

import { WORLD, PALETTE, ROUTE, LANDMARKS } from './config.js';

// Small deterministic hash so scatter is identical on every load and in tests.
export function hash2(x, z) {
  let h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function gauss(x, z, cx, cz, radius, height) {
  const dx = x - cx, dz = z - cz;
  return height * Math.exp(-(dx * dx + dz * dz) / (radius * radius));
}

// Terrain height: island dome + named hills + gentle rolling, carved lake basin.
export function heightAt(x, z) {
  const d = Math.hypot(x, z);
  let h = 14 * Math.max(0, 1 - (d / WORLD.islandRadius) ** 2);       // island dome
  h += gauss(x, z, -196, -120, 92, 30);                               // Windmill Hill
  h += gauss(x, z, 238, -168, 78, 24);                                // Lighthouse Point
  h += gauss(x, z, 40, -220, 110, 38);                                // north peak (snow)
  h += gauss(x, z, -260, 60, 96, 20);                                 // west shoulder
  h += gauss(x, z, 210, 210, 90, 15);                                 // Balloon Dock rise
  h += gauss(x, z, 0, 46, 74, 5);                                     // village terrace
  h -= gauss(x, z, -128, 168, 66, 13);                                // Sunken Arch lake basin
  h += 2.2 * Math.sin(x * 0.021 + 1.7) * Math.cos(z * 0.019 - 0.6);   // rolling meadow
  h += 1.1 * Math.sin(x * 0.055) * Math.sin(z * 0.047 + 2.1);
  const sea = -7 * smoothstep(WORLD.islandRadius - 30, WORLD.islandRadius + 90, d);
  return h + sea;
}

export function smoothstep(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function slopeAt(x, z) {
  const e = 2.5;
  const dx = heightAt(x + e, z) - heightAt(x - e, z);
  const dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.hypot(dx, dz) / (2 * e);
}

// Distance from a point to the route polyline; drives dirt colour and cart grip.
export function routeDistance(x, z) {
  let best = Infinity;
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1];
    const abx = bx - ax, abz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz)));
    const px = ax + abx * t, pz = az + abz * t;
    best = Math.min(best, Math.hypot(x - px, z - pz));
  }
  return best;
}

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

// Ground colour by height, slope, route distance and meadow patch noise.
export function terrainColor(x, z, h) {
  if (h < WORLD.waterLevel + 0.7) return mixHex(PALETTE.sand, PALETTE.seaShallow, smoothstep(0.7, -2, h));
  const slope = slopeAt(x, z);
  let c = mixHex(PALETTE.grass, PALETTE.meadow, hash2(Math.floor(x / 26), Math.floor(z / 26)) * 0.5);
  c = mixHex(rgbToHex(c), PALETTE.forestFloor, smoothstep(0.45, 0.85, hash2(Math.floor(x / 44) + 9, Math.floor(z / 44))) * 0.55);
  if (h > 29) c = mixHex(rgbToHex(c), PALETTE.rock, smoothstep(29, 38, h));
  if (h > 39) c = mixHex(rgbToHex(c), PALETTE.snow, smoothstep(39, 45, h));
  if (slope > 0.55) c = mixHex(rgbToHex(c), PALETTE.cliff, smoothstep(0.55, 1.0, slope));
  const rd = routeDistance(x, z);
  if (rd < 5.6 && h > WORLD.waterLevel + 0.4) c = mixHex(rgbToHex(c), PALETTE.dirtRoute, smoothstep(5.6, 2.6, rd));
  return c;
}

function rgbToHex(rgb) {
  if (rgb.startsWith('#')) return rgb;
  const m = rgb.match(/\d+/g).map(Number);
  return '#' + m.map(v => v.toString(16).padStart(2, '0')).join('');
}
export { mixHex, rgbToHex };

// Deterministic scatter: pines on grass away from route/village, rocks on slopes,
// village houses around the clock tower, beacon posts along the route.
export function scatterWorld() {
  const pines = [], rocks = [], houses = [], beacons = [], flowers = [];
  for (let gx = -330; gx <= 330; gx += 13) {
    for (let gz = -330; gz <= 330; gz += 13) {
      const x = gx + (hash2(gx, gz) - 0.5) * 9;
      const z = gz + (hash2(gz, gx + 31) - 0.5) * 9;
      const h = heightAt(x, z);
      if (h < WORLD.waterLevel + 1.2 || h > 44) continue;
      const rd = routeDistance(x, z);
      const villageD = Math.hypot(x, z - 46);
      const landmarkD = Math.min(...LANDMARKS.map(l => Math.hypot(x - l.x, z - l.z)));
      const r = hash2(gx * 3 + 7, gz * 5 - 2);
      if (rd > 10 && villageD > 52 && landmarkD > 34 && slopeAt(x, z) < 0.62 && r < 0.42) {
        pines.push({ x, z, h, s: 0.55 + hash2(gx, gz + 99) * 0.55, lean: (hash2(gz, gx) - 0.5) * 0.08 });
      } else if (r > 0.93 && rd > 8) {
        rocks.push({ x, z, h, s: 0.45 + hash2(gx + 5, gz) * 1.0, rot: hash2(gx, gz) * Math.PI });
      } else if (r > 0.80 && r <= 0.93 && rd > 6 && villageD > 40) {
        flowers.push({ x, z, h, hue: Math.floor(hash2(gx + 13, gz + 7) * 4) });
      }
    }
  }
  const houseSpots = [
    [-30, 30, 0.4], [-34, 62, -0.3], [30, 28, -0.5], [34, 64, 0.3], [-16, 14, 0.1],
    [18, 12, -0.2], [-44, 46, 0.9], [46, 46, -0.9], [0, 78, 0], [-24, 84, 0.5], [26, 86, -0.4],
  ];
  houseSpots.forEach(([x, z, rot], i) => {
    houses.push({ x, z, h: heightAt(x, z), rot, w: 11 + (i % 3) * 2.5, d: 9 + (i % 2) * 2,
      wall: i % 2 ? PALETTE.wallStone : PALETTE.wallCream,
      roof: i % 3 === 0 ? PALETTE.roofBlue : PALETTE.roofRed });
  });
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.floor(len / 46);
    for (let s = 1; s <= steps; s++) {
      const x = ax + (bx - ax) * (s / (steps + 1)), z = az + (bz - az) * (s / (steps + 1));
      beacons.push({ x: x + 5.5, z: z + 5.5, h: heightAt(x + 5.5, z + 5.5) });
    }
  }
  return { pines, rocks, houses, beacons, flowers };
}

export function landmarkById(id) {
  return LANDMARKS.find(l => l.id === id);
}

export function landmarkGround(id) {
  const l = landmarkById(id);
  return { ...l, h: heightAt(l.x, l.z) };
}
