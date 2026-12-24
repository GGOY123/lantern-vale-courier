// Lantern Vale — heads-up display drawn on the game canvas so screenshots
// show it: title ribbon, quest card with distance, compass strip, stamina
// and cart speed, message toasts, title / pause / completion screens.

import { CONTROLS_TEXT } from './config.js';
import { questProgressText, formatElapsed } from './quests.js';

function roundedPanel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
}

export function drawTitleRibbon(ctx) {
  roundedPanel(ctx, 20, 18, 330, 64, 'rgba(24,38,50,0.78)');
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LANTERN VALE', 38, 52);
  ctx.fillStyle = '#eaf4ff';
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText('Open-world courier · foot or sail-cart', 38, 74);
}

// Quest card: current task, target place, live distance, overall progress.
export function drawQuestCard(ctx, quest, target, player, timeSeconds) {
  const y = 96;
  roundedPanel(ctx, 20, y, 392, 104, 'rgba(24,38,50,0.78)');
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CURRENT TASK', 38, y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 21px system-ui, sans-serif';
  const title = target ? target.title : 'The vale is lit — free roam!';
  ctx.fillText(title.length > 34 ? title.slice(0, 33) + '…' : title, 38, y + 60);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = '600 17px system-ui, sans-serif';
  const dist = target ? Math.round(Math.hypot(player.x - target.x, player.z - target.z)) : 0;
  ctx.fillText(target ? `${target.placeName} · ${dist} m · follow the light pillar` : 'Every lantern burns bright.',
    38, y + 86);
  roundedPanel(ctx, 20, y + 114, 438, 42, 'rgba(24,38,50,0.66)');
  ctx.fillStyle = '#eaf4ff';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(questProgressText(quest), 38, y + 141);
}

// Compass strip across the top centre, landmark ticks included.
export function drawCompass(ctx, width, camYaw, player, landmarks) {
  const cx = width / 2, y = 34, span = Math.min(360, width * 0.32);
  roundedPanel(ctx, cx - span / 2, 14, span, 40, 'rgba(24,38,50,0.66)');
  const names = [[0, 'S'], [Math.PI / 2, 'E'], [Math.PI, 'N'], [Math.PI * 1.5, 'W']];
  ctx.textAlign = 'center';
  for (const [angle, label] of names) {
    let diff = angle - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.15) continue;
    const x = cx + (diff / 1.15) * (span / 2 - 24);
    ctx.fillStyle = label === 'N' ? '#ff6b6b' : '#eaf4ff';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(label, x, y + 8);
  }
  for (const landmark of landmarks) {
    const bearing = Math.atan2(landmark.x - player.x, landmark.z - player.z);
    let diff = bearing - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.15) continue;
    const x = cx + (diff / 1.15) * (span / 2 - 24);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(x, y + 14); ctx.lineTo(x - 5, y + 22); ctx.lineTo(x + 5, y + 22);
    ctx.closePath(); ctx.fill();
  }
}

export function drawStaminaAndSpeed(ctx, width, height, stamina, speed, driving) {
  const x = 22, y = height - 58;
  roundedPanel(ctx, x, y, 270, 40, 'rgba(24,38,50,0.66)');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.roundRect(x + 14, y + 13, 150, 14, 7); ctx.fill();
  ctx.fillStyle = stamina > 0.25 ? '#7ee787' : '#ff9f43';
  ctx.beginPath(); ctx.roundRect(x + 14, y + 13, 150 * Math.max(0, Math.min(1, stamina)), 14, 7); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(speed * 1.8)} km/h`, x + 176, y + 27);
}

export function drawControlsHint(ctx, width, height, driving) {
  const text = driving
    ? 'W/S sail · A/D steer · E step off · Mouse orbit · M map'
    : 'WASD move · Shift sprint · Space jump · E mount cart · Mouse orbit · M map';
  ctx.font = '600 16.5px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 36;
  roundedPanel(ctx, width - w - 20, height - 54, w, 38, 'rgba(24,38,50,0.62)');
  ctx.fillStyle = '#eaf4ff';
  ctx.textAlign = 'center';
  ctx.fillText(text, width - w / 2 - 20, height - 29);
}

export function drawToast(ctx, width, message) {
  if (!message) return;
  ctx.font = '800 24px system-ui, sans-serif';
  const w = ctx.measureText(message).width + 52;
  roundedPanel(ctx, width / 2 - w / 2, 118, w, 50, 'rgba(122,74,18,0.88)');
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center';
  ctx.fillText(message, width / 2, 151);
}

export function drawTitleScreen(ctx, width, height) {
  ctx.fillStyle = 'rgba(14,26,38,0.45)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('LANTERN VALE', width / 2, height * 0.30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 29px system-ui, sans-serif';
  ctx.fillText('An open-world courier adventure — cross the vale on foot or by sail-cart', width / 2, height * 0.30 + 48);
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillStyle = '#d9ecff';
  ctx.fillText('Deliver 3 parcels · Light 5 landmark lanterns · Find 12 star shards', width / 2, height * 0.30 + 92);
  const rows = CONTROLS_TEXT;
  const colW = 300, startX = width / 2 - colW;
  rows.forEach(([key, label], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = startX + col * colW, y = height * 0.52 + row * 44;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(key, x + 120, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(label, x + 136, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ee787';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('Press ENTER to start delivering', width / 2, height * 0.84);
}

export function drawPauseScreen(ctx, width, height) {
  ctx.fillStyle = 'rgba(14,26,38,0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillText('Paused', width / 2, height / 2 - 10);
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('P resumes · M map · R back to route', width / 2, height / 2 + 36);
}

export function drawCompletionBanner(ctx, width, height, quest, timeSeconds) {
  const w = 600, x = width / 2 - w / 2, y = height * 0.115;
  roundedPanel(ctx, x, y, w, 132, 'rgba(122,74,18,0.92)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('THE VALE IS LIT!', width / 2, y + 58);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`Parcels 3/3 · Lanterns 5/5 · Shards ${quest.shardsTaken}/12 · Time ${formatElapsed(quest, timeSeconds)}`,
    width / 2, y + 102);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('Free roam continues — hunt the remaining shards!', width / 2, y + 132);
}

// World-anchored landmark name tags: nearest three in view, with distance.
// projectFn/heightFn come from render/world so hud stays presentation-only.
export function drawLandmarkTags(ctx, player, landmarks, projectFn, heightFn) {
  const candidates = landmarks
    .map(l => ({ ...l, dist: Math.hypot(l.x - player.x, l.z - player.z) }))
    .filter(l => l.dist > 42 && l.dist < 460)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3);
  ctx.textAlign = 'center';
  for (const landmark of candidates) {
    const p = projectFn(landmark.x, heightFn(landmark.x, landmark.z) + landmark.lanternHeight + 13, landmark.z);
    if (!p) continue;
    const label = `${landmark.name} · ${Math.round(landmark.dist)} m`;
    ctx.font = '700 16px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 24;
    roundedPanel(ctx, p[0] - w / 2, p[1] - 16, w, 30, 'rgba(24,38,50,0.62)');
    ctx.fillStyle = '#fff2cf';
    ctx.fillText(label, p[0], p[1] + 5);
  }
}

export function drawInteractPrompt(ctx, width, height, text) {
  if (!text) return;
  ctx.font = '800 20px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  roundedPanel(ctx, width / 2 - w / 2, height - 118, w, 44, 'rgba(24,38,50,0.85)');
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'center';
  ctx.fillText(text, width / 2, height - 89);
}
