// Emberfall Vale world data: one big hand-placed map, 3400 x 2400 paces.
export const WORLD = { w: 3400, h: 2400 };

export const LANDMARKS = [
  { id: 'village', name: 'Ember Village', x: 520, y: 1750, icon: '🏠', kind: 'village' },
  { id: 'market', name: 'Lantern Market', x: 1050, y: 1500, icon: '🏮', kind: 'market' },
  { id: 'windmill', name: 'Old Windmill', x: 820, y: 900, icon: '🌾', kind: 'windmill' },
  { id: 'harbor', name: 'Mist Harbor', x: 2900, y: 1900, icon: '⚓', kind: 'harbor' },
  { id: 'lighthouse', name: 'Gull Lighthouse', x: 3150, y: 1350, icon: '🗼', kind: 'lighthouse' },
  { id: 'castle', name: 'Cinder Castle', x: 2400, y: 620, icon: '🏰', kind: 'castle' },
  { id: 'observatory', name: 'Star Observatory', x: 1550, y: 420, icon: '🔭', kind: 'observatory' },
  { id: 'forest', name: 'Whisperwood', x: 1750, y: 1150, icon: '🌲', kind: 'forest' },
  { id: 'falls', name: 'Ember Falls', x: 2650, y: 1050, icon: '💧', kind: 'falls' },
  { id: 'shrine', name: 'Shrine of Sparks', x: 2050, y: 1850, icon: '⛩️', kind: 'shrine' },
];

// The quest route: pick a shard at each stop, deliver all five to the Shrine.
export const QUEST_STOPS = ['windmill', 'observatory', 'castle', 'falls', 'lighthouse'];
export const QUEST_END = 'shrine';

export const NPCS = [
  { name: 'Elder Mira', x: 560, y: 1690, color: '#e8b4d8', line: 'Five ember shards, dear. The shrine fire is dying.' },
  { name: 'Pip the Trader', x: 1090, y: 1460, color: '#ffd97a', line: 'Take my cart with F. Roads are faster than feet!' },
  { name: 'Captain Gull', x: 2860, y: 1840, color: '#9fd8e8', line: 'Mist took three ships this week. Mind the lighthouse.' },
  { name: 'Sister Ash', x: 2010, y: 1790, color: '#f0a35e', line: 'Bring the shards here and the vale glows again.' },
];

// Deterministic scatter so every visit (and screenshot) sees the same vale.
export function seededScatter(seed, count, avoid) {
  let s = seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const out = [];
  while (out.length < count) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (avoid.some(a => Math.hypot(a.x - x, a.y - y) < 170)) continue;
    out.push({ x, y, r: 0.7 + rnd() * 0.7, hue: rnd() });
  }
  return out;
}

export const TREES = seededScatter(12345, 520, LANDMARKS);
export const ROCKS = seededScatter(67890, 130, LANDMARKS);
export const FLOWERS = seededScatter(24680, 700, []);
export const GRASS = seededScatter(13579, 1500, []);
// Cozy props scattered deterministically: kind picked from hue.
export const PROPS = seededScatter(97531, 240, LANDMARKS).map(p => ({
  ...p,
  kind: ['bush', 'bush', 'mushroom', 'stump', 'barrel', 'crate', 'lamp', 'sign', 'hay', 'bush'][Math.floor(p.hue * 10) % 10],
}));
// Ponds with sandy rims (falls pond is drawn at the landmark itself).
export const PONDS = [
  { x: 1180, y: 620, rx: 150, ry: 88 },
  { x: 620, y: 1250, rx: 120, ry: 72 },
  { x: 2150, y: 1450, rx: 135, ry: 80 },
  { x: 2980, y: 420, rx: 110, ry: 66 },
];
// Fence runs (x1,y1 -> x2,y2) around village fields and the market.
export const FENCES = [
  [300, 1560, 300, 1960], [300, 1960, 760, 1960], [760, 1560, 760, 1960],
  [880, 1330, 1240, 1330], [1240, 1330, 1240, 1660],
  [1880, 1680, 1880, 2020], [1880, 2020, 2240, 2020],
  [640, 760, 1020, 760], [1020, 760, 1020, 1040],
];

// Roads connect the landmarks in a loop the cart can follow.
export const ROADS = [
  ['village', 'market'], ['market', 'windmill'], ['windmill', 'observatory'],
  ['observatory', 'castle'], ['castle', 'falls'], ['falls', 'lighthouse'],
  ['lighthouse', 'harbor'], ['harbor', 'shrine'], ['shrine', 'market'],
  ['market', 'forest'], ['forest', 'falls'], ['village', 'shrine'],
];
export const landmarkById = id => LANDMARKS.find(l => l.id === id);
