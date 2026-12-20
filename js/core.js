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
  stats: { games: 0, food: 0, bonuses: 0, debuffs: 0, xp: 0, bestRunScore: 0, lastScores: [], pollen: 0, portals: 0, gold: 0, time: 0, shrink: 0, combo: 0, cleanRuns: 0, bestTime: 0, bestCombo: 0, luck: 0, reaction: 0, totalCoins: 0 }, nickname: 'Игрок', map: 'sewer', ownedMaps: ['sewer'], quests: {}, ui: { shopOpen: false, tab: 'trail', panelPage: 'game', theme: 'white', uiStyle: 'glass' }, bestByMap: {}, mapStats: {}, daily: { lastVisit: 0, streak: 0 }, achievements: {}, tasksDay: '' });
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
  if (typeof raw.nickname === 'string'){
    const nick = raw.nickname.replace(/[<>]/g, '').trim().slice(0, 18);
    if (nick) f.nickname = nick;
  }
  const mapsRaw = Array.isArray(raw.ownedMaps) ? raw.ownedMaps : [];
  f.ownedMaps = [...new Set(['sewer', ...mapsRaw.filter(id => typeof id === 'string' && MAP_IDS.includes(id))])];
  f.map = typeof raw.map === 'string' && f.ownedMaps.includes(raw.map) ? raw.map : 'sewer';
  if (isObj(raw.quests)){
    for (const q of QUESTS) if (raw.quests[q.id] === true) f.quests[q.id] = true;
    for (const q of QUESTS_BIG) if (raw.quests[q.id] === true) f.quests[q.id] = true;
  }
  if (isObj(raw.achievements)){
    for (const a of ACHIEVEMENTS) if (raw.achievements[a.id] === true) f.achievements[a.id] = true;
    for (const oldId in LEGACY_ACH_ALIAS){
      if (raw.achievements[oldId] === true){
        const nid = LEGACY_ACH_ALIAS[oldId];
        if (nid) f.achievements[nid] = true;
      }
    }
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
  f.daily = { lastVisit: clampInt(dailyRaw.lastVisit, 0, 9e15, 0), streak: clampInt(dailyRaw.streak, 0, 100000, 0) };
  f.tasksDay = typeof raw.tasksDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.tasksDay) ? raw.tasksDay : '';
  const uiRaw = isObj(raw.ui) ? raw.ui : {};
  f.ui = { shopOpen: false, tab: SHOP_TAB_IDS.includes(uiRaw.tab) ? uiRaw.tab : 'trail', panelPage: 'game', theme: THEME_IDS.includes(uiRaw.theme) ? uiRaw.theme : 'white', uiStyle: uiRaw.uiStyle === 'material' ? 'material' : 'glass' };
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

// ---------- защита от перевода времени устройства ----------
// Доверенное время: монотонный якорь внутри сессии + время сервера (HEAD Date) + контрольная планка.
const TIME_TOLERANCE = 2 * 60 * 1000;
const TIME_FORWARD_TOLERANCE = 15 * 60 * 1000;
const timeGuard = { perfStart: 0, base: 0, high: 0, tampered: false, reason: '', synced: false, everSynced: false };
let lastServerSyncPerf = -1e9;
function loadTimeGuardData(){
  try {
    const g = JSON.parse(localStorage.getItem('tsnake_timeguard') || 'null');
    if (isObj(g)) return { high: clampInt(g.high, 0, 9e15, 0), synced: g.synced === true };
  } catch (e) {}
  return { high: 0, synced: false };
}
function saveTimeGuard(){
  try { localStorage.setItem('tsnake_timeguard', JSON.stringify({ high: Math.round(timeGuard.high), synced: !!(timeGuard.everSynced || timeGuard.synced) })); } catch (e) {}
}
function timeNow(){
  return timeGuard.base + (performance.now() - timeGuard.perfStart);
}
function trustedDayKey(){
  return localDayKey(new Date(timeNow()));
}
function timeRewardsBlocked(){
  return timeGuard.tampered && !timeGuard.synced;
}
function updateTimeGuard(){
  if (timeGuard.synced){
    timeGuard.high = Math.max(timeGuard.high, timeNow());
    return;
  }
  const now = timeNow();
  timeGuard.high = Math.max(timeGuard.high, now);
  if (timeGuard.tampered && Math.abs(Date.now() - now) <= TIME_TOLERANCE){
    timeGuard.tampered = false;
    timeGuard.reason = '';
  }
  saveTimeGuard();
}
function applyServerTime(serverMs){
  const p = performance.now();
  timeGuard.base = serverMs;
  timeGuard.perfStart = p;
  timeGuard.synced = true;
  timeGuard.everSynced = true;
  timeGuard.tampered = false;
  timeGuard.reason = '';
  timeGuard.high = serverMs;
  lastServerSyncPerf = p;
  saveTimeGuard();
  const changed = ensureDailyTasks();
  if (typeof shopOpen !== 'undefined' && shopOpen && typeof panelPage !== 'undefined' && panelPage === 'goals' && typeof renderGoals === 'function') renderGoals();
  else if (typeof updateHud === 'function') updateHud(false);
  return changed;
}
function syncServerTime(force){
  if (typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return;
  const p0 = performance.now();
  if (!force && p0 - lastServerSyncPerf < 60000) return;
  lastServerSyncPerf = p0;
  try {
    fetch(location.href, { method: 'HEAD', cache: 'no-store' }).then(res => {
      const d = res.headers.get('Date');
      if (!d) return;
      const serverMs = Date.parse(d);
      if (!isFinite(serverMs)) return;
      applyServerTime(serverMs);
    }).catch(() => {});
  } catch (e) {}
}
function initTimeGuard(){
  timeGuard.perfStart = performance.now();
  const localNow = Date.now();
  const g = loadTimeGuardData();
  timeGuard.high = g.high || 0;
  timeGuard.everSynced = !!g.synced;
  timeGuard.synced = false;
  if (g.high && localNow + TIME_TOLERANCE < g.high){
    timeGuard.base = g.high;
    timeGuard.tampered = true;
    timeGuard.reason = 'rollback';
  } else if (g.high && g.synced && localNow > g.high + TIME_FORWARD_TOLERANCE){
    timeGuard.base = g.high;
    timeGuard.tampered = true;
    timeGuard.reason = 'forward';
  } else {
    timeGuard.base = Math.max(localNow, g.high || 0);
    timeGuard.tampered = false;
    timeGuard.reason = '';
  }
  timeGuard.high = Math.max(timeGuard.high, timeGuard.base);
  saveTimeGuard();
  syncServerTime(true);
}

// ---------- ежедневный сброс и перемешивание заданий ----------
let dailyOrderCache = { key: '', order: null, idx: null };
function ensureDailyTasks(){
  const today = trustedDayKey();
  if (save.tasksDay === today) return false;
  save.tasksDay = today;
  for (const q of QUESTS){
    if (save.quests[q.id]) delete save.quests[q.id];
  }
  dailyOrderCache = { key: '', order: null, idx: null };
  persist();
  return true;
}
function hashSeed(str){
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function seededRng(seed){
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
function shuffleSeeded(arr, rng){
  for (let i = arr.length - 1; i > 0; i--){
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function getDailyTaskOrder(){
  const key = save.tasksDay || localDayKey();
  if (dailyOrderCache.key === key && dailyOrderCache.order) return dailyOrderCache;
  const rng = seededRng(hashSeed(key + '|slizzen-daily-tasks'));
  const byKind = new Map();
  for (const q of QUESTS){
    if (!byKind.has(q.kind)) byKind.set(q.kind, []);
    byKind.get(q.kind).push(q);
  }
  const groups = [];
  for (const [kind, items] of byKind){
    shuffleSeeded(items, rng);
    groups.push({ kind, items });
  }
  shuffleSeeded(groups, rng);
  const order = [];
  let lastKind = null;
  while (order.length < QUESTS.length){
    let bestRem = 0, ties = [];
    for (let i = 0; i < groups.length; i++){
      const g = groups[i], rem = g.items.length;
      if (!rem || g.kind === lastKind) continue;
      if (rem > bestRem){ bestRem = rem; ties = [i]; }
      else if (rem === bestRem) ties.push(i);
    }
    if (!ties.length){
      for (let i = 0; i < groups.length; i++) if (groups[i].items.length){ ties = [i]; break; }
    }
    const pick = ties[Math.floor(rng() * ties.length)];
    const item = groups[pick].items.pop();
    order.push(item);
    lastKind = item.kind;
  }
  fixAdjacentTasks(order);
  const idx = new Map();
  order.forEach((q, i) => idx.set(q.id, i));
  dailyOrderCache = { key, order, idx };
  return dailyOrderCache;
}
function fixAdjacentTasks(arr){
  const K = q => q.kind;
  for (let i = 1; i < arr.length; i++){
    if (K(arr[i]) !== K(arr[i - 1])) continue;
    let moved = false;
    for (let j = i + 1; j < arr.length; j++){
      if (K(arr[j]) === K(arr[i - 1])) continue;
      const seamOk = j + 1 >= arr.length || K(arr[j - 1]) !== K(arr[j + 1]);
      if (!seamOk) continue;
      const item = arr.splice(j, 1)[0];
      arr.splice(i, 0, item);
      moved = true;
      break;
    }
    if (!moved){
      const a = K(arr[i]);
      const seamOk = i + 1 >= arr.length || K(arr[i - 1]) !== K(arr[i + 1]);
      if (seamOk){
        for (let j = i - 2; j >= -1; j--){
          const left = j >= 0 ? K(arr[j]) : null;
          const right = K(arr[j + 1]);
          if (left !== a && right !== a){
            const item = arr.splice(i, 1)[0];
            arr.splice(j + 1, 0, item);
            moved = true;
            break;
          }
        }
      }
    }
    if (moved) i = Math.max(0, i - 2);
  }
  return arr;
}
initTimeGuard();
ensureDailyTasks();

// ---------- применённые улучшения/косметика ----------
let HEAD_RGB = [255, 255, 255], TAIL_RGB = [0, 0, 0], headMult = 1;
const durMult = () => 1 + .25 * save.upg.dur;
const foodLife = () => 5000 + 1000 * save.upg.life;
const coinMult = () => [1, 1.5, 2][save.upg.coin] || 1;
const bonusEvery = () => Math.max(2, BONUS_EVERY - 2 * (save.upg.bonus || 0));
const startShield = () => [0, 3000, 6000][save.upg.start] || 0;
const comboWindow = () => COMBO_WINDOW + 700 * (save.upg.comboTime || 0);
const feverDur = () => FEVER_DUR + 1500 * (save.upg.fever || 0);
const feverComboNeed = () => Math.max(4, FEVER_COMBO - 2 * (save.upg.feverAt || 0));
const magnetSpeed = () => 1.8 + 0.6 * (save.upg.magnetPow || 0);
const pollenLifeMs = () => MINT_POLLEN_LIFE + 2000 * (save.upg.pollenTime || 0);
const foodSpawnDelay = () => Math.max(400, 1500 - 250 * (save.upg.foodFast || 0));
function applyMap(){
  const m = MAPS.find(x => x.id === save.map) || MAPS[0];
  boardEl.style.background = m.bg;
}
function inHeadReach(ix, iy, hx, hy){
  const dx = Math.abs(ix - hx), dy = Math.abs(iy - hy);
  if (dx === 0 && dy === 0) return true;
  if (headMult >= 2.55) return Math.max(dx, dy) <= 2;
  if (headMult >= 2.25) return dx + dy <= 3;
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
function applyUiStyle(){
  const style = (save.ui && save.ui.uiStyle) === 'material' ? 'material' : 'glass';
  document.body.dataset.uiStyle = style;
  return style;
}
function hasUnsafeKeys(v, depth){
  if (!v || typeof v !== 'object' || (depth || 0) > 8) return false;
  for (const k of Object.keys(v)){
    if (k === '__proto__' || k === 'prototype' || k === 'constructor') return true;
    if (hasUnsafeKeys(v[k], (depth || 0) + 1)) return true;
  }
  return false;
}
