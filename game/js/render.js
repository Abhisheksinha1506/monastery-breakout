'use strict';
const RENDER = (() => {
  const VW = 960, VH = 640;
  function draw(ctx, s) {
    ctx.fillStyle = '#0b0d12'; ctx.fillRect(0, 0, VW, VH);
    if (s.phase === 'title') return drawTitle(ctx, s);
    if (!s.s) return;
    if (s.phase === 'dead' || s.phase === 'win') return drawEnd(ctx, s);
    const g = s.s, T = DATA.tile;
    const mw = g.W * T, mh = g.H * T;
    const ox = (VW - mw) / 2, oy = (VH - mh) / 2 + 8;
    // stone floor + walls
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
      const c = g.grid[y][x];
      const X = ox + x * T, Y = oy + y * T;
      if (c === '#') {
        ctx.fillStyle = '#232030'; ctx.fillRect(X, Y, T, T);
        ctx.strokeStyle = '#35304a'; ctx.strokeRect(X + .5, Y + .5, T - 1, T - 1);
        ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(X, Y, T, 3);
      } else { ctx.fillStyle = ((x + y) % 2) ? '#17141f' : '#1a1724'; ctx.fillRect(X, Y, T, T); }
      if (c === 'X') { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center'; ctx.fillText('➤', X + T / 2, Y + T / 2 + 5); ctx.textAlign = 'left'; }
    }
    // pickups
    for (const pk of g.pickups) {
      if (pk.t < 3 && ((pk.t * 6) | 0) % 2) continue;
      const X = ox + pk.x, Y = oy + pk.y;
      ctx.fillStyle = pk.color; ctx.beginPath(); ctx.arc(X, Y, 8, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#000'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pk.kind === 'heal' ? '+' : pk.name[0], X, Y + 1); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    }
    // projectiles
    for (const b of g.projs) {
      ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(ox + b.x, oy + b.y, b.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
    // foes
    for (const f of g.foes) {
      const X = ox + f.x, Y = oy + f.y;
      ctx.fillStyle = f.hitT > 0 ? '#fff' : f.color;
      ctx.beginPath(); ctx.arc(X, Y, f.r, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2; ctx.stroke();
      const a = Math.atan2(g.p.y - f.y, g.p.x - f.x);
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath(); ctx.arc(X + Math.cos(a - 0.35) * f.r * 0.55, Y + Math.sin(a - 0.35) * f.r * 0.55, f.r * 0.16, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(X + Math.cos(a + 0.35) * f.r * 0.55, Y + Math.sin(a + 0.35) * f.r * 0.55, f.r * 0.16, 0, 7); ctx.fill();
      if (f.boss) { ctx.fillStyle = '#000'; ctx.fillRect(X - f.r, Y - f.r - 9, f.r * 2, 5); ctx.fillStyle = '#ef5350'; ctx.fillRect(X - f.r, Y - f.r - 9, f.r * 2 * f.hp / f.maxHp, 5); }
      else if (f.hp < f.maxHp) { ctx.fillStyle = '#000'; ctx.fillRect(X - f.r, Y - f.r - 6, f.r * 2, 3); ctx.fillStyle = '#ef5350'; ctx.fillRect(X - f.r, Y - f.r - 6, f.r * 2 * f.hp / f.maxHp, 3); }
    }
    // player: Corvin — ruby knight
    const p = g.p;
    if (p.alive) {
      const X = ox + p.x, Y = oy + p.y;
      ctx.globalAlpha = p.inv > 0 && ((p.inv * 10) | 0) % 2 ? 0.4 : 1;
      if (g.swing > 0) {
        ctx.strokeStyle = 'rgba(255,213,79,0.75)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(X, Y, DATA.weapons[p.weapon].range * 0.75, g.swingA - 0.55, g.swingA + 0.55); ctx.stroke();
      }
      ctx.fillStyle = '#7e1fa2'; ctx.beginPath(); ctx.arc(X, Y, DATA.player.radius, 0, 7); ctx.fill();
      ctx.strokeStyle = '#4a148c'; ctx.lineWidth = 2; ctx.stroke();
      // ruby plume + weapon toward angle
      const a = p.angle;
      ctx.strokeStyle = '#e91e63'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(a) * (DATA.weapons[p.weapon].kind === 'melee' ? 20 : 16), Y + Math.sin(a) * (DATA.weapons[p.weapon].kind === 'melee' ? 20 : 16)); ctx.stroke();
      ctx.fillStyle = '#ffeb3b'; ctx.beginPath(); ctx.arc(X + Math.cos(a) * 4 - Math.sin(a) * 3, Y + Math.sin(a) * 4 + Math.cos(a) * 3, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(X + Math.cos(a) * 4 + Math.sin(a) * 3, Y + Math.sin(a) * 4 - Math.cos(a) * 3, 2, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // particles
    for (const pt of g.parts) { ctx.globalAlpha = Math.min(1, pt.t * 2); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(ox + pt.x, oy + pt.y, pt.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    // torchlight vignette
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, VW, 54);
    ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = '#7e57c2'; ctx.fillText(`CORVIN — ${DATA.levels[s.level].name}`, 12, 18);
    ctx.fillStyle = '#ef5350'; ctx.fillText(`HP ${Math.ceil(g.p.hp)}/${g.p.maxHp}`, 12, 36);
    const w = DATA.weapons[p.weapon];
    ctx.fillStyle = '#ffd54f'; ctx.fillText(`${w.name.toUpperCase()}`, 160, 36);
    ctx.fillStyle = '#a5d6a7'; ctx.fillText(`SCORE ${s.score}`, 340, 36);
    ctx.fillStyle = '#888'; ctx.textAlign = 'right'; ctx.font = '11px monospace';
    ctx.fillText('Q/E weapon · WASD move · J/Space strike', VW - 12, 36);
    // weapon pips
    let px = 160;
    for (const wk of DATA.weaponOrder) {
      if (!p.inv2.includes(wk)) continue;
      ctx.fillStyle = wk === p.weapon ? '#ffd54f' : '#555';
      ctx.beginPath(); ctx.arc(px, 48, 4, 0, 7); ctx.fill(); px += 11;
    }
    if (s.msgT > 0 && s.phase === 'play') { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.fillText(s.msg, VW / 2, VH - 14); }
    if (s.phase === 'levelclear') { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, VW, VH); ctx.textAlign = 'center'; ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 30px monospace'; ctx.fillText('PASSAGE FOUND', VW / 2, VH / 2); ctx.font = '15px monospace'; ctx.fillStyle = '#fff'; ctx.fillText('descending…', VW / 2, VH / 2 + 36); }
  }
  function drawTitle(ctx, s) {
    ctx.fillStyle = '#07070c'; ctx.fillRect(0, 0, VW, VH);
    for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${0.12 + (i % 4) * 0.1})`; ctx.fillRect((i * 127) % VW, (i * 83) % VH, 2, 2); }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7e57c2'; ctx.font = 'bold 46px monospace';
    ctx.fillText('MONASTERY BREAKOUT', VW / 2, VH / 2 - 90);
    ctx.fillStyle = '#ef5350'; ctx.font = 'bold 20px monospace';
    ctx.fillText('Break out. Bring the child home.', VW / 2, VH / 2 - 56);
    ctx.fillStyle = '#aaa'; ctx.font = '14px monospace';
    ctx.fillText('You are CORVIN THE MERCILESS, Ruby Knight of the Halcyr Guard,', VW / 2, VH / 2 - 14);
    ctx.fillText('imprisoned in Greymoor Monastery by the Vashar Empire.', VW / 2, VH / 2 + 8);
    ctx.fillText('Escape. Fight through the war. Find your daughter Elowen.', VW / 2, VH / 2 + 30);
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 16px monospace';
    ctx.fillText('WASD move · J/Space strike · Q/E weapon · ENTER begin', VW / 2, VH / 2 + 76);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px monospace';
    ctx.fillText('— PRESS ENTER —', VW / 2, VH / 2 + 118);
  }
  function drawEnd(ctx, s) {
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, VW, VH);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'win' ? '#ffd54f' : '#ef5350';
    ctx.font = 'bold 36px monospace';
    ctx.fillText(s.phase === 'win' ? 'DAWN BREAKS' : 'CORVIN FALLS', VW / 2, VH / 2 - 30);
    ctx.fillStyle = '#fff'; ctx.font = '17px monospace';
    ctx.fillText(`SCORE ${s.score}`, VW / 2, VH / 2 + 12);
    ctx.fillStyle = s.phase === 'win' ? '#a5d6a7' : '#888'; ctx.font = '14px monospace';
    ctx.fillText(s.phase === 'win' ? 'Elowen is safe. The Halcyr Guard remembers.' : 'The monastery keeps its prisoner.');
    ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 16px monospace';
    ctx.fillText('ENTER — title', VW / 2, VH / 2 + 60);
  }
  return { draw, VW, VH };
})();
