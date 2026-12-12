'use strict';
// Player: Corvin the Merciless, Ruby Knight of the Halcyr Guard,
// imprisoned in Greymoor Monastery by the Vashar Empire; must escape and
// find daughter Elowen. Levels named in readme: Citadel Docks,
// Accursed Lands, The Way Through, Vashar Guns, The Death Engine,
// Into the Earth, Mine Docks, underwater cave, castle, cathedral.
// Weapons per cheat list: Dagger, Bow, Crossbow, Ancestral Sword,
// Blunderbuss, Shovel, Torch.
const DATA = {
  tile: 34,
  player: { speed: 145, hp: 100, radius: 10, atkRange: 44, atkArc: 1.3 },
  weapons: {
    dagger:   { name: 'Dagger (boot)', dmg: 12, cd: 0.3,  range: 40, kind: 'melee' },
    sword:    { name: 'Ancestral Sword', dmg: 26, cd: 0.45, range: 52, kind: 'melee' },
    bow:      { name: 'Bow',            dmg: 18, cd: 0.5,  range: 260, kind: 'ranged', speed: 500 },
    crossbow: { name: 'Crossbow',       dmg: 34, cd: 0.8,  range: 300, kind: 'ranged', speed: 600 },
    blunder:  { name: 'Blunderbuss',    dmg: 20, cd: 1.0,  range: 200, kind: 'ranged', speed: 380, pellets: 5 },
  },
  weaponOrder: ['dagger', 'sword', 'bow', 'crossbow', 'blunder'],
  levels: [
    { name: 'GREYMOOR MONASTERY — CELL BLOCK', depth: 'escape', w: 20, h: 14, seed: 3,
      foes: [['thrall', 4], ['rat', 3]], pickups: [['dagger', 1, 2]], exitName: 'the yard' },
    { name: 'CITADEL DOCKS', depth: 'the war reaches the water', w: 22, h: 15, seed: 11,
      foes: [['thrall', 5], ['hound', 3], ['acolyte', 2]], pickups: [['bow', 6, 3], ['potion', 3, 10]], exitName: 'the pass' },
    { name: 'ACCURSED LANDS', depth: 'rot and old magic', w: 24, h: 16, seed: 29,
      foes: [['hound', 5], ['acolyte', 4], ['thrall', 3]], pickups: [['crossbow', 4, 4], ['sword', 18, 8], ['potion', 10, 12]], exitName: 'the causeway' },
    { name: 'VASHAR GUNS', depth: 'their artillery wakes', w: 26, h: 17, seed: 53,
      foes: [['hound', 6], ['acolyte', 5], ['knight', 2]], pickups: [['blunder', 8, 4], ['potion', 14, 14], ['potion', 20, 6]], exitName: 'the keep' },
    { name: 'INTO THE EARTH — THE MAW OF GREYMOOR', depth: 'where Elowen is held', w: 24, h: 16, seed: 97,
      foes: [['knight', 3], ['acolyte', 4], ['maw', 1]], pickups: [['sword', 4, 4], ['potion', 12, 12]], exitName: 'her cell' },
  ],
  foes: {
    rat:     { name: 'Cell Rat',    hp: 12, speed: 120, dmg: 5,  r: 7,  score: 40,  color: '#a1887f', xp: 10 },
    thrall:  { name: 'Dark Thrall', hp: 35, speed: 80,  dmg: 12, r: 11, score: 120, color: '#7e57c2', xp: 25 },
    hound:   { name: 'Hound of Vash',hp: 50, speed: 130, dmg: 16, r: 12, score: 180, color: '#ef5350', xp: 35 },
    acolyte: { name: 'Vashar Acolyte',hp: 40, speed: 65, dmg: 18, r: 11, score: 200, color: '#26a69a', xp: 40, ranged: true },
    knight:  { name: 'Vashar Knight',hp: 110,speed: 55, dmg: 26, r: 15, score: 450, color: '#78909c', xp: 90, heavy: true },
    maw:     { name: 'The Maw',      hp: 420,speed: 60, dmg: 30, r: 24, score: 2000,color: '#b71c1c', xp: 250, boss: true },
  },
  pickups: {
    potion: { name: 'Healing Draught', color: '#ef5350', kind: 'heal', amt: 35 },
    dagger: { name: 'Dagger',   color: '#bcaaa4', kind: 'weapon', w: 'dagger' },
    bow:    { name: 'Bow',      color: '#8d6e63', kind: 'weapon', w: 'bow' },
    crossbow:{ name: 'Crossbow',color: '#78909c', kind: 'weapon', w: 'crossbow' },
    sword:  { name: 'Ancestral Sword', color: '#ffd54f', kind: 'weapon', w: 'sword' },
    blunder:{ name: 'Blunderbuss', color: '#ff7043', kind: 'weapon', w: 'blunder' },
  },
};
if (typeof module !== 'undefined') module.exports = DATA;
function genLevel(lv) {
  let s = lv.seed >>> 0;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const w = lv.w, h = lv.h, g = [];
  for (let y = 0; y < h; y++) { const r = []; for (let x = 0; x < w; x++) r.push('#'); g.push(r); }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) g[y][x] = '.';
  // monastery-ish pillars: 1x3 or 3x1 blocks
  const blocks = Math.floor(w * h / 12);
  let placed = 0, guard = 0;
  while (placed < blocks && guard++ < 700) {
    const bw = rnd() < 0.6 ? 1 : 3, bh = rnd() < 0.6 ? 3 : 1;
    const bx = 2 + ((rnd() * (w - bw - 3)) | 0), by = 2 + ((rnd() * (h - bh - 3)) | 0);
    if (bx < 4 && by < 4) continue;
    if (bx > w - 6 && by > h - 6) continue;
    let ok = true;
    for (let y = by - 1; y <= by + bh && ok; y++) for (let x = bx - 1; x <= bx + bw && ok; x++)
      if (g[y][x] !== '.') ok = false;
    if (!ok) continue;
    for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) g[y][x] = '#';
    placed++;
  }
  g[1][1] = 'P';
  g[h - 2][w - 2] = 'X';
  return { w, h, map: g.map(r => r.join('')) };
}
DATA.genLevel = genLevel;
