// Анимации и отрисовка: canvas, свечение, змейка, еда, порталы, лава, события, следы

function drawPollen(){
  if (!mintPollen.length) return;
  for (const p of mintPollen){
    const age = gameTime - p.born, left = p.life - age;
    const appear = Math.min(1, age / 260);
    const x = cellX(p.x), y = cellY(p.y), r = cell * .22 * easeOutBack(appear);
    const blink = left < 2000 ? (.45 + .55 * (.5 + .5 * Math.sin(gameTime / 1000 * TAU * 4))) : 1;
    drawGlow(x, y, cell * .7, '#a3e635', .6 * blink);
    ctx.save(); ctx.globalAlpha = blink;
    ctx.fillStyle = '#d9f99d'; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill();
    ctx.fillStyle = '#65a30d'; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r * .45), 0, TAU); ctx.fill();
    ctx.restore();
    timerRing(x, y, cell * .4, Math.max(0, left / p.life), '#a3e635', .75 * blink);
  }
}


// ---------- свечение: предрисованный спрайт вместо shadowBlur (дешёвый drawImage вместо blur на каждый кадр) ----------
const glowCache = new Map();
function glowSprite(color){
  let s = glowCache.get(color);
  if (!s){
    s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, color); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    glowCache.set(color, s);
  }
  return s;
}
function drawGlow(x, y, r, color, alpha){
  if (lowFX || r <= 0 || alpha <= 0) return;
  const pa = ctx.globalAlpha;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = pa;
}

function drawWalls(){
  if (!walls.length) return;
  for (const wl of walls){
    const k = Math.max(0, easeOutBack(Math.min(1, (gameTime - wl.born) / 350)));
    if (k <= 0.01) continue;
    const size = (cell - 4) * k;
    const cx = ox + wl.x * cell + cell / 2, cy = oy + wl.y * cell + cell / 2;
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - size / 2, cy - size / 2, size, size, cell * .18 * k);
    else ctx.rect(cx - size / 2, cy - size / 2, size, size);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
}



// ---------- следы ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const TRAIL_FX = {
  hearts:    { shape: 'heart',    colors: ['#ff4d6d','#ff7aa2','#ff2d55'], chance: .55, life: 46, s: [3.5,6], vx: [-.25,.25], vy: [-.9,-.35], glow: true },
  snow:      { shape: 'snow',     colors: ['#ffffff','#d6f1ff','#bfe6ff'], chance: .6, life: 44, s: [3,5.5], vx: [-.3,.3], vy: [-.15,.25], rot: true },
  leaves:    { shape: 'leaf',     colors: ['#f59e0b','#f97316','#dc2626','#eab308'], chance: .55, life: 48, s: [3.5,6], vx: [-.35,.35], vy: [.2,.7], rot: true },
  confetti:  { shape: 'square',   colors: ['#ff4d6d','#ffd23f','#4cc9f0','#a3e635','#c084fc','#fb923c'], count: 2, chance: .6, life: 36, s: [2,4], vx: [-.6,.6], vy: [-.6,.2], rot: true },
  diamonds:  { shape: 'diamond',  colors: ['#7dd3fc','#e0f2fe','#38bdf8','#ffffff'], chance: .5, life: 42, s: [3,5.5], vx: [-.2,.2], vy: [-.4,.1], rot: true, glow: true },
  notes:     { shape: 'note',     colors: ['#ffffff','#fde68a','#c4b5fd','#f9a8d4'], chance: .45, life: 46, s: [4,6.5], vx: [-.2,.2], vy: [-.6,-.25] },
  petals:    { shape: 'petal',    colors: ['#ffb7d5','#ff8fbf','#ffd6e7','#ffffff'], chance: .55, life: 44, s: [3,5.5], vx: [-.35,.35], vy: [-.25,.4], rot: true },
  clover:    { shape: 'clover',   colors: ['#4ade80','#22c55e','#86efac','#16a34a'], chance: .45, life: 44, s: [3.5,6], vx: [-.25,.25], vy: [-.3,.1], rot: true },
  rainbow:   { shape: 'dot',      colors: ['#ff4d6d','#fb923c','#facc15','#4ade80','#38bdf8','#a78bfa'], count: 2, chance: .65, life: 34, s: [2,4], vx: [-.2,.2], vy: [-.25,.05], glow: true },
  embers:    { shape: 'dot',      colors: ['#ffb347','#ff7b00','#ffd27a'], count: 2, chance: .7, life: 32, s: [1.5,3.2], vx: [-.35,.35], vy: [-.8,-.2], glow: true },
  sparkles:  { shape: 'sparkle',  colors: ['#ffffff','#fef3c7','#bae6fd'], chance: .45, life: 40, s: [3,5.5], vx: [-.15,.15], vy: [-.3,.05], rot: true, glow: true },
  neon:      { shape: 'ring',     colors: ['#22d3ee','#4cc9f0','#67e8f9'], chance: .55, life: 36, s: [2,4.5], vx: [-.15,.15], vy: [-.3,.1], grow: true, glow: true },
  wave:      { shape: 'ring',     colors: ['#38bdf8','#60a5fa','#0ea5e9','#bae6fd'], chance: .5, life: 48, s: [2,5], vx: [-.15,.15], vy: [-.8,-.3], grow: true },
  love:      { shape: 'heart',    colors: ['#ff8fab','#ffb3c6','#ff5c8a'], chance: .5, life: 46, s: [3,5.5], vx: [-.2,.2], vy: [-.8,-.3], glow: true },
  lightning: { shape: 'bolt',     colors: ['#fde047','#facc15','#ffffff'], chance: .4, life: 24, s: [4,7], vx: [-.3,.3], vy: [-.3,.1], rot: true, glow: true },
  moon:      { shape: 'crescent', colors: ['#fef3c7','#fde68a','#ffffff'], chance: .45, life: 46, s: [3.5,6], vx: [-.2,.2], vy: [-.45,-.1], rot: true, glow: true },
  honeycomb: { shape: 'hex',      colors: ['#fbbf24','#f59e0b','#fde68a'], chance: .5, life: 40, s: [3,5.5], vx: [-.2,.2], vy: [-.35,.1], rot: true },
  pixels:    { shape: 'plus',     colors: ['#4ade80','#22d3ee','#f472b6','#facc15'], chance: .5, life: 34, s: [3,5], vx: [-.2,.2], vy: [-.25,.1] },
  shards:    { shape: 'tri',      colors: ['#f87171','#fb923c','#fbbf24','#e5e7eb'], chance: .55, life: 36, s: [3,5.5], vx: [-.35,.35], vy: [-.3,.2], rot: true },
  clouds:    { shape: 'cloud',    colors: ['#ffffff','#e2e8f0','#cbd5e1'], chance: .28, life: 52, s: [4.5,7.5], vx: [-.12,.12], vy: [-.25,-.05], spread: 1.4 },
  bluefire:  { shape: 'fire',     colors: ['#3b82f6','#38bdf8','#60a5fa'], count: 2, life: 26, s: [2.5,5], vx: [-.3,.3], vy: [-1.2,-.5], glow: true },
  toxic:     { shape: 'ring',     colors: ['#a3e635','#84cc16','#bef264'], chance: .5, life: 42, s: [2,4.5], vx: [-.2,.2], vy: [-.5,-.15], grow: true, glow: true },
  magic:     { shape: 'sparkle',  colors: ['#c084fc','#a78bfa','#e9d5ff','#f0abfc'], chance: .55, life: 40, s: [3,6], vx: [-.25,.25], vy: [-.5,-.1], rot: true, glow: true },
  golddust:  { shape: 'dot',      colors: ['#ffd700','#fde68a','#f59e0b'], chance: .7, life: 38, s: [1.5,3.5], vx: [-.18,.18], vy: [-.35,.05], glow: true },
  sakura:    { shape: 'petal',    colors: ['#ffc4dd','#ff9ec4','#ffe4f0','#ff7fb2'], count: 2, chance: .45, life: 48, s: [3,6], vx: [-.5,.5], vy: [-.3,.3], rot: true, glow: true },
  frost:     { shape: 'snow',     colors: ['#bae6fd','#7dd3fc','#e0f2fe','#38bdf8'], chance: .65, life: 46, s: [3,6], vx: [-.3,.3], vy: [-.2,.2], rot: true, glow: true },
  void:      { shape: 'ring',     colors: ['#4c1d95','#7c3aed','#a855f7','#1e1b4b'], chance: .5, life: 46, s: [3,5.5], vx: [-.15,.15], vy: [-.3,.05], grow: true, glow: true },
  coral:     { shape: 'dot',      colors: ['#fb7185','#fdba74','#f9a8d4','#fda4af'], chance: .6, life: 40, s: [2.5,5], vx: [-.25,.25], vy: [-.4,-.05], glow: true },
  aurora:    { shape: 'sparkle',  colors: ['#34d399','#22d3ee','#a78bfa','#6ee7b7','#818cf8'], count: 2, chance: .5, life: 50, s: [3,6.5], vx: [-.3,.3], vy: [-.4,-.05], rot: true, glow: true },
  chrono:    { shape: 'hex',      colors: ['#e5e7eb','#94a3b8','#fef3c7','#fbbf24'], chance: .5, life: 44, s: [3,5.5], vx: [-.15,.15], vy: [-.25,.05], rot: true, glow: true },
  phoenix:   { shape: 'leaf',     colors: ['#f97316','#ef4444','#fbbf24','#fde68a'], count: 2, chance: .55, life: 42, s: [3.5,6.5], vx: [-.35,.35], vy: [-1.0,-.25], rot: true, glow: true },
  dragon:    { shape: 'tri',      colors: ['#34d399','#10b981','#fbbf24','#6ee7b7'], count: 2, chance: .55, life: 40, s: [3,6], vx: [-.3,.3], vy: [-.5,.1], rot: true, glow: true },
  galaxy:    { shape: 'sparkle',  colors: ['#93c5fd','#c4b5fd','#f0abfc','#ffffff','#38bdf8'], count: 2, chance: .55, life: 50, s: [3,6.5], vx: [-.35,.35], vy: [-.5,-.05], rot: true, glow: true },
  royal:     { shape: 'diamond',  colors: ['#ffd700','#ef4444','#fef08a','#ffffff'], count: 2, chance: .6, life: 44, s: [3,6], vx: [-.3,.3], vy: [-.6,-.1], rot: true, glow: true }
};
function emitTrail(){
  const k = save.eq.trail;
  if (k === 'none' || !tailPx || state !== 'play') return;
  const { x, y } = tailPx, r = cell * .18;
  if (k === 'sparks'){
    for (let i = 0; i < 2; i++) trail.push({ k, x: x + rnd(-r, r), y: y + rnd(-r, r), vx: rnd(-.5, .5), vy: rnd(-.5, .5), life: 30, max: 30, s: rnd(1.2, 2.6) });
  } else if (k === 'bubbles'){
    if (Math.random() < .5) trail.push({ k, x: x + rnd(-r, r), y, vx: rnd(-.15, .15), vy: -rnd(.3, .8), life: 50, max: 50, s: rnd(2, 5) });
  } else if (k === 'ghost'){
    trail.push({ k, x, y, vx: 0, vy: 0, life: 16, max: 16, s: cell * .34 });
  } else if (k === 'stars'){
    if (Math.random() < .4) trail.push({ k, x: x + rnd(-r, r), y: y + rnd(-r, r), vx: rnd(-.2, .2), vy: rnd(-.3, .1), life: 40, max: 40, s: rnd(3, 6), rot: rnd(0, 3) });
  } else if (k === 'fire'){
    for (let i = 0; i < 2; i++) trail.push({ k, x: x + rnd(-r, r), y: y + rnd(-r, r), vx: rnd(-.3, .3), vy: -rnd(.5, 1.2), life: 26, max: 26, s: rnd(2.5, 5) });
  } else {
    const fx = TRAIL_FX[k];
    if (!fx) return;
    const n = fx.count || 1;
    for (let i = 0; i < n; i++){
      if (fx.chance && Math.random() > fx.chance) continue;
      const sm = fx.s || [2, 4];
      const col = Array.isArray(fx.colors) ? fx.colors[(Math.random() * fx.colors.length) | 0] : (fx.color || '#ffffff');
      const sp = fx.spread || 1;
      trail.push({ k, fx, col, x: x + rnd(-r * sp, r * sp), y: y + rnd(-r * sp, r * sp),
        vx: fx.vx ? rnd(fx.vx[0], fx.vx[1]) : 0, vy: fx.vy ? rnd(fx.vy[0], fx.vy[1]) : 0,
        life: fx.life || 36, max: fx.life || 36, s: rnd(sm[0], sm[1]), rot: rnd(0, TAU) });
    }
  }
  const trailCap = lowFX ? 90 : 260;
  if (trail.length > trailCap) trail.splice(0, trail.length - trailCap);
}
function drawTrailShape(shape, x, y, s, rot, a){
  if (shape === 'dot'){ ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); return; }
  if (shape === 'ring'){ ctx.lineWidth = Math.max(1, s * .32); ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.stroke(); return; }
  if (shape === 'heart'){
    ctx.beginPath();
    ctx.moveTo(x, y + s * .9);
    ctx.bezierCurveTo(x - s * 1.6, y - s * .2, x - s * .9, y - s * 1.2, x, y - s * .35);
    ctx.bezierCurveTo(x + s * .9, y - s * 1.2, x + s * 1.6, y - s * .2, x, y + s * .9);
    ctx.fill(); return;
  }
  if (shape === 'snow'){
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.lineWidth = Math.max(1, s * .3); ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++){
      ctx.rotate(Math.PI / 3);
      ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * .45, 0); ctx.lineTo(s * .78, -s * .34); ctx.moveTo(s * .45, 0); ctx.lineTo(s * .78, s * .34);
      ctx.moveTo(-s * .45, 0); ctx.lineTo(-s * .78, -s * .34); ctx.moveTo(-s * .45, 0); ctx.lineTo(-s * .78, s * .34);
      ctx.stroke();
    }
    ctx.restore(); return;
  }
  if (shape === 'leaf' || shape === 'petal'){
    ctx.beginPath(); ctx.ellipse(x, y, s * 1.35, s * .62, rot || 0, 0, TAU); ctx.fill(); return;
  }
  if (shape === 'square'){
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.fillRect(-s * .7, -s * .35, s * 1.4, s * .7);
    ctx.restore(); return;
  }
  if (shape === 'diamond'){
    ctx.save(); ctx.translate(x, y); ctx.rotate((rot || 0) + Math.PI / 4);
    ctx.fillRect(-s * .62, -s * .62, s * 1.24, s * 1.24);
    ctx.restore(); return;
  }
  if (shape === 'note'){
    ctx.beginPath(); ctx.arc(x - s * .22, y + s * .38, s * .42, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(1, s * .26); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + s * .17, y + s * .33); ctx.lineTo(x + s * .17, y - s * 1.05);
    ctx.quadraticCurveTo(x + s * .95, y - s * .95, x + s * .85, y - s * .35); ctx.stroke(); return;
  }
  if (shape === 'clover'){
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    for (const [ox, oy] of [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]){
      ctx.beginPath(); ctx.arc(ox * s, oy * s, s * .44, 0, TAU); ctx.fill();
    }
    ctx.lineWidth = Math.max(1, s * .28); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * .2, s * .7, s * .1, s * 1.25); ctx.stroke();
    ctx.restore(); return;
  }
  if (shape === 'sparkle'){
    ctx.beginPath();
    for (let i = 0; i < 8; i++){ const ang = (rot || 0) + i * Math.PI / 4, rr = i % 2 ? s * .26 : s; ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
    ctx.closePath(); ctx.fill(); return;
  }
  if (shape === 'bolt'){
    ctx.save(); ctx.translate(x, y); ctx.rotate((rot || 0) * .3);
    ctx.beginPath();
    ctx.moveTo(s * .35, -s * 1.2); ctx.lineTo(-s * .55, s * .05); ctx.lineTo(0, s * .05);
    ctx.lineTo(-s * .35, s * 1.2); ctx.lineTo(s * .55, -s * .1); ctx.lineTo(0, -s * .1); ctx.closePath(); ctx.fill();
    ctx.restore(); return;
  }
  if (shape === 'crescent'){
    ctx.save(); ctx.translate(x, y); ctx.rotate((rot || 0) * .25);
    ctx.beginPath();
    ctx.arc(0, 0, s, Math.PI * .35, Math.PI * 1.65, false);
    ctx.arc(s * .55, 0, s * .8, Math.PI * 1.35, Math.PI * .65, true);
    ctx.closePath(); ctx.fill();
    ctx.restore(); return;
  }
  if (shape === 'hex'){
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath();
    for (let i = 0; i < 6; i++){ const ang = i * Math.PI / 3; ctx.lineTo(Math.cos(ang) * s, Math.sin(ang) * s); }
    ctx.closePath(); ctx.fill();
    ctx.restore(); return;
  }
  if (shape === 'plus'){
    ctx.fillRect(x - s * .26, y - s, s * .52, s * 2);
    ctx.fillRect(x - s, y - s * .26, s * 2, s * .52); return;
  }
  if (shape === 'tri'){
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.moveTo(0, -s * 1.1); ctx.lineTo(s, s * .8); ctx.lineTo(-s, s * .8); ctx.closePath(); ctx.fill();
    ctx.restore(); return;
  }
  if (shape === 'cloud'){
    ctx.beginPath(); ctx.arc(x - s * .55, y + s * .1, s * .55, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - s * .2, s * .72, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x + s * .58, y + s * .12, s * .5, 0, TAU); ctx.fill();
    ctx.fillRect(x - s * .55, y + s * .1, s * 1.15, s * .5); return;
  }
  if (shape === 'fire'){
    if (!lowFX) ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath(); ctx.arc(x, y, s * (.45 + a * .55) + 1, 0, TAU); ctx.fill();
    if (!lowFX) ctx.globalCompositeOperation = 'source-over';
    return;
  }
  ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
}
function drawTrail(){
  for (const p of trail){
    const a = p.life / p.max;
    if (p.k === 'sparks'){ ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); }
    else if (p.k === 'bubbles'){ ctx.strokeStyle = `rgba(255,255,255,${a * .8})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 + (1 - a) * .8), 0, TAU); ctx.stroke(); }
    else if (p.k === 'ghost'){ ctx.fillStyle = `rgba(255,255,255,${a * .2})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); }
    else if (p.k === 'stars'){
      ctx.fillStyle = `rgba(255,217,106,${a})`; ctx.beginPath();
      for (let i = 0; i < 8; i++){ const ang = p.rot + i * Math.PI / 4, rr = i % 2 ? p.s * .35 : p.s; ctx.lineTo(p.x + Math.cos(ang) * rr, p.y + Math.sin(ang) * rr); }
      ctx.closePath(); ctx.fill();
    } else if (p.k === 'fire'){
      if (!lowFX) ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `hsla(${10 + 40 * a},100%,52%,${a * .75})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * a + 1, 0, TAU); ctx.fill();
      if (!lowFX) ctx.globalCompositeOperation = 'source-over';
    } else if (p.fx){
      const fx = p.fx, col = p.col || '#ffffff';
      if (fx.glow && !lowFX) drawGlow(p.x, p.y, p.s * 2.6, col, a * .45);
      ctx.save();
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = col; ctx.strokeStyle = col;
      const sz = p.s * (fx.grow ? (1 + (1 - a) * .9) : (.6 + .4 * a));
      drawTrailShape(fx.shape, p.x, p.y, sz, p.rot || 0, a);
      ctx.restore();
    }
  }
}


// ---------- отрисовка ----------
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const bodyColorCache = new Map();
const bodyColor = k => {
  const t = Math.round(Math.max(0, Math.min(1, k)) * 20) / 20;
  let c = bodyColorCache.get(t);
  if (!c){ c = `rgb(${TAIL_RGB.map((v, i) => Math.round(v + (HEAD_RGB[i] - v) * t)).join(',')})`; bodyColorCache.set(t, c); }
  return c;
};
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

function drawEventField(){
  if (!evt) return;
  const def = MAP_EVENTS[evt.map];
  if (!def) return;
  const W = cell * COLS, H = cell * ROWS, t = gameTime / 1000, warn = evt.phase === 'warn';
  if (evt.type === 'flush' && !warn){
    const d = evt.dir;
    ctx.save();
    ctx.beginPath(); ctx.rect(ox, oy, W, H); ctx.clip();
    ctx.strokeStyle = 'rgba(76,201,240,.34)'; ctx.fillStyle = 'rgba(76,201,240,.34)';
    ctx.lineWidth = Math.max(2, cell * .12); ctx.lineCap = 'round';
    const gap = cell * 2.4, speed = cell * 5.5, len = cell * 1.15;
    if (d.x !== 0){
      for (let row = 0; row < ROWS; row += 2){
        const y = oy + (row + .5) * cell;
        for (let k = 0; k < 2; k++){
          const span = W + gap * 2;
          const pos = ((t * speed * d.x + row * cell * .7 + k * gap) % span + span) % span - gap;
          const x0 = ox + pos, x1 = x0 + len * d.x;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 - d.x * cell * .3, y - cell * .2); ctx.lineTo(x1 - d.x * cell * .3, y + cell * .2); ctx.closePath(); ctx.fill();
        }
      }
    } else {
      for (let col = 0; col < COLS; col += 2){
        const x = ox + (col + .5) * cell;
        for (let k = 0; k < 2; k++){
          const span = H + gap * 2;
          const pos = ((t * speed * d.y + col * cell * .7 + k * gap) % span + span) % span - gap;
          const y0 = oy + pos, y1 = y0 + len * d.y;
          ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x - cell * .2, y1 - d.y * cell * .3); ctx.lineTo(x + cell * .2, y1 - d.y * cell * .3); ctx.closePath(); ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }
  const col = def.color;
  const pulse = warn ? (.35 + .35 * (.5 + .5 * Math.sin(t * TAU * 3))) : (.6 + .25 * Math.sin(t * 4));
  ctx.save();
  ctx.strokeStyle = col; ctx.globalAlpha = pulse;
  ctx.lineWidth = Math.max(2, cell * .14);
  if (warn) ctx.setLineDash([cell * .5, cell * .35]);
  if (ctx.roundRect){ ctx.beginPath(); ctx.roundRect(ox - 3, oy - 3, W + 6, H + 6, 16); ctx.stroke(); }
  else ctx.strokeRect(ox - 3, oy - 3, W + 6, H + 6);
  if (!lowFX && !warn){
    ctx.globalAlpha = pulse * .22; ctx.lineWidth = Math.max(5, cell * .4);
    if (ctx.roundRect){ ctx.beginPath(); ctx.roundRect(ox - 3, oy - 3, W + 6, H + 6, 16); ctx.stroke(); }
  }
  ctx.restore();
}
function drawLavaWave(){
  if (!evt || evt.type !== 'heatwave' || !evt.rows) return;
  const W = cell * COLS, t = gameTime / 1000;
  if (evt.phase === 'warn'){
    const a = Math.sin((evt.startAt - gameTime) / 1000 * TAU * 3) > 0 ? .34 : .12;
    ctx.save();
    ctx.fillStyle = '#ff2d2d'; ctx.globalAlpha = a;
    for (const y of evt.rows) ctx.fillRect(ox, oy + y * cell, W, cell);
    const innerY = evt.rows[0] === 0 ? oy + (evt.rows[evt.rows.length - 1] + 1) * cell : oy + evt.rows[0] * cell;
    ctx.globalAlpha = Math.min(1, a + .3); ctx.strokeStyle = '#ff5555'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ox, innerY); ctx.lineTo(ox + W, innerY); ctx.stroke();
    ctx.restore();
    return;
  }
  if (evt.phase !== 'active') return;
  ctx.save();
  const topY = oy + evt.rows[0] * cell;
  const hgt = cell * evt.rows.length;
  const g = ctx.createLinearGradient(0, topY, 0, topY + hgt);
  g.addColorStop(0, 'rgba(255,130,20,.92)');
  g.addColorStop(.5, 'rgba(255,69,0,.86)');
  g.addColorStop(1, 'rgba(190,20,0,.92)');
  ctx.fillStyle = g; ctx.fillRect(ox, topY, W, hgt);
  const innerY = evt.rows[0] === 0 ? topY + hgt : topY;
  if (!lowFX){
    ctx.globalAlpha = .55 + .25 * Math.sin(t * 7); ctx.fillStyle = '#ffd23f';
    ctx.fillRect(ox, innerY - 2, W, 3);
    for (let i = 0; i < 12; i++){
      const bx = ox + (((i * 137 + t * 90 * (i % 2 ? 1 : -1)) % W) + W) % W;
      const by = topY + ((i * 53 + t * 42) % hgt);
      ctx.beginPath(); ctx.arc(bx, by, Math.max(1.2, cell * .06), 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}
function drawEventBanner(){
  if (!evt) return;
  const def = MAP_EVENTS[evt.map];
  if (!def) return;
  const W = cell * COLS, H = cell * ROWS, cx = ox + W / 2;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (evt.phase === 'warn'){
    const left = Math.max(0, evt.startAt - gameTime);
    const pulse = .8 + .2 * Math.sin(gameTime / 90);
    const bw = Math.min(W - 10, Math.max(cell * 8, 250)), bh = cell * 2.35, cy = oy + H * .36;
    ctx.fillStyle = 'rgba(6,8,14,.74)'; ctx.globalAlpha = .94;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 16); else ctx.rect(cx - bw / 2, cy - bh / 2, bw, bh);
    ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 2; ctx.globalAlpha = .65 * pulse; ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = def.color;
    ctx.font = `800 ${Math.max(14, Math.round(cell * .72))}px -apple-system,system-ui,sans-serif`;
    ctx.fillText(ICONS.debuff + ' ' + def.name.toUpperCase(), cx, cy - bh * .17);
    ctx.fillStyle = 'rgba(255,255,255,.86)';
    ctx.font = `600 ${Math.max(9, Math.round(cell * .4))}px -apple-system,system-ui,sans-serif`;
    ctx.fillText(def.hint, cx, cy + bh * .16);
    const frac = Math.max(0, Math.min(1, left / EVENT_WARN));
    ctx.fillStyle = def.color; ctx.globalAlpha = .85;
    ctx.fillRect(cx - bw / 2 + 10, cy + bh / 2 - 6, (bw - 20) * frac, 3);
  } else {
    const left = Math.max(0, evt.endAt - gameTime);
    const txt = def.name + ' · ' + Math.ceil(left / 1000) + ' с';
    ctx.font = `800 ${Math.max(10, Math.round(cell * .42))}px -apple-system,system-ui,sans-serif`;
    const tw = ctx.measureText(txt).width + 22, th = Math.max(22, cell * .9), py = oy + th / 2 + 4;
    ctx.fillStyle = 'rgba(6,8,14,.62)'; ctx.globalAlpha = .9;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - tw / 2, py - th / 2, tw, th, th / 2); else ctx.rect(cx - tw / 2, py - th / 2, tw, th);
    ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 1.5; ctx.globalAlpha = .65; ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = def.color;
    ctx.fillText(txt, cx, py + 1);
  }
  ctx.restore();
}

let gridCache = null, gridKey = '';
function drawGrid(){
  const activeMap = MAPS.find(m => m.id === save.map) || MAPS[0];
  const key = COLS + 'x' + ROWS + '|' + cell + '|' + ox + '|' + oy + '|' + save.map + '|' + (lowFX ? 1 : 0) + '|' + w + 'x' + h;
  if (!gridCache || gridKey !== key){
    if (!gridCache) gridCache = document.createElement('canvas');
    gridCache.width = c.width; gridCache.height = c.height;
    const g = gridCache.getContext('2d');
    const d = c.width / w;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = activeMap.dot;
    const step = lowFX ? 2 : 1;
    for (let y = 0; y < ROWS; y += step) for (let x = 0; x < COLS; x += step){
      g.beginPath(); g.arc(ox + (x + .5) * cell, oy + (y + .5) * cell, Math.max(1, cell * .055), 0, TAU); g.fill();
    }
    gridKey = key;
  }
  ctx.drawImage(gridCache, 0, 0, c.width, c.height, 0, 0, w, h);
  if (save.map === 'space' && !lowFX){
    const t = gameTime / 1000;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 24; i++){
      const sx = (i * 137 + t * 20) % w;
      const sy = (i * 73 + t * 10) % h;
      const size = 0.5 + Math.sin(i + t) * 0.3 + 0.5;
      const alpha = 0.3 + Math.sin(i * 2 + t * 2) * 0.4 + 0.3;
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(sx, sy, size, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
function timerRing(x, y, r, frac, color, alpha){
  ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, frac)); ctx.stroke();
  ctx.globalAlpha = 1;
}
function drawFoods(){
  for (const f of foods){
    const age = gameTime - f.born, sec = age / 1000, lifeS = f.life / 1000;
    const appear = Math.min(1, age / 280);
    const phase = TAU * (2 * sec + 4 * sec * sec / lifeS);
    const alpha = .35 + .65 * (.5 + .5 * Math.sin(phase));
    const x = cellX(f.x), y = cellY(f.y), r = cell * .3 * easeOutBack(appear);
    drawGlow(x, y, cell * .75, f.gold ? '#ffd23f' : '#ffffff', alpha * .8);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = f.gold ? '#ffd23f' : '#fff';
    ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill();
    if (f.gold){
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = Math.max(1, cell * .07);
      ctx.beginPath(); ctx.arc(x, y, Math.max(0, r * .72), 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = '#0c0c0c'; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r * .36), 0, TAU); ctx.fill();
    ctx.restore();
    timerRing(x, y, cell * .46, 1 - age / f.life, f.gold ? '#ffd23f' : '#fff', .55 * alpha);
  }
}
function glyph(type, x, y, r){
  ctx.fillStyle = ctx.strokeStyle = '#0c0c0c'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (type === 'shield'){
    ctx.beginPath();
    ctx.moveTo(x, y - r * .62); ctx.lineTo(x + r * .55, y - r * .36); ctx.lineTo(x + r * .55, y + r * .04);
    ctx.quadraticCurveTo(x + r * .52, y + r * .46, x, y + r * .68);
    ctx.quadraticCurveTo(x - r * .52, y + r * .46, x - r * .55, y + r * .04);
    ctx.lineTo(x - r * .55, y - r * .36); ctx.closePath(); ctx.fill();
  } else if (type === 'slow'){
    ctx.lineWidth = r * .2;
    ctx.beginPath(); ctx.arc(x, y, r * .56, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - r * .34); ctx.lineTo(x, y); ctx.lineTo(x + r * .26, y + r * .16); ctx.stroke();
  } else {
    ctx.font = `800 ${r * 1.05}px -apple-system,system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(type === 'x2' ? '×2' : '−' + (4 + 2 * (save.upg.shrink || 0)), x, y + r * .06);
  }
}
function drawBonus(){
  if (!bonus) return;
  const def = BONUS[bonus.type], age = gameTime - bonus.born, left = BONUS_LIFE - age;
  const appear = Math.min(1, age / 300);
  const blink = left < 3000 ? (.45 + .55 * (.5 + .5 * Math.sin(age / 1000 * TAU * (left < 1500 ? 7 : 3.5)))) : 1;
  const x = cellX(bonus.x), y = cellY(bonus.y), r = cell * .4 * easeOutBack(appear);
  const bob = Math.sin(age / 260) * cell * .04;
  drawGlow(x, y + bob, cell * .9, def.color, blink * .8);
  ctx.save(); ctx.globalAlpha = blink;
  ctx.fillStyle = def.color; ctx.beginPath(); ctx.arc(x, y + bob, Math.max(0, r), 0, TAU); ctx.fill();
  glyph(bonus.type, x, y + bob, Math.max(0.01, r));
  ctx.restore();
  timerRing(x, y, cell * .52, left / BONUS_LIFE, def.color, .8 * blink);
}

function drawDebuff(){
  if (!debuff) return;
  const age = gameTime - debuff.born, left = debuff.life - age;
  const blink = left < 2200 ? (.45 + .55 * (.5 + .5 * Math.sin(gameTime / 1000 * TAU * 4))) : 1;
  const k = Math.max(0, easeOutBack(Math.min(1, age / 300)));
  const x = cellX(debuff.x), y = cellY(debuff.y), r = cell * .38 * k;
  const color = debuff.type === 'bomb' ? '#ff5e68' : '#ff9b72';
  drawGlow(x, y, cell * .75, color, blink * .8);
  ctx.save(); ctx.globalAlpha = blink;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill();
  ctx.fillStyle = '#210d12'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${cell * .55}px -apple-system,system-ui,sans-serif`;
  ctx.fillText(debuff.type === 'bomb' ? '!' : '↗', x, y + 1);
  ctx.restore();
  timerRing(x, y, cell * .51, left / debuff.life, color, .8 * blink);
}

function portalFlash(p){
  const same = q => q && q.x === p.x && q.y === p.y;
  if (portalRide && same(portalRide.from)) return Math.max(0, 1 - (gameTime - portalRide.startedAt) / PORTAL_IN);
  if (portalEmerge && same(portalEmerge)) return 0.45 + 0.15 * Math.sin(gameTime / 90);
  return 0;
}
function drawPortals(){
  if (!portalA || !portalB) return;
  const t = gameTime / 1000;
  const pulse = Math.sin(t * 3) * 0.2 + 0.8;
  const appear = Math.max(0, easeOutBack(Math.min(1, (gameTime - portalBorn) / 450)));
  const pairs = [
    { p: portalA, c: '#4cc9f0', rot: t * 2 },
    { p: portalB, c: '#a78bfa', rot: -t * 2 }
  ];
  for (const {p, c, rot} of pairs){
    const x = cellX(p.x), y = cellY(p.y);
    const r = cell * (.35 + .15 * pulse) * appear;
    if (r <= 0.5) continue;
    const flash = portalFlash(p);
    drawGlow(x, y, cell * (1.1 + flash * .6), c, .55 + .4 * flash);
    ctx.save();
    ctx.globalAlpha = .9; ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r * .55, 0, TAU); ctx.stroke();
    ctx.globalAlpha = .5; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++){
      const a = i * .2 + rot, rr = r * (1 - i / 80);
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = '#050505';
    ctx.beginPath(); ctx.arc(x, y, r * .3, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
// сгусток, который едет по «тоннелю» между порталами, пока червь внутри
function drawPortalTunnel(){
  if (!portalRide) return;
  const r = portalRide, age = gameTime - r.startedAt, total = r.endAt - r.startedAt;
  if (age < PORTAL_IN || age > total) return;
  const p = Math.min(1, (age - PORTAL_IN) / Math.max(1, total - PORTAL_IN));
  const fx = cellX(r.from.x), fy = cellY(r.from.y), tx = cellX(r.to.x), ty = cellY(r.to.y);
  ctx.save();
  ctx.globalAlpha = .25; ctx.strokeStyle = r.color; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 4; i++){
    const q = Math.max(0, p - i * 0.045);
    drawGlow(fx + (tx - fx) * q, fy + (ty - fy) * q, cell * (0.75 - i * 0.14), r.color, 0.95 - i * 0.2);
  }
}

function drawLavaDrops(){
  if (!lavaDrops.length) return;
  const t = gameTime / 1000;
  for (const d of lavaDrops){
    const left = d.impactAt - gameTime;
    const tx = cellX(d.x), ty = cellY(d.targetY);
    const fx = cellX(d.x), fy = oy + (d.y + .5) * cell;
    const pulse = Math.sin(t * 10) * 0.3 + 0.7;
    const warn = left < LAVA_WARN;
    const col = warn ? '#ff0000' : '#ff4500';
    drawGlow(tx, ty, cell * .8, col, .5 + pulse * .2);
    ctx.save();
    ctx.fillStyle = col; ctx.globalAlpha = 0.35 + pulse * 0.15;
    ctx.beginPath(); ctx.arc(tx, ty, cell * (warn ? 0.42 : 0.32), 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.8 + pulse * 0.2;
    ctx.beginPath(); ctx.arc(tx, ty, cell * (warn ? 0.2 : 0.14), 0, TAU); ctx.fill();
    ctx.strokeStyle = warn ? '#ff2d2d' : '#ff8c00';
    ctx.lineWidth = Math.max(1.5, cell * 0.07); ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.arc(tx, ty, cell * (warn ? 0.4 : 0.3), 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(fx, fy, cell * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff6a00';
    ctx.beginPath(); ctx.arc(fx, fy, cell * 0.12, 0, TAU); ctx.fill();
    ctx.restore();
  }
}
function drawLava(){
  if (!lavaRocks.length) return;
  const t = gameTime / 1000;
  for (const r of lavaRocks){
    const px = cellX(r.x), py = cellY(r.y);
    const age = gameTime - r.born, left = LAVA_ROCK_LIFE - age;
    const blink = left < 3000 ? (0.5 + 0.5 * Math.sin(t * 8)) : 1;
    const pulse = Math.sin(t * 4) * 0.1 + 0.9;
    const k = Math.max(0, easeOutBack(Math.min(1, age / 300)));
    drawGlow(px, py, cell * .6, '#ff4500', .7 * blink * pulse);
    ctx.save();
    ctx.fillStyle = '#ff4500'; ctx.globalAlpha = 0.7 * blink * pulse;
    ctx.beginPath(); ctx.arc(px, py, Math.max(0, cell * 0.35 * k), 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(px, py, Math.max(0, cell * 0.15 * k), 0, TAU); ctx.fill();
    ctx.restore();
  }
}

// Мягкое сглаживание тела: сплайн Катмулла-Рома по центрам сегментов (от хвоста к голове).
// При разрывах (порталы/перенос через край) сегмент рисуется прямо, без выбросов.
function buildSnakeSamples(P, L){
  const n = P.length, S = [];
  if (n < 2){ if (n === 1) S.push(P[0].x, P[0].y, 1); return S; }
  const at = i => P[Math.max(0, Math.min(n - 1, i))];
  for (let j = n - 1; j >= 1; j--){
    const p1 = P[j], p2 = P[j - 1], p0 = at(j + 1), p3 = at(j - 2);
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const jump = dist > cell * 2.2 || Math.hypot(p1.x - p0.x, p1.y - p0.y) > cell * 2.2 || Math.hypot(p2.x - p3.x, p2.y - p3.y) > cell * 2.2;
    const steps = Math.max(1, Math.ceil(dist / (cell * (lowFX ? .28 : .08))));
    const qStart = j === n - 1 ? 0 : 1;
    for (let q = qStart; q <= steps; q++){
      const t = q / steps;
      let x, y;
      if (jump){
        x = p1.x + (p2.x - p1.x) * t;
        y = p1.y + (p2.y - p1.y) * t;
      } else {
        const t2 = t * t, t3 = t2 * t;
        x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
        y = 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      }
      const bodyPos = (n - 1 - j) + t;
      S.push(x, y, 1 - ((n - 1) - bodyPos) / L);
    }
  }
  return S;
}
function drawSnake(e){
  const n = snake.length, W = cell * COLS, H = cell * ROWS;
  const P = snake.map((b, i) => {
    const a = prev[Math.min(i, prev.length - 1)];
    let dx = b.x - a.x, dy = b.y - a.y;
    if (dx > 1) dx -= COLS; if (dx < -1) dx += COLS;
    if (dy > 1) dy -= ROWS; if (dy < -1) dy += ROWS;
    return { x: ox + (a.x + dx * e + .5) * cell, y: oy + (a.y + dy * e + .5) * cell };
  });
  tailPx = P[n - 1];
  const breathe = lowFX ? 0 : (Math.sin(gameTime / 210) * .5 + .5) * .04;
  const bw = cell * (.74 + pop * .08), hr = cell * .46 * headMult * (1 + pop * .1 + breathe);
  const L = Math.max(n - 1, 7);
  const S = buildSnakeSamples(P, L);

  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of P){ minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const R = Math.max(bw / 2, hr) + 4;
  const xs = [0], ys = [0];
  if (minX - R < ox) xs.push(W); if (maxX + R > ox + W) xs.push(-W);
  if (minY - R < oy) ys.push(H); if (maxY + R > oy + H) ys.push(-H);

  const fever = feverOn();
  let rim = 'rgb(48,48,54)';
  if (fever) rim = 'rgb(255,210,63)';
  else if (active('shield')) rim = 'rgb(76,201,240)';
  else if (active('slow')) rim = 'rgb(122,98,220)';
  else if (active('x2')) rim = 'rgb(214,170,40)';
  const anyBonus = fever || active('shield') || active('slow') || active('x2');

  ctx.save();
  if (anyBonus && !lowFX){
    const pulse = Math.sin(gameTime / 100) * 0.3 + 0.7;
    drawGlow(P[0].x, P[0].y, cell * (0.9 + pulse * 0.5), rim, 0.45 + pulse * 0.2);
  }
  if (xs.length > 1 || ys.length > 1){ ctx.beginPath(); ctx.rect(ox, oy, W, H); ctx.clip(); }
  const dxh = Math.cos(headAng), dyh = Math.sin(headAng), nx = -dyh, ny = dxh;
  for (const ax of xs) for (const ay of ys){
    ctx.fillStyle = rim;
    const rimW = fever ? 2.6 + Math.sin(gameTime / 70) * .6 : 1.6;
    for (let i = 0; i < S.length; i += 3){ ctx.beginPath(); ctx.arc(S[i] + ax, S[i + 1] + ay, bw / 2 + rimW, 0, TAU); ctx.fill(); }
    for (let i = 0; i < S.length; i += 3){
      const t = S[i + 2];
      let col = bodyColor(t);
      if (skinStripes && (Math.floor(t * L * 1.6) % 2 === 0)) col = `rgb(${skinStripeRGB.join(',')})`;
      ctx.globalAlpha = skinGhost;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(S[i] + ax, S[i + 1] + ay, bw / 2, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    const H0 = P[0];
    const headTilt = Math.sin(gameTime / 80) * 0.05;
    const tiltedX = H0.x + ax + dxh * hr * headTilt * 0.3 - dyh * hr * headTilt * 0.3;
    const tiltedY = H0.y + ay + dyh * hr * headTilt * 0.3 + dxh * hr * headTilt * 0.3;
    ctx.fillStyle = bodyColor(1); ctx.beginPath(); ctx.arc(tiltedX, tiltedY, hr, 0, TAU); ctx.fill();
    const eyePulse = Math.sin(gameTime / 60) * 0.2 + 0.8;
    const eyeDist = hr * .26;
    const eyeOffset = hr * .34;
    for (const k of [-1, 1]){
      const baseX = H0.x + ax + dxh * eyeDist + nx * k * eyeOffset;
      const baseY = H0.y + ay + dyh * eyeDist + ny * k * eyeOffset;
      const eyeR = hr * .16 * skinEye;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(baseX, baseY, eyeR, 0, TAU); ctx.fill();
      const pupilX = baseX + dxh * hr * .07 * skinEye;
      const pupilY = baseY + dyh * hr * .07 * skinEye;
      ctx.fillStyle = '#0c0c0c'; ctx.beginPath(); ctx.arc(pupilX, pupilY, hr * .09 * skinEye * eyePulse, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(pupilX - hr * .03, pupilY - hr * .03, hr * .035 * eyePulse, 0, TAU); ctx.fill();
      if (skinBrow){
        ctx.strokeStyle = '#0c0c0c'; ctx.lineWidth = Math.max(1.5, hr * .07); ctx.lineCap = 'round';
        const bx = baseX + dxh * eyeR * .9, by = baseY + dyh * eyeR * .9;
        ctx.beginPath(); ctx.moveTo(bx - nx * k * eyeR * .85, by - ny * k * eyeR * .85);
        ctx.lineTo(bx + nx * k * eyeR * .85, by + ny * k * eyeR * .85); ctx.stroke();
      }
    }
  }
  if (headMult > 1.05 && !lowFX){
    const rad = headMult >= 2.55 ? cell * 2.8 : headMult >= 2.25 ? cell * 2.4 : headMult >= 1.9 ? cell * 2 : headMult >= 1.5 ? cell * Math.SQRT2 : cell;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.34)';
    ctx.lineWidth = 1;
    ctx.setLineDash([Math.max(3, cell * .16), Math.max(3, cell * .2)]);
    ctx.lineDashOffset = -gameTime / 45;
    ctx.beginPath(); ctx.arc(P[0].x, P[0].y, rad, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawFx(){
  if (!lowFX){
    for (const r of rings){
      const max = r.max || 24, a = Math.max(0, r.life / max);
      const rad = cell * (.3 + (1 - a) * (r.light ? 1.5 : 1.1));
      const col = r.color || '#ffffff';
      if (r.light){
        ctx.globalAlpha = a * .26; ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(3, cell * .2) * (.6 + (1 - a) * .8);
        ctx.beginPath(); ctx.arc(r.x, r.y, rad * .92, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = a * .85; ctx.strokeStyle = col;
      ctx.lineWidth = r.light ? Math.max(2, cell * .09) : 2;
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, TAU); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const pstep = lowFX && parts.length > 60 ? 2 : 1;
  for (let i = 0; i < parts.length; i += pstep){
    const p = parts[i];
    const a = Math.max(0, p.life / p.maxLife);
    if (!lowFX && p.size > 2 && i < 40) drawGlow(p.x, p.y, p.size * 3, p.color, a * .6); // свечение только у первых 40: при взрыве частиц сотни
    ctx.globalAlpha = a; ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${Math.round(cell * .7)}px -apple-system,system-ui,sans-serif`;
  for (const t of texts){
    const a = Math.min(1, t.life / 25);
    const ty = t.y - (60 - t.life) * .5;
    const s = 1 + (1 - a) * .5;
    ctx.globalAlpha = a; ctx.fillStyle = t.color;
    ctx.save(); ctx.translate(t.x, ty); ctx.scale(s, s); ctx.fillText(t.s, 0, 0); ctx.restore();
  }
  ctx.globalAlpha = 1;
}

const PORTAL_IN = 280, PORTAL_POP = 160;
// масштаб змейки вокруг портала: сжимается во вход, голова выныривает из выхода
function portalScale(){
  if (portalRide){
    const age = gameTime - portalRide.startedAt;
    if (age < PORTAL_IN){
      const p = age / PORTAL_IN;
      return { k: Math.max(0.02, 1 - p * p * p), x: cellX(portalRide.from.x), y: cellY(portalRide.from.y) };
    }
    return null;
  }
  if (portalEmerge){
    const age = gameTime - portalEmerge.start;
    if (age < PORTAL_POP){
      const p = age / PORTAL_POP;
      return { k: Math.max(0.06, easeOutBack(Math.min(1, p))), x: cellX(portalEmerge.x), y: cellY(portalEmerge.y) };
    }
  }
  return null;
}

// Отрисовка кадра и визуальные эффекты (вызывается из main.js)
function renderFrame(e, dt){
  const k = dt / 16.667;
  const target = Math.atan2(dir.y, dir.x);
  const diff = ((target - headAng + Math.PI * 3) % TAU) - Math.PI;
  headAng += diff * (1 - Math.pow(0.65, k));

  pop *= Math.pow(0.9, k);
  for (let i = parts.length - 1; i >= 0; i--){ const p = parts[i]; p.x += p.vx * k; p.y += p.vy * k; p.vx *= Math.pow(0.95, k); p.vy *= Math.pow(0.95, k); p.life -= k; if (p.life <= 0) parts.splice(i, 1); }
  for (let i = rings.length - 1; i >= 0; i--){ rings[i].life -= k; if (rings[i].life <= 0) rings.splice(i, 1); }
  for (let i = texts.length - 1; i >= 0; i--){ texts[i].y -= .45 * k; texts[i].life -= k; if (texts[i].life <= 0) texts.splice(i, 1); }
  for (let i = trail.length - 1; i >= 0; i--){ const p = trail[i]; p.x += p.vx * k; p.y += p.vy * k; if (p.k === 'stars' || (p.fx && p.fx.rot)) p.rot += .08 * k; p.life -= k; if (p.life <= 0) trail.splice(i, 1); }

  ctx.clearRect(0, 0, w, h);
  if (snake){
    let zoom = 1;
    if (shakeTime > 0 && shakeAmp > 0){
      const mag = Math.min(1, shakeTime / 120) * shakeAmp;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
    } else { shakeX = 0; shakeY = 0; }
    if (recoil > 0.001) zoom = 1 + recoil * 0.035;
    const needXf = shakeX !== 0 || shakeY !== 0 || zoom !== 1;
    if (needXf){
      ctx.save();
      const cx = ox + cell * COLS / 2, cy = oy + cell * ROWS / 2;
      ctx.translate(cx + shakeX, cy + shakeY);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);
    }
    drawGrid(); drawEventField(); drawWalls(); drawFoods(); drawBonus(); drawDebuff(); drawPortals(); drawPollen();
    if (save.map === 'lava'){
      drawLavaWave();
      drawLavaDrops();
      drawLava();
    }
    drawPortalTunnel();
    const pk = portalScale();
    if (pk){
      ctx.save();
      ctx.translate(pk.x, pk.y); ctx.scale(pk.k, pk.k); ctx.translate(-pk.x, -pk.y);
      drawSnake(e);
      ctx.restore();
    } else if (!portalRide){
      drawTrail(); drawSnake(e);
    }
    drawFx();
    if (needXf) ctx.restore();
  }
  drawEventBanner();
}

