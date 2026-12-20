// HUD и оверлеи: акцент, пауза, раскладка, чипы, экраны, тосты достижений

function applyAccent(){
  const th = THEMES.find(t => t.id === (save.ui && save.ui.theme)) || THEMES[0];
  const c = th.c;
  document.documentElement.style.setProperty('--accent', c);
  document.documentElement.style.setProperty('--accent-soft', c + '55');
  document.documentElement.style.setProperty('--accent-grad', `linear-gradient(90deg,${c},${c}aa)`);
}

function togglePause(){
  clickSound();
  if (state === 'play'){ state = 'paused'; ui(); }
  else if (state === 'paused'){ state = 'play'; ui(); }
}

let w = 0, h = 0, cell = 16, ox = 0, oy = 0;
const BIG_PLAY = '<svg width="40" height="40" viewBox="0 0 20 20"><path d="M5 2.5 L17 10 L5 17.5Z" fill="#000" stroke="#000" stroke-linejoin="round"/></svg>';
const cellX = x => ox + (x + .5) * cell, cellY = y => oy + (y + .5) * cell;

function layout(){
  const d = Math.min(window.devicePixelRatio || 1, 2);
  w = Math.max(1, innerWidth); h = Math.max(1, innerHeight);
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  const navEl = document.getElementById('bottomNav');
  const navTop = navEl ? navEl.getBoundingClientRect().top : h - 86;
  const top = hudEl.getBoundingClientRect().bottom + 6;
  const bottom = Math.min(h - 8, navTop - 6);
  const sideM = 16;
  const availW = Math.max(60, w - sideM * 2 - PAD * 2);
  const availH = Math.max(40, bottom - top - PAD * 2);
  cell = Math.max(4, Math.floor(Math.min(availW / COLS, availH / ROWS)));
  ox = Math.floor((w - cell * COLS) / 2);
  oy = top + PAD + Math.max(0, Math.floor((availH - cell * ROWS) / 2));
  const box = { left: ox - PAD + 'px', top: oy - PAD + 'px', width: cell * COLS + PAD * 2 + 'px', height: cell * ROWS + PAD * 2 + 'px' };
  Object.assign(boardEl.style, box); Object.assign(overlay.style, box);
  if (typeof positionNavInd === 'function') positionNavInd();
  gridKey = '';
}
addEventListener('resize', () => {
  layout();
  if (shopOpen && panelPage === 'profile'){ drawRadar(); drawProgress(); }
  if (shopOpen && typeof positionNavInd === 'function') positionNavInd();
});

let lastCoinShown = null;
function updateHud(pulse){
  scoreEl.textContent = score;
  lvlEl.textContent = 'СКОРОСТЬ ' + (level() + 1);
  recEl.textContent = Math.max(best, runMaxScore, score);
  lenEl.textContent = snake ? snake.length : 3;
  bonEl.textContent = collected;
  const coinVal = Math.floor(save.coins);
  const chipCoins = coinsChip.parentNode;
  if (lastCoinShown !== null && coinVal !== lastCoinShown && chipCoins){
    chipCoins.classList.remove('bump');
    void chipCoins.offsetWidth;
    chipCoins.classList.add('bump');
  }
  lastCoinShown = coinVal;
  coinsChip.textContent = coinVal;
  chipRec.classList.toggle('rec', runMaxScore > 0 && runMaxScore > best);
  if (pulse && scoreEl.animate) scoreEl.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
  const curCombo = save.stats.combo || 0;
  const chipCombo = $('chipCombo');
  const comboEl = $('combo');
  if (curCombo > 1){
    chipCombo.style.display = 'flex';
    comboEl.textContent = '×' + curCombo;
    comboEl.style.color = (curCombo >= 5 || feverOn()) ? '#ffd23f' : curCombo >= 3 ? '#4cc9f0' : '#fff';
    chipCombo.classList.toggle('combo-hot', curCombo >= 5);
    chipCombo.classList.toggle('combo-fever', feverOn());
  } else {
    chipCombo.style.display = 'none';
    chipCombo.classList.remove('combo-fever');
  }
  checkAchievements();
  updateGoalBadge();
}
function updateComboUi(){
  const chip = $('chipCombo'), fill = $('comboFill'), comboEl = $('combo');
  if (!chip || !fill) return;
  const cur = save.stats.combo || 0;
  const frac = cur > 1 ? Math.max(0, Math.min(1, (comboUntil - gameTime) / comboWindow())) : 0;
  fill.style.width = (frac * 100).toFixed(1) + '%';
  chip.classList.toggle('combo-fever', feverOn());
  if (comboEl && cur > 1) comboEl.style.color = (cur >= 5 || feverOn()) ? '#ffd23f' : cur >= 3 ? '#4cc9f0' : '#fff';
}
function updateGoalBadge(){
  const btn = document.querySelector('.navbtn[data-page="goals"]');
  if (!btn) return;
  const ready = QUESTS.some(q => !save.quests[q.id] && questProgress(q) >= q.goal) ||
                QUESTS_BIG.some(q => !save.quests[q.id] && questProgress(q) >= q.goal);
  btn.classList.toggle('notify', ready);
}
function showDeathFlash(){
  const fl = $('deathFlash');
  if (!fl) return;
  fl.style.opacity = '0.8';
  setTimeout(() => { fl.style.opacity = '0'; }, 90);
}
let deathCountRaf = 0, deathCountTargets = { score: 0, coins: 0 };
function animateDeathCounters(targetScore, targetCoins){
  if (deathCountRaf){ cancelAnimationFrame(deathCountRaf); deathCountRaf = 0; }
  const scoreNode = $('deadScore'), coinsNode = $('deadCoins');
  const finish = () => {
    if (scoreNode) scoreNode.textContent = 'Счёт ' + targetScore;
    if (coinsNode) coinsNode.textContent = '+' + targetCoins;
  };
  if (!scoreNode && !coinsNode) return;
  if (lowFX || typeof requestAnimationFrame !== 'function'){ finish(); return; }
  const dur = 500, t0 = performance.now();
  const ease = p => 1 - Math.pow(1 - p, 3);
  const step = now => {
    if (state !== 'dead'){ deathCountRaf = 0; return; }
    const p = Math.min(1, Math.max(0, (now - t0) / dur)), e = ease(p);
    if (scoreNode) scoreNode.textContent = 'Счёт ' + Math.round(targetScore * e);
    if (coinsNode) coinsNode.textContent = '+' + Math.round(targetCoins * e);
    if (p < 1) deathCountRaf = requestAnimationFrame(step);
    else { deathCountRaf = 0; finish(); }
  };
  deathCountRaf = requestAnimationFrame(step);
}
function ui(){
  if (deathCountRaf){ cancelAnimationFrame(deathCountRaf); deathCountRaf = 0; }
  overlay.classList.toggle('gameover', state === 'dead');
  const pb = $('pauseBtn');
  if (pb){
    const show = (state === 'play' || state === 'paused') && !shopOpen;
    pb.style.display = show ? '' : 'none';
    pb.textContent = state === 'paused' ? ICONS.play : ICONS.pause;
    pb.title = state === 'paused' ? 'Продолжить' : 'Пауза';
    pb.classList.toggle('pulse', state === 'play' && !shopOpen);
  }
  if (state === 'play'){ overlay.classList.add('hide'); return; }
  if (state === 'dying'){
    overlay.innerHTML = '<div class="s">Смерть…</div>';
    overlay.classList.remove('hide');
    return;
  }
  let html = '';
  if (state === 'ready'){
    const m = MAPS.find(x => x.id === save.map) || MAPS[0];
    html += `<div class="s">Slizzen</div><div class="r">Свайп, стрелки или WASD — движение</div><div class="ovMeta">Карта: ${m.name}</div>`;
  } else if (state === 'dead'){
    const mapRec = Math.max(save.bestByMap[save.map] || 0, runMaxScore, score);
    const secs = Math.floor(runTime / 1000);
    deathCountTargets = { score: Math.max(0, Math.round(score)), coins: Math.max(0, Math.round(runCoins)) };
    html += `<div class="s" id="deadScore">Счёт 0</div><div class="r">${newRecord ? ICONS.record + ' Новый рекорд!' : 'Рекорд ' + best}</div>` +
            `<div class="ovStats">` +
            `<div><b>${secs} сек</b><span>время</span></div>` +
            `<div><b>${mapRec}</b><span>рекорд карты</span></div>` +
            `<div><b id="deadCoins">+0</b><span>монет</span></div>` +
            `<div><b>${collected}</b><span>бонусов</span></div>` +
            `</div>`;
  } else if (state === 'paused'){
    html += `<div class="s">Пауза</div><div class="r">Счёт ${score}</div><div class="ovMeta">Нажми ${ICONS.play} или P, чтобы продолжить</div>`;
  }
  const label = state === 'paused' ? 'Продолжить' : state === 'dead' ? 'Ещё раз' : 'Играть';
  html += `<button class="play" aria-label="${label}" title="${label}">${BIG_PLAY}</button>` +
          `<div class="ovCap">${label}</div>` +
          `<div class="ovrow"><button class="shopbtn">Магазин<em>${Math.floor(save.coins)}</em></button></div>`;
  overlay.innerHTML = html;
  overlay.classList.remove('hide');
  if (state === 'dead') animateDeathCounters(deathCountTargets.score, deathCountTargets.coins);
}


function achProgress(a){
  if (typeof a.cond === 'function') return a.cond() ? (a.goal || 1) : 0;
  return Math.min(a.goal || 0, goalValue(a.kind));
}
let achChecking = false;
function checkAchievements(){
  if (achChecking) return;
  if (!isObj(save.achievements)) save.achievements = {};
  achChecking = true;
  let changed = false, earnedCoins = 0;
  for (const a of ACHIEVEMENTS){
    if (!save.achievements[a.id] && achProgress(a) >= (a.goal || 1)){
      save.achievements[a.id] = true;
      changed = true;
      const reward = a.rarity === 'legendary' ? Math.max(0, Math.round(a.reward || 0)) : 0;
      if (reward > 0){
        save.coins = Math.round((save.coins + reward) * 100) / 100;
        save.stats.totalCoins = (save.stats.totalCoins || 0) + reward;
        earnedCoins += reward;
      }
      if (state === 'play' || reward > 0) queueAchievementToast(a, reward);
    }
  }
  if (changed){
    persist();
    if (earnedCoins > 0 && state !== 'play') updateHud(false);
  }
  achChecking = false;
}
let toastQueue = [], toastBusy = false;
function queueAchievementToast(a, reward){
  const rar = RARITIES[a.rarity] || RARITIES.common;
  toastQueue.push({ icon: a.icon || ICONS.record, title: a.title || 'Достижение', rarity: rar, reward: reward || 0 });
  if (!toastBusy) showNextToast();
}
function notifyTimeBlocked(){
  toastQueue.push({ icon: ICONS.time, title: 'Награды заблокированы', rarity: { id: 'guard', name: 'Время устройства изменено' }, reward: 0 });
  if (!toastBusy) showNextToast();
}
function showNextToast(){
  const host = $('toasts');
  if (!host || !toastQueue.length){ toastBusy = false; return; }
  toastBusy = true;
  const item = toastQueue.shift();
  const el = document.createElement('div');
  el.className = 'toast r-' + (item.rarity ? item.rarity.id : 'common');
  const sub = item.rarity && item.rarity.id === 'guard'
    ? item.rarity.name
    : item.rarity.name + ' достижение' + (item.reward > 0 ? ' · +' + item.reward + ' ' + ICONS.coin : '');
  el.innerHTML = `<div class="ic">${escapeHTML(item.icon)}</div><div class="tx"><small>${escapeHTML(sub)}</small><b>${escapeHTML(item.title)}</b></div>`;
  host.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  if (item.rarity && item.rarity.id === 'legendary') recordSound(); else toastSound();
  setTimeout(() => {
    el.classList.remove('show');
    let fallback = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(fallback);
      el.removeEventListener('transitionend', onEnd);
      el.remove();
      showNextToast();
    };
    const onEnd = ev => { if (ev.target === el) finish(); };
    el.addEventListener('transitionend', onEnd);
    fallback = setTimeout(finish, 380);
  }, 3000);
}
