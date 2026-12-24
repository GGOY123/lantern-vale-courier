// Lantern Vale — the map that matches the world: minimap with terrain colours,
// the dirt route loop, landmark markers, task target and courier arrow,
// plus a full-screen map overlay with place names (M key).

import { WORLD, ROUTE, LANDMARKS, PALETTE } from './config.js';
import { heightAt, terrainColor } from './world.js';

let terrainImage = null;
const MAP_EXTENT = 400;   // world units from centre to map edge

function buildTerrainImage() {
  const size = 320;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cell = size / 80;
  for (let i = 0; i < 80; i++) {
    for (let j = 0; j < 80; j++) {
      const x = (i / 80 - 0.5) * MAP_EXTENT * 2;
      const z = (j / 80 - 0.5) * MAP_EXTENT * 2;
      const h = heightAt(x, z);
      ctx.fillStyle = h < WORLD.waterLevel ? PALETTE.seaShallow : terrainColor(x, z, h);
      ctx.fillRect(i * cell, j * cell, cell + 1, cell + 1);
    }
  }
  return canvas;
}

function toMap(x, z, cx, cy, radius) {
  return [cx + (x / MAP_EXTENT) * radius, cy + (z / MAP_EXTENT) * radius];
}

function drawRouteAndMarkers(ctx, cx, cy, radius, quest, target, timeSeconds, labels) {
  ctx.strokeStyle = '#fff2cf';
  ctx.lineWidth = Math.max(2, radius * 0.022);
  ctx.setLineDash([radius * 0.05, radius * 0.035]);
  ctx.beginPath();
  ROUTE.forEach(([x, z], i) => {
    const [mx, my] = toMap(x, z, cx, cy, radius);
    if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
  });
  ctx.stroke();
  ctx.setLineDash([]);
  for (const landmark of LANDMARKS) {
    const [mx, my] = toMap(landmark.x, landmark.z, cx, cy, radius);
    const lit = quest && quest.lanternsLit[landmark.id];
    ctx.fillStyle = lit ? PALETTE.lanternGlow : '#ffffff';
    ctx.strokeStyle = '#5d4026';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(mx, my, Math.max(4, radius * 0.035), 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    if (labels) {
      ctx.fillStyle = '#20303c';
      ctx.font = `700 ${Math.max(13, radius * 0.055)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(landmark.name, mx, my - radius * 0.055);
    }
  }
  if (quest) {
    ctx.fillStyle = '#7ee8fa';
    for (const shard of quest.shards) {
      if (shard.taken) continue;
      const [mx, my] = toMap(shard.x, shard.z, cx, cy, radius);
      ctx.beginPath(); ctx.arc(mx, my, Math.max(2.2, radius * 0.016), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (target) {
    const [mx, my] = toMap(target.x, target.z, cx, cy, radius);
    const pulse = 1 + Math.sin(timeSeconds * 4) * 0.25;
    ctx.fillStyle = '#ffcf3f';
    ctx.strokeStyle = '#8a5a00';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = (i % 2 ? 0.45 : 1) * radius * 0.075 * pulse;
      const px = mx + Math.cos(a) * r, py = my + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

function drawPlayerArrow(ctx, player, cx, cy, radius) {
  const [mx, my] = toMap(player.x, player.z, cx, cy, radius);
  const a = Math.atan2(Math.sin(player.heading), -Math.cos(player.heading));
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(a);
  ctx.fillStyle = '#ff4757';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  const s = Math.max(9, radius * 0.07);
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.62, s * 0.8); ctx.lineTo(0, s * 0.38); ctx.lineTo(-s * 0.62, s * 0.8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Circular minimap, top-right. North is up; the arrow turns with the courier.
export function drawMinimap(ctx, width, player, quest, target, timeSeconds) {
  if (!terrainImage) terrainImage = buildTerrainImage();
  const radius = Math.min(118, width * 0.105);
  const cx = width - radius - 22, cy = radius + 22;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(terrainImage, cx - radius, cy - radius, radius * 2, radius * 2);
  drawRouteAndMarkers(ctx, cx, cy, radius, quest, target, timeSeconds, false);
  drawPlayerArrow(ctx, player, cx, cy, radius);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,248,230,0.95)';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#20303c';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, cy - radius - 7);
  return { cx, cy, radius };
}

// Full map overlay (M): same world, bigger, every place named.
export function drawBigMap(ctx, width, height, player, quest, target, timeSeconds) {
  if (!terrainImage) terrainImage = buildTerrainImage();
  ctx.fillStyle = 'rgba(16,28,38,0.72)';
  ctx.fillRect(0, 0, width, height);
  const radius = Math.min(width, height) * 0.42;
  const cx = width / 2, cy = height / 2 + 14;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(terrainImage, cx - radius, cy - radius, radius * 2, radius * 2);
  drawRouteAndMarkers(ctx, cx, cy, radius, quest, target, timeSeconds, true);
  drawPlayerArrow(ctx, player, cx, cy, radius);
  ctx.restore();
  ctx.strokeStyle = '#fff8e6';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Lantern Vale — route map', cx, cy - radius - 22);
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Dashed line: dirt route · Gold star: current task · M closes', cx, cy + radius + 36);
}
