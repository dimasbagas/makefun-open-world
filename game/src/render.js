// Emberfall Vale renderer — cozy 3/4 top-down RPG style, all procedural canvas 2D.
// Layered hue-shifted canopies, dark outlines, contact shadows, depth sorting by Y,
// textured roads/grass, animated water, houses with lit windows + chimney smoke.
import { WORLD, LANDMARKS, TREES, ROCKS, FLOWERS, GRASS, PROPS, PONDS, FENCES, ROADS, landmarkById } from './world.js';

const OUT = 'rgba(38,52,30,.55)'; // soft dark outline
let grassTile = null;
function makeGrassTile() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#7fae56'; g.fillRect(0, 0, 256, 256);
  let s = 424242;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * 256, y = rnd() * 256, l = 3 + rnd() * 5;
    g.strokeStyle = ['#6f9c4a', '#8fbc62', '#a5c96e', '#5f8f42'][i % 4];
    g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 3, y - l); g.stroke();
  }
  for (let i = 0; i < 90; i++) { // soft blotches
    g.fillStyle = i % 2 ? 'rgba(255,240,170,.05)' : 'rgba(40,80,35,.06)';
    g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 14 + rnd() * 30, 8 + rnd() * 16, rnd() * 3, 0, 7); g.fill();
  }
  return c;
}
const inView = (cam, vw, vh, x, y, m = 220) => x > cam.x - m && x < cam.x + vw + m && y > cam.y - m && y < cam.y + vh + m;
function shadow(ctx, x, y, rx, ry, a = .22) {
  ctx.fillStyle = `rgba(24,40,20,${a})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
}
function blob(ctx, x, y, r, fill, stroke = true) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  if (stroke) { ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke(); }
}
function rr(ctx, x, y, w, h, r, fill, stroke = true) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  if (stroke) { ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke(); }
}
function label(ctx, text, x, y, size = 19) {
  ctx.font = `bold ${size}px Georgia`; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(28,38,24,.72)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - size - 6, w, size + 13, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff6dd'; ctx.fillText(text, x, y);
}

export function drawWorld(ctx, cam, state, t) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  const scale = state.viewScale || 1, vw = cw / scale, vh = ch / scale;
  if (!grassTile) grassTile = makeGrassTile();
  ctx.save(); ctx.scale(scale, scale); ctx.translate(-cam.x, -cam.y);
  // --- ground: grass tile + biome patches with scalloped edges ---
  ctx.fillStyle = ctx.createPattern(grassTile, 'repeat');
  ctx.fillRect(cam.x - 10, cam.y - 10, vw + 20, vh + 20);
  const patch = (x, y, r, c) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r, r * .62, .4, 0, 7); ctx.fill();
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a + .4) * r * .97, y + Math.sin(a + .4) * r * .6, 26 + (i % 5) * 9, 0, 7); ctx.fill(); }
  };
  patch(1750, 1150, 620, 'rgba(74,122,62,.55)'); patch(2650, 700, 700, 'rgba(143,174,99,.5)');
  patch(700, 1900, 650, 'rgba(163,196,105,.45)'); patch(3000, 1750, 620, 'rgba(217,199,138,.55)');
  patch(1500, 350, 700, 'rgba(168,184,120,.5)'); patch(3150, 1350, 420, 'rgba(226,208,150,.6)');
  // --- ponds + river (sandy rim, animated sparkle) ---
  for (const p of PONDS) drawPond(ctx, p.x, p.y, p.rx, p.ry, t);
  drawRiver(ctx, t);
  // --- cobble plazas at village + market ---
  drawPlaza(ctx, 520, 1750, 190); drawPlaza(ctx, 1050, 1500, 170);
  // --- textured dirt roads ---
  for (const pass of [[40, '#a98d55'], [32, '#c9ab6e'], [24, '#dec08a']]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0]; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [a, b] of ROADS) {
      const A = landmarkById(a), B = landmarkById(b);
      ctx.beginPath(); ctx.moveTo(A.x, A.y);
      ctx.quadraticCurveTo((A.x + B.x) / 2 + 60, (A.y + B.y) / 2 - 40, B.x, B.y); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(120,92,50,.35)'; ctx.lineWidth = 3; ctx.setLineDash([2, 26]); ctx.lineCap = 'round';
  for (const [a, b] of ROADS) {
    const A = landmarkById(a), B = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo((A.x + B.x) / 2 + 60, (A.y + B.y) / 2 - 40, B.x, B.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  // --- ground detail: tall grass tufts + flowers ---
  for (const g of GRASS) {
    if (!inView(cam, vw, vh, g.x, g.y, 40)) continue;
    const sway = Math.sin(t / 600 + g.x * .05) * 2;
    ctx.strokeStyle = g.hue > .5 ? '#5c8f3e' : '#8fbc62'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (const d of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(g.x + d, g.y);
      ctx.quadraticCurveTo(g.x + d + sway, g.y - 9 * g.r, g.x + d * 1.6 + sway, g.y - 15 * g.r); ctx.stroke(); }
  }
  for (const f of FLOWERS) {
    if (!inView(cam, vw, vh, f.x, f.y, 40)) continue;
    const cols = ['#f2d16b', '#e88bb0', '#ffffff', '#b48ce8', '#f28b6b'];
    ctx.fillStyle = cols[Math.floor(f.hue * 5) % 5];
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 3.4, f.y + Math.sin(a) * 3.4, 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#f7b731'; ctx.beginPath(); ctx.arc(f.x, f.y, 2.4, 0, 7); ctx.fill();
  }
  // --- fences ---
  for (const f of FENCES) drawFence(ctx, f);
  // --- golden route ---
  if (state.objective) {
    ctx.strokeStyle = 'rgba(255,217,122,.95)'; ctx.lineWidth = 5; ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -t / 40; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y);
    ctx.lineTo(state.objective.x, state.objective.y); ctx.stroke(); ctx.setLineDash([]);
    const pulse = 30 + Math.sin(t / 220) * 8;
    ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(state.objective.x, state.objective.y + 24, pulse, pulse * .38, 0, 0, 7); ctx.stroke();
    ctx.font = '36px serif'; ctx.textAlign = 'center';
    ctx.fillText('🔥', state.objective.x, state.objective.y - 108 + Math.sin(t / 300) * 6);
  }
  // --- depth-sorted entities: canopy/props/buildings cover whoever is behind ---
  const ents = [];
  for (const tr of TREES) if (inView(cam, vw, vh, tr.x, tr.y, 260)) ents.push({ y: tr.y + 16, f: () => drawTree(ctx, tr, t) });
  for (const r of ROCKS) if (inView(cam, vw, vh, r.x, r.y, 120)) ents.push({ y: r.y + 8, f: () => drawRock(ctx, r) });
  for (const p of PROPS) if (inView(cam, vw, vh, p.x, p.y, 140)) ents.push({ y: p.y + 10, f: () => drawProp(ctx, p, t) });
  for (const l of LANDMARKS) if (inView(cam, vw, vh, l.x, l.y, 420)) ents.push({ y: l.y + 34, f: () => drawLandmark(ctx, l, t) });
  for (const n of state.npcs) ents.push({ y: n.y + 22, f: () => drawNPC(ctx, n, t) });
  ents.push({ y: state.player.y + 24, f: () => drawPlayer(ctx, state, t) });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.f();
  // landmark name plates on top
  for (const l of LANDMARKS) if (inView(cam, vw, vh, l.x, l.y, 420)) label(ctx, `${l.icon} ${l.name}`, l.x, l.y + 78);
  ctx.restore();
  // warm vignette
  const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .42, cw / 2, ch / 2, Math.max(cw, ch) * .78);
  vg.addColorStop(0, 'rgba(255,214,140,0)'); vg.addColorStop(1, 'rgba(43,32,14,.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
  drawMinimap(ctx, state);
  if (state.bigMap) drawBigMap(ctx, state);
  if (state.won) {
    ctx.fillStyle = 'rgba(20,12,4,.55)'; ctx.fillRect(0, 0, cw, ch);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a'; ctx.font = `bold ${Math.min(54, cw / 14)}px Georgia`;
    ctx.fillText('🔥 The Vale Glows Again! 🔥', cw / 2, ch / 2 - 20);
    ctx.fillStyle = '#fff8e7'; ctx.font = `${Math.min(24, cw / 30)}px Georgia`;
    ctx.fillText(`All 5 ember shards delivered in ${state.minutes} minutes of exploring.`, cw / 2, ch / 2 + 26);
    ctx.fillText('Press R to wander again.', cw / 2, ch / 2 + 64);
  }
}

function drawPond(ctx, x, y, rx, ry, t) {
  ctx.fillStyle = '#e3cf9c'; ctx.beginPath(); ctx.ellipse(x, y, rx + 16, ry + 13, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(x - rx * .3, y - ry * .3, 10, x, y, rx);
  g.addColorStop(0, '#8fd0dd'); g.addColorStop(1, '#3f8fb4');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const yy = y - ry * .5 + i * ry * .34, off = Math.sin(t / 700 + i * 1.7 + x) * 14;
    ctx.beginPath(); ctx.ellipse(x + off, yy, rx * (.34 - i * .05), 5, 0, .15 * Math.PI, .85 * Math.PI); ctx.stroke();
  }
  // lily pads
  for (const [dx, dy] of [[-rx * .45, ry * .25], [rx * .4, -ry * .3], [rx * .15, ry * .45]]) {
    ctx.fillStyle = '#4e9a4e'; ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 15, 9, .4, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2a7c3'; ctx.beginPath(); ctx.arc(x + dx + 4, y + dy - 3, 4.5, 0, 7); ctx.fill();
  }
}
function drawRiver(ctx, t) {
  const path = () => { ctx.beginPath(); ctx.moveTo(2650, 1010);
    ctx.bezierCurveTo(2500, 1400, 3050, 1500, 2920, 1980); };
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#e3cf9c'; ctx.lineWidth = 74; path(); ctx.stroke();
  ctx.strokeStyle = '#3f8fb4'; ctx.lineWidth = 58; path(); ctx.stroke();
  ctx.strokeStyle = '#6db8cf'; ctx.lineWidth = 40; path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4;
  ctx.setLineDash([26, 44]); ctx.lineDashOffset = -t / 22; path(); ctx.stroke(); ctx.setLineDash([]);
}
function drawPlaza(ctx, x, y, r) {
  ctx.fillStyle = '#c9b489'; ctx.beginPath(); ctx.ellipse(x, y + 10, r, r * .66, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,60,.5)'; ctx.lineWidth = 2; ctx.stroke();
  let s = Math.floor(x * 7 + y);
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 130; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * .92;
    const px = x + Math.cos(a) * r * d, py = y + 10 + Math.sin(a) * r * .66 * d;
    ctx.fillStyle = ['#d8c49a', '#bfa87c', '#e2d2ac'][i % 3];
    ctx.beginPath(); ctx.ellipse(px, py, 11 + rnd() * 8, 7 + rnd() * 5, rnd(), 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(120,95,60,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
}
function drawFence(ctx, [x1, y1, x2, y2]) {
  const len = Math.hypot(x2 - x1, y2 - y1), n = Math.floor(len / 44);
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const dy of [-16, -4]) { ctx.beginPath(); ctx.moveTo(x1, y1 + dy); ctx.lineTo(x2, y2 + dy); ctx.stroke(); }
  for (let i = 0; i <= n; i++) {
    const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n;
    rr(ctx, x - 4, y - 30, 8, 34, 3, '#a5763f');
  }
}
function drawRock(ctx, r) {
  shadow(ctx, r.x + 4, r.y + 8, 17 * r.r, 6 * r.r, .18);
  ctx.fillStyle = '#98a0a8'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(r.x - 16 * r.r, r.y + 8 * r.r); ctx.lineTo(r.x - 11 * r.r, r.y - 9 * r.r);
  ctx.lineTo(r.x + 2 * r.r, r.y - 15 * r.r); ctx.lineTo(r.x + 15 * r.r, r.y - 5 * r.r);
  ctx.lineTo(r.x + 17 * r.r, r.y + 8 * r.r); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(r.x - 4 * r.r, r.y - 8 * r.r, 7 * r.r, 4 * r.r, -.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#6f9c4a'; ctx.beginPath(); ctx.ellipse(r.x + 8 * r.r, r.y + 6 * r.r, 8 * r.r, 4 * r.r, 0, 0, 7); ctx.fill();
}
function drawTree(ctx, tr, t) {
  const s = tr.r, sway = Math.sin(t / 900 + tr.x * .03 + tr.y * .02) * 1.6;
  shadow(ctx, tr.x + 10 * s, tr.y + 18 * s, 30 * s, 10 * s);
  // trunk with roots + bark lines
  ctx.fillStyle = '#7a4f2a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(tr.x - 8 * s, tr.y + 18 * s); ctx.quadraticCurveTo(tr.x - 5 * s, tr.y - 6 * s, tr.x - 4 * s, tr.y - 22 * s);
  ctx.lineTo(tr.x + 4 * s, tr.y - 22 * s); ctx.quadraticCurveTo(tr.x + 5 * s, tr.y - 6 * s, tr.x + 9 * s, tr.y + 18 * s);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(60,36,16,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(tr.x, tr.y + 14 * s); ctx.lineTo(tr.x - 1 * s, tr.y - 14 * s); ctx.stroke();
  const cx = tr.x + sway, cy = tr.y - 44 * s;
  if (tr.hue > .86) { // pine: layered tiers
    const tiers = [[46, 0, '#2c5f3a'], [38, -26, '#357048'], [29, -50, '#40855a'], [19, -72, '#4f9a68']];
    for (const [w, dy, c] of tiers) {
      ctx.fillStyle = c; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - w * s, cy + dy * s + 22 * s);
      ctx.quadraticCurveTo(cx - w * .4 * s, cy + dy * s - 6 * s, cx, cy + dy * s - 26 * s);
      ctx.quadraticCurveTo(cx + w * .4 * s, cy + dy * s - 6 * s, cx + w * s, cy + dy * s + 22 * s);
      ctx.quadraticCurveTo(cx, cy + dy * s + 34 * s, cx - w * s, cy + dy * s + 22 * s);
      ctx.fill(); ctx.stroke();
    }
    return;
  }
  // round tree: hue-shifted layered canopy (dark base -> mid -> light top-left)
  const autumn = tr.hue > .72;
  const pal = autumn
    ? ['#a85a24', '#cf7a2e', '#e89a42', '#f4bc62']
    : tr.hue > .4 ? ['#2f6b34', '#3f8547', '#57a75c', '#7cc46e'] : ['#2c6338', '#3a7d49', '#4f9a5c', '#74b96e'];
  const R = 40 * s;
  blob(ctx, cx, cy + 8 * s, R, pal[0]);
  blob(ctx, cx - R * .55, cy + R * .28, R * .66, pal[1]);
  blob(ctx, cx + R * .55, cy + R * .3, R * .62, pal[1]);
  blob(ctx, cx, cy - R * .34, R * .78, pal[2]);
  blob(ctx, cx - R * .3, cy - R * .55, R * .5, pal[3], false);
  blob(ctx, cx + R * .34, cy - R * .18, R * .42, pal[2], false);
  // leaf sparkle + fruit
  ctx.fillStyle = 'rgba(255,255,220,.28)';
  for (let i = 0; i < 5; i++) {
    const a = tr.hue * 20 + i * 1.13;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * .55, cy - R * .3 + Math.sin(a) * R * .4, 2.4 * s, 0, 7); ctx.fill();
  }
  if (!autumn && tr.hue > .55) {
    ctx.fillStyle = '#d94f3d';
    for (let i = 0; i < 5; i++) { const a = i * 1.7 + tr.x;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * .7, cy + Math.sin(a) * R * .55, 4 * s, 0, 7); ctx.fill(); }
  }
}
function drawProp(ctx, p, t) {
  const s = p.r;
  shadow(ctx, p.x + 4, p.y + 10 * s, 18 * s, 6 * s, .18);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
  if (p.kind === 'bush') {
    blob(ctx, 0, -6, 19, '#357048'); blob(ctx, -14, 0, 13, '#40855a'); blob(ctx, 14, 0, 13, '#2f6b34');
    blob(ctx, -5, -14, 11, '#57a75c', false);
    ctx.fillStyle = '#e88bb0';
    for (const [dx, dy] of [[-12, -8], [8, -16], [15, -2]]) { ctx.beginPath(); ctx.arc(dx, dy, 3.4, 0, 7); ctx.fill(); }
  } else if (p.kind === 'mushroom') {
    rr(ctx, -5, -8, 10, 16, 4, '#f4ead2');
    ctx.fillStyle = '#c94f42'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -8, 17, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const [dx, dy] of [[-8, -16], [3, -21], [10, -13]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, 7); ctx.fill(); }
  } else if (p.kind === 'stump') {
    rr(ctx, -14, -14, 28, 22, 5, '#8a6238');
    ctx.fillStyle = '#d9b77c'; ctx.beginPath(); ctx.ellipse(0, -14, 14, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#a5763f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -14, 8, 3.4, 0, 0, 7); ctx.stroke();
  } else if (p.kind === 'barrel') {
    rr(ctx, -13, -30, 26, 38, 7, '#9a6a38');
    ctx.fillStyle = '#c08d4e'; ctx.beginPath(); ctx.ellipse(0, -30, 13, 5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5d4020'; ctx.lineWidth = 3.4;
    for (const dy of [-20, -2]) { ctx.beginPath(); ctx.moveTo(-13, dy); ctx.lineTo(13, dy); ctx.stroke(); }
  } else if (p.kind === 'crate') {
    rr(ctx, -16, -28, 32, 32, 3, '#b5854a');
    ctx.strokeStyle = '#7a5527'; ctx.lineWidth = 3;
    ctx.strokeRect(-16, -28, 32, 32);
    ctx.beginPath(); ctx.moveTo(-16, -28); ctx.lineTo(16, 4); ctx.moveTo(16, -28); ctx.lineTo(-16, 4); ctx.stroke();
  } else if (p.kind === 'lamp') {
    const glow = ctx.createRadialGradient(0, -44, 2, 0, -44, 44);
    glow.addColorStop(0, 'rgba(255,214,120,.55)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -44, 44, 0, 7); ctx.fill();
    rr(ctx, -3, -40, 6, 48, 3, '#4a3826');
    rr(ctx, -9, -58, 18, 22, 4, '#ffe1a0');
    ctx.fillStyle = '#3a2c1c'; ctx.beginPath();
    ctx.moveTo(-13, -58); ctx.lineTo(0, -70); ctx.lineTo(13, -58); ctx.closePath(); ctx.fill();
  } else if (p.kind === 'sign') {
    rr(ctx, -3, -34, 6, 42, 3, '#7a5527');
    rr(ctx, -20, -52, 40, 17, 4, '#c9a05e');
    ctx.fillStyle = '#5d4020'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('→ ✦', 0, -40);
  } else if (p.kind === 'hay') {
    blob(ctx, 0, -8, 24, '#dcb84e'); blob(ctx, -6, -20, 16, '#eccd6e', false);
    ctx.strokeStyle = 'rgba(150,110,30,.7)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0, -8, 6 + i * 4.4, .4, 2.6); ctx.stroke(); }
  }
  ctx.restore();
}
// --- buildings ---
function smoke(ctx, x, y, t, seed = 0) {
  for (let i = 0; i < 4; i++) {
    const ph = ((t / 2600) + i / 4 + seed) % 1;
    ctx.fillStyle = `rgba(245,245,248,${.5 * (1 - ph)})`;
    ctx.beginPath(); ctx.arc(x + ph * 26 + Math.sin(ph * 9 + seed) * 5, y - ph * 62, 7 + ph * 15, 0, 7); ctx.fill();
  }
}
function windowLit(ctx, x, y, w = 15, h = 19) {
  const glow = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, 30);
  glow.addColorStop(0, 'rgba(255,214,120,.5)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 30, 0, 7); ctx.fill();
  rr(ctx, x, y, w, h, 4, '#ffdf8e');
  ctx.strokeStyle = '#7a5527'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  rr(ctx, x - 2, y + h, w + 4, 6, 2, '#a5763f'); // flower box
  ctx.fillStyle = '#e88bb0';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 3 + i * (w / 2.4), y + h + 1, 3, 0, 7); ctx.fill(); }
}
function house(ctx, x, y, s, roof, wall, t, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 8, 30, 62, 15);
  rr(ctx, -46, -34, 92, 64, 6, wall);                       // walls
  ctx.fillStyle = 'rgba(120,85,45,.35)'; ctx.fillRect(-46, 16, 92, 14); // stone base shade
  ctx.strokeStyle = 'rgba(120,85,45,.8)'; ctx.lineWidth = 4; // timber beams
  for (const dx of [-46, -16, 16, 46]) { ctx.beginPath(); ctx.moveTo(dx, -34); ctx.lineTo(dx, 30); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(46, -6); ctx.stroke();
  // chimney + smoke
  rr(ctx, 24, -88, 15, 34, 3, '#9a8d84');
  smoke(ctx, 32, -92, t, seed);
  // roof: two-tone with shingle rows + ridge
  ctx.fillStyle = roof; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-58, -32); ctx.lineTo(0, -86); ctx.lineTo(58, -32);
  ctx.quadraticCurveTo(0, -20, -58, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath(); ctx.moveTo(-58, -32); ctx.lineTo(0, -86); ctx.lineTo(0, -26); ctx.quadraticCurveTo(-30, -24, -58, -32); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 2.4;
  for (let i = 1; i <= 3; i++) {
    const yy = -32 - i * 13, spread = 58 - i * 14;
    ctx.beginPath(); ctx.moveTo(-spread, yy); ctx.quadraticCurveTo(0, yy + 9, spread, yy); ctx.stroke();
  }
  blob(ctx, 0, -86, 7, roof);
  // door + windows
  rr(ctx, -11, -4, 22, 34, 9, '#7a4f2a');
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(6, 13, 2.6, 0, 7); ctx.fill();
  windowLit(ctx, -38, -24); windowLit(ctx, 24, -24);
  ctx.restore();
}
function stall(ctx, x, y, s, awning) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 5, 26, 48, 11);
  rr(ctx, -40, -6, 80, 34, 4, '#a5763f');
  for (const dx of [-38, 38]) rr(ctx, dx - 3, -52, 6, 52, 3, '#7a5527');
  for (let i = 0; i < 6; i++) { // striped awning
    ctx.fillStyle = i % 2 ? '#fff3da' : awning; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-48 + i * 16, -52); ctx.lineTo(-40 + i * 16, -74); ctx.lineTo(-24 + i * 16, -74); ctx.lineTo(-32 + i * 16, -52);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-40 + i * 16, -52, 8, 0, Math.PI); ctx.fill();
  }
  const goods = ['#e86a4e', '#f2c14e', '#7cc46e', '#b48ce8', '#e88bb0'];
  for (let i = 0; i < 9; i++) blob(ctx, -30 + (i % 5) * 15, -12 - Math.floor(i / 5) * 9, 7, goods[i % 5]);
  ctx.restore();
}
function drawLandmark(ctx, l, t) {
  ctx.save(); ctx.translate(l.x, l.y);
  if (l.kind === 'village') {
    house(ctx, -95, -6, .92, '#b0413e', '#f6ead0', t, .1);
    house(ctx, 95, -18, .8, '#3e7a8e', '#f2e4c4', t, .55);
    house(ctx, 6, -78, .72, '#c96a2e', '#f8efdb', t, .8);
    // fountain plaza centerpiece
    shadow(ctx, 4, 44, 46, 12);
    ctx.fillStyle = '#b9c4cc'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 30, 44, 17, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6db8cf'; ctx.beginPath(); ctx.ellipse(0, 27, 37, 13, 0, 0, 7); ctx.fill();
    rr(ctx, -5, -16, 10, 44, 4, '#9aa8b2');
    ctx.strokeStyle = 'rgba(190,230,245,.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const dx of [-22, -11, 0, 11, 22]) {
      ctx.beginPath(); ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(dx, -34 - Math.sin(t / 300 + dx) * 3, dx * 1.5, 24); ctx.stroke();
    }
    blob(ctx, 0, -22, 8, '#d9a441');
  } else if (l.kind === 'market') {
    stall(ctx, -92, 6, .95, '#7a4fa3'); stall(ctx, 92, -4, .9, '#c94f42'); stall(ctx, 0, -66, .8, '#3e8e6f');
    // lantern strings
    ctx.strokeStyle = 'rgba(60,40,20,.7)'; ctx.lineWidth = 2;
    for (const [y0, sag] of [[-118, 26], [-92, 20]]) {
      ctx.beginPath(); ctx.moveTo(-150, y0); ctx.quadraticCurveTo(0, y0 + sag * 2, 150, y0); ctx.stroke();
      for (let i = 0; i <= 8; i++) {
        const u = i / 8, x = -150 + u * 300, y = y0 + Math.sin(u * Math.PI) * sag * 1.55;
        const cols = ['#f28b6b', '#ffd97a', '#e88bb0', '#8fd0dd'];
        const glow = ctx.createRadialGradient(x, y + 8, 1, x, y + 8, 20);
        glow.addColorStop(0, 'rgba(255,214,120,.55)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y + 8, 20, 0, 7); ctx.fill();
        ctx.fillStyle = cols[i % 4]; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(x, y + 8, 8, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
      }
    }
  } else if (l.kind === 'harbor') {
    house(ctx, -80, -30, .85, '#3e6f8e', '#eef0e2', t, .3);
    house(ctx, 70, -52, .7, '#b0413e', '#f6ead0', t, .7);
    // dock + boat bobbing
    ctx.fillStyle = '#8a6238'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-10, 34); ctx.lineTo(150, 62); ctx.lineTo(150, 82); ctx.lineTo(-10, 54); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(60,36,16,.6)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(6 + i * 26, 38 + i * 4.6); ctx.lineTo(6 + i * 26, 58 + i * 4.6); ctx.stroke(); }
    const bob = Math.sin(t / 650) * 4;
    ctx.save(); ctx.translate(118, 96 + bob); ctx.rotate(Math.sin(t / 900) * .03);
    ctx.fillStyle = '#a33b32'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.lineTo(36, 24); ctx.lineTo(-36, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    rr(ctx, -3, -58, 6, 58, 3, '#7a5527');
    ctx.fillStyle = '#fff6dd'; ctx.beginPath();
    ctx.moveTo(4, -56); ctx.quadraticCurveTo(38, -30, 4, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c94f42'; ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(24, -52); ctx.lineTo(0, -45); ctx.fill();
    ctx.restore();
  } else if (l.kind === 'forest') {
    for (const [dx, dy, s, hue] of [[-90, 6, 1.25, .9], [88, -4, 1.15, .95], [-30, -52, 1.35, .88], [46, -70, 1.2, .92], [0, 22, 1.05, .5]])
      drawTree(ctx, { x: dx, y: dy, r: s, hue }, t);
    // glowing mushrooms ring
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2, x = Math.cos(a) * 52, y = 34 + Math.sin(a) * 16;
      const glow = ctx.createRadialGradient(x, y - 6, 1, x, y - 6, 18);
      glow.addColorStop(0, 'rgba(150,230,200,.6)'); glow.addColorStop(1, 'rgba(150,230,200,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 6, 18, 0, 7); ctx.fill();
      drawProp(ctx, { x, y, r: .62, hue: 0, kind: 'mushroom' }, t);
    }
  } else if (l.kind === 'falls') {
    // cliff + animated waterfall + pond
    shadow(ctx, 6, 52, 105, 20, .2);
    ctx.fillStyle = '#8d9299'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-105, 52); ctx.lineTo(-88, -70); ctx.lineTo(-40, -104); ctx.lineTo(52, -104);
    ctx.lineTo(92, -62); ctx.lineTo(105, 52); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a7aeb6';
    ctx.beginPath(); ctx.moveTo(-88, -70); ctx.lineTo(-40, -104); ctx.lineTo(-6, -104); ctx.lineTo(-30, 52); ctx.lineTo(-105, 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6f9c4a'; ctx.beginPath(); ctx.ellipse(2, -104, 62, 15, 0, 0, 7); ctx.fill();
    const wg = ctx.createLinearGradient(0, -100, 0, 60);
    wg.addColorStop(0, '#bfe9f4'); wg.addColorStop(1, '#4f9db8');
    ctx.fillStyle = wg; rr(ctx, -24, -102, 48, 158, 12, wg, false);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.setLineDash([30, 18]); ctx.lineDashOffset = -t / 14;
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(dx, -98); ctx.lineTo(dx, 52); ctx.stroke(); }
    ctx.setLineDash([]);
    drawPond(ctx, 0, 74, 96, 34, t);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 6; i++) {
      const ph = ((t / 900) + i / 6) % 1;
      ctx.beginPath(); ctx.arc(-30 + i * 12, 56 - ph * 22, 5 + ph * 8, 0, 7);
      ctx.globalAlpha = .55 * (1 - ph); ctx.fill(); ctx.globalAlpha = 1;
    }
    drawTree(ctx, { x: -118, y: -34, r: .95, hue: .3 }, t);
    drawTree(ctx, { x: 122, y: -22, r: .85, hue: .9 }, t);
  } else if (l.kind === 'castle' || l.kind === 'observatory') {
    shadow(ctx, 10, 40, 96, 18);
    const stone = '#aab3bc', dark = '#8b95a0';
    rr(ctx, -58, -78, 116, 118, 8, stone);
    ctx.strokeStyle = 'rgba(70,80,90,.4)'; ctx.lineWidth = 2;
    for (let y = -58; y < 36; y += 19) { ctx.beginPath(); ctx.moveTo(-58, y); ctx.lineTo(58, y); ctx.stroke(); }
    for (const dx of [-84, 52]) { // towers
      rr(ctx, dx, -116, 34, 156, 7, dark);
      ctx.fillStyle = '#b0413e'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(dx - 7, -114); ctx.lineTo(dx + 17, -158); ctx.lineTo(dx + 41, -114); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd97a'; ctx.beginPath();
      ctx.moveTo(dx + 17, -158); ctx.lineTo(dx + 42, -150 + Math.sin(t / 320 + dx) * 2); ctx.lineTo(dx + 17, -142); ctx.fill();
      windowLit(ctx, dx + 9, -92, 15, 22);
    }
    // battlements
    ctx.fillStyle = dark; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.roundRect(-58 + i * 20, -94, 13, 18, 3); ctx.fill(); ctx.stroke(); }
    if (l.kind === 'observatory') { // dome + telescope
      ctx.fillStyle = '#5d7d99'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -92, 46, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-12, -92, 34, Math.PI * 1.08, Math.PI * 1.55); ctx.stroke();
      ctx.save(); ctx.translate(18, -126); ctx.rotate(-.62);
      rr(ctx, -8, -52, 17, 58, 7, '#c9a441'); rr(ctx, -11, -60, 23, 14, 5, '#8a6238');
      ctx.restore();
      ctx.fillStyle = '#ffe9a3';
      for (const [dx, dy] of [[-64, -150], [70, -168], [44, -132]]) {
        const tw = 3 + Math.sin(t / 280 + dx) * 1.6;
        ctx.beginPath(); ctx.arc(dx, dy, tw, 0, 7); ctx.fill();
      }
    }
    rr(ctx, -17, -14, 34, 54, 15, '#5d4020'); // gate
    ctx.strokeStyle = '#3a2812'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 40); ctx.stroke();
    windowLit(ctx, -44, -52, 15, 22); windowLit(ctx, 30, -52, 15, 22);
    // ember banner
    ctx.fillStyle = '#a33b32'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-13, -78); ctx.lineTo(13, -78); ctx.lineTo(13, -40); ctx.lineTo(0, -50); ctx.lineTo(-13, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = '19px serif'; ctx.textAlign = 'center'; ctx.fillText('🔥', 0, -56);
  } else if (l.kind === 'lighthouse') {
    shadow(ctx, 8, 34, 56, 14);
    ctx.fillStyle = '#98a0a8'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 30, 62, 20, 0, 0, 7); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const y = 26 - i * 34, wdt = 44 - i * 4.4;
      rr(ctx, -wdt / 2, y - 34, wdt, 36, 5, i % 2 ? '#f2ead8' : '#c94f42');
    }
    windowLit(ctx, -8, -66, 16, 20);
    rr(ctx, -10, -6, 20, 34, 9, '#5d4020');
    rr(ctx, -24, -152, 48, 12, 5, '#4a5560'); // gallery
    const lampGlow = ctx.createRadialGradient(0, -166, 2, 0, -166, 74);
    lampGlow.addColorStop(0, 'rgba(255,233,163,.85)'); lampGlow.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = lampGlow; ctx.beginPath(); ctx.arc(0, -166, 74, 0, 7); ctx.fill();
    // rotating beam
    ctx.save(); ctx.translate(0, -166); ctx.rotate(Math.sin(t / 2400) * .5);
    const beam = ctx.createLinearGradient(0, 0, 300, 0);
    beam.addColorStop(0, 'rgba(255,240,180,.4)'); beam.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = beam; ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(300, -34); ctx.lineTo(300, 34); ctx.closePath(); ctx.fill();
    ctx.restore();
    rr(ctx, -15, -184, 30, 34, 6, '#ffe9a3');
    ctx.fillStyle = '#a33b32'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-21, -182); ctx.lineTo(0, -208); ctx.lineTo(21, -182); ctx.closePath(); ctx.fill(); ctx.stroke();
    blob(ctx, 0, -208, 5, '#d9a441');
  } else if (l.kind === 'windmill') {
    shadow(ctx, 10, 36, 62, 15);
    // wheat field
    ctx.strokeStyle = '#dcb84e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 42; i++) {
      const x = -130 + (i * 37) % 260, y = 26 + (i * 23) % 44, sway = Math.sin(t / 500 + i) * 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway, y - 14, x + sway * 1.6, y - 24); ctx.stroke();
      ctx.fillStyle = '#eccd6e'; ctx.beginPath(); ctx.ellipse(x + sway * 1.6, y - 27, 3.4, 6, sway * .1, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#f2e4c4'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-36, 34); ctx.lineTo(-20, -86); ctx.lineTo(20, -86); ctx.lineTo(36, 34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,110,60,.55)'; ctx.lineWidth = 2.4;
    for (const y of [-52, -18, 14]) { ctx.beginPath(); ctx.moveTo(-30 + (y + 86) * .1, y); ctx.lineTo(30 - (y + 86) * .1, y); ctx.stroke(); }
    ctx.fillStyle = '#b0413e'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-28, -84); ctx.lineTo(0, -118); ctx.lineTo(28, -84); ctx.closePath(); ctx.fill(); ctx.stroke();
    rr(ctx, -11, -2, 22, 36, 10, '#7a4f2a');
    windowLit(ctx, -8, -62, 16, 20);
    // sails with lattice
    ctx.save(); ctx.translate(0, -96); ctx.rotate(t / 1500);
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2);
      rr(ctx, 4, -88, 30, 82, 5, 'rgba(255,248,230,.92)');
      ctx.strokeStyle = '#a5763f'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6, -90); ctx.stroke();
      for (const yy of [-70, -48, -26]) { ctx.beginPath(); ctx.moveTo(5, yy); ctx.lineTo(33, yy); ctx.stroke(); }
      ctx.restore();
    }
    blob(ctx, 0, 0, 10, '#8a6238');
    ctx.restore();
    drawProp(ctx, { x: 62, y: 30, r: 1, hue: 0, kind: 'hay' }, t);
    drawProp(ctx, { x: -66, y: 36, r: .9, hue: 0, kind: 'barrel' }, t);
  } else if (l.kind === 'shrine') {
    shadow(ctx, 6, 40, 92, 17);
    // stone platform + steps
    rr(ctx, -86, 16, 172, 26, 8, '#a7aeb6');
    rr(ctx, -66, 2, 132, 20, 7, '#bcc4cc');
    ctx.strokeStyle = 'rgba(70,80,90,.45)'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 24, 18); ctx.lineTo(i * 24, 40); ctx.stroke(); }
    // torii gate
    ctx.fillStyle = '#b03a30'; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
    for (const dx of [-58, 46]) { ctx.beginPath(); ctx.roundRect(dx, -96, 13, 104, 5); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-86, -112); ctx.quadraticCurveTo(0, -94, 86, -112);
    ctx.lineTo(86, -94); ctx.quadraticCurveTo(0, -78, -86, -94); ctx.closePath(); ctx.fill(); ctx.stroke();
    rr(ctx, -66, -66, 132, 11, 5, '#b03a30');
    rr(ctx, -5, -94, 10, 30, 3, '#8c2c24');
    // sacred fire bowl
    const fl = Math.sin(t / 140) * 4;
    const glow = ctx.createRadialGradient(0, -18, 2, 0, -18, 78);
    glow.addColorStop(0, 'rgba(255,170,70,.6)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -18, 78, 0, 7); ctx.fill();
    rr(ctx, -7, -2, 14, 14, 3, '#5d4020');
    ctx.fillStyle = '#6b4a2b'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-30, -16); ctx.quadraticCurveTo(0, 8, 30, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [dx, hgt, c] of [[0, 52, '#f2762e'], [-13, 38, '#f7a83c'], [13, 40, '#f7a83c'], [0, 30, '#ffd97a']]) {
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(dx - 11, -14);
      ctx.quadraticCurveTo(dx - 13, -14 - hgt * .55, dx + fl * .7, -14 - hgt - fl);
      ctx.quadraticCurveTo(dx + 13, -14 - hgt * .55, dx + 11, -14);
      ctx.closePath(); ctx.fill();
    }
    // ember motes rising
    ctx.fillStyle = '#ffcf7a';
    for (let i = 0; i < 10; i++) {
      const ph = ((t / 2400) + i / 10) % 1;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath(); ctx.arc(Math.sin(i * 7 + ph * 6) * 34, -20 - ph * 110, 3 - ph * 1.6, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const dx of [-96, 96]) { // stone lanterns
      rr(ctx, dx - 5, -6, 10, 34, 3, '#98a0a8');
      rr(ctx, dx - 12, -30, 24, 24, 5, '#ffe1a0');
      ctx.fillStyle = '#7c858e'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(dx - 17, -30); ctx.lineTo(dx, -46); ctx.lineTo(dx + 17, -30); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    drawTree(ctx, { x: -128, y: -6, r: .9, hue: .78 }, t);
    drawTree(ctx, { x: 132, y: -2, r: .85, hue: .8 }, t);
  }
  ctx.restore();
}
// --- characters: bigger, outlined, walk-cycle legs/arms, hair, scarf ---
function drawCharacter(ctx, x, y, t, { cloak, hair, moving = false, face = 1, hat = null }) {
  const bob = moving ? Math.abs(Math.sin(t / 105)) * -4 : Math.sin(t / 700 + x) * 1.2;
  const swing = moving ? Math.sin(t / 105) * 11 : 0;
  shadow(ctx, x + 3, y + 24, 21, 7.5, .26);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(face, 1);
  // legs + boots
  ctx.strokeStyle = '#5d4a33'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(-6 + swing, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, 8); ctx.lineTo(7 - swing, 22); ctx.stroke();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.ellipse(-4 + swing, 24, 7, 4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9 - swing, 24, 7, 4, 0, 0, 7); ctx.fill();
  // cloak body (rounded trapezoid, darker hem)
  ctx.fillStyle = cloak; ctx.strokeStyle = OUT; ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-15, 14); ctx.quadraticCurveTo(-17, -16, -8, -24);
  ctx.lineTo(10, -24); ctx.quadraticCurveTo(18, -14, 16, 14);
  ctx.quadraticCurveTo(0, 20, -15, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-15, 8, 31, 7);
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-13, 2, 27, 5); // belt
  // arms swinging
  ctx.strokeStyle = cloak; ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(-17 - swing * .8, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -16); ctx.lineTo(18 + swing * .8, 2); ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(-17 - swing * .8, 4, 4.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(18 + swing * .8, 4, 4.6, 0, 7); ctx.fill();
  // scarf
  ctx.fillStyle = '#e86a4e'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(1, -25, 13, 6, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -24); ctx.quadraticCurveTo(-22 - swing * .5, -12, -16 - swing * .5, 0);
  ctx.lineTo(-6, -2); ctx.quadraticCurveTo(-8, -14, -4, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
  // head + face + hair
  blob(ctx, 1, -40, 14.5, '#f6cd9f');
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(0, -44, 15, Math.PI * .95, Math.PI * 2.08); ctx.quadraticCurveTo(14, -34, 9, -30);
  ctx.quadraticCurveTo(4, -40, -4, -39); ctx.quadraticCurveTo(-12, -38, -14, -31);
  ctx.quadraticCurveTo(-16, -38, -15, -44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33302a';
  ctx.beginPath(); ctx.arc(6, -39, 2.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(13, -39, 2.1, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a35a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(9.5, -34, 3.6, .25, Math.PI - .7); ctx.stroke();
  ctx.fillStyle = 'rgba(242,140,120,.55)';
  ctx.beginPath(); ctx.ellipse(1, -34, 3.6, 2.4, 0, 0, 7); ctx.fill();
  if (hat === 'straw') {
    ctx.fillStyle = '#e8cf8a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(1, -50, 21, 6.5, -.06, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(1, -50, 11, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
function drawNPC(ctx, n, t) {
  drawCharacter(ctx, n.x, n.y, t, { cloak: n.color, hair: '#6b4a2b', hat: n.name.includes('Trader') ? 'straw' : null });
  label(ctx, n.name, n.x, n.y - 66, 15);
}
function drawPlayer(ctx, state, t) {
  const p = state.player;
  if (p.mounted) {
    shadow(ctx, p.x + 6, p.y + 30, 74, 14, .26);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.face || 1, 1);
    const wheel = (dx) => {
      ctx.fillStyle = '#6b4a2b'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(dx, 22, 15, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c9a05e'; ctx.lineWidth = 3;
      const a = t / 130;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(dx, 22);
        ctx.lineTo(dx + Math.cos(a + i * Math.PI / 2) * 13, 22 + Math.sin(a + i * Math.PI / 2) * 13); ctx.stroke(); }
      blob(ctx, dx, 22, 4.5, '#d9a441');
    };
    wheel(-34); wheel(30);
    rr(ctx, -52, -14, 104, 34, 7, '#9a6a38');           // cart bed
    ctx.strokeStyle = 'rgba(70,45,20,.7)'; ctx.lineWidth = 2.6;
    for (const dy of [-2, 10]) { ctx.beginPath(); ctx.moveTo(-52, dy); ctx.lineTo(52, dy); ctx.stroke(); }
    // cargo: sacks, barrel, lantern
    blob(ctx, -34, -22, 16, '#c9b489'); blob(ctx, -12, -26, 14, '#b7a075');
    drawProp(ctx, { x: 34, y: -12, r: .72, hue: 0, kind: 'barrel' }, t);
    // horse (drawn, not emoji)
    ctx.save(); ctx.translate(86, 2 + Math.sin(t / 160) * (p.moving ? 2.4 : .6));
    shadow(ctx, 2, 30, 40, 9, .22);
    ctx.strokeStyle = '#7a4f2a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    const gallop = p.moving ? Math.sin(t / 110) * 12 : 0;
    for (const [dx, ph] of [[-24, 0], [-14, Math.PI], [24, Math.PI], [34, 0]]) {
      ctx.beginPath(); ctx.moveTo(dx, 8); ctx.lineTo(dx + Math.sin(t / 110 + ph) * (p.moving ? 11 : 0), 30); ctx.stroke();
    }
    ctx.fillStyle = '#9a6536'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.ellipse(4, -6, 42, 21, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -18); ctx.quadraticCurveTo(56, -34, 66, -30);
    ctx.lineTo(74, -16); ctx.quadraticCurveTo(58, -8, 44, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5d3a1c'; // mane + tail
    ctx.beginPath(); ctx.moveTo(32, -22); ctx.quadraticCurveTo(50, -40, 62, -34);
    ctx.quadraticCurveTo(46, -26, 38, -8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-38, -14); ctx.quadraticCurveTo(-54, 4, -46, 24);
    ctx.quadraticCurveTo(-36, 6, -30, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c2016'; ctx.beginPath(); ctx.arc(63, -24, 2.8, 0, 7); ctx.fill();
    ctx.fillStyle = '#c94f42'; rr(ctx, -8, -30, 30, 15, 5, '#c94f42'); // saddle blanket
    ctx.restore();
    ctx.strokeStyle = '#5d4020'; ctx.lineWidth = 4; // shafts
    ctx.beginPath(); ctx.moveTo(50, 8); ctx.lineTo(92, 4); ctx.stroke();
    ctx.restore();
    drawCharacter(ctx, p.x - 2, p.y - 34, t, { cloak: '#2e7d8e', hair: '#d98a3d', moving: false, face: p.face || 1 });
  } else {
    drawCharacter(ctx, p.x, p.y, t, { cloak: '#2e7d8e', hair: '#d98a3d', moving: p.moving, face: p.face || 1 });
    // backpack
    ctx.save(); ctx.translate(p.x - 17 * (p.face || 1), p.y - 14 + (p.moving ? Math.abs(Math.sin(t / 105)) * -4 : 0));
    rr(ctx, -9, -13, 18, 24, 7, '#b05a34');
    rr(ctx, -9, -13, 18, 9, 6, '#8c4526');
    ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(0, 2, 3, 0, 7); ctx.fill();
    ctx.restore();
  }
  if (state.shards > 0) {
    ctx.font = '21px serif'; ctx.textAlign = 'center';
    ctx.fillText('🔥'.repeat(Math.min(state.shards, 5)), p.x, p.y - (p.mounted ? 104 : 72) + Math.sin(t / 300) * 3);
  }
}
function drawMinimap(ctx, state) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  const W = Math.min(252, cw * .42), H = W * WORLD.h / WORLD.w;
  const x = 14, y = ch - H - (cw < 640 ? 118 : 64);
  ctx.fillStyle = 'rgba(24,36,24,.86)'; ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, W, H, 10); ctx.fill(); ctx.stroke();
  const sx = W / WORLD.w, sy = H / WORLD.h;
  ctx.fillStyle = '#5d8f4e'; ctx.beginPath(); ctx.roundRect(x + 4, y + 4, W - 8, H - 8, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(222,192,138,.9)'; ctx.lineWidth = 2;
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
  ctx.fillStyle = '#ffdf6b'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + state.player.y * sy, 5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff8e7'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('🗺️ Emberfall Vale', x + 10, y + 18);
}
function drawBigMap(ctx, state) {
  const cw = ctx.canvas.width, ch = ctx.canvas.height;
  ctx.fillStyle = 'rgba(16,24,18,.94)'; ctx.fillRect(0, 0, cw, ch);
  const s = Math.min((cw - 70) / WORLD.w, (ch - 130) / WORLD.h);
  const ox = (cw - WORLD.w * s) / 2, oy = 78;
  ctx.fillStyle = '#6f9c4a'; ctx.beginPath(); ctx.roundRect(ox, oy, WORLD.w * s, WORLD.h * s, 14); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#dec08a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (const [a, b] of ROADS) {
    const A = landmarkById(a), B = landmarkById(b);
    ctx.beginPath(); ctx.moveTo(ox + A.x * s, oy + A.y * s);
    ctx.quadraticCurveTo(ox + ((A.x + B.x) / 2 + 60) * s, oy + ((A.y + B.y) / 2 - 40) * s, ox + B.x * s, oy + B.y * s);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  const fs = Math.max(11, Math.min(16, cw / 60));
  for (const l of LANDMARKS) {
    ctx.font = `${fs + 9}px serif`; ctx.fillText(l.icon, ox + l.x * s, oy + l.y * s);
    ctx.font = `bold ${fs}px Georgia`; ctx.fillStyle = '#fff8e7';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
    ctx.fillText(l.name, ox + l.x * s, oy + l.y * s + fs + 8); ctx.shadowBlur = 0;
  }
  ctx.font = '28px serif'; ctx.fillText('🧍', ox + state.player.x * s, oy + state.player.y * s);
  ctx.fillStyle = '#ffd97a'; ctx.font = `bold ${Math.min(34, cw / 20)}px Georgia`;
  ctx.fillText('🗺️ Map of Emberfall Vale — M to close', cw / 2, 48);
}
