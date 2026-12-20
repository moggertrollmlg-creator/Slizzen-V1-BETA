// Физика и правила: движение, коллизии, еда, бонусы, события карт, комбо, лава

const COMBO_WINDOW = 4500, FEVER_DUR = 6000, FEVER_COMBO = 10, FEVER_EXTEND = 600;
let comboUntil = 0, feverUntil = 0, feverWasOn = false;
let trailEmitMs = 0, pollenMs = 0;
const EVENT_EVERY = 35000, EVENT_WARN = 2000, EVENT_DUR = 8000;
const MAP_EVENTS = {
  sewer: { id: 'flush', name: 'Смыв', color: '#4cc9f0', hint: 'Поток сдвигает еду и бонусы каждые 3 хода' },
  space: { id: 'zeroG', name: 'Невесомость', color: '#2de2e6', hint: 'Края поля — телепорт, еда дрейфует' },
  mint: { id: 'bloom', name: 'Цветение', color: '#a3e635', hint: 'Вся пыльца и +2 еды, но медленнее на 12%' },
  lava: { id: 'heatwave', name: 'Волна жара', color: '#ff6b35', hint: 'Два крайних ряда зальёт лавой' }
};
const SEWER_DIRS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
let evt = null, nextEventAt = EVENT_EVERY;

const level = () => Math.floor(score / SPEEDUP_EVERY);
const active = type => effects[type] && effects[type] > gameTime;
const feverOn = () => gameTime < feverUntil;
const evtActive = type => !!(evt && evt.phase === 'active' && evt.type === type);
function stepMs(){
  let s = Math.max(55, curStepBase * Math.pow(SPEEDUP_FACTOR, level()));
  if (active('slow')) s *= 1.6 + .15 * (save.upg.slowPower || 0);
  if (evtActive('bloom')) s *= 1.12;
  return s;
}
function addCoins(n){ const v = Math.round(n * 100) / 100; save.coins = Math.round((save.coins + v) * 100) / 100; save.stats.totalCoins = (save.stats.totalCoins || 0) + v; persist(); updateHud(false); }
function earn(n){ const v = Math.round(n); if (v){ save.coins = Math.round((save.coins + v) * 100) / 100; runCoins += v; mapStatsFor(save.map).coins += v; save.stats.totalCoins = (save.stats.totalCoins || 0) + v; } persist(); }

// ---------- количество и коллизии ----------
const occupied = (x, y) =>
  snake.some(s => s.x === x && s.y === y) || foods.some(f => Math.abs(f.x - x) < 0.75 && Math.abs(f.y - y) < 0.75) ||
  (bonus && Math.abs(bonus.x - x) < 0.75 && Math.abs(bonus.y - y) < 0.75) || (debuff && Math.abs(debuff.x - x) < 0.75 && Math.abs(debuff.y - y) < 0.75) ||
  lavaRocks.some(r => r.x === x && r.y === y) || walls.some(w => w.x === x && w.y === y) ||
  lavaDrops.some(d => d.targetY === y && Math.abs(d.x - x) < 0.6) ||
  mintPollen.some(p => p.x === x && p.y === y) ||
  (portalA && portalA.x === x && portalA.y === y) ||
  (portalB && portalB.x === x && portalB.y === y);
function freeCell(){
  for (let i = 0; i < 300; i++){
    const x = (Math.random() * COLS) | 0, y = (Math.random() * ROWS) | 0;
    if (!occupied(x, y)) return { x, y };
  }
  return null;
}
function smartFoodCell(){
  const h = snake[0];
  for (let i = 0; i < 400; i++){
    const x = (Math.random() * COLS) | 0, y = (Math.random() * ROWS) | 0;
    if (occupied(x, y)) continue;
    const dx = Math.abs(x - h.x), dy = Math.abs(y - h.y);
    if (dx <= 2 && dy <= 2) continue;
    const edge = x < 2 || x > COLS - 3 || y < 2 || y > ROWS - 3;
    if (edge && Math.random() < 0.6) continue;
    return { x, y };
  }
  return freeCell();
}
function spawnFood(){
  const p = smartFoodCell(); if (!p) return;
  const isGold = feverOn() || Math.random() < 0.06 + 0.03 * (save.upg.gold || 0);
  const f = { x: p.x, y: p.y, born: gameTime, life: foodLife(), gold: isGold };
  if (evtActive('zeroG')) zeroGVelocity(f);
  foods.push(f);
}
function foodTarget(){ const lv = level(), extra = save.upg.food || 0; const want = (lv <= 1 ? 4 : lv <= 3 ? 3 : 2) + extra; return Math.max(1, Math.min(FOOD_MAX + extra, want)); }
function ensureFood(){
  const target = foodTarget(); let guard = 0;
  while (foods.length < target && guard++ < 6){ const before = foods.length; spawnFood(); if (foods.length === before) break; }
}
function spawnBonus(){
  const p = freeCell(); if (!p) return;
  bonus = { ...p, type: BONUS_TYPES[(Math.random() * BONUS_TYPES.length) | 0], born: gameTime };
}
const DEBUFF_TYPES = ['bomb', 'growth'];
function scheduleDebuff(){ nextDebuffAt = gameTime + 5000 + Math.random() * 20000 + 4000 * (save.upg.debuffDelay || 0); }
function spawnDebuff(){
  if (debuff) return;
  const p = freeCell(); if (!p) { scheduleDebuff(); return; }
  debuff = { ...p, type: DEBUFF_TYPES[(Math.random() * DEBUFF_TYPES.length) | 0], born: gameTime, life: 8500 };
  scheduleDebuff();
}
function startFever(){
  feverUntil = gameTime + feverDur();
  for (const f of foods) f.gold = true;
  const hx = cellX(snake[0].x), hy = cellY(snake[0].y);
  floatText(hx, hy - cell * 1.6, 'Лихорадка!', '#ffd23f');
  burstAt(hx, hy, 26, '#ffd23f');
  shakeTime = 60;
  recordSound();
  updateHud(false);
}
function breakWall(idx){
  const wl = walls[idx];
  if (!wl) return;
  walls.splice(idx, 1);
  wallsLevel = Math.max(0, wallsLevel - 1);
  score += 2; runMaxScore = Math.max(runMaxScore, score);
  pop = 1;
  if (score > best && !recordAnnounced){ recordAnnounced = true; recordSound(); floatText(cellX(snake[0].x), cellY(snake[0].y) - cell * 1.4, 'Новый рекорд!', '#ffd23f'); }
  const x = cellX(wl.x), y = cellY(wl.y);
  burstAt(x, y, 16, '#e5e7eb');
  rings.push({ x, y, life: 18 });
  floatText(x, y - cell * .8, '+2', '#ffd23f');
  shakeTime = 30;
  if (soundOn) popSound();
}
function zeroGVelocity(f){
  const a = Math.random() * TAU, sp = .4 + Math.random() * .3;
  f.vx = Math.cos(a) * sp; f.vy = Math.sin(a) * sp;
  if (Math.abs(f.vx) < .12) f.vx = f.vx < 0 ? -.18 : .18;
  if (Math.abs(f.vy) < .12) f.vy = f.vy < 0 ? -.18 : .18;
}
function driftFoods(dt){
  if (!evtActive('zeroG')) return;
  const s = dt / 1000;
  for (const f of foods){
    if (typeof f.vx !== 'number') zeroGVelocity(f);
    f.x += f.vx * s; f.y += f.vy * s;
    if (f.x < 0){ f.x = 0; f.vx = Math.abs(f.vx); }
    else if (f.x > COLS - 1){ f.x = COLS - 1; f.vx = -Math.abs(f.vx); }
    if (f.y < 0){ f.y = 0; f.vy = Math.abs(f.vy); }
    else if (f.y > ROWS - 1){ f.y = ROWS - 1; f.vy = -Math.abs(f.vy); }
  }
}
function shiftBlocked(x, y, selfFood, selfBonus){
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return true;
  if (snake.some(s => s.x === x && s.y === y)) return true;
  if (walls.some(w => w.x === x && w.y === y)) return true;
  if (lavaRocks.some(r => r.x === x && r.y === y)) return true;
  if (lavaDrops.some(d => d.targetY === y && Math.abs(d.x - x) < .6)) return true;
  if (mintPollen.some(p => p.x === x && p.y === y)) return true;
  if ((portalA && portalA.x === x && portalA.y === y) || (portalB && portalB.x === x && portalB.y === y)) return true;
  if (debuff && Math.abs(debuff.x - x) < .75 && Math.abs(debuff.y - y) < .75) return true;
  if (foods.some(o => o !== selfFood && Math.abs(o.x - x) < .75 && Math.abs(o.y - y) < .75)) return true;
  if (bonus && bonus !== selfBonus && Math.abs(bonus.x - x) < .75 && Math.abs(bonus.y - y) < .75) return true;
  return false;
}
function shiftFoodsBy(d){
  for (const f of foods){
    const tx = Math.round(f.x) + d.x, ty = Math.round(f.y) + d.y;
    if (!shiftBlocked(tx, ty, f, null)){ f.x = tx; f.y = ty; }
  }
  if (bonus){
    const tx = bonus.x + d.x, ty = bonus.y + d.y;
    if (!shiftBlocked(tx, ty, null, bonus)){ bonus.x = tx; bonus.y = ty; }
  }
}
function eventOnTick(){
  if (!evt || evt.phase !== 'active') return;
  if (evt.type === 'flush'){
    evt.moves = (evt.moves || 0) + 1;
    if (evt.moves % 3 === 0) shiftFoodsBy(evt.dir);
  }
}
function startEventWarn(){
  const def = MAP_EVENTS[save.map];
  if (!def) return;
  const e = { map: save.map, type: def.id, phase: 'warn', startAt: nextEventAt, endAt: nextEventAt + EVENT_DUR };
  if (e.type === 'flush') e.dir = SEWER_DIRS[(Math.random() * SEWER_DIRS.length) | 0];
  if (e.type === 'heatwave'){
    let top = Math.random() < 0.5;
    const h = snake && snake[0];
    if (h){
      if (top && h.y <= 1) top = false;
      else if (!top && h.y >= ROWS - 2) top = true;
    }
    e.rows = top ? [0, 1] : [ROWS - 2, ROWS - 1];
  }
  evt = e;
}
function startEventActive(e){
  const def = MAP_EVENTS[e.map];
  if (e.type === 'zeroG'){
    for (const f of foods) zeroGVelocity(f);
  } else if (e.type === 'bloom'){
    let guard = 0;
    while (mintPollen.length < MINT_POLLEN_MAX && guard++ < 8){
      const p = freeCell();
      if (!p) break;
      mintPollen.push({ x: p.x, y: p.y, born: gameTime, life: pollenLifeMs() });
    }
    spawnFood(); spawnFood();
  } else if (e.type === 'heatwave'){
    const h = snake && snake[0];
    const exit = portalRide ? portalRide.to : (portalEmerge ? portalEmerge : null);
    const headY = h ? h.y : (exit ? exit.y : -1);
    if ((h && e.rows.includes(h.y)) || (exit && e.rows.includes(exit.y))) e.rows = e.rows[0] === 0 ? [ROWS - 2, ROWS - 1] : [0, 1];
  } else if (e.type === 'flush'){
    e.moves = 0;
  }
  if (def){
    floatText(ox + cell * COLS / 2, oy + cell * 2, def.name + '!', def.color);
    if (soundOn) levelUpSound();
  }
  updateHud(false);
}
function endEventActive(e){
  if (e.type === 'zeroG'){
    for (const f of foods){
      delete f.vx; delete f.vy;
      const rx = Math.round(f.x), ry = Math.round(f.y);
      f.x = rx; f.y = ry;
      const blocked = walls.some(w => w.x === rx && w.y === ry) ||
                      lavaRocks.some(r => r.x === rx && r.y === ry) ||
                      (portalA && portalA.x === rx && portalA.y === ry) ||
                      (portalB && portalB.x === rx && portalB.y === ry) ||
                      lavaDrops.some(d => d.targetY === ry && Math.abs(d.x - rx) < 0.6);
      if (blocked){
        const p = freeCell();
        if (p){ f.x = p.x; f.y = p.y; }
      }
    }
  }
}
function updateEvents(){
  if (evt){
    if (evt.phase === 'warn' && gameTime >= evt.startAt){
      evt.phase = 'active';
      startEventActive(evt);
    } else if (evt.phase === 'active' && gameTime >= evt.endAt){
      endEventActive(evt);
      evt = null;
      nextEventAt += EVENT_EVERY;
    }
  } else if (gameTime >= nextEventAt - EVENT_WARN){
    startEventWarn();
  }
}

function setupMap(){
  portalBorn = gameTime;
  portalA = portalB = null; mintPollen = []; lavaRocks = []; lavaDrops = []; walls = []; wallsLevel = 0;
  const m = MAPS.find(x => x.id === save.map) || MAPS[0];
  const cx = Math.floor(COLS / 2), cy = Math.floor(ROWS / 2);
  const farCell = () => { for (let i = 0; i < 80; i++){ const p = freeCell(); if (p && Math.hypot(p.x - cx, p.y - cy) >= 3) return p; } return null; };
  if (m.id === 'space'){
    const PORTAL_MIN_DIST = 5;
    const used = [];
    for (let i = 0; i < 200 && used.length < 2; i++){
      const p = freeCell(); if (!p) break;
      if (Math.hypot(p.x - cx, p.y - cy) < 3) continue;
      if (used.some(u => Math.hypot(u.x - p.x, u.y - p.y) < PORTAL_MIN_DIST)) continue;
      used.push(p);
    }
    if (used.length < 2){
      used.length = 0;
      const pool = [];
      for (let i = 0; i < 60; i++){ const p = freeCell(); if (p && Math.hypot(p.x - cx, p.y - cy) >= 3) pool.push(p); }
      let bestD = -1, bestPair = null;
      for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++){
        const d = Math.hypot(pool[i].x - pool[j].x, pool[i].y - pool[j].y);
        if (d > bestD){ bestD = d; bestPair = [pool[i], pool[j]]; }
      }
      if (bestPair) used.push(bestPair[0], bestPair[1]);
    }
    if (used.length >= 2){ portalA = used[0]; portalB = used[1]; }
  } else if (m.id === 'lava'){
    for (let i = 0; i < 80 && lavaRocks.length < 2; i++){
      const p = farCell(); if (!p) break;
      if (!lavaRocks.some(r => r.x === p.x && r.y === p.y)) lavaRocks.push({ x: p.x, y: p.y, born: gameTime });
    }
  }
}
function lavaDropSpot(){
  const cx = Math.floor(COLS / 2), cy = Math.floor(ROWS / 2);
  for (let i = 0; i < 80; i++){
    const x = (Math.random() * COLS) | 0, y = (Math.random() * ROWS) | 0;
    if (lavaRocks.some(r => r.x === x && r.y === y)) continue;
    if (walls.some(w => w.x === x && w.y === y)) continue;
    if (lavaDrops.some(d => d.targetY === y && Math.abs(d.x - x) <= 1)) continue;
    if (foods.some(f => Math.abs(f.x - x) < 0.75 && Math.abs(f.y - y) < 0.75)) continue;
    if (bonus && Math.abs(bonus.x - x) < 0.75 && Math.abs(bonus.y - y) < 0.75) continue;
    if (debuff && Math.abs(debuff.x - x) < 0.75 && Math.abs(debuff.y - y) < 0.75) continue;
    if (mintPollen.some(p => p.x === x && p.y === y)) continue;
    if ((portalA && portalA.x === x && portalA.y === y) || (portalB && portalB.x === x && portalB.y === y)) continue;
    if (snake.some(sg => sg.x === x && sg.y === y)) continue;
    if (snake.some(sg => Math.abs(sg.x - x) <= 1 && sg.y === y)) continue;
    if (Math.hypot(x - cx, y - cy) < 3) continue;
    return { x, y };
  }
  return null;
}
function maybeSpawnPollen(){
  if (save.map !== 'mint') return;
  if (Math.random() < 0.09 && mintPollen.length < MINT_POLLEN_MAX){
    const p = freeCell();
    if (p) mintPollen.push({ x: p.x, y: p.y, born: gameTime, life: pollenLifeMs() });
  }
}
function collectPollen(head){
  if (save.map !== 'mint' || !mintPollen.length) return;
  for (let i = mintPollen.length - 1; i >= 0; i--){
    const p = mintPollen[i];
    if (inHeadReach(p.x, p.y, head.x, head.y)){
      mintPollen.splice(i, 1);
      const gain = 2 + (save.upg.pollen || 0) + (evtActive('bloom') ? 1 : 0);
      save.stats.pollen = (save.stats.pollen || 0) + 1;
      mapStatsFor(save.map).pollen++;
      adjustSkill('reaction', 1);
      earn(gain);
      floatText(cellX(head.x), cellY(head.y) - cell * .7, '+' + gain + ' ' + ICONS.coin, '#a3e635');
      if (soundOn) popSound();
    }
  }
}

function reset(){
  const cx = Math.floor(COLS / 2), cy = Math.floor(ROWS / 2);
  snake = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }];
  prev = snake.map(s => ({ ...s }));
  dir = { x: 1, y: 0 }; queue = []; score = 0; runMaxScore = 0; parts = []; rings = []; texts = []; trail = []; headAng = Math.atan2(dir.y, dir.x);
  debuffsAtRunStart = save.stats.debuffs || 0;
  walls = []; wallsLevel = 0;
  comboUntil = 0; feverUntil = 0; feverWasOn = false; evt = null; nextEventAt = EVENT_EVERY; trailEmitMs = 0; pollenMs = 0;
  foods = []; bonus = null; debuff = null; growPending = 0; effects = {}; effDur = {}; collected = 0; lastLevel = 0; newRecord = false; save.stats.combo = 0; lastSaveAt = 0; recordAnnounced = false; deathSoundPlayed = false; runCoins = 0; runTime = 0; survivalBonusTimer = 0; portalRide = null; portalEmerge = null; portalCooldown = 0; dieTimer = 0; lavaDrops = []; lavaDropTimer = 0;
  for (const k in pills){ pills[k].el.remove(); } pills = {};
  gameTime = 0; nextSpawn = Math.max(600, 1800 - 300 * (save.upg.foodFast || 0)); nextBonusAt = bonusEvery(); nextDebuffAt = 5000 + Math.random() * 20000 + 4000 * (save.upg.debuffDelay || 0); curStepBase = Math.max(55, (devStepBase || 160) - (save.upg.speed === 1 ? 20 : save.upg.speed === 2 ? 40 : 0)); curStep = curStepBase;
  setupMap();
  applyCosmetics(); applyMap(); ensureFood(); updateHud(false); updateComboUi();
}
function setDir(nx, ny){
  const ref = queue.length ? queue[queue.length - 1] : dir;
  if ((ref.x === -nx && ref.y === -ny) || (ref.x === nx && ref.y === ny)) return;
  if (queue.length < 3) queue.push({ x: nx, y: ny });
}
function start(){
  clickSound();
  runBestAtStart = best;
  reset(); state = 'play'; acc = 0;
  save.stats.games++; mapStatsFor(save.map).runs++; persist();
  if (startShield() > 0) startEffect('shield', startShield());
  setNav('game'); ui();
  burstAt(cellX(snake[0].x), cellY(snake[0].y), 15, '#fff');
  shakeTime = 40;
}


function startEffect(type, dur){
  effects[type] = gameTime + dur; effDur[type] = dur;
  if (!pills[type]){
    const def = BONUS[type];
    const el = document.createElement('div'); el.className = 'pill';
    el.innerHTML = `<b style="background:${def.color}"></b>${def.name}<u style="background:${def.color}"></u>`;
    fxEl.appendChild(el);
    pills[type] = { el, bar: el.querySelector('u') };
  }
}
function applyBonus(b){
  const def = BONUS[b.type];
  collected++; save.stats.bonuses++; adjustSkill('reaction', 2); persist(); earn(3);
  floatText(cellX(b.x), cellY(b.y) - cell, def.name, def.color);
  burstAt(cellX(b.x), cellY(b.y), 20, def.color);
  shakeTime = 40;
  if (soundOn) popSound();
  if (b.type === 'shrink'){
    const cut = Math.min(4 + 2 * (save.upg.shrink || 0), snake.length - 3);
    if (cut > 0) snake.splice(snake.length - cut, cut);
    save.stats.shrink = (save.stats.shrink || 0) + 1;
    persist();
  } else {
    const extra = b.type === 'shield' ? 1200 * (save.upg.shieldTime || 0) : 0;
    startEffect(b.type, (def.dur + extra) * durMult());
  }
  try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
}
function burstAt(x, y, n, color){
  for (let i = 0; i < n; i++){
    const a = Math.random() * TAU, s = 0.5 + Math.random() * 3.5;
    const life = 20 + Math.random() * 25;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life, maxLife: life, color, size: 1.5 + Math.random() * 2 });
  }
}

function grantDeathXp(){
  const gain = Math.max(5, score + collected * 4);
  save.stats.xp = (save.stats.xp || 0) + gain;
}
function triggerDeath(){
  if (state === 'dying' || state === 'dead') return;
  state = 'dying';
  showDeathFlash();
  queue = [];
  effects = {}; effDur = {}; portalEmerge = null;
  for (const k in pills){ pills[k].el.remove(); } pills = {};
  if (fxEl) fxEl.querySelectorAll('.pill').forEach(el => el.remove());
  save.stats.combo = 0;
  feverUntil = 0; feverWasOn = false; comboUntil = 0; evt = null;
  if (!Array.isArray(save.stats.lastScores)) save.stats.lastScores = [];
  save.stats.lastScores.push(score);
  if (save.stats.lastScores.length > 15) save.stats.lastScores = save.stats.lastScores.slice(-15);
  newRecord = score > runBestAtStart;
  if (newRecord){ best = score; try { localStorage.setItem('tsnake_best', best); } catch (e) {} recordAnnounced = true; }
  if ((save.stats.debuffs || 0) === debuffsAtRunStart) save.stats.cleanRuns = (save.stats.cleanRuns || 0) + 1;
  save.stats.bestTime = Math.max(save.stats.bestTime || 0, Math.floor((runTime||0)/1000));
  const curMap = save.map || 'sewer';
  const mst = mapStatsFor(curMap);
  const runSecs = Math.floor((runTime || 0) / 1000);
  mst.deaths++; mst.totalScore += score; mst.bestScore = Math.max(mst.bestScore || 0, score);
  mst.bestTime = Math.max(mst.bestTime || 0, runSecs); mst.totalTime += runSecs;
  grantDeathXp();
  save.stats.bestRunScore = Math.max(save.stats.bestRunScore || 0, score);
  if (score > (save.bestByMap[curMap] || 0)) save.bestByMap[curMap] = score;
  try { localStorage.setItem('tsnake_best', String(Math.max(best || 0, score))); } catch (e) {}
  adjustSkill('luck', -15);
  persist();
  dir = { x: -dir.x, y: -dir.y };
  shakeTime = 120; recoil = 1;
  if (!deathSoundPlayed){ deathSoundPlayed = true; deathSound(); try { navigator.vibrate && navigator.vibrate([60,40,100]); } catch(e){} }
  for (const seg of snake){
    const cx = cellX(seg.x), cy = cellY(seg.y);
    burstAt(cx, cy, 8, '#fff');
  }
  updateHud(false);
  ui();
}

function addWallsForLevel(lv){
  const want = Math.max(0, Math.min(8, Math.floor(lv / 2)) - (save.upg.walls || 0));
  const h0 = snake[0], course = new Set();
  for (let k = 1; k <= 6; k++){
    const cx = h0.x + dir.x * k, cy = h0.y + dir.y * k;
    if (cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS) course.add(cx + ',' + cy);
  }
  while (wallsLevel < want){
    let placed = false;
    for (let i = 0; i < 60; i++){
      const x = (Math.random() * COLS) | 0, y = (Math.random() * ROWS) | 0;
      if (Math.hypot(x - h0.x, y - h0.y) < 3) continue;
      if (course.has(x + ',' + y)) continue;
      if (walls.some(w => w.x === x && w.y === y)) continue;
      if (occupied(x, y)) continue;
      if (lavaDrops.some(d => d.targetY === y && Math.abs(d.x - x) <= 1)) continue;
      walls.push({ x, y, born: gameTime }); wallsLevel++; placed = true; break;
    }
    if (!placed){ wallsLevel = want; break; }
  }
}

function lavaStrike(x, y){
  if (active('shield')) return false;
  mapStatsFor(save.map).lavaHits++;
  const lvl = save.upg.lava || 0;
  if (lvl > 0){
    const ri = lavaRocks.findIndex(r => r.x === x && r.y === y);
    if (ri >= 0) lavaRocks.splice(ri, 1);
    queue = [];
    recoil = 1; shakeTime = 120;
    startEffect('shield', 2500 + 1500 * lvl);
    floatText(cellX(x), cellY(y) - cell, 'Щит!', '#4cc9f0');
    burstAt(cellX(x), cellY(y), 18, '#ff6b35');
    if (soundOn) lavaSound();
    adjustSkill('luck', -15);
    persist();
    updateHud(false);
    return false;
  }
  triggerDeath();
  return true;
}
function trackNearMisses(head){
  let changed = false;
  const near = (x, y) => Math.abs(x - head.x) + Math.abs(y - head.y) === 1;
  for (const f of foods){
    if (f.missed || f.born >= gameTime) continue;
    if (Math.abs(f.x - Math.round(f.x)) > 0.01 || Math.abs(f.y - Math.round(f.y)) > 0.01) continue;
    if (near(Math.round(f.x), Math.round(f.y))){ f.missed = true; changed = adjustSkill('reaction', -3) || changed; }
  }
  if (bonus && !bonus.missed && !(bonus.born >= gameTime) && near(bonus.x, bonus.y)){
    bonus.missed = true; changed = adjustSkill('reaction', -3) || changed;
  }
  for (const p of mintPollen){
    if (p.missed || p.born >= gameTime) continue;
    if (near(p.x, p.y)){ p.missed = true; changed = adjustSkill('reaction', -3) || changed; }
  }
  for (const w of walls){
    if (w.luckSeen || w.born >= gameTime) continue;
    if (near(w.x, w.y)){ w.luckSeen = true; changed = adjustSkill('luck', 3) || changed; }
  }
  for (const r of lavaRocks){
    if (r.luckSeen || r.born >= gameTime) continue;
    if (near(r.x, r.y)){ r.luckSeen = true; changed = adjustSkill('luck', 3) || changed; }
  }
  for (const d of lavaDrops){
    if (d.luckSeen || d.born >= gameTime) continue;
    if (near(d.x, d.targetY)){ d.luckSeen = true; changed = adjustSkill('luck', 3) || changed; }
  }
  if (debuff && !debuff.luckSeen && !(debuff.born >= gameTime) && near(debuff.x, debuff.y)){
    debuff.luckSeen = true; changed = adjustSkill('luck', 3) || changed;
  }
  if (changed) persist();
}

function tick(){
  if (portalCooldown > 0) portalCooldown--;
  if (queue.length) dir = queue.shift();

  // ---------- порталы: труба ----------
  if (portalRide){
    const r = portalRide;
    if (r.route.length < 64) r.route.push(r.to.x + ',' + r.to.y);
    if (gameTime >= r.endAt){
      const to = r.to, v = r.dir, L = Math.max(snake.length, r.totalLen || 0);
      // наружу выходит только голова, остальное тело выползает из портала по мере движения
      const exitWall = walls.findIndex(w => w.x === to.x && w.y === to.y);
      const exitLava = lavaRocks.some(rk => rk.x === to.x && rk.y === to.y);
      // волна жара: выход в закрытый лавой ряд работает как вход в лаву
      if (evtActive('heatwave') && evt.rows.includes(to.y) && lavaStrike(to.x, to.y)) return;
      if ((exitWall >= 0 || exitLava) && !active('shield')){
        if (exitWall >= 0 && !exitLava && feverOn()){
          walls.splice(exitWall, 1); wallsLevel = Math.max(0, wallsLevel - 1);
          score += 2; runMaxScore = Math.max(runMaxScore, score); pop = 1;
          burstAt(cellX(to.x), cellY(to.y), 16, '#e5e7eb');
          floatText(cellX(to.x), cellY(to.y) - cell * .8, '+2', '#ffd23f');
          if (soundOn) popSound();
        } else {
          triggerDeath();
          return;
        }
      }
      snake = [{ x: to.x, y: to.y }];
      dir = { x: v.x, y: v.y };
      queue = [];
      prev = [{ x: to.x, y: to.y }];
      acc = 0;
      portalRide = null;
      portalEmerge = L > 1 ? { x: to.x, y: to.y, start: gameTime, remaining: L - 1, total: L - 1 } : null;
      portalCooldown = Math.max(1, PORTAL_COOLDOWN - 2 * (save.upg.portalCd || 0));
      burstAt(cellX(to.x), cellY(to.y), 16, r.color);
      if (soundOn) popSound();
      return;
    }
    return;
  }

  const shield = active('shield');
  const wrapSpace = evtActive('zeroG');
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
  const outside = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS;
  if ((shield || wrapSpace) && outside){ head.x = (head.x + COLS) % COLS; head.y = (head.y + ROWS) % ROWS; }

  // вход в портал — запускаем трубу
  if (portalCooldown <= 0 && portalA && portalB){
    const onA = head.x === portalA.x && head.y === portalA.y;
    const onB = head.x === portalB.x && head.y === portalB.y;
    if (onA || onB){
      const from = onA ? portalA : portalB;
      const to = onA ? portalB : portalA;
      const totalLen = snake.length + ((portalEmerge && portalEmerge.remaining > 0) ? portalEmerge.remaining : 0);
      portalEmerge = null;
      const upPortal = save.upg.portal || 0;
      if (upPortal > 0){
        snake.unshift(head);
        snake.pop();
        earn(upPortal + 1);
        floatText(cellX(head.x), cellY(head.y) - cell, '+' + (upPortal + 1) + ' ' + ICONS.coin, '#4cc9f0');
      }
      portalRide = {
        from: { x: from.x, y: from.y },
        to: { x: to.x, y: to.y },
        dir: { x: dir.x, y: dir.y },
        color: from === portalA ? '#4cc9f0' : '#a78bfa',
        startedAt: gameTime,
        travel: { x: to.x, y: to.y },
        route: [],
        totalLen,
        endAt: gameTime + Math.min(1400, 420 + totalLen * 22)
      };
      portalSound();
      save.stats.portals = (save.stats.portals || 0) + 1;
      mapStatsFor(save.map).portals++;
      persist();
      burstAt(cellX(from.x), cellY(from.y), 14, portalRide.color);
      return;
    }
  }

  const waveHit = evtActive('heatwave') && evt.rows && evt.rows.includes(head.y);
  const lavaHit = waveHit || lavaRocks.some(r => r.x === head.x && r.y === head.y);
  const wallIdx = walls.findIndex(w => w.x === head.x && w.y === head.y);
  if (!shield && !wrapSpace && outside){ triggerDeath(); return; }
  if (wallIdx >= 0 && !shield){
    if (feverOn()) breakWall(wallIdx);
    else { triggerDeath(); return; }
  }
  if (!shield && lavaHit){ lavaStrike(head.x, head.y); return; }

  const prevHead = snake[0];
  const eatenFoods = foods.filter(f => inHeadReach(Math.round(f.x), Math.round(f.y), head.x, head.y) || (Math.abs(f.x - head.x) < 0.75 && Math.abs(f.y - head.y) < 0.75) || (f.snapped && Math.abs(f.x - prevHead.x) < 0.6 && Math.abs(f.y - prevHead.y) < 0.6));
  const eat = eatenFoods.length > 0;
  // хвост уходит с клетки только если не растём: при growPending или выползании из портала хвост остаётся
  const tailStays = !eat && (growPending > 0 || (portalEmerge && portalEmerge.remaining > 0));
  const body = (eat || tailStays) ? snake : snake.slice(0, -1);
  const hitIdx = body.findIndex(s => s.x === head.x && s.y === head.y);
  if (hitIdx >= 0){
    if (!shield){ triggerDeath(); return; }
    // щит: голова проходит сквозь тело — отрезаем пересечённый хвост, иначе клетки дублируются и остаются после окончания щита
    snake.splice(hitIdx);
  }
  collectPollen(head);
  prev = snake.map(s => ({ ...s }));
  snake.unshift(head);
  if (eat){
    if (eatenFoods.length > 1) growPending += eatenFoods.length - 1;
    for (const f of eatenFoods){
      const fGold = !!f.gold;
      const baseGain = fGold ? ((save.upg.gold || 0) >= 1 ? 3 : 2) : 1;
      const gain = active('x2') ? baseGain * 2 : baseGain;
      score += gain; runMaxScore = Math.max(runMaxScore, score); pop = 1;
      if (score > best && !recordAnnounced){ recordAnnounced = true; recordSound(); floatText(cellX(snake[0].x), cellY(snake[0].y) - cell * 1.4, 'Новый рекорд!', '#ffd23f'); }
      save.stats.food++;
      save.stats.combo = (save.stats.combo || 0) + 1;
      save.stats.bestCombo = Math.max(save.stats.bestCombo || 0, save.stats.combo);
      comboUntil = gameTime + comboWindow();
      if (save.stats.combo >= feverComboNeed() && !feverOn()) startFever();
      if (feverOn()) feverUntil = Math.min(feverUntil + FEVER_EXTEND, gameTime + feverDur());
      if (fGold) save.stats.gold = (save.stats.gold || 0) + 1;
      adjustSkill('reaction', 1);
      mapStatsFor(save.map).food++;
      earn(gain * 2 * coinMult() + (fGold ? (save.upg.goldCoin || 0) : 0));
      if (evtActive('bloom')) earn(1);
      const x = cellX(f.x), y = cellY(f.y);
      if (!lowFX) rings.push({ x, y, life: 30, max: 30, color: fGold ? '#ffd23f' : '#ffffff', light: true });
      burstAt(x, y, 16, fGold ? '#ffd23f' : '#fff');
      floatText(x, y - cell * .8, '+' + gain, fGold ? '#ffd23f' : '#fff');
    }
    foods = foods.filter(f => !eatenFoods.includes(f));
    save.stats.bestRunScore = Math.max(save.stats.bestRunScore || 0, score);
    persist();
    ensureFood();
    if (soundOn) popSound();
  } else if (growPending > 0) growPending--;
  else if (portalEmerge && portalEmerge.remaining > 0) portalEmerge.remaining--;
  else snake.pop();

  if (bonus && inHeadReach(bonus.x, bonus.y, head.x, head.y)){ applyBonus(bonus); bonus = null; }
  if (debuff && inHeadReach(debuff.x, debuff.y, head.x, head.y)){
    const d = debuff; debuff = null; save.stats.debuffs++; mapStatsFor(save.map).debuffs++; adjustSkill('luck', -10); persist();
    if (d.type === 'bomb'){
      score = Math.max(0, score - 3);
      floatText(cellX(d.x), cellY(d.y) - cell, '−3 очка', '#ff7272');
      burstAt(cellX(d.x), cellY(d.y), 16, '#ff5555');
    } else {
      growPending += 4;
      floatText(cellX(d.x), cellY(d.y) - cell, 'Длиннее!', '#ff9b72');
      burstAt(cellX(d.x), cellY(d.y), 14, '#ff9b72');
    }
    updateHud(false); scheduleDebuff();
  }

  trackNearMisses(head);

  if (score >= nextBonusAt){ nextBonusAt += bonusEvery(); spawnBonus(); }
  const lv = level();
  if (lv !== lastLevel){
    const levelUp = lv > lastLevel;
    lastLevel = lv;
    if (levelUp){
      lvlEl.animate([{ color: '#fff', transform: 'scale(1.35)' }, { color: 'rgba(255,255,255,.45)', transform: 'scale(1)' }], { duration: 600 });
      floatText(ox + cell * COLS / 2, oy + cell * 1.2, 'Скорость ' + (lv + 1), '#fff');
      levelUpSound();
      addWallsForLevel(lv + 1);
    }
  }
  if (portalEmerge && portalEmerge.remaining <= 0) portalEmerge = null;
  eventOnTick();
  updateHud(eat);
}

// Обновление состояния игры за кадр (вызывается из main.js)
function updateFrame(dt){
  let e = 1;
  if (state === 'play'){
    gameTime += dt;
    runTime += dt;
    save.stats.time = (save.stats.time || 0) + dt;
    survivalBonusTimer += dt;
    if ((save.stats.combo || 0) >= 1 && gameTime >= comboUntil){
      save.stats.combo = 0;
      updateHud(false);
    }
    if (feverOn() !== feverWasOn){ feverWasOn = feverOn(); updateHud(false); }
    updateComboUi();
    updateEvents();
    if (survivalBonusTimer >= 30000){
      survivalBonusTimer -= 30000;
      const bonusCoins = 10 + Math.floor(save.stats.combo / 2) * 5 + 4 * (save.upg.survival || 0);
      save.coins += bonusCoins;
      runCoins += bonusCoins;
      mapStatsFor(save.map).coins += bonusCoins;
      save.stats.totalCoins = (save.stats.totalCoins || 0) + bonusCoins;
      persist();
      const hx = cellX(snake[0].x), hy = cellY(snake[0].y);
      floatText(hx, hy - cell, '+' + bonusCoins + ' ' + ICONS.coin, '#d4a017');
      burstAt(hx, hy, 20, '#d4a017');
      shakeTime = 30;
      if (soundOn) popSound();
      updateHud(false);
      try { navigator.vibrate && navigator.vibrate(20); } catch(e){}
    }

    // ---------- лавовые капли ----------
    if (save.map === 'lava'){
      lavaDropTimer += dt;
      if (lavaDropTimer >= LAVA_EVERY + 1500 * (save.upg.lavaCalm || 0)){
        lavaDropTimer = 0;
        const room = Math.max(0, LAVA_MAX_DROPS - lavaDrops.length);
        const count = Math.min(room, 1 + Math.floor(Math.random() * LAVA_MAX_DROPS));
        for (let i = 0; i < count; i++){
          const p = lavaDropSpot();
          if (!p) continue;
          const dropX = p.x, targetY = p.y;
          const fallTime = LAVA_WARN + (Math.random() * 250 + 350);
          lavaDrops.push({ x: dropX, y: targetY - LAVA_FALL * fallTime / 1000, targetY, born: gameTime, impactAt: gameTime + fallTime });
        }
        if (lavaDrops.length) lavaSound();
      }
      for (let i = lavaDrops.length - 1; i >= 0; i--){
        const d = lavaDrops[i];
        const left = d.impactAt - gameTime;
        if (left <= 0){
          const gx = d.x, gy = d.targetY;
          if (!lavaRocks.some(r => r.x === gx && r.y === gy)){
            lavaRocks.push({ x: gx, y: gy, born: gameTime });
            lavaSound();
            shakeTime = 20;
            floatText(cellX(gx), cellY(gy) - cell * .5, 'Капля!', '#ff6b35');
            if (!portalRide && snake && snake[0] && snake[0].x === gx && snake[0].y === gy && state === 'play'){
              lavaStrike(gx, gy);
            }
          }
          lavaDrops.splice(i, 1);
          if (state !== 'play') break;
          continue;
        }
        d.y = d.targetY - LAVA_FALL * left / 1000;
      }
    }

    // очистка старой лавы
    const now = gameTime;
    for (let i = lavaRocks.length - 1; i >= 0; i--){
      if (now - lavaRocks[i].born >= LAVA_ROCK_LIFE){
        lavaRocks.splice(i, 1);
      }
    }

    for (let i = foods.length - 1; i >= 0; i--) if (gameTime - foods[i].born >= foods[i].life) foods.splice(i, 1);
    ensureFood();
    if (foods.length < FOOD_MAX + (save.upg.food || 0) && gameTime >= nextSpawn){ spawnFood(); nextSpawn = gameTime + foodSpawnDelay() + Math.random() * 2000; }
    if (bonus && gameTime - bonus.born >= BONUS_LIFE) bonus = null;
    if (debuff && gameTime - debuff.born >= debuff.life){ debuff = null; scheduleDebuff(); }
    if (!debuff && gameTime >= nextDebuffAt) spawnDebuff();
    for (let i = mintPollen.length - 1; i >= 0; i--) if (gameTime - mintPollen[i].born >= mintPollen[i].life) mintPollen.splice(i, 1);

    for (const k in effects){
      const left = effects[k] - gameTime;
      if (left <= 0){ delete effects[k]; if (pills[k]){ pills[k].el.remove(); delete pills[k]; } }
      else if (pills[k]){
        pills[k].bar.style.width = (left / effDur[k] * 100) + '%';
        pills[k].el.style.opacity = left < 1500 ? (Math.floor(left / 120) % 2 ? .35 : 1) : 1;
      }
    }

    driftFoods(dt);

    // ---------- магнит: постоянная скорость независимо от FPS и уровня ----------
    const mg = save.upg.magnet || 0;
    if (mg > 0 && snake && snake[0]){
      const magRange = mg >= 2 ? 9 : 6;
      const hd = snake[0];
      const sp = magnetSpeed() * dt / 1000;
      for (const f of foods){
        const dx = hd.x - f.x, dy = hd.y - f.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= magRange && (dx || dy)){
          const nx = f.x + Math.sign(dx) * Math.min(Math.abs(dx), sp);
          const ny = f.y + Math.sign(dy) * Math.min(Math.abs(dy), sp);
          f.x = Math.max(0, Math.min(COLS - 1, nx));
          f.y = Math.max(0, Math.min(ROWS - 1, ny));
          if (Math.abs(hd.x - f.x) < 0.6 && Math.abs(hd.y - f.y) < 0.6 && !f.snapped){ f.x = hd.x; f.y = hd.y; f.snapped = true; }
          else if (f.snapped && (Math.abs(hd.x - f.x) > 0.8 || Math.abs(hd.y - f.y) > 0.8)) f.snapped = false;
        }
      }
    }

    acc += dt * (queue.length ? RUSH : 1);
    while (acc >= curStep && state === 'play'){ acc -= curStep; tick(); curStep = stepMs(); }
    e = state === 'play' ? Math.min(1, acc / curStep) : 1;

    trailEmitMs += dt;
    if (trailEmitMs >= 40){ emitTrail(); trailEmitMs = 0; }

    pollenMs += dt;
    if (pollenMs >= 500){ maybeSpawnPollen(); pollenMs = 0; }
  }
  if (state === 'play'){
    lastSaveAt += dt;
    if (lastSaveAt >= 2000){ lastSaveAt = 0; save.stats.bestRunScore = Math.max(save.stats.bestRunScore || 0, score); syncBest(); persist(); }
  }
  if (state === 'dying'){
    dieTimer += dt;
    if (dieTimer >= 500){
      state = 'dead';
      dieTimer = 0;
      deathUiAt = performance.now();
      ui();
    }
  }
  return e;
}

