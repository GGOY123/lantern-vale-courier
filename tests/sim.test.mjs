// Lantern Vale world/quest simulation tests (node tests/sim.test.mjs).
// Verifies terrain, route, scatter and the full task chain without a browser.
import assert from 'node:assert';
import { heightAt, routeDistance, scatterWorld, landmarkGround } from '../game/src/world.js';
import { createQuestState, currentTarget, updateQuests, isComplete } from '../game/src/quests.js';
import { LANDMARKS, ROUTE, WORLD } from '../game/src/config.js';

// Every landmark stands on reachable ground (arch lantern over the lake).
for (const landmark of LANDMARKS) {
  const ground = landmarkGround(landmark.id);
  assert.ok(Number.isFinite(ground.h), `${landmark.id} height finite`);
  if (landmark.id !== 'arch') assert.ok(ground.h > WORLD.waterLevel, `${landmark.id} above water`);
}
assert.ok(heightAt(-128, 168) < WORLD.waterLevel, 'arch lake basin below water');
assert.ok(heightAt(40, -220) > 38, 'north peak is the high ground');
assert.ok(heightAt(0, 118) > WORLD.waterLevel + 5, 'spawn on dry land');

// Route loop is closed and passes every landmark neighbourhood.
assert.deepEqual(ROUTE[0], ROUTE[ROUTE.length - 1], 'route loop closed');
for (const landmark of LANDMARKS) {
  assert.ok(routeDistance(landmark.x, landmark.z) < 30, `route reaches ${landmark.id}`);
}
assert.ok(routeDistance(0, 62) < 1, 'route point on route');

// Scatter is deterministic and plentiful but bounded.
const a = scatterWorld(), b = scatterWorld();
assert.equal(a.pines.length, b.pines.length, 'scatter deterministic');
assert.ok(a.pines.length > 300 && a.pines.length < 1200, `pines ${a.pines.length}`);
assert.equal(a.houses.length, 11, 'village houses');
assert.ok(a.beacons.length >= 20, `route beacons ${a.beacons.length}`);
for (const pine of a.pines) assert.ok(routeDistance(pine.x, pine.z) > 10, 'no pine on route');

// Full task chain: teleport-walk the courier through every objective.
const quest = createQuestState();
let time = 0;
function visit(x, z) {
  time += 30;
  return updateQuests(quest, { x, y: heightAt(x, z), z }, time);
}
assert.match(currentTarget(quest).title, /Pick up a parcel at Clock Tower/);
visit(0, 46);                                    // pickup leg 1 (+ clock lantern)
assert.equal(quest.carrying, true, 'carrying after pickup');
assert.match(currentTarget(quest).title, /windmill/);
visit(-196, -120);                               // deliver leg 1, next pickup same visit? no: deliver first
assert.equal(quest.delivered, 1, 'leg 1 delivered');
visit(-196, -120);                               // pickup leg 2
assert.equal(quest.carrying, true, 'carrying leg 2');
visit(238, -168);                                // deliver leg 2
visit(238, -168);                                // pickup leg 3
visit(176, 196);                                 // deliver leg 3
assert.equal(quest.delivered, 3, 'all parcels delivered');
assert.match(currentTarget(quest).title, /Light the lantern/);
visit(-128, 168);                                // last lantern (arch)
assert.ok(isComplete(quest), 'quest complete after arch lantern');
assert.equal(Object.keys(quest.lanternsLit).length, 5, 'five lanterns lit');

// Shards collect by proximity and height.
const quest2 = createQuestState();
const shard = quest2.shards[0];
updateQuests(quest2, { x: shard.x, y: shard.h + 3.2, z: shard.z }, 10);
assert.equal(quest2.shardsTaken, 1, 'shard collected');

console.log('sim.test.mjs PASS — terrain, route, scatter, quest chain, shards');
