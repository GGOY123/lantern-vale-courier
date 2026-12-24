// Lantern Vale — task chain: three parcel deliveries along the route, five
// landmark lanterns to light, twelve star shards hidden off the route.
// Pure state machine; main.js feeds it player position and reads the target.

import { PARCEL_LEGS, SHARD_SPOTS, LANDMARKS, TUNING } from './config.js';
import { heightAt, landmarkById } from './world.js';

export function createQuestState() {
  return {
    legIndex: 0,               // which parcel leg is active
    carrying: false,           // parcel picked up, heading to destination
    delivered: 0,
    lanternsLit: {},           // landmarkId -> true
    shards: SHARD_SPOTS.map(([x, z]) => ({ x, z, h: heightAt(x, z), taken: false })),
    shardsTaken: 0,
    startedAt: null,
    finishedAt: null,
    message: '',
    messageUntil: 0,
  };
}

// Where the beacon pillar and map marker point right now.
export function currentTarget(quest) {
  if (quest.legIndex < PARCEL_LEGS.length) {
    const leg = PARCEL_LEGS[quest.legIndex];
    const place = landmarkById(quest.carrying ? leg.to : leg.from);
    return {
      x: place.x, z: place.z, h: heightAt(place.x, place.z),
      title: quest.carrying ? leg.label : `Pick up a parcel at ${place.name}`,
      placeName: place.name,
    };
  }
  const unlit = LANDMARKS.find(l => !quest.lanternsLit[l.id]);
  if (unlit) {
    return {
      x: unlit.x, z: unlit.z, h: heightAt(unlit.x, unlit.z),
      title: `Light the lantern at ${unlit.name}`,
      placeName: unlit.name,
    };
  }
  return null;
}

export function questProgressText(quest) {
  const lit = Object.keys(quest.lanternsLit).length;
  return `Parcels ${quest.delivered}/3 · Lanterns ${lit}/5 · Shards ${quest.shardsTaken}/12`;
}

export function isComplete(quest) {
  return quest.delivered >= 3 && Object.keys(quest.lanternsLit).length >= 5;
}

// Advance the chain from player position. Returns event names for sound/HUD:
// 'pickup' | 'deliver' | 'lantern' | 'shard' | 'complete'.
export function updateQuests(quest, player, timeSeconds) {
  const events = [];
  if (quest.startedAt === null) quest.startedAt = timeSeconds;
  const target = currentTarget(quest);
  if (target && Math.hypot(player.x - target.x, player.z - target.z) < TUNING.interactRadius + 4) {
    if (quest.legIndex < PARCEL_LEGS.length && !quest.carrying) {
      quest.carrying = true;
      quest.message = `Parcel aboard — ${PARCEL_LEGS[quest.legIndex].label.toLowerCase()}`;
      events.push('pickup');
    } else if (quest.legIndex < PARCEL_LEGS.length && quest.carrying) {
      quest.carrying = false;
      quest.delivered += 1;
      quest.legIndex += 1;
      quest.message = quest.delivered >= 3
        ? 'All parcels delivered! Light every landmark lantern.'
        : `Delivered ${quest.delivered}/3 — next parcel waits nearby.`;
      events.push('deliver');
    }
    quest.messageUntil = timeSeconds + 5;
  }
  for (const landmark of LANDMARKS) {
    if (!quest.lanternsLit[landmark.id] &&
        Math.hypot(player.x - landmark.x, player.z - landmark.z) < 26) {
      quest.lanternsLit[landmark.id] = true;
      quest.message = `${landmark.name} lantern lit (${Object.keys(quest.lanternsLit).length}/5)`;
      quest.messageUntil = timeSeconds + 5;
      events.push('lantern');
    }
  }
  for (const shard of quest.shards) {
    if (!shard.taken && Math.hypot(player.x - shard.x, player.z - shard.z) < TUNING.shardRadius + 1.5 &&
        Math.abs(player.y - (shard.h + 3.2)) < 9) {
      shard.taken = true;
      quest.shardsTaken += 1;
      quest.message = `Star shard ${quest.shardsTaken}/12`;
      quest.messageUntil = timeSeconds + 3.5;
      events.push('shard');
    }
  }
  if (isComplete(quest) && quest.finishedAt === null) {
    quest.finishedAt = timeSeconds;
    events.push('complete');
  }
  return events;
}

export function formatElapsed(quest, timeSeconds) {
  if (quest.startedAt === null) return '0:00';
  const end = quest.finishedAt ?? timeSeconds;
  const s = Math.max(0, Math.floor(end - quest.startedAt));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
