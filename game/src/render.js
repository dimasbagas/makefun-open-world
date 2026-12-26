// Canvas renderer: terrain, river, roads, landmarks, character, minimap.
import { WORLD, LANDMARKS, TREES, ROCKS, FLOWERS, ROADS, landmarkById } from './world.js';

export function drawWorld(ctx, cam, state, t) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.fillStyle = '#79a85b'; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  // Biome patches
  const patch = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0.4, 0, 7); ctx.fill(); };
  patch(1750, 1150, 620, '#5d8f4e'); patch(2650, 700, 700, '#8fae63');
  patch(700, 1900, 650, '#93b96a'); patch(3000, 1750, 620, '#c9bd8a');
  patch(1500, 350, 700, '#a8b878');
  // River from the falls to the harbor
  ctx.strokeStyle = '#4f9db8'; ctx.lineWidth = 54; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2650, 1000);
  ctx.bezierCurveTo(2500, 1400, 3050, 1500, 2920, 1960); ctx.stroke();
  ctx.strokeStyle = '#79c2d8'; ctx.lineWidth = 30; ctx.stroke();
  // Roads
  ctx.strokeStyle = '#cbb27a'; ctx.lineWidth = 26;
  for (const [a, b] of ROADS) {
    const A = landmarkById(a), B = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo((A.x + B.x) / 2 + 60, (A.y + B.y) / 2 - 40, B.x, B.y); ctx.stroke();
  }
  // Flowers, rocks, trees
  for (const f of FLOWERS) { ctx.fillStyle = f.hue > 0.5 ? '#f2d16b' : '#e88bb0'; ctx.fillRect(f.x, f.y, 5, 5); }
  for (const r of ROCKS) { ctx.fillStyle = '#8d9299'; ctx.beginPath(); ctx.ellipse(r.x, r.y, 14 * r.r, 10 * r.r, 0, 0, 7); ctx.fill(); }
  for (const tr of TREES) {
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(tr.x - 3, tr.y, 6, 14);
    ctx.fillStyle = tr.hue > 0.82 ? '#d98a3d' : '#3e7a3a';
    ctx.beginPath(); ctx.arc(tr.x, tr.y - 12, 20 * tr.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(tr.x - 6, tr.y - 20, 9 * tr.r, 0, 7); ctx.fill();
  }
  // Route line to the current objective
  if (state.objective) {
    ctx.strokeStyle = 'rgba(255,217,122,.95)'; ctx.lineWidth = 5; ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -t / 40;
    ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y);
    ctx.lineTo(state.objective.x, state.objective.y); ctx.stroke(); ctx.setLineDash([]);
    const pulse = 26 + Math.sin(t / 220) * 7;
    ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(state.objective.x, state.objective.y, pulse, 0, 7); ctx.stroke();
    ctx.font = '34px serif'; ctx.textAlign = 'center';
    ctx.fillText('🔥', state.objective.x, state.objective.y - 44 + Math.sin(t / 300) * 6);
  }
  // Landmarks: simple buildings + name plates
  for (const l of LANDMARKS) drawLandmark(ctx, l, t);
  // NPCs
  for (const n of state.npcs) {
    ctx.fillStyle = n.color; ctx.beginPath(); ctx.arc(n.x, n.y, 13, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(n.x, n.y - 16, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff8e7'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 5; ctx.fillText(n.name, n.x, n.y - 34); ctx.shadowBlur = 0;
  }
  drawPlayer(ctx, state, t);
  ctx.restore();
  drawMinimap(ctx, state, t);
  if (state.bigMap) drawBigMap(ctx, state);
  if (state.won) {
    ctx.fillStyle = 'rgba(20,12,4,.55)'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 54px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('🔥 The Vale Glows Again! 🔥', w / 2, h / 2 - 20);
    ctx.fillStyle = '#fff8e7'; ctx.font = '24px Georgia';
    ctx.fillText(`All 5 ember shards delivered in ${state.minutes} minutes of exploring.`, w / 2, h / 2 + 26);
    ctx.fillText('Press R to wander again.', w / 2, h / 2 + 64);
  }
}

function drawLandmark(ctx, l, t) {
  ctx.save(); ctx.translate(l.x, l.y);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(0, 26, 52, 14, 0, 0, 7); ctx.fill();
  if (l.kind === 'castle' || l.kind === 'observatory') {
    ctx.fillStyle = '#9aa3ad'; ctx.fillRect(-42, -58, 84, 84);
    ctx.fillRect(-52, -86, 26, 112); ctx.fillRect(26, -86, 26, 112);
    ctx.fillStyle = '#b0413e';
    ctx.beginPath(); ctx.moveTo(-56, -86); ctx.lineTo(-39, -118); ctx.lineTo(-22, -86); ctx.fill();
    ctx.beginPath(); ctx.moveTo(22, -86); ctx.lineTo(39, -118); ctx.lineTo(56, -86); ctx.fill();
    ctx.fillStyle = '#4a3220'; ctx.fillRect(-12, -18, 24, 44);
  } else if (l.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c94f42'; ctx.fillRect(-16 + i, -20 - i * 22, 32 - i * 2, 22); }
    ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(0, -138, 13 + Math.sin(t / 400) * 3, 0, 7); ctx.fill();
  } else if (l.kind === 'windmill') {
    ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(-24, 26); ctx.lineTo(-12, -70); ctx.lineTo(12, -70); ctx.lineTo(24, 26); ctx.fill();
    ctx.save(); ctx.translate(0, -72); ctx.rotate(t / 1400);
    ctx.fillStyle = '#f4ecd8';
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-5, -62, 10, 62); }
    ctx.restore();
  } else if (l.kind === 'shrine') {
    ctx.fillStyle = '#a33b32'; ctx.fillRect(-46, -64, 10, 90); ctx.fillRect(36, -64, 10, 90);
    ctx.fillRect(-58, -78, 116, 14); ctx.fillRect(-44, -44, 88, 9);
    ctx.font = '40px serif'; ctx.textAlign = 'center'; ctx.fillText('🔥', 0, 14 + Math.sin(t / 260) * 3);
  } else {
    const roofs = { village: '#b0413e', market: '#7a4fa3', harbor: '#3e6f8e', forest: '#3e7a3a', falls: '#4f9db8' };
    for (const [dx, dy, s] of [[-38, 6, 1], [30, -8, 0.85], [2, 22, 0.7]]) {
      ctx.fillStyle = '#efe3c8'; ctx.fillRect(dx - 26 * s, dy - 22 * s, 52 * s, 44 * s);
      ctx.fillStyle = roofs[l.kind] || '#b0413e';
      ctx.beginPath(); ctx.moveTo(dx - 32 * s, dy - 22 * s); ctx.lineTo(dx, dy - 52 * s); ctx.lineTo(dx + 32 * s, dy - 22 * s); ctx.fill();
      ctx.fillStyle = '#ffe9a3'; ctx.fillRect(dx - 6, dy - 8, 12, 14);
    }
  }
  ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.fillText(l.icon, 0, -96);
  ctx.font = 'bold 19px Georgia'; ctx.fillStyle = '#fff8e7';
  ctx.shadowColor = '#000'; ctx.shadowBlur = 6; ctx.fillText(l.name, 0, 56); ctx.shadowBlur = 0;
  ctx.restore();
}

function drawPlayer(ctx, state, t) {
  const p = state.player, bob = Math.sin(t / 130) * (p.moving ? 3 : 1);
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 18, 20, 7, 0, 0, 7); ctx.fill();
  if (p.mounted) { // the trader's cart
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-34, -6, 68, 26);
    ctx.fillStyle = '#d9a441'; ctx.fillRect(-34, -16, 68, 12);
    ctx.fillStyle = '#4a3220';
    for (const dx of [-22, 22]) { ctx.beginPath(); ctx.arc(dx, 24, 11, 0, 7); ctx.fill(); }
    ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.fillText('🐴', 48, 12);
  }
  ctx.fillStyle = '#2e6f8e'; ctx.beginPath(); ctx.arc(0, -8 + bob, 15, 0, 7); ctx.fill(); // cloak
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(0, -27 + bob, 10, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#d98a3d'; ctx.beginPath(); ctx.arc(0, -33 + bob, 10, Math.PI, 0); ctx.fill(); // hair
  ctx.font = '20px serif'; ctx.textAlign = 'center';
  ctx.fillText('🎒', -17, 2 + bob);
  if (state.shards > 0) ctx.fillText('🔥'.repeat(Math.min(state.shards, 5)), 0, -52 + bob);
  ctx.restore();
}

function drawMinimap(ctx, state, t) {
  const W = 252, H = 178, x = 18, y = ctx.canvas.height - H - 64;
  ctx.fillStyle = 'rgba(16,24,32,.82)'; ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, W, H, 10); ctx.fill(); ctx.stroke();
  const sx = W / WORLD.w, sy = H / WORLD.h;
  ctx.strokeStyle = 'rgba(203,178,122,.8)'; ctx.lineWidth = 2;
  for (const [a, b] of ROADS) {
    const A = landmarkById(a), B = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(x + A.x * sx, y + A.y * sy); ctx.lineTo(x + B.x * sx, y + B.y * sy); ctx.stroke();
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = state.objective && l.id === state.objective.id ? '#ffd97a' : '#fff8e7';
    ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 3.5, 0, 7); ctx.fill();
  }
  if (state.objective) {
    ctx.strokeStyle = '#ffd97a'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    ctx.lineTo(x + state.objective.x * sx, y + state.objective.y * sy); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.fillStyle = '#ffdf6b'; ctx.strokeStyle = '#7a4a00';
  ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + state.player.y * sy, 5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff8e7'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('🗺️ Emberfall Vale', x + 10, y + 18);
}

function drawBigMap(ctx, state) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.fillStyle = 'rgba(12,18,24,.92)'; ctx.fillRect(0, 0, w, h);
  const sx = (w - 160) / WORLD.w, sy = (h - 160) / WORLD.h, ox = 80, oy = 80;
  ctx.fillStyle = '#5d8f4e'; ctx.fillRect(ox, oy, WORLD.w * sx, WORLD.h * sy);
  ctx.strokeStyle = '#cbb27a'; ctx.lineWidth = 4;
  for (const [a, b] of ROADS) {
    const A = landmarkById(a), B = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(ox + A.x * sx, oy + A.y * sy); ctx.lineTo(ox + B.x * sx, oy + B.y * sy); ctx.stroke();
  }
  ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    ctx.font = '26px serif'; ctx.fillText(l.icon, ox + l.x * sx, oy + l.y * sy);
    ctx.font = 'bold 16px Georgia'; ctx.fillStyle = '#fff8e7';
    ctx.fillText(l.name, ox + l.x * sx, oy + l.y * sy + 24);
  }
  ctx.font = '30px serif'; ctx.fillText('🧍', ox + state.player.x * sx, oy + state.player.y * sy);
  ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 34px Georgia';
  ctx.fillText('🗺️ Map of Emberfall Vale — M to close', w / 2, 48);
}
