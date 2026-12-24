// Lantern Vale — game loop and state: courier movement on foot and by
// sail-cart, orbit camera, quest updates, world rendering and HUD.
// Static files only, no network: open game/index.html in desktop Chrome.

import { WORLD, TUNING, SPAWN, LANDMARKS, ROUTE } from './config.js';
import { heightAt, routeDistance, scatterWorld } from './world.js';
import { view, setViewport, beginFrame, flushPolys, drawSky, queueTerrain, project } from './render.js';
import {
  queueCourier, queueSailCart, queuePine, queueRock, queueHouse,
  queueBeaconPost, queueShard, queueBeaconPillar,
} from './models.js';
import { queueLandmarks } from './landmarks.js';
import { createQuestState, currentTarget, updateQuests, isComplete } from './quests.js';
import { drawMinimap, drawBigMap } from './minimap.js';
import {
  drawTitleRibbon, drawQuestCard, drawCompass, drawStaminaAndSpeed,
  drawControlsHint, drawToast, drawTitleScreen, drawPauseScreen, drawCompletionBanner,
  drawLandmarkTags, drawInteractPrompt,
} from './hud.js';
import { initInput, moveIntent, drainActions, drainMouse } from './input.js';
import { initAudio, toggleMute, setWindLevel, playStep, playCartCreak, playQuestEvent } from './audio.js';
import { SHOTS } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

export const state = {
  mode: 'title',               // title | playing | paused | map
  time: 0,
  timeOfDay: WORLD.startTimeOfDay,
  player: { x: SPAWN.x, y: heightAt(SPAWN.x, SPAWN.z), z: SPAWN.z, heading: SPAWN.heading, speed: 0, vy: 0, grounded: true },
  cart: { x: SPAWN.x - 9, z: SPAWN.z - 4, heading: SPAWN.heading + 0.3, speed: 0 },
  driving: false,
  stamina: 1,
  camYaw: SPAWN.heading,
  camPitch: 0.22,
  camDist: TUNING.cameraDistance,
  pose: { legSwing: 0, armSwing: 0, bob: 0 },
  quest: createQuestState(),
  scatter: scatterWorld(),
  stepTimer: 0,
  creakTimer: 0,
};

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  setViewport(canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();
initInput(canvas);

const params = new URLSearchParams(location.search);
if (params.get('shot') && SHOTS[params.get('shot')]) { SHOTS[params.get('shot')](state); state.frozen = true; }
if (params.has('play')) state.mode = 'playing';

function angleLerp(a, b, t) {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}

function groundY(x, z) {
  return Math.max(heightAt(x, z), WORLD.waterLevel - 0.4);
}

function updateOnFoot(dt) {
  const intent = moveIntent();
  const moving = intent.forward !== 0 || intent.strafe !== 0;
  const sprinting = intent.sprint && state.stamina > 0.02 && moving;
  const topSpeed = sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed;
  if (moving) {
    const desired = state.camYaw + Math.atan2(intent.strafe, intent.forward);
    state.player.heading = angleLerp(state.player.heading, desired, dt * TUNING.turnRate);
    state.player.speed = Math.min(topSpeed, state.player.speed + TUNING.acceleration * dt);
  } else {
    state.player.speed = Math.max(0, state.player.speed - TUNING.acceleration * 1.6 * dt);
  }
  state.stamina = Math.min(1, Math.max(0,
    state.stamina + (sprinting ? -dt * 0.16 : dt * 0.11)));
  const p = state.player;
  p.x += Math.sin(p.heading) * p.speed * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;
  const dist = Math.hypot(p.x, p.z);
  if (dist > WORLD.playRadius) { p.x *= WORLD.playRadius / dist; p.z *= WORLD.playRadius / dist; }
  const ground = groundY(p.x, p.z);
  if (!p.grounded || p.y > ground) {
    p.vy -= TUNING.gravity * dt;
    p.y += p.vy * dt;
    if (p.y <= ground) { p.y = ground; p.vy = 0; p.grounded = true; }
  } else {
    p.y = ground;
  }
  const stride = p.speed / TUNING.sprintSpeed;
  state.pose.legSwing += dt * (4 + p.speed * 0.85) * (p.speed > 0.4 ? 1 : 0);
  state.pose.armSwing = state.pose.legSwing;
  state.pose.bob = Math.abs(Math.sin(state.pose.legSwing)) * 0.35 * stride;
  if (p.speed > 2 && p.grounded) {
    state.stepTimer -= dt * p.speed;
    if (state.stepTimer <= 0) { playStep(sprinting); state.stepTimer = 6.5; }
  }
}

function updateDriving(dt) {
  const intent = moveIntent();
  const cart = state.cart;
  const onRoute = routeDistance(cart.x, cart.z) < 8;
  const topSpeed = onRoute ? TUNING.cartSpeed : TUNING.cartOffRouteSpeed;
  if (intent.forward > 0) cart.speed = Math.min(topSpeed, cart.speed + 15 * dt);
  else if (intent.forward < 0) cart.speed = Math.max(-9, cart.speed - 22 * dt);
  else cart.speed -= cart.speed * Math.min(1, dt * 0.55);
  const steer = intent.strafe * TUNING.cartTurnRate * Math.min(1, Math.abs(cart.speed) / 12);
  cart.heading += steer * dt * Math.sign(cart.speed || 1);
  cart.x += Math.sin(cart.heading) * cart.speed * dt;
  cart.z += Math.cos(cart.heading) * cart.speed * dt;
  const dist = Math.hypot(cart.x, cart.z);
  if (dist > WORLD.playRadius) { cart.x *= WORLD.playRadius / dist; cart.z *= WORLD.playRadius / dist; }
  state.player.x = cart.x;
  state.player.z = cart.z;
  state.player.y = groundY(cart.x, cart.z) + 3.4;
  state.player.heading = cart.heading;
  state.player.speed = Math.abs(cart.speed);
  if (Math.abs(cart.speed) > 6) {
    state.creakTimer -= dt;
    if (state.creakTimer <= 0) { playCartCreak(); state.creakTimer = 0.9; }
  }
}

function handleActions() {
  for (const action of drainActions()) {
    initAudio();
    if (action === 'start' && state.mode === 'title') state.mode = 'playing';
    if (action === 'pause') state.mode = state.mode === 'paused' ? 'playing' : 'paused';
    if (action === 'map' && state.mode !== 'title') state.mode = state.mode === 'map' ? 'playing' : 'map';
    if (action === 'mute') toggleMute();
    if (action === 'jump' && state.mode === 'playing' && !state.driving && state.player.grounded) {
      state.player.vy = TUNING.jumpVelocity;
      state.player.grounded = false;
      playQuestEvent('jump');
    }
    if (action === 'mount' && state.mode === 'playing') {
      if (state.driving) {
        state.driving = false;
        state.player.x = state.cart.x + Math.cos(state.cart.heading) * 6;
        state.player.z = state.cart.z - Math.sin(state.cart.heading) * 6;
        state.player.y = groundY(state.player.x, state.player.z);
        state.player.speed = 0;
        playQuestEvent('mount');
      } else if (Math.hypot(state.player.x - state.cart.x, state.player.z - state.cart.z) < 13) {
        state.driving = true;
        playQuestEvent('mount');
      }
    }
    if (action === 'reset' && state.mode === 'playing') {
      let best = null, bestD = Infinity;
      for (const [x, z] of ROUTE) {
        const d = Math.hypot(state.player.x - x, state.player.z - z);
        if (d < bestD) { bestD = d; best = [x, z]; }
      }
      state.player.x = best[0]; state.player.z = best[1];
      state.player.y = groundY(best[0], best[1]);
      if (state.driving) { state.cart.x = best[0]; state.cart.z = best[1]; state.cart.speed = 0; }
    }
  }
}

function updateCamera(dt) {
  const mouse = drainMouse();
  state.camYaw += mouse.dx * 0.0052;
  state.camPitch = Math.min(1.05, Math.max(0.06, state.camPitch + mouse.dy * 0.0042));
  state.camDist = Math.min(TUNING.cameraMaxDistance,
    Math.max(TUNING.cameraMinDistance, state.camDist + mouse.wheel * 4));
  const p = state.player;
  const backX = p.x - Math.sin(state.camYaw) * Math.cos(state.camPitch) * state.camDist;
  const backZ = p.z - Math.cos(state.camYaw) * Math.cos(state.camPitch) * state.camDist;
  const camY = p.y + 4.2 + Math.sin(state.camPitch) * state.camDist;
  view.camX = backX;
  view.camZ = backZ;
  view.camY = Math.max(camY, heightAt(backX, backZ) + 3.2);
  view.yaw = state.camYaw;
  view.pitch = state.camPitch + 0.03;
  view.timeOfDay = state.timeOfDay;
}

function queueWorld() {
  const p = state.player;
  const focusX = p.x, focusZ = p.z;
  queueTerrain(focusX, focusZ);
  const near = (x, z, r) => Math.hypot(x - focusX, z - focusZ) < r;
  for (const pine of state.scatter.pines) {
    if (near(pine.x, pine.z, 270) && Math.hypot(pine.x - view.camX, pine.z - view.camZ) > 11) queuePine(pine);
  }
  for (const rock of state.scatter.rocks) if (near(rock.x, rock.z, 260)) queueRock(rock);
  for (const house of state.scatter.houses) queueHouse(house);
  for (const beacon of state.scatter.beacons) {
    if (near(beacon.x, beacon.z, 340)) queueBeaconPost(beacon, true);
  }
  queueLandmarks(state.quest.lanternsLit, state.time);
  const target = currentTarget(state.quest);
  if (target) queueBeaconPillar(target.x, Math.max(target.h, 1), target.z, state.time);
  for (const shard of state.quest.shards) {
    if (!shard.taken && near(shard.x, shard.z, 360)) {
      queueShard(shard.x, shard.h + 3.4 + Math.sin(state.time * 2 + shard.x) * 0.7, shard.z, state.time * 1.6);
    }
  }
  const cartY = groundY(state.cart.x, state.cart.z);
  queueSailCart(state.cart.x, cartY, state.cart.z, state.cart.heading,
    { sailPhase: state.time * 2.1, wheelSpin: state.time });
  if (state.driving) {
    queueCourier(p.x, p.y, p.z, p.heading,
      { legSwing: 0.5, armSwing: 0, carrying: false, bob: Math.sin(state.time * 6) * 0.12 });
  } else {
    queueCourier(p.x, p.y, p.z, p.heading,
      { ...state.pose, carrying: state.quest.carrying });
  }
}

function drawFrame() {
  drawSky(ctx, state.time);
  beginFrame();
  queueWorld();
  flushPolys(ctx);
  const target = currentTarget(state.quest);
  if (state.mode === 'playing' || state.mode === 'paused') {
    drawTitleRibbon(ctx);
    drawQuestCard(ctx, state.quest, target, state.player, state.time);
    drawCompass(ctx, canvas.width, state.camYaw, state.player, LANDMARKS);
    drawMinimap(ctx, canvas.width, state.player, state.quest, target, state.time);
    drawLandmarkTags(ctx, state.player, LANDMARKS, project, heightAt);
    drawStaminaAndSpeed(ctx, canvas.width, canvas.height, state.stamina, state.player.speed, state.driving);
    const nearCart = Math.hypot(state.player.x - state.cart.x, state.player.z - state.cart.z) < 13;
    drawInteractPrompt(ctx, canvas.width, canvas.height,
      state.driving ? 'E — step off the sail-cart' : nearCart ? 'E — mount the sail-cart' : '');
    drawControlsHint(ctx, canvas.width, canvas.height, state.driving);
    if (state.quest.message && state.time < state.quest.messageUntil) {
      drawToast(ctx, canvas.width, state.quest.message);
    }
    if (isComplete(state.quest)) drawCompletionBanner(ctx, canvas.width, canvas.height, state.quest, state.time);
  }
  if (state.mode === 'title') drawTitleScreen(ctx, canvas.width, canvas.height);
  if (state.mode === 'paused') drawPauseScreen(ctx, canvas.width, canvas.height);
  if (state.mode === 'map') {
    drawBigMap(ctx, canvas.width, canvas.height, state.player, state.quest, target, state.time);
  }
  canvas.dataset.mode = state.mode;
  canvas.dataset.driving = String(state.driving);
  canvas.dataset.delivered = String(state.quest.delivered);
  canvas.dataset.carrying = String(state.quest.carrying);
  canvas.dataset.lanterns = String(Object.keys(state.quest.lanternsLit).length);
  canvas.dataset.shards = String(state.quest.shardsTaken);
  canvas.dataset.playerX = state.player.x.toFixed(1);
  canvas.dataset.playerZ = state.player.z.toFixed(1);
  canvas.dataset.speed = state.player.speed.toFixed(1);
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  handleActions();
  if (state.mode === 'playing') {
    state.time += dt;
    state.timeOfDay = (state.timeOfDay + dt / WORLD.dayLengthSeconds) % 1;
    if (!state.frozen) { if (state.driving) updateDriving(dt); else updateOnFoot(dt); }
    const events = updateQuests(state.quest, state.player, state.time);
    for (const event of events) {
      playQuestEvent(event);
      statusLine.textContent = state.quest.message;
    }
    setWindLevel(state.player.speed / TUNING.cartSpeed);
  } else if (state.mode === 'title' || state.mode === 'map') {
    state.time += dt;   // world stays alive behind title and map
  }
  updateCamera(dt);
  drawFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
