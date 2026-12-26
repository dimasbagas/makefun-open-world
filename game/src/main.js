// Emberfall Vale game loop: movement, cart, quest, NPC talk, screenshot poses.
import { WORLD, NPCS, QUEST_STOPS, QUEST_END, landmarkById } from './world.js';
import { drawWorld } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const questEl = document.getElementById('quest');
const toastEl = document.getElementById('toast');
const params = new URLSearchParams(location.search);

const state = {
  player: { x: 520, y: 1620, moving: false, mounted: false, face: 1 },
  npcs: NPCS, shards: 0, stop: 0, objective: landmarkById(QUEST_STOPS[0]),
  bigMap: false, won: false, started: performance.now(), minutes: 0, viewScale: 1,
};
// Responsive canvas: backing store matches the CSS box (x devicePixelRatio,
// capped), and the world view width adapts to aspect so portrait phones see a
// narrower slice at the same scale instead of a stretched 1280x800 picture.
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  const aspect = innerWidth / innerHeight;
  const viewW = aspect >= 1.2 ? 1180 : aspect >= 0.8 ? 900 : 720;
  state.viewScale = canvas.width / viewW;
}
addEventListener('resize', resize);
resize();
const keys = {};
let toastUntil = 0;
function toast(msg) { toastEl.textContent = msg; toastEl.style.opacity = 1; toastUntil = performance.now() + 3400; }

function questText() {
  if (state.won) return '🏆 <b>Quest complete!</b> The shrine fire roars again.';
  if (state.stop < QUEST_STOPS.length) {
    const l = landmarkById(QUEST_STOPS[state.stop]);
    return `🔥 <b>Ember shards ${state.shards}/5</b><br>Next shard: <b>${l.icon} ${l.name}</b><br>Follow the golden route, press <b>E</b> there.`;
  }
  return `🔥 <b>All 5 shards!</b><br>Deliver them to the <b>⛩️ Shrine of Sparks</b> and press <b>E</b>.`;
}

addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'm') state.bigMap = !state.bigMap;
  if (e.key.toLowerCase() === 'f') {
    state.player.mounted = !state.player.mounted;
    toast(state.player.mounted ? '🐴 On the cart — roads fly by!' : '🚶 Back on foot.');
  }
  if (e.key.toLowerCase() === 'e') interact();
  if (e.key.toLowerCase() === 'r' && state.won) location.reload();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', e => { // click-to-walk target
  const r = canvas.getBoundingClientRect();
  const vw = canvas.width / state.viewScale, vh = canvas.height / state.viewScale;
  state.clickTarget = {
    x: state.player.x + (e.clientX - r.left) / r.width * vw - vw / 2,
    y: state.player.y + (e.clientY - r.top) / r.height * vh - vh / 2,
  };
});

function interact() {
  const p = state.player;
  for (const n of state.npcs)
    if (Math.hypot(n.x - p.x, n.y - p.y) < 90) return toast(`${n.name}: “${n.line}”`);
  if (state.stop < QUEST_STOPS.length) {
    const l = landmarkById(QUEST_STOPS[state.stop]);
    if (Math.hypot(l.x - p.x, l.y - p.y) < 130) {
      state.shards++; state.stop++;
      state.objective = state.stop < QUEST_STOPS.length
        ? landmarkById(QUEST_STOPS[state.stop]) : landmarkById(QUEST_END);
      return toast(`🔥 Ember shard ${state.shards}/5 collected at ${l.name}!`);
    }
  } else {
    const l = landmarkById(QUEST_END);
    if (Math.hypot(l.x - p.x, l.y - p.y) < 140) {
      state.won = true; state.objective = null;
      state.minutes = Math.max(1, Math.round((performance.now() - state.started) / 60000));
      return toast('🔥 The Shrine of Sparks blazes again!');
    }
  }
  toast('Nothing here — follow the golden route. 🧭');
}

function step(dt) {
  const p = state.player;
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (!dx && !dy && state.clickTarget) {
    dx = state.clickTarget.x - p.x; dy = state.clickTarget.y - p.y;
    if (Math.hypot(dx, dy) < 12) { state.clickTarget = null; dx = dy = 0; }
  }
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (dx) p.face = dx > 0 ? 1 : -1;
  if (len) {
    const speed = (p.mounted ? 520 : keys.shift ? 330 : 215) * dt;
    p.x = Math.max(30, Math.min(WORLD.w - 30, p.x + dx / len * speed));
    p.y = Math.max(30, Math.min(WORLD.h - 30, p.y + dy / len * speed));
  }
}

// Screenshot poses: ?shot=map|route|shrine|win puts the game in that scene.
const shot = params.get('shot');
if (shot === 'route') { state.player = { x: 1780, y: 1840, moving: true, mounted: true, face: 1 }; state.shards = 2; state.stop = 2; state.objective = landmarkById('castle'); }
if (shot === 'shrine') { state.player = { x: 1960, y: 1760, moving: false, mounted: false, face: 1 }; state.shards = 5; state.stop = 5; state.objective = landmarkById(QUEST_END); }
if (shot === 'map') { state.bigMap = true; state.player = { x: 520, y: 1620, moving: false, mounted: false, face: 1 }; state.shards = 3; state.stop = 3; state.objective = landmarkById('falls'); }
if (shot === 'win') { state.player = { x: 2050, y: 1760, moving: false, mounted: false, face: 1 }; state.shards = 5; state.stop = 5; state.won = true; state.objective = null; state.minutes = 6; }
if (shot) toast('🔥 Ember shard collected! Follow the golden route.');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) step(dt);
  if (now > toastUntil) toastEl.style.opacity = 0;
  questEl.innerHTML = questText();
  const vw = canvas.width / state.viewScale, vh = canvas.height / state.viewScale;
  const cam = {
    x: Math.max(0, Math.min(WORLD.w - vw, state.player.x - vw / 2)),
    y: Math.max(0, Math.min(WORLD.h - vh, state.player.y - vh / 2)),
  };
  drawWorld(ctx, cam, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__emberfall = state; // handy for play-testing
