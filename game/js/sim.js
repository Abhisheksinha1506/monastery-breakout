'use strict';
const SIM = (() => {
  const T = DATA.tile;
  function create() { return { phase: 'title', level: 0, score: 0, time: 0, s: null, msg: '', msgT: 0, rescued: false }; }
  function loadLevel(s) {
    const lv = DATA.levels[s.level];
    const gen = DATA.genLevel(lv);
    const rows = gen.map.map(r => r.split(''));
    const W = gen.w, H = gen.h;
    let p = null, exit = null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = rows[y][x];
      if (c === 'P') { p = { x: (x + 0.5) * T, y: (y + 0.5) * T }; rows[y][x] = '.'; }
      else if (c === 'X') { exit = { x: (x + 0.5) * T, y: (y + 0.5) * T, name: lv.exitName }; rows[y][x] = 'X'; }
      else if (c !== '#') rows[y][x] = '.';
    }
    const open = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++)
      if (rows[y][x] === '.' && !(x < 5 && y < 5) && !(x > W - 6 && y > H - 6)) open.push([x, y]);
    const foes = [];
    let oi = 0;
    for (const [type, n] of lv.foes) {
      const d = DATA.foes[type];
      for (let i = 0; i < n && oi < open.length; i++, oi++) {
        const [ex, ey] = open[(oi * 11 + s.level * 5) % open.length];
        foes.push({ type, x: (ex + 0.5) * T, y: (ey + 0.5) * T, hp: d.hp, maxHp: d.hp, r: d.r,
          speed: d.speed * (0.9 + Math.random() * 0.2), dmg: d.dmg, score: d.score, color: d.color,
          ranged: !!d.ranged, heavy: !!d.heavy, boss: !!d.boss, hitT: 0, atkT: 1 + Math.random() * 2, fireT: 1 + Math.random() });
      }
    }
    const pickups = [];
    for (const [type, tx, ty] of lv.pickups) {
      const d = DATA.pickups[type];
      pickups.push({ type, x: (tx + 0.5) * T, y: (ty + 0.5) * T, t: 20, ...d });
    }
    const hpBonus = Math.min(60, (s.level) * 15);
    s.s = { W, H, grid: rows, p: { x: p.x, y: p.y, hp: DATA.player.hp + hpBonus, maxHp: DATA.player.hp + hpBonus,
      angle: 0, atkCd: 0, inv: 0, alive: true, weapon: s.s ? s.s.p.weapon : 'dagger',
      inv2: s.s ? s.s.p.inv2 : ['dagger'] }, foes, pickups, exit, projs: [], parts: [], swing: 0, swingA: 0 };
    s.phase = 'play'; toast(s, lv.name);
  }
  function toast(s, m) { s.msg = m; s.msgT = 1.8; }
  function start(s) { s.level = 0; s.score = 0; s.rescued = false; s.s = null; loadLevel(s); }
  function tileAt(s, x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 0 || ty < 0 || tx >= s.s.W || ty >= s.s.H) return '#';
    return s.s.grid[ty][tx];
  }
  function walk(s, x, y, r) {
    return tileAt(s, x - r, y - r) !== '#' && tileAt(s, x + r, y - r) !== '#' &&
      tileAt(s, x - r, y + r) !== '#' && tileAt(s, x + r, y + r) !== '#' &&
      tileAt(s, x, y - r) !== '#' && tileAt(s, x, y + r) !== '#' &&
      tileAt(s, x - r, y) !== '#' && tileAt(s, x + r, y) !== '#';
  }
  function burst(s, x, y, color, n) {
    for (let i = 0; i < n; i++) s.s.parts.push({ x, y, vx: (Math.random() - 0.5) * 190, vy: (Math.random() - 0.5) * 190, t: 0.45, color, r: 2 + Math.random() * 3 });
  }
  function hurtP(s, dmg) {
    const p = s.s.p;
    if (!p.alive || p.inv > 0) return;
    p.hp -= dmg; p.inv = 0.7; burst(s, p.x, p.y, '#ef5350', 8);
    if (p.hp <= 0) { p.hp = 0; p.alive = false; s.phase = 'dead'; toast(s, 'CORVIN FALLS'); }
  }
  function switchWeapon(s, dir) {
    const p = s.s.p, owned = DATA.weaponOrder.filter(w => p.inv2.includes(w));
    if (owned.length < 2) return;
    const i = owned.indexOf(p.weapon);
    p.weapon = owned[(i + dir + owned.length) % owned.length];
    toast(s, DATA.weapons[p.weapon].name);
  }
  function fire(s) {
    const g = s.s, p = g.p, w = DATA.weapons[p.weapon];
    if (p.atkCd > 0) return;
    p.atkCd = w.cd; g.swing = 0.16; g.swingA = p.angle;
    if (w.kind === 'melee') {
      for (const f of g.foes) {
        const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy);
        if (d > w.range + f.r) continue;
        let da = Math.atan2(dy, dx) - p.angle; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) < DATA.player.atkArc / 2 + Math.atan2(f.r, Math.max(d, 1))) {
          f.hp -= w.dmg; f.hitT = 0.15; burst(s, f.x, f.y, '#ffd54f', 4);
          if (f.hp <= 0) killFoe(s, f);
        }
      }
    } else {
      const n = w.pellets || 1;
      for (let i = 0; i < n; i++) {
        const spread = w.pellets ? (Math.random() - 0.5) * 0.35 : 0;
        const a = p.angle + spread;
        g.projs.push({ x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14,
          vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, dmg: w.dmg, life: w.range / w.speed, color: '#ffd54f', r: 4, foe: false });
      }
    }
  }
  function killFoe(s, f) {
    const g = s.s;
    g.foes.splice(g.foes.indexOf(f), 1);
    s.score += f.score;
    burst(s, f.x, f.y, f.color, f.boss ? 34 : 12);
    toast(s, `${DATA.foes[f.type].name} slain`);
    if (f.boss) { s.rescued = true; toast(s, 'THE MAW FALLS — ELOWEN IS FREE'); }
  }
  function step(s, inp, dt) {
    s.time += dt;
    if (s.msgT > 0 && s.msgT < 900) s.msgT -= dt;
    if (s.phase === 'title') return;
    if (!s.s) return;
    const g = s.s;
    for (const pt of g.parts) { pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
    g.parts = g.parts.filter(q => q.t > 0);
    if (s.phase === 'dead' || s.phase === 'win') { // projectiles decay on end screens
      for (let i = g.projs.length - 1; i >= 0; i--) { const b = g.projs[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.life <= 0 || tileAt(s, b.x, b.y) === '#') g.projs.splice(i, 1); }
      return;
    }
    if (s.phase === 'levelclear') {
      s.score += 400;
      if (s.level + 1 >= DATA.levels.length) { s.phase = s.rescued ? 'win' : 'win'; toast(s, 'DAWN BREAKS — ELOWEN IS SAVED'); return; }
      s.level++; loadLevel(s); return;
    }
    if (s.phase !== 'play') return;
    const p = g.p;
    if (p.inv > 0) p.inv -= dt;
    if (p.atkCd > 0) p.atkCd -= dt;
    if (g.swing > 0) g.swing -= dt;
    const mx = (inp.r ? 1 : 0) - (inp.l ? 1 : 0), my = (inp.d ? 1 : 0) - (inp.u ? 1 : 0);
    if (mx || my) { const l = Math.hypot(mx, my); p.angle = Math.atan2(my / l, mx / l); }
    if (inp.aim) p.angle = Math.atan2(inp.aim.y - p.y, inp.aim.x - p.x);
    const sp = DATA.player.speed * dt, il = Math.hypot(mx, my);
    if (il > 0) {
      const tx = p.x + mx / il * sp, ty = p.y + my / il * sp, r = DATA.player.radius;
      if (walk(s, tx, p.y, r)) p.x = tx;
      if (walk(s, p.x, ty, r)) p.y = ty;
    }
    if (inp.ws > 0) switchWeapon(s, inp.ws);
    if (inp.atk) fire(s);
    // projectiles
    for (let i = g.projs.length - 1; i >= 0; i--) {
      const b = g.projs[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let dead = b.life <= 0 || tileAt(s, b.x, b.y) === '#';
      if (dead) { if (tileAt(s, b.x, b.y) === '#') burst(s, b.x, b.y, b.color, 3); g.projs.splice(i, 1); continue; }
      if (!b.foe) for (const f of g.foes) {
        if (f.dead) continue;
        if (Math.hypot(b.x - f.x, b.y - f.y) < f.r + b.r) {
          f.hp -= b.dmg; f.hitT = 0.15; dead = true; burst(s, b.x, b.y, b.color, 4);
          if (f.hp <= 0) killFoe(s, f);
          break;
        }
      } else if (p.alive && Math.hypot(b.x - p.x, b.y - p.y) < DATA.player.radius + b.r) { hurtP(s, b.dmg); g.projs.splice(i, 1); }
      if (dead) g.projs.splice(i, 1);
    }
    // enemies
    for (const f of g.foes) {
      if (f.hitT > 0) f.hitT -= dt;
      if (f.atkT > 0) f.atkT -= dt;
      if (f.fireT > 0) f.fireT -= dt;
      const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1;
      if (f.ranged && d < 240 && d > 60 && f.fireT <= 0) {
        f.fireT = 2.2;
        const a = Math.atan2(dy, dx);
        g.projs.push({ x: f.x, y: f.y, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, dmg: f.dmg === undefined ? 10 : 10, life: 1.8, color: '#26a69a', r: 5, foe: true });
        // store dmg on foe template — use fixed 10 for acolyte shots
      } else {
        const mv = f.speed * (f.heavy ? 0.7 : 1) * dt;
        const nx = f.x + dx / d * mv, ny = f.y + dy / d * mv, fr = f.r * 0.8;
        const fwalk = (x, y) => tileAt(s, x - fr, y - fr) !== '#' && tileAt(s, x + fr, y - fr) !== '#' && tileAt(s, x - fr, y + fr) !== '#' && tileAt(s, x + fr, y + fr) !== '#' && tileAt(s, x, y - fr) !== '#' && tileAt(s, x, y + fr) !== '#' && tileAt(s, x - fr, y) !== '#' && tileAt(s, x + fr, y) !== '#';
        if (fwalk(nx, f.y)) f.x = nx;
        if (fwalk(f.x, ny)) f.y = ny;
      }
      for (const o of g.foes) { if (o === f) continue; const ox = f.x - o.x, oy = f.y - o.y, od = Math.hypot(ox, oy), min = f.r + o.r; if (od > 0.01 && od < min) { f.x += ox / od * (min - od) * 0.3; f.y += oy / od * (min - od) * 0.3; } }
      if (p.alive && d < f.r + DATA.player.radius + 4 && f.atkT <= 0) { f.atkT = 1.1; hurtP(s, f.dmg || 10); }
    }
    // pickups
    for (let i = g.pickups.length - 1; i >= 0; i--) {
      const pk = g.pickups[i]; pk.t -= dt;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < DATA.player.radius + 13) {
        if (pk.kind === 'heal') { p.hp = Math.min(p.maxHp, p.hp + pk.amt); toast(s, `+${pk.amt} HP`); }
        else if (pk.kind === 'weapon') {
          if (!p.inv2.includes(pk.w)) { p.inv2.push(pk.w); p.weapon = pk.w; toast(s, `GOT ${pk.name}!`); }
          else { p.hp = Math.min(p.maxHp, p.hp + 20); toast(s, `${pk.name} → +20 HP`); }
        }
        burst(s, pk.x, pk.y, pk.color, 6); g.pickups.splice(i, 1); continue;
      }
      if (pk.t <= 0) g.pickups.splice(i, 1);
    }
    // exit
    if (g.exit && Math.hypot(g.exit.x - p.x, g.exit.y - p.y) < 26) { s.phase = 'levelclear'; toast(s, `PASSAGE TO ${g.exit.name.toUpperCase()}`); }
  }
  return { create, start, step, loadLevel, tileAt, switchWeapon };
})();
if (typeof module !== 'undefined') module.exports = SIM;
