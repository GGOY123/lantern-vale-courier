// Lantern Vale — deterministic screenshot setups (?shot=cover|cart|map|summit).
// Each places the courier, cart, camera, quest progress and time of day so the
// real renderer shows map, character, route, landmarks, task and vehicle.

import { heightAt } from './world.js';

function place(state, x, z, heading, camYaw, camPitch, camDist) {
  state.player.x = x;
  state.player.z = z;
  state.player.y = heightAt(x, z);
  state.player.heading = heading;
  state.player.speed = 0;
  state.camYaw = camYaw;
  state.camPitch = camPitch;
  state.camDist = camDist;
}

// Cover: courier with parcel in the foreground, sail-cart beside, dirt route
// winding to Clock Tower Village, lighthouse and windmill on the horizon.
export function shotCover(state) {
  place(state, -16, 114, Math.PI - 0.55, Math.PI - 0.18, 0.15, 42);
  state.cart.x = -31; state.cart.z = 126; state.cart.heading = Math.PI + 0.55;
  state.driving = false;
  state.pose.legSwing = 0.7;
  state.quest.carrying = true;
  state.quest.lanternsLit = { clocktower: true };
  state.quest.shardsTaken = 3;
  state.quest.shards.forEach((s, i) => { s.taken = i < 3; });
  state.timeOfDay = 0.36;
  state.mode = 'playing';
}

// Cart: driving the coastal route toward Lighthouse Point, sail full.
export function shotCart(state) {
  place(state, 208, -28, Math.PI + 0.06, Math.PI - 0.42, 0.10, 46);
  state.player.speed = 27;
  state.cart.x = state.player.x; state.cart.z = state.player.z;
  state.cart.heading = Math.PI + 0.06;
  state.cart.speed = 27;
  state.driving = true;
  state.quest.legIndex = 1;
  state.quest.carrying = true;
  state.quest.delivered = 1;
  state.quest.lanternsLit = { clocktower: true, windmill: true };
  state.quest.shardsTaken = 6;
  state.quest.shards.forEach((s, i) => { s.taken = i < 6; });
  state.timeOfDay = 0.44;
  state.mode = 'playing';
}

// Map: full route map open at Sunken Arch Lake, three lanterns already lit.
export function shotMap(state) {
  place(state, -122, 196, Math.PI, Math.PI, 0.34, 30);
  state.cart.x = -114; state.cart.z = 202; state.cart.heading = Math.PI - 0.4;
  state.driving = false;
  state.quest.legIndex = 2;
  state.quest.carrying = true;
  state.quest.delivered = 2;
  state.quest.lanternsLit = { clocktower: true, windmill: true, arch: true };
  state.quest.shardsTaken = 9;
  state.quest.shards.forEach((s, i) => { s.taken = i < 9; });
  state.timeOfDay = 0.52;
  state.mode = 'map';
}

// Summit: sunset at Windmill Hill, every lantern lit, completion banner up.
export function shotSummit(state) {
  place(state, -124, -36, 3.86, 3.60, 0.10, 42);
  state.cart.x = -106; state.cart.z = -52; state.cart.heading = 3.6;
  state.driving = false;
  state.pose.legSwing = 0.4;
  state.quest.legIndex = 3;
  state.quest.carrying = false;
  state.quest.delivered = 3;
  state.quest.lanternsLit = { clocktower: true, windmill: true, lighthouse: true, arch: true, balloon: true };
  state.quest.shardsTaken = 11;
  state.quest.shards.forEach((s, i) => { s.taken = i < 11; });
  state.quest.startedAt = state.time - 754;
  state.quest.finishedAt = state.time;
  state.timeOfDay = 0.72;
  state.mode = 'playing';
}

export const SHOTS = { cover: shotCover, cart: shotCart, map: shotMap, summit: shotSummit };
