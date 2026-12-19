// Ядро: DOM-ссылки, сохранение, состояние, косметика, утилиты

const c = document.getElementById('c'), ctx = c.getContext('2d');
const $ = id => document.getElementById(id);

const boardEl = $('board'), overlay = $('overlay'), hudEl = $('hud'), fxEl = $('fx');
const scoreEl = $('score'), lvlEl = $('lvl'), recEl = $('rec'), lenEl = $('len'), bonEl = $('bon'), coinsChip = $('coinsChip'), chipRec = $('rec').parentNode;
const PAD = 10, TAU = Math.PI * 2;
const DEV_TOOLS = false; // dev-панель и читы; true только для разработки
let COLS = 15, ROWS = 20, FOOD_MAX = 3, BONUS_EVERY = 10;
let devStepBase = 0, shakeAmp = 6;

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const clampNum = (v, lo, hi, d = 0) => {
  let n = d;
  if (typeof v === 'number' && Number.isFinite(v)) n = v;
  else if (typeof v === 'string' && v.trim() !== ''){ const x = Number(v); if (Number.isFinite(x)) n = x; }
  return Math.min(hi, Math.max(lo, n));
};
const clampInt = (v, lo, hi, d = 0) => Math.floor(clampNum(v, lo, hi, d));
const freshSave = () => ({ coins: 0, owned: { trail: ['none'], skin: ['mono'], size: ['s1'] },
  eq: { trail: 'none', skin: 'mono', size: 's1' }, upg: { dur: 0, life: 0, coin: 0, start: 0, bonus: 0, magnet: 0, gold: 0, pollen: 0, portal: 0, lava: 0, shrink: 0, speed: 0 },
  stats: { games: 0, food: 0, bonuses: 0, debuffs: 0, xp: 0, bestRunScore: 0, lastScores: [], pollen: 0, portals: 0, gold: 0, time: 0, shrink: 0, combo: 0, cleanRuns: 0, bestTime: 0, bestCombo: 0, luck: 0, reaction: 0, totalCoins: 0 }, nickname: 'Игрок', map: 'sewer', ownedMaps: ['sewer'], quests: {}, ui: { shopOpen: false, tab: 'trail', panelPage: 'game', theme: 'white' }, bestByMap: {}, mapStats: {}, daily: { lastVisit: 0, streak: 0 }, achievements: {} });
function normalizeSave(raw){
  raw = isObj(raw) ? raw : {};
  const f = freshSave();
  f.coins = Math.round(clampNum(raw.coins, 0, 1e12, 0) * 100) / 100;
  const ownedRaw = isObj(raw.owned) ? raw.owned : {};
  const eqRaw = isObj(raw.eq) ? raw.eq : {};
  for (const k of ['trail', 'skin', 'size']){
    const allowed = CATS[k].map(x => x.id);
    const arr = Array.isArray(ownedRaw[k]) ? ownedRaw[k] : [];
    f.owned[k] = [...new Set([...f.owned[k], ...arr.filter(id => typeof id === 'string' && allowed.includes(id))])];
    const wanted = typeof eqRaw[k] === 'string' && allowed.includes(eqRaw[k]) && f.owned[k].includes(eqRaw[k]) ? eqRaw[k] : f.eq[k];
    f.eq[k] = wanted;
  }
  const upgRaw = isObj(raw.upg) ? raw.upg : {};
  for (const u of UPGS) f.upg[u.id] = clampInt(upgRaw[u.id], 0, u.prices.length, 0);
  const stRaw = isObj(raw.stats) ? raw.stats : {};
  for (const k of ['games', 'food', 'bonuses', 'debuffs', 'pollen', 'portals', 'gold', 'shrink', 'cleanRuns', 'totalCoins']) f.stats[k] = clampInt(stRaw[k], 0, 1e12, 0);
  for (const k of ['xp', 'bestRunScore', 'bestTime', 'bestCombo']) f.stats[k] = clampInt(stRaw[k], 0, 1e15, 0);
  f.stats.time = clampNum(stRaw.time, 0, 1e15, 0);
  f.stats.lastScores = Array.isArray(stRaw.lastScores) ? stRaw.lastScores.slice(-15).map(v => Math.max(0, clampNum(v, 0, 1e12, 0))) : [];
  f.stats.luck = clampInt(stRaw.luck, 0, 1000, 0);
  f.stats.reaction = clampInt(stRaw.reaction, 0, 1000, 0);
  f.stats.combo = 0;
  if (typeof raw.nickname === 'string' && raw.nickname.trim()) f.nickname = raw.nickname.trim().slice(0, 18);
  const mapsRaw = Array.isArray(raw.ownedMaps) ? raw.ownedMaps : [];
  f.ownedMaps = [...new Set(['sewer', ...mapsRaw.filter(id => typeof id === 'string' && MAP_IDS.includes(id))])];
  f.map = typeof raw.map === 'string' && f.ownedMaps.includes(raw.map) ? raw.map : 'sewer';
  if (isObj(raw.quests)){
    for (const q of QUESTS) if (raw.quests[q.id] === true) f.quests[q.id] = true;
  }
  if (isObj(raw.achievements)){
    for (const a of ACHIEVEMENTS) if (raw.achievements[a.id] === true) f.achievements[a.id] = true;
  }
  const bmRaw = isObj(raw.bestByMap) ? raw.bestByMap : {};
  for (const m of MAPS){ const v = clampInt(bmRaw[m.id], 0, 1e12, 0); if (v > 0) f.bestByMap[m.id] = v; }
  f.mapStats = {};
  const msAll = isObj(raw.mapStats) ? raw.mapStats : {};
  for (const m of MAPS){
    const msRaw = isObj(msAll[m.id]) ? msAll[m.id] : null;
    if (!msRaw) continue;
    const ms = {};
    for (const k of ['runs','deaths','bestScore','totalScore','bestTime','totalTime','food','coins','portals','pollen','debuffs','lavaHits']) ms[k] = clampInt(msRaw[k], 0, 1e12, 0);
    f.mapStats[m.id] = ms;
  }
  const dailyRaw = isObj(raw.daily) ? raw.daily : {};
  f.daily = { lastVisit: Math.min(Date.now(), clampInt(dailyRaw.lastVisit, 0, Number.MAX_SAFE_INTEGER, 0)), streak: clampInt(dailyRaw.streak, 0, 100000, 0) };
  const uiRaw = isObj(raw.ui) ? raw.ui : {};
  f.ui = { shopOpen: false, tab: SHOP_TAB_IDS.includes(uiRaw.tab) ? uiRaw.tab : 'trail', panelPage: 'game', theme: THEME_IDS.includes(uiRaw.theme) ? uiRaw.theme : 'white' };
  return f;
}
function loadSave(){
  try {
    const raw = localStorage.getItem('tsnake_save');
    return normalizeSave(raw ? JSON.parse(raw) : null);
  } catch (e) { return freshSave(); }
}
let save = loadSave();
try {
  const g = JSON.parse(localStorage.getItem('tsnake_grid') || 'null');
  if (isObj(g)){
    const n = normalizeGridSettings(g);
    COLS = n.cols; ROWS = n.rows; FOOD_MAX = n.food; BONUS_EVERY = n.bonus; devStepBase = n.stepBase; shakeAmp = n.shake;
  }
} catch (e) {}
function saveGridSize(cols, rows){
  try { localStorage.setItem('tsnake_grid', JSON.stringify({ cols, rows, food: FOOD_MAX, bonus: BONUS_EVERY, stepBase: devStepBase || 0, shake: shakeAmp })); } catch (e) {}
}
function updateStoredRecords(){
  const peak = Math.max(0, runMaxScore || 0, score || 0);
  save.bestByMap = isObj(save.bestByMap) ? save.bestByMap : {};
  if (peak > 0){
    save.stats.bestRunScore = Math.max(save.stats.bestRunScore || 0, peak);
    save.bestByMap[save.map] = Math.max(save.bestByMap[save.map] || 0, peak);
    try { localStorage.setItem('tsnake_best', String(Math.max(best || 0, peak))); } catch (e) {}
  }
  save.stats.bestTime = Math.max(save.stats.bestTime || 0, Math.floor((runTime || 0) / 1000));
}
function syncBest(){
  const peak = Math.max(0, runMaxScore || 0, score || 0);
  if (peak > best) best = peak;
  updateStoredRecords();
}
function normalizeGridSettings(obj){
  const g = isObj(obj) ? obj : {};
  const sbNum = Number(g.stepBase);
  const sb = (g.stepBase === undefined || g.stepBase === null || g.stepBase === '' || sbNum === 0) ? 0 : clampInt(g.stepBase, 80, 240, 0);
  return {
    cols: clampInt(g.cols, 8, 24, 15), rows: clampInt(g.rows, 8, 30, 20),
    food: clampInt(g.food, 1, 8, 3), bonus: clampInt(g.bonus, 2, 100, 10),
    stepBase: sb, shake: clampNum(g.shake, 0, 20, 6)
  };
}
const persist = () => { try { localStorage.setItem('tsnake_save', JSON.stringify(save)); } catch (e) {} };

// ---------- применённые улучшения/косметика ----------
let HEAD_RGB = [255, 255, 255], TAIL_RGB = [0, 0, 0], headMult = 1;
const durMult = () => 1 + .25 * save.upg.dur;
const foodLife = () => 5000 + 1000 * save.upg.life;
const coinMult = () => [1, 1.5, 2][save.upg.coin] || 1;
const bonusEvery = () => Math.max(2, BONUS_EVERY - 2 * (save.upg.bonus || 0));
const startShield = () => [0, 3000, 6000][save.upg.start] || 0;
function applyMap(){
  const m = MAPS.find(x => x.id === save.map) || MAPS[0];
  boardEl.style.background = m.bg;
}
function inHeadReach(ix, iy, hx, hy){
  const dx = Math.abs(ix - hx), dy = Math.abs(iy - hy);
  if (dx === 0 && dy === 0) return true;
  if (headMult >= 1.9) return dx + dy <= 2;
  if (headMult >= 1.5) return dx <= 1 && dy <= 1;
  if (headMult >= 1.2) return dx + dy === 1;
  return false;
}
let skinEye = 1, skinBrow = false, skinStripes = false, skinGhost = 1, skinStripeRGB = [20,12,0];
function applyCosmetics(){
  const sk = SKINS.find(s => s.id === save.eq.skin) || SKINS[0];
  HEAD_RGB = sk.head; TAIL_RGB = sk.tail;
  headMult = (SIZES.find(s => s.id === save.eq.size) || SIZES[0]).mult;
  skinEye = sk.eye || 1; skinBrow = !!sk.brow; skinStripes = !!sk.stripes;
  skinGhost = sk.ghost || 1; skinStripeRGB = sk.stripeColor || [20,12,0];
  try { bodyColorCache.clear(); } catch (e) {}
}

let best = 0;
try { best = Math.max(0, Math.floor(clampNum(localStorage.getItem('tsnake_best'), 0, 1e12, 0))); } catch (e) {}
best = Math.max(best, save.stats.bestRunScore || 0, ...Object.values(save.bestByMap || {}).map(v => clampNum(v, 0, 1e12, 0)));

let snake, prev, dir, queue, score = 0, runMaxScore = 0, state = 'ready', acc = 0, lastT = 0, curStep = 160, dieTimer = 0, survivalBonusTimer = 0;
let foods = [], bonus = null, effects = {}, effDur = {}, pills = {}, texts = [], trail = [], tailPx = null;
let parts = [], rings = [], pop = 0, headAng = 0;
let gameTime = 0, nextSpawn = 0, nextBonusAt = 10, collected = 0, lastLevel = 0, newRecord = false, runCoins = 0, runTime = 0;
let debuff = null, nextDebuffAt = 0, growPending = 0, pausedFrom = null, panelPage = 'game';
let portalEmerge = null, portalBorn = 0;
let portalA = null, portalB = null, portalRide = null, portalCooldown = 0, lastSaveAt = 0, debuffsAtRunStart = 0, recordAnnounced = false, deathSoundPlayed = false;
let walls = [], wallsLevel = 0;
let mintPollen = [], lavaRocks = [], lavaDrops = [], lavaDropTimer = 0;
let shakeX = 0, shakeY = 0, shakeTime = 0, recoil = 0;
let curStepBase = 160, devPanelOpen = false, runBestAtStart = 0;

// ---------- режим производительности ----------
let lowFX = false;
try { lowFX = localStorage.getItem('tsnake_lowfx') === '1'; } catch(e){}
document.documentElement.classList.toggle('low-fx', lowFX);
function setLowFX(v){
  lowFX = !!v;
  try { localStorage.setItem('tsnake_lowfx', lowFX ? '1' : '0'); } catch(e){}
  if (lowFX){ trail.length = 0; parts.length = 0; rings.length = 0; texts.length = 0; }
  document.documentElement.classList.toggle('low-fx', lowFX);
  if (typeof layout === 'function') layout();
  if (typeof ui === 'function') ui();
}

function floatText(x, y, s, color){ texts.push({ x, y, s, color, life: 60 }); }

function skillValues(){
  const st = save.stats || {};
  const peak = Math.max(best || 0, st.bestRunScore || 0);
  const cap = v => Math.max(0, Math.min(1000, Math.floor(Number(v) || 0)));
  const clampSkill = v => Math.round(clampNum(v, 0, 1000, 0));
  return [
    { label: 'Рекорд', val: cap(peak) },
    { label: 'Аппетит', val: cap(st.food) },
    { label: 'Удача', val: clampSkill(st.luck) },
    { label: 'Богатство', val: cap(st.totalCoins || 0) },
    { label: 'Опыт', val: cap(st.xp) },
    { label: 'Реакция', val: clampSkill(st.reaction) }
  ];
}
function adjustSkill(key, delta){
  const cur = Number.isFinite(save.stats[key]) ? save.stats[key] : 0;
  const next = Math.max(0, Math.min(1000, Math.round(cur + delta)));
  if (next === cur) return false;
  save.stats[key] = next;
  return true;
}
function mapStatsFor(id){
  if (!isObj(save.mapStats)) save.mapStats = {};
  let ms = save.mapStats[id];
  if (!isObj(ms)) ms = save.mapStats[id] = {};
  for (const k of ['runs','deaths','bestScore','totalScore','bestTime','totalTime','food','coins','portals','pollen','debuffs','lavaHits']){
    if (!Number.isFinite(ms[k])) ms[k] = 0;
  }
  return ms;
}

function hexA(hex, a){
  const h = (hex || '#ffffff').replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, 'f');
  const n = parseInt(full, 16) || 0xffffff;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
