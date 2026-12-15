'use strict';
/* Monastery Breakout renderer: dark-fantasy halls seen from above, a new
   look for each of the five levels, raised stone pillars with torches,
   Corvin in ruby armour carrying the current weapon, and the Vashar host.
   Reads the simulation state and draws it; it never changes the rules. */
const RENDER = (() => {
  const VW = 960, VH = 640;            // canvas size game.js starts with
  const T = DATA.tile;
  const MX = 40, MY = 100;             // map origin on the stage
  const WALL_H = 12;                   // how far a pillar's top sits above its base
  const TAU = Math.PI * 2;
  const rnd = n => FX.rnd(n);
  const INK = '#08070b';
  const SERIF = "Georgia,'Times New Roman',serif";
  const THEME = [
    { name: 'cells',  floor: ['#4a4a52', '#3e3e46'], top: ['#8d8a95', '#5d5a66'], face: '#33313a', mist: null,                       light: '#ffb74d' },
    { name: 'docks',  floor: ['#6b4c32', '#5c412a'], top: ['#8a8f99', '#5b6170'], face: '#2f3440', mist: 'rgba(120,170,220,.08)',     light: '#ffcc80' },
    { name: 'cursed', floor: ['#3b3a2a', '#323122'], top: ['#7a6f86', '#4f4560'], face: '#2a2433', mist: 'rgba(150,90,200,.12)',      light: '#ce93d8' },
    { name: 'guns',   floor: ['#5a4c38', '#4c402f'], top: ['#a1887f', '#6d5a50'], face: '#3a2f2a', mist: 'rgba(255,140,60,.08)',      light: '#ff8a65' },
    { name: 'earth',  floor: ['#3a2424', '#2e1c1c'], top: ['#7b4a4a', '#4f2c2c'], face: '#2a1414', mist: 'rgba(255,40,40,.08)',       light: '#ff5252' },
  ];
  const look = { level: -1, hp: 0, hurt: 0, foes: [], picks: 0, weapon: '', shot: 0, face: 0 };

  function stageOf(s) { const g = s.s; return { w: g.W * T + MX * 2, h: g.H * T + MY + 48 }; }
  function wall(g, x, y) { return x < 0 || y < 0 || x >= g.W || y >= g.H || g.grid[y][x] === '#'; }

  // ---------- floor and pillars (cached per level and window size) ----------
  function paintFloor(c, s, th, px, py, x, y, n) {
    if (th.name === 'docks') {
      c.fillStyle = (x % 2) ? th.floor[0] : th.floor[1]; c.fillRect(px, py, T, T);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(px, py + k * T / 3 + 0.5); c.lineTo(px + T, py + k * T / 3 + 0.5); c.stroke(); }
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(px + 4, py + 5, 2, 2); c.fillRect(px + T - 6, py + T / 2 + 4, 2, 2);
      return;
    }
    c.fillStyle = (x + y) % 2 ? th.floor[0] : th.floor[1]; c.fillRect(px, py, T, T);
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
    c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(px + 1, py + 1, T - 2, 2);
    if (th.name === 'cells' && rnd(n) < 0.12) { c.strokeStyle = 'rgba(214,180,90,.5)'; c.lineWidth = 1; for (let k = 0; k < 8; k++) { const sx = px + rnd(n + k) * T, sy = py + rnd(n + k + 3) * T, a = rnd(n + k + 6) * 3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * 7, sy + Math.sin(a) * 7); c.stroke(); } }
    if (th.name === 'cursed' && rnd(n) < 0.25) { c.strokeStyle = 'rgba(120,130,70,.6)'; c.lineWidth = 1.2; for (let k = 0; k < 5; k++) { const sx = px + rnd(n + k) * T, sy = py + T - rnd(n + k + 2) * 8; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 2, sy - 7); c.stroke(); } }
    if (th.name === 'guns' && rnd(n) < 0.08) { c.fillStyle = 'rgba(0,0,0,.35)'; FX.disc(c, px + T / 2, py + T / 2, T * 0.35, T * 0.25); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; FX.disc(c, px + T / 2, py + T / 2, T * 0.48, T * 0.36); c.fill(); }
    if (th.name === 'earth' && rnd(n) < 0.1) { c.strokeStyle = 'rgba(255,80,40,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 3, py + rnd(n) * T); c.lineTo(px + T / 2, py + rnd(n + 1) * T); c.lineTo(px + T - 3, py + rnd(n + 2) * T); c.stroke(); }
    if (rnd(n + 9) < 0.06) { c.fillStyle = 'rgba(120,20,20,.35)'; FX.disc(c, px + rnd(n) * T, py + rnd(n + 4) * T, 4 + rnd(n + 5) * 4, 3); c.fill(); }
  }
  function paintHall(c, s, v) {
    const g = s.s, th = THEME[s.level] || THEME[0], n0 = s.level * 211;
    c.fillStyle = th.face; c.fillRect(v.x, v.y, v.w, v.h);
    if (th.name === 'docks') { c.fillStyle = FX.fade(c, 0, v.y, 0, v.y + v.h, ['#0d2a3f', '#0a1f30']); c.fillRect(v.x, v.y, v.w, v.h); c.strokeStyle = 'rgba(160,210,255,.15)'; c.lineWidth = 2; for (let i = 0; i < 80; i++) { const x = v.x + rnd(i) * v.w, y = v.y + rnd(i + 1) * v.h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 4, x + 20, y); c.stroke(); } }
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (!wall(g, x, y)) paintFloor(c, s, th, MX + x * T, MY + y * T, x, y, n0 + x * 31 + y * 17);
    // shadows cast by the pillars toward the lower right
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (wall(g, x, y)) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(MX + x * T + 8, MY + y * T + 6, T, T); }
    // pillars: a front face below and a lit top raised by WALL_H
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      if (!wall(g, x, y)) continue;
      const px = MX + x * T, py = MY + y * T - WALL_H, n = n0 + x * 13 + y * 7;
      if (!wall(g, x, y + 1)) {
        c.fillStyle = th.face; c.fillRect(px, py + T, T, WALL_H);
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(px + (k ? T / 2 : 0) + 0.5, py + T); c.lineTo(px + (k ? T / 2 : 0) + 0.5, py + T + WALL_H); c.stroke(); }
      }
      c.fillStyle = FX.fade(c, px, py, px + T, py + T, th.top); c.fillRect(px, py, T, T);
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(px, py + T / 2 + 0.5); c.lineTo(px + T, py + T / 2 + 0.5); c.moveTo(px + (y % 2 ? T / 3 : T * 2 / 3) + 0.5, py); c.lineTo(px + (y % 2 ? T / 3 : T * 2 / 3) + 0.5, py + T / 2); c.moveTo(px + (y % 2 ? T * 2 / 3 : T / 3) + 0.5, py + T / 2); c.lineTo(px + (y % 2 ? T * 2 / 3 : T / 3) + 0.5, py + T); c.stroke();
      if (!wall(g, x, y - 1)) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(px, py, T, 2); }
      if (!wall(g, x - 1, y)) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(px, py, 2, T); }
      if (th.name === 'cursed' && rnd(n) < 0.3) { c.fillStyle = 'rgba(90,140,70,.6)'; for (let k = 0; k < 6; k++) c.fillRect(px + rnd(n + k) * T, py + rnd(n + k + 5) * T, 3, 2); }
      if (th.name === 'guns' && rnd(n) < 0.35) { c.fillStyle = '#b8a27a'; FX.box(c, px + 4, py + 6, T - 8, T - 12, 5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke(); }
    }
  }
  function torches(s) {
    const g = s.s, out = [];
    for (let y = 1; y < g.H; y++) for (let x = 0; x < g.W; x++) if (wall(g, x, y) && !wall(g, x, y + 1) && rnd(s.level * 7 + x * 19 + y * 23) < 0.18) out.push([MX + x * T + T / 2, MY + y * T + T - WALL_H + 6]);
    return out;
  }
  function hall(ctx, s, v, t) {
    const c = FX.layer('hall' + s.level, v.w, v.h, g => { g.translate(-v.x, -v.y); paintHall(g, s, v); });
    ctx.drawImage(c, v.x, v.y, v.w, v.h);
    const th = THEME[s.level] || THEME[0];
    if (!look.torches || look.torchLevel !== s.level) { look.torches = torches(s); look.torchLevel = s.level; }
    for (const [x, y] of look.torches) {
      const fl = v.calm ? 1 : 0.85 + Math.sin(t * 11 + x) * 0.1 + Math.sin(t * 7 + y) * 0.05;
      FX.glow(ctx, x, y, 70 * fl, th.light, 0.45);
      ctx.fillStyle = '#4e342e'; ctx.fillRect(x - 2, y - 2, 4, 9);
      FX.poly(ctx, [x - 4, y - 2, x, y - 12 * fl, x + 4, y - 2]); ctx.fillStyle = '#ffca28'; ctx.fill();
      FX.poly(ctx, [x - 2, y - 2, x, y - 7 * fl, x + 2, y - 2]); ctx.fillStyle = '#fff8e1'; ctx.fill();
    }
  }

  // ---------- exit, pickups, projectiles ----------
  function archway(ctx, s, t) {
    const g = s.s; if (!g.exit) return;
    const x = MX + g.exit.x, y = MY + g.exit.y;
    FX.glow(ctx, x, y, 70, '#ffe082', 0.45 + Math.sin(t * 2.5) * 0.12);
    ctx.fillStyle = '#1a120b'; ctx.beginPath(); ctx.moveTo(x - 13, y + 14); ctx.lineTo(x - 13, y - 4); ctx.arc(x, y - 4, 13, Math.PI, 0); ctx.lineTo(x + 13, y + 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = FX.fade(ctx, 0, y - 16, 0, y + 14, ['rgba(255,224,130,.85)', 'rgba(255,160,60,.25)']); ctx.fill();
    ctx.strokeStyle = '#9e9e9e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 15, y + 15); ctx.lineTo(x - 15, y - 4); ctx.arc(x, y - 4, 15, Math.PI, 0); ctx.lineTo(x + 15, y + 15); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
    FX.text(ctx, g.exit.name, x, y - 30, { size: 12, font: SERIF, color: '#fff3e0', line: INK, width: 3 });
  }
  function pickup(ctx, pk, t, i) {
    const x = MX + pk.x, y = MY + pk.y + Math.sin(t * 3 + i) * 2;
    if (pk.t < 4 && Math.floor(t * 8) % 2 === 0) return;
    FX.glow(ctx, x, y, 26, pk.color, 0.6);
    FX.shadow(ctx, x + 2, MY + pk.y + 10, 9, 3, 0.4);
    ctx.save(); ctx.translate(x, y);
    if (pk.kind === 'heal') {
      FX.disc(ctx, 0, 3, 8); FX.ink(ctx, FX.fade(ctx, -8, -5, 8, 11, ['#ff8a80', '#c62828']), 1.6, INK);
      ctx.fillStyle = '#d7ccc8'; ctx.fillRect(-3, -10, 6, 7); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.strokeRect(-3, -10, 6, 7);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; FX.disc(ctx, -3, 0, 2); ctx.fill();
    } else { ctx.rotate(-0.6); weaponShape(ctx, pk.w, 1.1); }
    ctx.restore();
  }
  function weaponShape(ctx, w, k) {
    ctx.save(); ctx.scale(k, k);
    if (w === 'dagger') { FX.poly(ctx, [-2, -14, 2, -14, 1, 2, -1, 2]); FX.ink(ctx, '#e0e0e0', 1, INK); ctx.fillStyle = '#6d4c41'; ctx.fillRect(-5, 2, 10, 3); ctx.fillRect(-1.5, 5, 3, 6); }
    else if (w === 'sword') { FX.poly(ctx, [-2.5, -20, 2.5, -20, 2, 3, -2, 3]); FX.ink(ctx, '#fffde7', 1, INK); ctx.fillStyle = '#ffd54f'; ctx.fillRect(-7, 3, 14, 3); ctx.fillRect(-1.5, 6, 3, 7); FX.glow(ctx, 0, -8, 16, '#ffd54f', 0.35); }
    else if (w === 'bow') { ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, 0, 14, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6 + Math.cos(-1.2) * 14, Math.sin(-1.2) * 14); ctx.lineTo(-6 + Math.cos(1.2) * 14, Math.sin(1.2) * 14); ctx.stroke(); }
    else if (w === 'crossbow') { ctx.fillStyle = '#6d4c41'; ctx.fillRect(-3, -12, 6, 22); ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -2, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    else if (w === 'blunder') { ctx.fillStyle = '#6d4c41'; ctx.fillRect(-3, 0, 6, 12); FX.poly(ctx, [-3, 0, 3, 0, 6, -18, -6, -18]); FX.ink(ctx, '#bf8f4f', 1.2, INK); }
    ctx.restore();
  }
  function shot(ctx, b) {
    const x = MX + b.x, y = MY + b.y, a = Math.atan2(b.vy, b.vx);
    if (b.foe) { FX.glow(ctx, x, y, 20, '#26a69a', 0.9); ctx.fillStyle = '#b2dfdb'; FX.disc(ctx, x, y, 4); ctx.fill(); if (!FX.view.calm && Math.random() < 0.5) FX.emit({ x, y, life: 0.4, size: 3, color: '#4db6ac', kind: 'dot' }); return; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const w = look.weapon;
    if (w === 'blunder') { FX.glow(ctx, 0, 0, 10, '#ffab40', 0.8); ctx.fillStyle = '#3e2723'; FX.disc(ctx, 0, 0, 2.5); ctx.fill(); }
    else { ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = w === 'crossbow' ? 3 : 2; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(6, 0); ctx.stroke(); FX.poly(ctx, [10, 0, 4, -3, 4, 3]); ctx.fillStyle = '#cfd8dc'; ctx.fill(); ctx.fillStyle = '#e57373'; ctx.fillRect(-13, -2.5, 4, 5); }
    ctx.restore();
  }

  // ---------- people and monsters ----------
  function corvin(ctx, s, t) {
    const g = s.s, p = g.p; if (!p.alive) return;
    const x = MX + p.x, y = MY + p.y, a = p.angle;
    const moving = look.lx !== undefined && Math.hypot(p.x - look.lx, p.y - look.ly) > 0.01;
    look.lx = p.x; look.ly = p.y;
    FX.shadow(ctx, x + 3, y + 10, 13, 5, 0.45);
    if (p.inv > 0 && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    const step = moving ? Math.sin(t * 15) * 3.5 : 0;
    // cape trails behind
    const sway = Math.sin(t * 6) * 2;
    FX.poly(ctx, [-4, -10, -20 - Math.abs(step), -12 + sway, -22 - Math.abs(step), 12 + sway, -4, 10]); FX.ink(ctx, '#8e1b1b', 1.4, INK);
    for (const sd of [-1, 1]) { FX.box(ctx, -5 + step * sd, sd * 5 - 3, 10, 6, 2); FX.ink(ctx, '#424242', 1.2, INK); }
    FX.box(ctx, -8, -10, 16, 20, 6); FX.ink(ctx, FX.fade(ctx, -8, -10, 8, 10, ['#ef5350', '#b71c1c', '#5d0f0f']), 1.6, INK);
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(-2, -10, 3, 20);
    // pauldrons
    for (const sd of [-1, 1]) { FX.disc(ctx, 1, sd * 10, 4.5); FX.ink(ctx, '#bdbdbd', 1.4, INK); }
    // weapon in the leading hand, swung through the arc on attack
    const wd = DATA.weapons[p.weapon], melee = wd.kind === 'melee';
    const sw = g.swing > 0 ? 1 - g.swing / 0.16 : -1;
    ctx.save();
    if (melee) { ctx.translate(4, 9); ctx.rotate(sw >= 0 ? -1.1 + sw * 2.2 + Math.PI / 2 : Math.PI / 2 + 0.3); weaponShape(ctx, p.weapon, 1.1); }
    else { ctx.translate(10, 4 - (sw >= 0 ? (1 - sw) * 2 : 0)); ctx.rotate(Math.PI / 2); weaponShape(ctx, p.weapon, 1); }
    ctx.restore();
    // helm with visor slit
    FX.disc(ctx, 1, 0, 7.5); FX.ink(ctx, FX.fade(ctx, -6, -7, 8, 7, ['#eeeeee', '#9e9e9e']), 1.6, INK);
    ctx.fillStyle = INK; ctx.fillRect(4, -4, 2, 8);
    ctx.fillStyle = '#d32f2f'; ctx.fillRect(-6, -1.2, 7, 2.4);
    ctx.restore();
    ctx.globalAlpha = 1;
    if (g.swing > 0 && melee) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,224,130,${g.swing / 0.16})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, wd.range * 0.8, g.swingA - 0.65, g.swingA + 0.65); ctx.stroke(); ctx.restore();
    }
  }
  function body(ctx, r, cols, hit) { FX.disc(ctx, 0, 0, r); FX.ink(ctx, hit ? '#fff' : FX.fade(ctx, -r, -r, r, r, cols), 1.8, INK); }
  function foe(ctx, f, t, i, s) {
    const x = MX + f.x, y = MY + f.y, hit = f.hitT > 0, r = f.r, p = s.s.p, a = Math.atan2(p.y - f.y, p.x - f.x);
    FX.shadow(ctx, x + 2, y + r * 0.8, r * 1.1, r * 0.4, 0.4);
    ctx.save(); ctx.translate(x, y);
    const step = Math.sin(t * 12 + i) * 2.5;
    if (f.type === 'rat') {
      ctx.rotate(a);
      ctx.strokeStyle = '#d7a99a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 2, step * 2, -r * 2.6, -step); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.2, r * 0.75, 0, 0, TAU); FX.ink(ctx, hit ? '#fff' : '#8d6e63', 1.4, INK);
      FX.disc(ctx, r * 0.2, -r * 0.6, 2.5); ctx.fillStyle = '#d7a99a'; ctx.fill(); FX.disc(ctx, r * 0.2, r * 0.6, 2.5); ctx.fill();
      ctx.fillStyle = '#ff5252'; FX.disc(ctx, r * 0.8, -2, 1.3); ctx.fill(); FX.disc(ctx, r * 0.8, 2, 1.3); ctx.fill();
    } else if (f.type === 'hound') {
      ctx.rotate(a);
      for (const [lx, sd] of [[r * 0.6, 1], [r * 0.6, -1], [-r * 0.6, 1], [-r * 0.6, -1]]) { ctx.fillStyle = INK; FX.disc(ctx, lx + step * sd, sd * r * 0.6, 3); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25, r * 0.65, 0, 0, TAU); FX.ink(ctx, hit ? '#fff' : FX.fade(ctx, -r, -r, r, r, ['#ff8a80', '#c62828', '#4a0d0d']), 1.6, INK);
      ctx.beginPath(); ctx.ellipse(r * 1.1, 0, r * 0.55, r * 0.45, 0, 0, TAU); FX.ink(ctx, hit ? '#fff' : '#b71c1c', 1.4, INK);
      for (const sd of [-1, 1]) { FX.poly(ctx, [r * 0.9, sd * r * 0.3, r * 0.7, sd * r * 0.75, r * 1.1, sd * r * 0.4]); ctx.fillStyle = '#4a0d0d'; ctx.fill(); }
      ctx.fillStyle = '#ffeb3b'; FX.disc(ctx, r * 1.3, -3, 1.6); ctx.fill(); FX.disc(ctx, r * 1.3, 3, 1.6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,120,40,.7)'; ctx.lineWidth = 1.5; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-r * 0.4 + k * 5, -r * 0.5); ctx.lineTo(-r * 0.2 + k * 5, r * 0.5); ctx.stroke(); }
    } else if (f.type === 'thrall' || f.type === 'acolyte') {
      const robe = f.type === 'thrall' ? ['#9575cd', '#5e35b1', '#2a1a52'] : ['#80cbc4', '#00897b', '#00352f'];
      ctx.rotate(a);
      for (const sd of [-1, 1]) { FX.disc(ctx, r * 0.4, sd * r * 0.85, r * 0.3); FX.ink(ctx, hit ? '#fff' : robe[1], 1.2, INK); }
      body(ctx, r, robe, hit);
      FX.disc(ctx, r * 0.15, 0, r * 0.6); FX.ink(ctx, hit ? '#fff' : robe[2], 1.4, INK);
      ctx.fillStyle = f.type === 'thrall' ? '#e040fb' : '#64ffda'; FX.disc(ctx, r * 0.45, -2.5, 1.6); ctx.fill(); FX.disc(ctx, r * 0.45, 2.5, 1.6); ctx.fill();
      if (f.type === 'acolyte') { ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 1.1); ctx.lineTo(r * 1.4, r * 1.1); ctx.stroke(); FX.glow(ctx, r * 1.5, r * 1.1, 14, '#64ffda', f.fireT < 0.5 ? 0.9 : 0.4); ctx.fillStyle = '#b2dfdb'; FX.disc(ctx, r * 1.5, r * 1.1, 3); ctx.fill(); }
      else { ctx.strokeStyle = '#424242'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r * 0.3, r * 0.9); ctx.lineTo(r * 1.4, r * 0.6); ctx.stroke(); }
    } else if (f.type === 'knight') {
      ctx.rotate(a);
      FX.box(ctx, r * 0.5, -r * 1.1, r * 0.5, r * 2.2, 4); FX.ink(ctx, hit ? '#fff' : FX.fade(ctx, 0, -r, 0, r, ['#90a4ae', '#455a64']), 1.6, INK);
      ctx.fillStyle = '#ffb300'; FX.disc(ctx, r * 0.75, 0, 3); ctx.fill();
      body(ctx, r, ['#cfd8dc', '#78909c', '#37474f'], hit);
      FX.disc(ctx, 0, 0, r * 0.55); FX.ink(ctx, hit ? '#fff' : '#546e7a', 1.4, INK);
      ctx.fillStyle = INK; ctx.fillRect(r * 0.2, -r * 0.35, 2, r * 0.7);
      ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.9); ctx.lineTo(r * 1.3 + step, -r * 1.2); ctx.stroke();
    } else {
      // the Maw: a heaving mass of jaws and eyes
      const open = 0.3 + Math.max(0, Math.sin(t * 2.5)) * 0.5;
      FX.glow(ctx, 0, 0, r * 2.6, '#ff1744', 0.35 + Math.sin(t * 3) * 0.1);
      for (let k = 0; k < 8; k++) { const aa = k / 8 * TAU + t * 0.6, tl = r * (1.2 + Math.sin(t * 3 + k) * 0.25); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(aa + 0.4) * tl, Math.sin(aa + 0.4) * tl, Math.cos(aa) * tl * 1.3, Math.sin(aa) * tl * 1.3); ctx.stroke(); ctx.strokeStyle = hit ? '#fff' : '#8e1b1b'; ctx.lineWidth = 4.5; ctx.stroke(); }
      ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, open, TAU - open); ctx.closePath(); FX.ink(ctx, hit ? '#fff' : FX.fade(ctx, -r, -r, r, r, ['#ef5350', '#8e1b1b', '#3a0505']), 2.5, INK);
      ctx.fillStyle = '#1a0202'; ctx.beginPath(); ctx.moveTo(-r * 0.2, 0); ctx.arc(-r * 0.2, 0, r * 0.7, open, TAU - open); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff8e1'; for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) { const aa = sd * (open + k * 0.15), ox = Math.cos(aa) * r * 0.95, oy = Math.sin(aa) * r * 0.95; FX.poly(ctx, [ox, oy, ox - 7, oy - sd * 2, ox - 3, oy - sd * 9]); ctx.fill(); }
      for (const [ex, ey] of [[-0.5, -0.5], [-0.5, 0.5], [-0.75, 0]]) { FX.disc(ctx, ex * r, ey * r, 4); FX.ink(ctx, '#ffeb3b', 1.2, INK); }
    }
    ctx.restore();
    if (f.boss) { FX.text(ctx, 'THE MAW', x, y - r - 28, { size: 14, font: SERIF, weight: 700, color: '#ff8a80', line: INK, width: 3 }); FX.bar(ctx, x - 44, y - r - 18, 88, 7, f.hp / f.maxHp, ['#ff8a80', '#c62828']); }
    else if (f.hp < f.maxHp) FX.bar(ctx, x - r, y - r - 10, r * 2, 4, f.hp / f.maxHp, ['#ff8a80', '#c62828']);
  }

  // ---------- HUD ----------
  function hud(ctx, s, st) {
    const g = s.s, p = g.p, lv = DATA.levels[s.level], v = FX.view, top = Math.max(v.y + 10, 8), w = st.w - MX * 2;
    FX.box(ctx, MX, top, w, 76, 12); FX.ink(ctx, 'rgba(12,8,10,.9)', 1.5, 'rgba(239,83,80,.5)');
    FX.text(ctx, lv.name, MX + 18, top + 26, { size: 19, align: 'left', font: SERIF, weight: 700, color: '#ffcdd2', fit: w * 0.4 });
    FX.text(ctx, `${lv.depth} · level ${s.level + 1}/${DATA.levels.length}`, MX + 18, top + 52, { size: 14, align: 'left', font: SERIF, color: '#bcaaa4', fit: w * 0.4 });
    const hx = MX + w * 0.46;
    FX.text(ctx, 'Corvin', hx, top + 22, { size: 13, align: 'left', font: SERIF, color: '#ef9a9a' });
    FX.bar(ctx, hx, top + 32, 150, 16, p.hp / p.maxHp, ['#ff8a80', '#c62828']);
    FX.text(ctx, `${Math.ceil(p.hp)}/${p.maxHp}`, hx + 75, top + 41, { size: 11, weight: 700, color: '#fff' });
    FX.text(ctx, `${s.score}`, hx + 150, top + 66, { size: 14, align: 'right', weight: 700, color: '#ffe082' });
    FX.text(ctx, 'score', hx, top + 66, { size: 12, align: 'left', color: '#8d7f75' });
    const owned = DATA.weaponOrder.filter(k => p.inv2.includes(k)), sx = MX + w - 18 - DATA.weaponOrder.length * 40;
    DATA.weaponOrder.forEach((k, i) => {
      const x = sx + i * 40, cur = p.weapon === k, have = owned.includes(k);
      ctx.globalAlpha = have ? 1 : 0.25;
      FX.box(ctx, x, top + 14, 34, 34, 7); FX.ink(ctx, cur ? 'rgba(255,213,79,.25)' : 'rgba(255,255,255,.05)', cur ? 2 : 1, cur ? '#ffd54f' : 'rgba(255,255,255,.2)');
      ctx.save(); ctx.translate(x + 17, top + 31); ctx.rotate(-0.7); weaponShape(ctx, k, 0.8); ctx.restore();
      ctx.globalAlpha = 1;
    });
    FX.text(ctx, DATA.weapons[p.weapon].name, MX + w - 18, top + 64, { size: 12, align: 'right', font: SERIF, color: '#ffe082' });
    FX.text(ctx, 'WASD move · J/Space strike · Q/E weapon', st.w / 2, MY + g.H * T + 34, { size: 12, color: 'rgba(220,200,200,.55)' });
    if (s.msgT > 0 && s.phase === 'play') {
      ctx.globalAlpha = Math.min(1, s.msgT * 2);
      FX.text(ctx, s.msg, st.w / 2, MY + 24, { size: 20, font: SERIF, weight: 700, color: '#fff3e0', line: INK, width: 5, fit: st.w - 120 });
      ctx.globalAlpha = 1;
    }
  }

  // ---------- title / end ----------
  function drawTitle(ctx) {
    const v = FX.begin(ctx, 1280, 760), t = v.t;
    const c = FX.layer('title', v.w, v.h, g => {
      g.translate(-v.x, -v.y);
      g.fillStyle = FX.fade(g, 0, v.y, 0, 560, ['#0b0b1a', '#2a1b3a', '#6a2c3a']); g.fillRect(v.x, v.y, v.w, v.h);
      g.fillStyle = 'rgba(255,240,220,.9)'; FX.disc(g, 980, 150, 50); g.fill();
      g.fillStyle = '#2a1b3a'; FX.disc(g, 1000, 140, 44); g.fill();
      for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + rnd(i) * 0.6})`; g.fillRect(v.x + rnd(i + 1) * v.w, v.y + rnd(i + 2) * 300, 1.5, 1.5); }
      // the monastery on its crag
      g.fillStyle = '#120c16'; FX.poly(g, [v.x, 760, v.x, 600, 200, 560, 380, 470, 520, 500, 760, 480, 980, 560, v.x + v.w, 600, v.x + v.w, 760]); g.fill();
      g.fillStyle = '#1c1420';
      g.fillRect(420, 300, 420, 200);
      for (const [x, w, h] of [[400, 70, 300], [560, 60, 360], [790, 70, 290]]) { g.fillRect(x, 500 - h, w, h); FX.poly(g, [x - 10, 500 - h, x + w / 2, 500 - h - 60, x + w + 10, 500 - h]); g.fill(); }
      for (let k = 0; k < 9; k++) g.fillRect(420 + k * 48, 286, 26, 16);
      g.fillStyle = '#ffb74d'; for (const [x, y] of [[440, 380], [500, 420], [585, 230], [700, 400], [760, 360], [815, 300]]) { g.fillRect(x, y, 10, 16); }
    });
    ctx.drawImage(c, v.x, v.y, v.w, v.h);
    for (const [x, y] of [[440, 380], [500, 420], [585, 230], [700, 400], [760, 360], [815, 300]]) FX.glow(ctx, x + 5, y + 8, 30, '#ffb74d', v.calm ? 0.5 : 0.4 + Math.sin(t * 3 + x) * 0.15);
    if (!v.calm && Math.random() < 0.4) FX.emit({ x: v.x + Math.random() * v.w, y: v.y - 10, vx: -20, vy: 60, life: 10, size: 1.5, color: 'rgba(220,220,255,.6)', kind: 'dot' });
    FX.particles(ctx);
    FX.vignette(ctx, 0.55);
    FX.text(ctx, 'MONASTERY', 640, 108, { size: 92, font: SERIF, weight: 700, color: FX.fade(ctx, 0, 60, 0, 130, ['#ffcdd2', '#e53935', '#7f0000']), line: INK, width: 9 });
    FX.text(ctx, 'BREAKOUT', 640, 190, { size: 64, font: SERIF, weight: 700, color: '#e0e0e0', line: INK, width: 7 });
    FX.text(ctx, 'Break out. Bring the child home.', 640, 240, { size: 24, font: SERIF, color: '#fff3e0', line: INK, width: 4 });
    FX.box(ctx, 280, 560, 720, 120, 14); FX.ink(ctx, 'rgba(12,8,10,.85)', 1.5, 'rgba(239,83,80,.5)');
    FX.text(ctx, 'You are Corvin, Ruby Knight of the Halcyr Guard, held in Greymoor', 640, 590, { size: 17, font: SERIF, color: '#fff3e0' });
    FX.text(ctx, 'Monastery. Escape, fight through the war, and find your daughter Elowen.', 640, 614, { size: 17, font: SERIF, color: '#fff3e0' });
    FX.text(ctx, 'WASD move · J/Space strike · Q/E change weapon', 640, 650, { size: 15, color: '#ffe082', weight: 700 });
    ctx.globalAlpha = v.calm ? 1 : 0.7 + Math.sin(t * 4) * 0.3;
    FX.text(ctx, 'Press Enter to begin', 640, 724, { size: 28, font: SERIF, weight: 700, color: '#ffd54f', line: INK, width: 5 });
    ctx.globalAlpha = 1;
  }
  function drawEnd(ctx, s, st) {
    const v = FX.view, win = s.phase === 'win', cx = st.w / 2, cy = MY + s.s.H * T / 2;
    ctx.fillStyle = win ? 'rgba(40,24,8,.6)' : 'rgba(24,0,4,.78)'; ctx.fillRect(v.x, v.y, v.w, v.h);
    FX.box(ctx, cx - 280, cy - 110, 560, 220, 16); FX.ink(ctx, 'rgba(12,8,10,.95)', 2, win ? '#ffd54f' : '#ef5350');
    FX.text(ctx, win ? 'DAWN BREAKS' : 'CORVIN FALLS', cx, cy - 50, { size: 46, font: SERIF, weight: 700, color: win ? '#ffd54f' : '#ef5350', line: INK, width: 6 });
    FX.text(ctx, win ? 'Elowen is safe. The Halcyr Guard remembers.' : 'The monastery keeps its prisoner.', cx, cy, { size: 19, font: SERIF, color: '#fff3e0' });
    FX.text(ctx, `Score ${s.score}`, cx, cy + 38, { size: 22, weight: 700, color: '#ffe082' });
    FX.text(ctx, 'Enter — title screen', cx, cy + 80, { size: 16, font: SERIF, color: '#bcaaa4' });
  }

  // ---------- frame ----------
  function watch(s) {
    const g = s.s, p = g.p;
    if (look.level !== s.level) { FX.clear(); look.level = s.level; look.hp = p.hp; look.foes = g.foes.slice(); look.lx = undefined; }
    if (p.hp < look.hp) look.hurt = 0.35;
    look.hp = p.hp; look.hurt = Math.max(0, look.hurt - FX.view.dt);
    for (const f of look.foes) if (!g.foes.includes(f)) {
      const big = f.boss ? 3 : f.type === 'knight' ? 1.6 : 1;
      FX.burst(Math.round(14 * big), 200 * big, { x: MX + f.x, y: MY + f.y, life: 0.7, size: 4, color: f.color, kind: 'chunk', drag: 3 });
      FX.burst(Math.round(8 * big), 60, { x: MX + f.x, y: MY + f.y, life: 1.1, size: 10, grow: 26, color: '#3a3040', kind: 'smoke', alpha: 0.5 });
      FX.emit({ x: MX + f.x, y: MY + f.y - 16, vy: -30, life: 1, size: 14, color: '#ffe082', kind: 'text', str: `+${f.score}` });
    }
    look.foes = g.foes.slice();
    const mine = g.projs.filter(b => !b.foe).length;
    if (mine > look.shot) { const a = p.angle; FX.burst(5, 90, { x: MX + p.x + Math.cos(a) * 16, y: MY + p.y + Math.sin(a) * 16, life: 0.25, size: 2, color: p.weapon === 'blunder' ? '#ffab40' : '#fff3e0', kind: 'spark' }); if (p.weapon === 'blunder') FX.emit({ x: MX + p.x + Math.cos(a) * 18, y: MY + p.y + Math.sin(a) * 18, life: 0.8, size: 8, grow: 22, color: '#9e9e9e', kind: 'smoke', alpha: 0.5 }); }
    look.shot = mine; look.weapon = p.weapon;
  }
  function draw(ctx, s) {
    if (s.phase === 'title' || !s.s) { look.level = -1; drawTitle(ctx); return; }
    const st = stageOf(s), v = FX.begin(ctx, st.w, st.h), t = v.t, g = s.s;
    watch(s);
    hall(ctx, s, v, t);
    archway(ctx, s, t);
    g.pickups.forEach((pk, i) => pickup(ctx, pk, t, i));
    g.foes.forEach((f, i) => foe(ctx, f, t, i, s));
    corvin(ctx, s, t);
    for (const b of g.projs) shot(ctx, b);
    for (const pt of g.parts) { ctx.globalAlpha = Math.min(1, pt.t * 2); ctx.fillStyle = pt.color; FX.disc(ctx, MX + pt.x, MY + pt.y, pt.r); ctx.fill(); }
    ctx.globalAlpha = 1;
    FX.particles(ctx);
    const th = THEME[s.level] || THEME[0];
    if (th.mist) { ctx.fillStyle = th.mist; ctx.fillRect(v.x, v.y, v.w, v.h); }
    FX.vignette(ctx, 0.6);
    if (look.hurt > 0) { ctx.fillStyle = `rgba(220,0,20,${look.hurt * 0.4})`; ctx.fillRect(v.x, v.y, v.w, v.h); }
    hud(ctx, s, st);
    if (s.phase === 'levelclear') {
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(v.x, v.y, v.w, v.h);
      FX.text(ctx, 'PASSAGE FOUND', st.w / 2, MY + g.H * T / 2, { size: 44, font: SERIF, weight: 700, color: '#ffd54f', line: INK, width: 6 });
    }
    if (s.phase === 'dead' || s.phase === 'win') drawEnd(ctx, s, st);
  }
  return { draw, VW, VH };
})();
