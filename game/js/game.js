'use strict';
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = RENDER.VW; canvas.height = RENDER.VH;
  const s = SIM.create();
  const keys = {}; let last = 0;
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (!keys[k]) {
      if (s.phase === 'title' && k === 'enter') SIM.start(s);
      else if (['dead','win'].includes(s.phase) && k === 'enter') { s.phase = 'title'; s.s = null; }
    }
    keys[k] = true;
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (['play','levelclear','dead','win'].includes(s.phase)) {
      SIM.step(s, {
        u: keys['arrowup'] || keys['w'], d: keys['arrowdown'] || keys['s'],
        l: keys['arrowleft'] || keys['a'], r: keys['arrowright'] || keys['d'],
        atk: keys['j'] || keys['z'] || keys[' '] || keys['x'],
        ws: keys['q'] ? -1 : keys['e'] ? 1 : 0,
      }, dt);
    }
    RENDER.draw(ctx, s);
  }
  requestAnimationFrame(frame);
})();
