'use strict';
// Monastery Breakout — canvas renderer.
// Greymoor Monastery: stone flagstone floor, pillars, torchlight,
// Corvin the Ruby Knight, thralls/hounds/acolytes/knights/boss Maw,
// holy projectiles, swing arcs, HUD.
const RENDER = (() => {
  const VW = 960, VH = 640;
  const FX = (typeof window !== 'undefined' ? window.FX : require('./fx.js'));
  let CLOCK = 0; // seconds of animation; T inside draw() is the tile size

  function draw(ctx, s) {
    CLOCK += 1 / 60;
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(0, 0, VW, VH);
    if (s.phase === 'title') return drawTitle(ctx, s);
    if (!s.s) return;
    if (s.phase === 'dead' || s.phase === 'win') return drawEnd(ctx, s);
    const g = s.s, T = DATA.tile;
    const mw = g.W * T, mh = g.H * T;
    const ox = (VW - mw) / 2, oy = (VH - mh) / 2 + 8;

    ctx.save();
    // ---- stone floor ----
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      const c = g.grid[y][x];
      const X = ox + x * T, Y = oy + y * T;
      if (c === '#') {
        // monastery pillar/wall: dressed stone with mortar
        ctx.fillStyle = '#2a2536'; ctx.fillRect(X, Y, T, T);
        ctx.fillStyle = '#332d42'; ctx.fillRect(X + 3, Y + 3, T - 6, T - 6);
        ctx.strokeStyle = '#453d5e'; ctx.lineWidth = 1.5;
        ctx.strokeRect(X + 3.5, Y + 3.5, T - 7, T - 7);
        // chisel marks
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.beginPath(); ctx.moveTo(X + 6, Y + T * 0.4); ctx.lineTo(X + T - 6, Y + T * 0.45); ctx.stroke();
        // rune glow on some walls
        if ((x * 7 + y * 13) % 31 === 0) {
          const rg = 0.4 + 0.3 * Math.sin(CLOCK * 2 + x);
          FX.glow(ctx, X + T / 2, Y + T / 2, 12, '#b388ff', rg * 0.5);
        }
        // edge toward floor = lit face
        const near = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        for (const [dx, dy] of near) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= g.W || ny >= g.H || g.grid[ny][nx] === '#') continue;
          ctx.fillStyle = 'rgba(255,220,160,0.10)';
          if (dy === 1) ctx.fillRect(X, Y + T - 4, T, 4);
          if (dy === -1) ctx.fillRect(X, Y, T, 4);
          if (dx === 1) ctx.fillRect(X + T - 4, Y, 4, T);
          if (dx === -1) ctx.fillRect(X, Y, 4, T);
        }
      } else {
        // flagstone floor: two-tone slabs + wear
        const n = ((x * 19 + y * 23) % 5) / 5;
        ctx.fillStyle = n > 0.7 ? '#1e1a2b' : ((x + y) % 2 ? '#171420' : '#1a1626');
        ctx.fillRect(X, Y, T, T);
        ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.strokeRect(X + 0.5, Y + 0.5, T - 1, T - 1);
        if (n > 0.45) { ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(X + T * 0.3, Y + T * 0.3, T * 0.3, 2); }
      }
      if (c === 'X') {
        // exit passage marker
        const pulse = 0.6 + 0.4 * Math.sin(CLOCK * 4);
        FX.glow(ctx, X + T / 2, Y + T / 2, T * 0.9, '#ffd54f', 0.45 * pulse);
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.moveTo(X + T / 2 - 6, Y + T / 2 - 8); ctx.lineTo(X + T / 2 + 8, Y + T / 2); ctx.lineTo(X + T / 2 - 6, Y + T / 2 + 8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,213,79,0.7)';
        ctx.beginPath(); ctx.moveTo(X + T / 2 + 12, Y + T / 2 - 8); ctx.lineTo(X + T / 2 + 24, Y + T / 2); ctx.lineTo(X + T / 2 + 12, Y + T / 2 + 8); ctx.closePath(); ctx.fill();
      }
    }

    // ---- pickups ----
    for (const pk of g.pickups) {
      if (pk.t < 3 && ((pk.t * 6) | 0) % 2) continue;
      const X = ox + pk.x, Y = oy + pk.y;
      const pulse = 1 + Math.sin(CLOCK * 5 + pk.x) * 0.12;
      FX.glow(ctx, X, Y, 15, pk.color, 0.55);
      ctx.save(); ctx.translate(X, Y); ctx.scale(pulse, pulse);
      const pg = ctx.createRadialGradient(-2, -3, 1, 0, 0, 10);
      pg.addColorStop(0, '#fff'); pg.addColorStop(0.5, pk.color); pg.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#000'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pk.kind === 'heal' ? '+' : pk.name[0], X, Y + 1); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    }

    // ---- projectiles ----
    for (const b of g.projs) {
      const X = ox + b.x, Y = oy + b.y;
      if (b.foe) {
        FX.glow(ctx, X, Y, 14, '#26a69a', 0.8);
        ctx.fillStyle = '#26a69a'; ctx.beginPath(); ctx.arc(X, Y, b.r, 0, 7); ctx.fill();
        ctx.fillStyle = '#b2dfdb'; ctx.beginPath(); ctx.arc(X, Y, b.r * 0.45, 0, 7); ctx.fill();
        // trail
        ctx.strokeStyle = 'rgba(38,166,154,0.4)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X - b.vx * 0.03, Y - b.vy * 0.03); ctx.lineTo(X, Y); ctx.stroke();
      } else {
        FX.glow(ctx, X, Y, 14, '#ffd54f', 0.85);
        ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(X, Y, b.r, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, b.r * 0.4, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,213,79,0.4)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X - b.vx * 0.025, Y - b.vy * 0.025); ctx.lineTo(X, Y); ctx.stroke();
      }
    }

    // ---- foes ----
    for (const f of g.foes) {
      const X = ox + f.x, Y = oy + f.y;
      const flash = f.hitT > 0;
      const a = Math.atan2(g.p.y - f.y, g.p.x - f.x);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(X, Y + f.r * 0.8, f.r * 1.1, f.r * 0.4, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(X, Y);
      const col = flash ? '#fff' : f.color;
      if (f.type === 'rat') {
        // cell rat: scurrying rodent
        ctx.rotate(a);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, f.r * 1.2, f.r * 0.7, 0, 0, 7); ctx.fill();
        // tail
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-f.r * 1.2, 0); ctx.quadraticCurveTo(-f.r * 1.8, Math.sin(CLOCK * 15) * 4, -f.r * 2.2, 0); ctx.stroke();
        // ears + eye
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(f.r * 0.2, -f.r * 0.5, f.r * 0.3, 0, 7); ctx.fill();
        ctx.fillStyle = '#ff5252';
        ctx.beginPath(); ctx.arc(f.r * 0.8, -f.r * 0.2, 2, 0, 7); ctx.fill();
      } else if (f.type === 'thrall') {
        // dark thrall: hunched shadow figure with claws
        const sway = Math.sin(CLOCK * 4 + f.x) * 2;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, sway * 0.3, f.r * 0.9, f.r * 1.1, 0, 0, 7); ctx.fill();
        // head
        ctx.beginPath(); ctx.arc(0, -f.r * 1.1 + sway * 0.3, f.r * 0.45, 0, 7); ctx.fill();
        // claws
        ctx.strokeStyle = col; ctx.lineWidth = 2.5;
        for (const s of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(s * f.r * 0.6, f.r * 0.4); ctx.lineTo(s * f.r * 1.1, f.r * 0.9 + Math.sin(CLOCK * 8) * 2); ctx.stroke();
        }
        // eyes
        FX.glow(ctx, -f.r * 0.2, -f.r * 1.15, 6, '#e040fb', 0.8);
        FX.glow(ctx, f.r * 0.2, -f.r * 1.15, 6, '#e040fb', 0.8);
        ctx.fillStyle = '#e040fb';
        ctx.beginPath(); ctx.arc(-f.r * 0.2, -f.r * 1.15, 2, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(f.r * 0.2, -f.r * 1.15, 2, 0, 7); ctx.fill();
      } else if (f.type === 'hound') {
        // hound of vash: lean beast, glowing eyes
        ctx.rotate(a);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, f.r * 1.3, f.r * 0.65, 0, 0, 7); ctx.fill();
        // head
        ctx.beginPath(); ctx.arc(f.r * 1.2, -f.r * 0.2, f.r * 0.5, 0, 7); ctx.fill();
        // snout
        ctx.beginPath(); ctx.moveTo(f.r * 1.5, -f.r * 0.3); ctx.lineTo(f.r * 2.0, -f.r * 0.1); ctx.lineTo(f.r * 1.5, f.r * 0.1); ctx.fill();
        // ears
        ctx.beginPath(); ctx.moveTo(f.r * 0.9, -f.r * 0.5); ctx.lineTo(f.r * 1.1, -f.r * 1.0); ctx.lineTo(f.r * 1.3, -f.r * 0.5); ctx.fill();
        // legs
        ctx.strokeStyle = col; ctx.lineWidth = 3;
        for (const [lx, ph] of [[f.r * 0.5, 0], [f.r * 0.9, Math.PI], [-f.r * 0.5, Math.PI], [-f.r * 0.9, 0]]) {
          const lp = Math.sin(CLOCK * 14 + ph) * 3;
          ctx.beginPath(); ctx.moveTo(lx, f.r * 0.4); ctx.lineTo(lx + lp * 0.3, f.r * 1.0); ctx.stroke();
        }
        // tail
        ctx.beginPath(); ctx.moveTo(-f.r * 1.3, 0); ctx.quadraticCurveTo(-f.r * 1.8, -f.r * 0.5, -f.r * 1.9, -f.r * 0.9 + Math.sin(CLOCK * 10) * 3); ctx.stroke();
        // eyes
        FX.glow(ctx, f.r * 1.3, -f.r * 0.35, 6, '#ff1744', 0.9);
        FX.glow(ctx, f.r * 1.3, f.r * 0.15, 6, '#ff1744', 0.9);
        ctx.fillStyle = '#ff1744';
        ctx.beginPath(); ctx.arc(f.r * 1.3, -f.r * 0.35, 2, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(f.r * 1.3, f.r * 0.15, 2, 0, 7); ctx.fill();
      } else if (f.type === 'acolyte') {
        // vashar acolyte: robed caster with staff
        const sway = Math.sin(CLOCK * 3 + f.x) * 2;
        // robe
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(-f.r * 0.8, f.r * 1.1);
        ctx.quadraticCurveTo(-f.r * 0.9, -f.r * 0.4 + sway, 0, -f.r * 1.2 + sway);
        ctx.quadraticCurveTo(f.r * 0.9, -f.r * 0.4 + sway, f.r * 0.8, f.r * 1.1);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
        // hood
        ctx.fillStyle = '#004d40';
        ctx.beginPath(); ctx.arc(0, -f.r * 1.0 + sway, f.r * 0.5, 0, 7); ctx.fill();
        // face shadow
        ctx.fillStyle = '#00251f';
        ctx.beginPath(); ctx.arc(0, -f.r * 0.95 + sway, f.r * 0.32, 0, 7); ctx.fill();
        // glowing eyes
        FX.glow(ctx, -f.r * 0.12, -f.r * 0.95 + sway, 5, '#b2dfdb', 0.9);
        FX.glow(ctx, f.r * 0.12, -f.r * 0.95 + sway, 5, '#b2dfdb', 0.9);
        ctx.fillStyle = '#b2dfdb';
        ctx.beginPath(); ctx.arc(-f.r * 0.12, -f.r * 0.95 + sway, 1.8, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(f.r * 0.12, -f.r * 0.95 + sway, 1.8, 0, 7); ctx.fill();
        // staff with orb
        ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(f.r * 0.8, f.r * 0.9); ctx.lineTo(f.r * 0.95, -f.r * 1.3); ctx.stroke();
        const og = 0.5 + 0.5 * Math.sin(CLOCK * 6);
        FX.glow(ctx, f.r * 0.95, -f.r * 1.4, 10, '#80cbc4', 0.6 * og);
        ctx.fillStyle = '#80cbc4';
        ctx.beginPath(); ctx.arc(f.r * 0.95, -f.r * 1.4, 4 + og * 1.5, 0, 7); ctx.fill();
      } else if (f.type === 'knight') {
        // vashar knight: heavy plate armor
        const step = Math.sin(CLOCK * 6 + f.x) * 2;
        // legs
        ctx.fillStyle = '#455a64';
        ctx.fillRect(-f.r * 0.4, f.r * 0.1 + step * 0.3, f.r * 0.3, f.r * 0.7);
        ctx.fillRect(f.r * 0.1, f.r * 0.1 - step * 0.3, f.r * 0.3, f.r * 0.7);
        // torso plate
        const kg = ctx.createLinearGradient(-f.r, -f.r, f.r, f.r);
        kg.addColorStop(0, '#b0bec5'); kg.addColorStop(1, '#455a64');
        ctx.fillStyle = kg;
        ctx.fillRect(-f.r * 0.6, -f.r * 0.5, f.r * 1.2, f.r * 0.8);
        ctx.strokeStyle = '#263238'; ctx.lineWidth = 2;
        ctx.strokeRect(-f.r * 0.6, -f.r * 0.5, f.r * 1.2, f.r * 0.8);
        // shoulder pauldrons
        ctx.fillStyle = '#78909c';
        ctx.beginPath(); ctx.arc(-f.r * 0.7, -f.r * 0.35, f.r * 0.3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(f.r * 0.7, -f.r * 0.35, f.r * 0.3, 0, 7); ctx.fill();
        // helm
        ctx.fillStyle = '#78909c';
        ctx.beginPath(); ctx.arc(0, -f.r * 0.65, f.r * 0.4, 0, 7); ctx.fill();
        ctx.strokeStyle = '#263238'; ctx.lineWidth = 1.5; ctx.stroke();
        // visor slit
        ctx.fillStyle = '#e53935';
        ctx.fillRect(-f.r * 0.25, -f.r * 0.72, f.r * 0.5, 3);
        // sword toward player
        ctx.save(); ctx.rotate(a);
        ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(f.r * 0.5, 0); ctx.lineTo(f.r * 1.4, 0); ctx.stroke();
        ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(f.r * 0.45, -4); ctx.lineTo(f.r * 0.45, 4); ctx.stroke();
        ctx.restore();
      } else {
        // The Maw boss: furnace maw of the deep
        const pulse = 1 + Math.sin(CLOCK * 3) * 0.07;
        ctx.scale(pulse, pulse);
        const bg = ctx.createRadialGradient(-f.r * 0.3, -f.r * 0.3, f.r * 0.3, 0, 0, f.r * 1.2);
        bg.addColorStop(0, '#ef5350'); bg.addColorStop(1, '#4a0d0d');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.ellipse(0, 0, f.r * 1.2, f.r, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#3d0a0a'; ctx.lineWidth = 3; ctx.stroke();
        // spikes
        ctx.fillStyle = '#5d1414';
        for (let i = 0; i < 8; i++) {
          const sa = i * Math.PI / 4 + T * 0.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(sa - 0.15) * f.r * 0.9, Math.sin(sa - 0.15) * f.r * 0.8);
          ctx.lineTo(Math.cos(sa) * f.r * 1.35, Math.sin(sa) * f.r * 1.1);
          ctx.lineTo(Math.cos(sa + 0.15) * f.r * 0.9, Math.sin(sa + 0.15) * f.r * 0.8);
          ctx.fill();
        }
        // maw mouth toward player
        ctx.save(); ctx.rotate(a);
        ctx.fillStyle = '#140404';
        ctx.beginPath(); ctx.ellipse(f.r * 0.6, 0, f.r * 0.55, f.r * 0.38, 0, 0, 7); ctx.fill();
        // teeth
        ctx.fillStyle = '#fff';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(f.r * 0.25, i * f.r * 0.15 - 3); ctx.lineTo(f.r * 0.45, i * f.r * 0.15); ctx.lineTo(f.r * 0.25, i * f.r * 0.15 + 3); ctx.fill();
        }
        const tg = 0.5 + 0.5 * Math.sin(CLOCK * 8);
        FX.glow(ctx, f.r * 0.7, 0, f.r * 0.4, '#ff7043', 0.6 * tg);
        ctx.fillStyle = '#ff7043';
        ctx.beginPath(); ctx.arc(f.r * 0.75, 0, f.r * 0.16 + tg * 3, 0, 7); ctx.fill();
        ctx.restore();
        // eyes
        FX.glow(ctx, -f.r * 0.4, -f.r * 0.4, 10, '#ffeb3b', 0.8);
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath(); ctx.arc(-f.r * 0.4, -f.r * 0.4, 4, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(-f.r * 0.05, -f.r * 0.45, 4, 0, 7); ctx.fill();
      }
      ctx.restore();
      // hp bar
      if (f.hp < f.maxHp || f.boss) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(X - f.r, Y - f.r - 10, f.r * 2, 4);
        ctx.fillStyle = f.boss ? '#ffd54f' : '#ef5350';
        ctx.fillRect(X - f.r, Y - f.r - 10, f.r * 2 * Math.max(0, f.hp / f.maxHp), 4);
      }
      if (f.boss) {
        ctx.fillStyle = '#ff5252'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
        ctx.fillText('THE MAW', X, Y - f.r - 16); ctx.textAlign = 'left';
      }
    }

    // ---- player: Corvin, Ruby Knight ----
    const p = g.p;
    if (p.alive) {
      const X = ox + p.x, Y = oy + p.y;
      const blink = p.inv > 0 && ((p.inv * 10) | 0) % 2 === 0;
      ctx.globalAlpha = blink ? 0.4 : 1;
      const w = DATA.weapons[p.weapon];
      if (g.swing > 0) {
        ctx.strokeStyle = 'rgba(255,213,79,0.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(X, Y, w.range * 0.75, g.swingA - 0.6, g.swingA + 0.6); ctx.stroke();
        FX.glow(ctx, X + Math.cos(g.swingA) * w.range * 0.75, Y + Math.sin(g.swingA) * w.range * 0.75, 12, '#ffd54f', 0.8);
      }
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(X, Y + DATA.player.radius * 0.85, DATA.player.radius, DATA.player.radius * 0.4, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(X, Y); ctx.rotate(p.angle);
      // legs
      ctx.fillStyle = '#4a148c';
      ctx.fillRect(-5, 7, 4, 6); ctx.fillRect(1, 7, 4, 6);
      // ruby armor body
      const pg = ctx.createRadialGradient(-3, -4, 2, 0, 0, DATA.player.radius);
      pg.addColorStop(0, '#ce93d8'); pg.addColorStop(0.5, '#8e24aa'); pg.addColorStop(1, '#4a148c');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 0, DATA.player.radius, 0, 7); ctx.fill();
      ctx.strokeStyle = '#38006b'; ctx.lineWidth = 2; ctx.stroke();
      // ruby gem on chest
      FX.glow(ctx, -2, -2, 9, '#ff4081', 0.8);
      ctx.fillStyle = '#ff4081';
      ctx.save(); ctx.translate(-2, -2); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3.5, -3.5, 7, 7); ctx.restore();
      // helmet plume
      ctx.strokeStyle = '#e91e63'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -DATA.player.radius * 0.6); ctx.quadraticCurveTo(6, -DATA.player.radius * 1.3, 12, -DATA.player.radius * 1.5); ctx.stroke();
      // weapon toward angle
      if (w.kind === 'melee') {
        ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(w.range * 0.9, 0); ctx.stroke();
        ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(6, 4); ctx.stroke();
      } else {
        ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(w.range * 0.45, 0); ctx.stroke();
      }
      // eyes
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath(); ctx.arc(4, -3, 1.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(4, 3, 1.8, 0, 7); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // ---- particles ----
    for (const pt of g.parts) {
      ctx.globalAlpha = Math.min(1, pt.t * 2);
      FX.glow(ctx, ox + pt.x, oy + pt.y, (pt.r || 3) * 2.5, pt.color, 0.5);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(ox + pt.x, oy + pt.y, pt.r || 3, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // ---- torchlight vignette ----
    FX.vignette(ctx, VW, VH, 0.5);

    // ---- HUD ----
    FX.panel(ctx, 8, 6, VW - 16, 54, { radius: 10, fill: 'rgba(8,8,14,0.9)', border: 'rgba(126,87,194,0.4)' });
    FX.text(ctx, `CORVIN — ${DATA.levels[s.level].name}`, 16, 22, 13, '#ce93d8', { align: 'left', bold: true });
    // hp bar
    FX.bar(ctx, 16, 32, 150, 12, Math.max(0, g.p.hp / g.p.maxHp), { fg: g.p.hp / g.p.maxHp > 0.35 ? '#7ee08a' : '#ef5350', bg: 'rgba(80,30,30,0.6)' });
    FX.text(ctx, `HP ${Math.ceil(g.p.hp)}/${g.p.maxHp}`, 172, 38, 10, '#fff', { align: 'left' });
    const w = DATA.weapons[p.weapon];
    FX.text(ctx, w.name.toUpperCase(), 280, 38, 12, '#ffd54f', { align: 'left', bold: true });
    FX.text(ctx, `SCORE ${s.score}`, 430, 38, 12, '#a5d6a7', { align: 'left' });
    // weapon pips
    let px = 540;
    for (const wk of DATA.weaponOrder) {
      if (!p.inv2.includes(wk)) continue;
      const wc = wk === p.weapon ? '#ffd54f' : '#555';
      FX.glow(ctx, px, 36, 7, wc, wk === p.weapon ? 0.8 : 0.15);
      ctx.fillStyle = wc;
      ctx.beginPath(); ctx.arc(px, 36, 4.5, 0, 7); ctx.fill();
      px += 13;
    }
    FX.text(ctx, 'Q/E weapon · WASD move · J/Space strike', VW - 14, 38, 11, '#7a8aa0', { align: 'right' });
    if (s.msgT > 0 && s.phase === 'play') {
      FX.panel(ctx, VW / 2 - 190, VH - 46, 380, 32, { radius: 9, fill: 'rgba(8,8,14,0.9)', border: '#ffd54f' });
      FX.text(ctx, s.msg, VW / 2, VH - 30, 15, '#ffd54f', { bold: true });
    }
    if (s.phase === 'levelclear') {
      ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(0, 0, VW, VH);
      FX.panel(ctx, VW / 2 - 200, VH / 2 - 70, 400, 140, { radius: 16, fill: 'rgba(10,8,16,0.95)', border: '#ffd54f' });
      FX.text(ctx, 'PASSAGE FOUND', VW / 2, VH / 2 - 34, 30, '#ffd54f', { bold: true });
      FX.text(ctx, 'descending deeper…', VW / 2, VH / 2 + 4, 15, '#eef2fa');
      FX.text(ctx, `score ${s.score}`, VW / 2, VH / 2 + 34, 12, '#9aa8c0');
    }
  }

  function drawTitle(ctx, s) {
    // monastery night: deep indigo + candle glow
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, '#0d0a1c'); g.addColorStop(0.6, '#141024'); g.addColorStop(1, '#080612');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    // stars
    for (let i = 0; i < 70; i++) {
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(CLOCK * 1.3 + i));
      ctx.globalAlpha = tw * 0.7;
      ctx.fillStyle = '#c8d4e8';
      ctx.fillRect((i * 131) % VW, (i * 79) % (VH * 0.55), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    // gothic window silhouette
    ctx.fillStyle = '#1a1430';
    ctx.beginPath();
    ctx.moveTo(VW / 2 - 70, VH / 2 + 90); ctx.lineTo(VW / 2 - 70, VH / 2 - 30);
    ctx.quadraticCurveTo(VW / 2 - 70, VH / 2 - 80, VW / 2, VH / 2 - 95);
    ctx.quadraticCurveTo(VW / 2 + 70, VH / 2 - 80, VW / 2 + 70, VH / 2 - 30);
    ctx.lineTo(VW / 2 + 70, VH / 2 + 90); ctx.closePath(); ctx.fill();
    // stained glass glow
    const sg = ctx.createRadialGradient(VW / 2, VH / 2 - 40, 10, VW / 2, VH / 2 - 40, 90);
    sg.addColorStop(0, 'rgba(225,29,72,0.5)'); sg.addColorStop(0.4, 'rgba(124,58,237,0.3)'); sg.addColorStop(1, 'rgba(124,58,237,0)');
    ctx.fillStyle = sg; ctx.fillRect(VW / 2 - 100, VH / 2 - 140, 200, 240);
    // knight silhouette
    ctx.save(); ctx.translate(VW / 2, VH / 2 + 60); ctx.rotate(-0.4);
    ctx.fillStyle = '#2d1b4e';
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ce93d8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(60, -26); ctx.stroke();
    ctx.restore();
    FX.text(ctx, 'MONASTERY BREAKOUT', VW / 2, VH / 2 - 130, 44, '#ce93d8', { bold: true, stroke: true, strokeColor: 'rgba(0,0,0,0.85)' });
    FX.text(ctx, '— break out. bring the child home. —', VW / 2, VH / 2 - 96, 17, '#e91e63', { bold: true });
    FX.text(ctx, 'You are CORVIN THE MERCILESS, Ruby Knight of the Halcyr Guard,', VW / 2, VH / 2 - 66, 12, '#b8a8d0');
    FX.text(ctx, 'imprisoned in Greymoor Monastery by the Vashar Empire.', VW / 2, VH / 2 - 48, 12, '#b8a8d0');
    FX.text(ctx, 'Escape. Fight through the war. Find your daughter Elowen.', VW / 2, VH / 2 - 30, 12, '#b8a8d0');
    FX.text(ctx, 'WASD move · J/Space strike · Q/E weapon · ENTER begin', VW / 2, VH / 2 + 10, 13, '#eef2fa');
    FX.text(ctx, '— PRESS ENTER —', VW / 2, VH / 2 + 56, 17, '#ffd54f', { bold: true });
    FX.vignette(ctx, VW, VH, 0.5);
  }

  function drawEnd(ctx, s) {
    const win = s.phase === 'win';
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, VW, VH);
    FX.panel(ctx, VW / 2 - 280, VH / 2 - 110, 560, 220, { radius: 18, fill: 'rgba(10,8,16,0.95)', border: win ? '#ffd54f' : '#ef5350' });
    FX.text(ctx, win ? 'DAWN BREAKS' : 'CORVIN FALLS', VW / 2, VH / 2 - 62, 38, win ? '#ffd54f' : '#ef5350', { bold: true });
    FX.text(ctx, `SCORE ${s.score}`, VW / 2, VH / 2 - 10, 19, '#eef2fa');
    FX.text(ctx, win ? 'Elowen is safe. The Halcyr Guard remembers.' : 'The monastery keeps its prisoner.', VW / 2, VH / 2 + 24, 13, '#9aa8c0');
    FX.text(ctx, 'ENTER — title', VW / 2, VH / 2 + 68, 15, '#ffd54f', { bold: true });
    FX.vignette(ctx, VW, VH, 0.5);
  }

  return { draw, VW, VH };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
