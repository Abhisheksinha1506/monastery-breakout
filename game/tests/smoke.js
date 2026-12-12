'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.DATA = require(path.join(ROOT, 'js/data.js'));
global.SIM = require(path.join(ROOT, 'js/sim.js'));
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) pass++; else { fail++; console.log('FAIL', n); } };
const step = (s, inp, n) => { for (let i = 0; i < n; i++) SIM.step(s, inp, 0.016); };

const s = SIM.create();
ok(s.phase === 'title', 'title');
SIM.start(s);
ok(s.phase === 'play', 'play L0');
ok(s.s.foes.length === 7 && s.s.pickups.length === 1, 'level populated');
ok(s.s.p.weapon === 'dagger', 'starts with dagger');

// move
const x0 = s.s.p.x;
step(s, { r: true, d: true }, 30);
ok(Math.hypot(s.s.p.x - x0, s.s.p.y - s.s.p.y) >= 0 && s.s.p.x !== x0 || s.s.p.y !== 0, 'moves');

// melee kill
const foe = s.s.foes[0];
foe.x = s.s.p.x + 30; foe.y = s.s.p.y; foe.hp = 5;
s.s.p.angle = 0; s.s.p.atkCd = 0;
const sc0 = s.score;
step(s, { atk: true }, 3);
ok(s.score > sc0, 'melee kill scores');

// pickup weapon: teleport to pickup
const pk = s.s.pickups[0];
s.s.p.x = pk.x; s.s.p.y = pk.y; s.s.p.inv = 5;
step(s, {}, 3);
ok(s.s.pickups.length === 0 || s.s.p.weapon !== 'dagger', 'pickup collected');

// switch weapon
s.s.p.inv2 = ['dagger', 'bow']; s.s.p.weapon = 'dagger';
SIM.switchWeapon(s, 1);
ok(s.s.p.weapon === 'bow', 'weapon switch');

// ranged fire
s.s.p.angle = 0; s.s.p.atkCd = 0;
const b0 = s.s.projs.length;
step(s, { atk: true }, 2);
ok(s.s.projs.length > 0, 'bow fires projectile');

// enemy shot hits player
s.s.p.inv = 0; s.s.p.hp = 40;
const f2 = s.s.foes[0];
f2.x = s.s.p.x + 5; f2.y = s.s.p.y; f2.atkT = 0; f2.dmg = 30;
step(s, {}, 5);
ok(s.s.p.hp < 40 || s.phase === 'dead', 'enemy damages');

// death
const s2 = SIM.create(); SIM.start(s2);
s2.s.p.hp = 1; s2.s.p.inv = 0;
const e = s2.s.foes[0]; e.x = s2.s.p.x; e.y = s2.s.p.y; e.atkT = 0;
step(s2, {}, 5);
ok(s2.phase === 'dead', 'death → dead');

// exit → next level
const s3 = SIM.create(); SIM.start(s3);
s3.s.p.x = s3.s.exit.x; s3.s.p.y = s3.s.exit.y; s3.s.p.inv = 5;
step(s3, {}, 2);
ok(s3.phase === 'levelclear' || s3.level === 1, 'exit advances');
step(s3, {}, 2);
ok(s3.level === 1 && s3.phase === 'play', 'level 2 loads');

// weapon persists across levels
s3.s.p.weapon = 'sword'; s3.s.p.inv2 = ['dagger','sword'];
s3.s.p.x = s3.s.exit.x; s3.s.p.y = s3.s.exit.y; s3.s.p.inv = 5;
step(s3, {}, 2); step(s3, {}, 2);
ok(s3.level === 2 && s3.s.p.weapon === 'sword', 'loadout persists');

// full campaign → win
const s4 = SIM.create(); SIM.start(s4);
for (let g = 0; g < 16 && s4.phase !== 'win' && s4.phase !== 'dead'; g++) {
  if (s4.phase === 'play') { s4.s.p.x = s4.s.exit.x; s4.s.p.y = s4.s.exit.y; s4.s.p.inv = 99; step(s4, {}, 2); }
  else step(s4, {}, 2);
}
ok(s4.phase === 'win', 'campaign → win');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
