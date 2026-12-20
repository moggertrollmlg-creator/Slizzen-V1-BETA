// Панели: магазин, карты, цели, профиль, навигация, ежедневный бонус

// ---------- магазин ----------
const shopEl = $('shop'), listEl = $('list'), tabsEl = $('tabs'), shopCoins = $('shopCoins');
const TABS = [['trail', 'Следы'], ['skin', 'Скины'], ['size', 'Размер'], ['upg', 'Улучшения']];
let shopOpen = false, tab = 'trail', goalTab = 'quests';
const goalsState = { taskFilter: 'active', questFilter: 'active', achRarity: 'all', taskShown: 10, questShown: 24, achShown: 40, taskDoneShown: 10, questDoneShown: 10 };
let staggerOnce = true;
function consumeStagger(){ const v = staggerOnce; staggerOnce = false; return v; }
function staggerCls(i, on, max){ return on && i < (max || 12) ? ' stagger' : ''; }
function staggerStyle(i, on, max){ return on && i < (max || 12) ? ` style="--i:${i}"` : ''; }
const PAGES = ['maps', 'shop', 'game', 'goals', 'profile'];

function ensureBackGuard(){
  try {
    if (!history.state || !history.state.tsnakeGuard) history.pushState({ tsnakeGuard: true }, '', location.href);
  } catch(e){}
}
ensureBackGuard();

let navIndFirst = true;
function positionNavInd(){
  const ind=document.getElementById('navInd'); if(!ind) return;
  const nb=document.querySelector('.navbtn.active'); const nav=document.getElementById('bottomNav');
  if(!nb||!nav){ ind.classList.remove('on'); return; }
  const r=nb.getBoundingClientRect(), nr=nav.getBoundingClientRect();
  const first = navIndFirst;
  navIndFirst = false;
  if (first) ind.style.transition = 'none';
  ind.style.left=(r.left-nr.left)+'px'; ind.style.top=(r.top-nr.top)+'px'; ind.style.width=r.width+'px'; ind.style.height=r.height+'px'; ind.classList.add('on');
  if (first){
    void ind.offsetWidth;
    requestAnimationFrame(() => { ind.style.transition = ''; });
  }
}
let swipeStartX=null,swipeStartY=null;
document.addEventListener('pointerdown',e=>{if(!shopOpen)return;swipeStartX=e.clientX;swipeStartY=e.clientY;});
document.addEventListener('pointerup',e=>{
  if(swipeStartX==null||!shopOpen)return;
  const dx=e.clientX-swipeStartX, dy=e.clientY-swipeStartY;
  if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)){
    const dir=dx<0?1:-1;
    if(panelPage==='shop'){
      const i=TABS.findIndex(t=>t[0]===tab); const ni=Math.max(0,Math.min(TABS.length-1,i+dir));
      if(ni!==i){ tab=TABS[ni][0]; save.ui = save.ui || {}; save.ui.tab = tab; persist(); renderShop(); }
    } else if(panelPage==='goals'){
      const order = ['quests', 'campaign', 'ach'];
      const i = order.indexOf(goalTab);
      const next = order[Math.max(0, Math.min(order.length - 1, i + (dx < 0 ? 1 : -1)))];
      if (goalTab !== next){ goalTab = next; renderGoals(); }
    } else {
      const i=PAGES.indexOf(panelPage); const ni=Math.max(0,Math.min(PAGES.length-1,i+dir));
      if(ni!==i){
        const pg=PAGES[ni];
        if(pg==='game') closeShop(); else if(pg==='shop') openShop(); else if(pg==='goals') openGoals(); else if(pg==='profile') openProfile(); else openMaps();
        if(listEl){ listEl.style.animation='slideL .28s'; setTimeout(()=>listEl.style.animation='',300); }
      }
    }
  }
  swipeStartX=null;
});
function setNav(page){
  document.querySelectorAll('.navbtn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  positionNavInd();
}
function pauseForPanel(page){
  if (state === 'dying') return;
  syncBest();
  if (!shopOpen) {
    pausedFrom = state;
    if (state === 'play') state = 'paused';
    shopOpen = true; shopEl.classList.add('open');
  }
  panelPage = page;
  staggerOnce = true;
  save.ui = save.ui || {}; save.ui.shopOpen = shopOpen; save.ui.panelPage = page; persist();
  if (page === 'shop') renderShop(); else if (page === 'profile') renderProfile(); else if (page === 'goals') renderGoals(); else renderMaps();
  setNav(page);
  ui();
}
function openShop(){ pauseForPanel('shop'); }
function openProfile(){ pauseForPanel('profile'); }
function openMaps(){ pauseForPanel('maps'); }
function openGoals(){ pauseForPanel('goals'); }
window.addEventListener('popstate', () => {
  if (shopOpen){ closeShop(); }
  else if (state === 'play'){ togglePause(); }
  ensureBackGuard();
});
function closeShop(){
  syncBest();
  shopOpen = false; shopEl.classList.remove('open'); applyCosmetics();
  save.ui = save.ui || {}; save.ui.shopOpen = false; save.ui.panelPage = 'game'; persist();
  const back = pausedFrom;
  pausedFrom = null;
  if (back === 'play'){ state = 'play'; overlay.classList.add('hide'); }
  else {
    state = (back === 'paused' || back === 'dead' || back === 'ready') ? back : 'ready';
    ui();
  }
  setNav('game');
}
overlay.addEventListener('click', e => {
  if (state === 'dying' || shopOpen) return;
  if (e.target.closest('.play') || e.target.closest('.ovCap')){
    if (state === 'dead' && performance.now() - deathUiAt < 250) return;
    if (state === 'paused') resumeGame();
    else if (canStartRun()) start();
    return;
  }
  if (e.target.closest('.shopbtn')){ clickSound(); openShop(); }
});
$('shopClose').addEventListener('click', () => { clickSound(); closeShop(); });
document.querySelectorAll('.navbtn').forEach(b => b.addEventListener('click', () => {
  clickSound();
  const page = b.dataset.page;
  if (page === 'shop') openShop();
  else if (page === 'profile') openProfile();
  else if (page === 'goals') openGoals();
  else if (page === 'maps') openMaps();
  else { if (shopOpen) closeShop(); else setNav('game'); }
}));

// Кэш превью магазина: 48 скинов + 40 следов = 88 SVG-DataURL генерируются один раз
const previewCache = new Map();
const TRAIL_PREVIEW_COLORS = ['#ffffff','#4cc9f0','#a3e635','#ffd23f','#fb7185','#c084fc','#fb923c','#38bdf8'];
function svgPreviewUrl(svg){ return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
function trailPreviewSvg(it){
  let h = 0; for (let i = 0; i < it.id.length; i++) h = (h * 31 + it.id.charCodeAt(i)) >>> 0;
  const c1 = TRAIL_PREVIEW_COLORS[h % TRAIL_PREVIEW_COLORS.length];
  const c2 = TRAIL_PREVIEW_COLORS[(h >> 3) % TRAIL_PREVIEW_COLORS.length];
  const c3 = TRAIL_PREVIEW_COLORS[(h >> 6) % TRAIL_PREVIEW_COLORS.length];
  const dots = [[10,24,2.1,c1],[17,17,1.5,c2],[23,26,2.4,c3],[37,10,1.6,c2],[48,15,2.1,c1],[43,25,1.5,c3]]
    .map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".9"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="72" viewBox="0 0 60 36">${dots}<text x="30" y="24" text-anchor="middle" font-size="20" font-family="system-ui,'Segoe UI Emoji','Noto Color Emoji',sans-serif">${escapeHTML(it.pv || '·')}</text></svg>`;
}
function skinPreviewSvg(it){
  const h = it.head.join(','), t = it.tail.join(',');
  const ghost = typeof it.ghost === 'number' ? it.ghost : 1;
  const stripeCol = (it.stripeColor || [20,12,0]).join(',');
  const stripes = it.stripes ? `<rect x="15" y="13" width="7" height="10" fill="rgb(${stripeCol})" opacity=".9"/><rect x="29" y="13" width="7" height="10" fill="rgb(${stripeCol})" opacity=".9"/>` : '';
  const brow = it.brow ? `<path d="M38 12.6 L43 11.4 M38 23.4 L43 24.6" stroke="#0c0c0c" stroke-width="1.5" stroke-linecap="round"/>` : '';
  const er = 2.5 * Math.min(1.4, it.eye || 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="72" viewBox="0 0 60 36"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgb(${h})"/><stop offset="1" stop-color="rgb(${t})"/></linearGradient></defs><g opacity="${ghost}"><rect x="5" y="14" width="42" height="8" rx="4" fill="url(#sg)"/>${stripes}<circle cx="43" cy="18" r="9.5" fill="rgb(${h})"/><circle cx="37.6" cy="15.4" r="${er}" fill="#fff"/><circle cx="38.3" cy="15.6" r="${er * .42}" fill="#0c0c0c"/><circle cx="37.6" cy="20.6" r="${er}" fill="#fff"/><circle cx="38.3" cy="20.8" r="${er * .42}" fill="#0c0c0c"/>${brow}</g></svg>`;
}
function previewSrc(cat, it){
  const key = cat + ':' + it.id;
  if (previewCache.has(key)) return previewCache.get(key);
  let src = '';
  if (cat === 'skin') src = svgPreviewUrl(skinPreviewSvg(it));
  else if (cat === 'trail') src = svgPreviewUrl(trailPreviewSvg(it));
  previewCache.set(key, src);
  return src;
}
function previewHTML(cat, it){
  if (cat === 'skin' || cat === 'trail'){
    const src = previewSrc(cat, it);
    return `<img class="pvImg" src="${src}" alt="" width="120" height="72" loading="lazy" decoding="async" draggable="false">`;
  }
  if (cat === 'size'){ const d = Math.round(12 * it.mult); return `<div class="hd" style="width:${d}px;height:${d}px"></div>`; }
  return escapeHTML(it.pv);
}
function renderShop(){
  $('shop').querySelector('h2').textContent = 'Магазин';
  tabsEl.style.display = ''; listEl.style.display = '';
  shopCoins.textContent = Math.floor(save.coins);
  tabsEl.innerHTML = TABS.map(([id, n]) => `<button class="tab ${id === tab ? 'on' : ''}" data-tab="${id}">${n}</button>`).join('');
  let html = '';
  const anim = consumeStagger();
  if (tab === 'upg'){
    html += `<div class="hint">Улучшения постоянные: действуют во всех следующих забегах.</div>`;
    for (let idx = 0; idx < UPGS.length; idx++){
      const u = UPGS[idx];
      const lvl = save.upg[u.id] || 0, max = u.prices.length;
      const pips = Array.from({ length: max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      let btn;
      if (lvl >= max) btn = `<button class="buy max" disabled>Макс.</button>`;
      else { const p = u.prices[lvl]; btn = `<button class="buy ${save.coins >= p ? '' : 'dim'}" data-act="up" data-id="${u.id}"><span class="ci">${ICONS.coin}</span>${p}</button>`; }
      html += `<div class="card${staggerCls(idx, anim)}"${staggerStyle(idx, anim)}><div class="pv">${u.pv}</div><div class="tx"><div class="nm">${u.name}</div><div class="ds">${u.desc}</div><div class="pips">${pips}</div></div>${btn}</div>`;
    }
  } else {
    if (tab === 'size') html += `<div class="hint">Большая голова сама подхватывает еду, бонусы и пыльцу рядом с собой — но так же заденет и дебаф. ×1.3 — 4 соседние клетки, ×1.6 — все 8 соседей, ×2 — до 2 клеток. Стены и лава по-прежнему опасны только при входе в клетку.</div>`;
    const items = CATS[tab];
    for (let idx = 0; idx < items.length; idx++){
      const it = items[idx];
      const owned = save.owned[tab].includes(it.id), eq = save.eq[tab] === it.id;
      let btn;
      if (eq) btn = `<button class="buy sel" disabled>Выбрано</button>`;
      else if (owned) btn = `<button class="buy" data-act="eq" data-cat="${tab}" data-id="${it.id}">Выбрать</button>`;
      else btn = `<button class="buy ${save.coins >= it.price ? '' : 'dim'}" data-act="buy" data-cat="${tab}" data-id="${it.id}"><span class="ci">${ICONS.coin}</span>${it.price}</button>`;
      html += `<div class="card ${eq ? 'eq' : ''}${staggerCls(idx, anim)}"${staggerStyle(idx, anim)}><div class="pv">${previewHTML(tab, it)}</div><div class="tx"><div class="nm">${it.name}</div><div class="ds">${it.desc}</div></div>${btn}</div>`;
    }
  }
  listEl.innerHTML = html;
}

function questProgress(q){
  return Math.min(q.goal, goalValue(q.kind));
}
function findQuest(id){
  return QUESTS.find(x => x.id === id) || QUESTS_BIG.find(x => x.id === id);
}
function sortedQuestList(list, filter, dailyOrdered){
  const done = q => !!save.quests[q.id];
  const ready = q => !done(q) && questProgress(q) >= q.goal;
  let arr = list.slice();
  if (filter === 'active') arr = arr.filter(q => !done(q));
  else if (filter === 'done') arr = arr.filter(done);
  else if (filter === 'ready') arr = arr.filter(ready);
  if (dailyOrdered){
    const d = getDailyTaskOrder();
    arr.sort((a, b) => (d.idx.get(a.id) ?? 0) - (d.idx.get(b.id) ?? 0));
    return fixAdjacentTasks(arr);
  }
  arr.sort((a, b) => {
    const da = done(a), db = done(b), ra = ready(a), rb = ready(b);
    if (da !== db) return da ? 1 : -1;
    if (ra !== rb) return ra ? -1 : 1;
    const pa = questProgress(a) / (a.goal || 1), pb = questProgress(b) / (b.goal || 1);
    if (pb !== pa) return pb - pa;
    return (a.goal || 0) - (b.goal || 0);
  });
  return arr;
}
function questCardHTML(q, done, idx){
  const progress = questProgress(q);
  const pct = done ? 100 : Math.min(100, progress / q.goal * 100);
  const ready = !done && progress >= q.goal;
  const tier = q.tier ? `<em class="qTier">Ранг ${ROMAN[q.tier - 1] || q.tier}</em>` : '';
  const stCls = idx >= 0 && idx < 10 ? ' stagger' : '';
  const stStyle = idx >= 0 && idx < 10 ? ` style="--i:${idx}"` : '';
  return `<div class="questCard ${ready ? 'ready' : ''} ${done ? 'done' : ''}${stCls}"${stStyle}>
    <div class="questTop"><span>${escapeHTML(q.title)}${tier}</span><span class="qReward">+${q.reward} ${ICONS.coin}</span></div>
    <div class="questDesc">${escapeHTML(q.desc)}</div>
    <div class="questBar"><i style="width:${pct}%"></i></div>
    <div class="questDesc questNums">${done ? '✓ Выполнено · награда получена' : progress + ' / ' + q.goal}</div>
    ${ready ? `<button class="questClaim" data-claim-quest="${q.id}">Забрать награду</button>` : ''}
  </div>`;
}
function renderQuestTab(kind, list, allDone){
  const isQuest = kind === 'quest';
  const filter = isQuest ? goalsState.questFilter : goalsState.taskFilter;
  const shownKey = isQuest ? 'questShown' : 'taskShown';
  const doneKey = isQuest ? 'questDoneShown' : 'taskDoneShown';
  const readyCount = list.filter(q => !save.quests[q.id] && questProgress(q) >= q.goal).length;
  const activeCount = list.length - allDone;
  const isTask = !isQuest;
  const arr = sortedQuestList(list, filter, isTask);
  const shown = arr.slice(0, goalsState[shownKey]);
  const pageStep = isTask ? 10 : 40;
  const doneStep = isTask ? 10 : 20;
  const label = isQuest ? 'КВЕСТЫ' : 'ЗАДАНИЯ';
  const tag = isQuest ? 'quest' : 'task';
  const doneList = isTask ? sortedQuestList(list, 'done', true) : list.filter(q => save.quests[q.id]);
  const showDoneBlock = (filter === 'active' || filter === 'ready') && doneList.length > 0;
  const anim = consumeStagger();
  let html = `<div class="profileSection">${label} · ${allDone} / ${list.length}</div>`;
  html += `<div class="goalsSummary"><span>Готово к награде: <b>${readyCount}</b></span><span>В работе: <b>${activeCount}</b></span></div>`;
  if (isTask) html += `<div class="hint dailyHint">Задания сбрасываются и перемешиваются каждый день. Сегодня: ${escapeHTML(save.tasksDay || localDayKey())}</div>`;
  html += `<div class="filterRow">${[['active','Активные',activeCount],['ready','Готовы',readyCount],['done','Выполнены',allDone],['all','Все',list.length]].map(([id, lbl, cnt]) =>
    `<button class="fbtn ${filter === id ? 'on' : ''}" data-goal-filter="${tag}:${id}">${lbl} <i>${cnt}</i></button>`).join('')}</div>`;
  if (showDoneBlock){
    const dShown = doneList.slice(0, goalsState[doneKey]);
    html += `<div class="doneHead"><span>ВЫПОЛНЕННЫЕ</span><b>${doneList.length}</b></div>`;
    html += `<div class="doneBlock">${dShown.map((q, i) => questCardHTML(q, true, anim ? i : -1)).join('')}</div>`;
    if (doneList.length > dShown.length){
      const rest = doneList.length - dShown.length;
      html += `<button class="moreBtn moreDone" data-goals-more="${tag}Done">Показать ещё ${Math.min(doneStep, rest)} · осталось ${rest}</button>`;
    }
    if (arr.length){
      html += `<div class="rarHead" style="--rc:var(--accent,#fff)">${filter === 'ready' ? 'ГОТОВЫ К НАГРАДЕ' : 'АКТИВНЫЕ'} · ${arr.length}</div>`;
    }
  }
  if (!arr.length){
    if (!showDoneBlock){
      html += `<div class="questCard"><div class="questTop"><span>${filter === 'done' ? 'Пока нет полученных наград' : 'Здесь пока пусто'}</span><span>${ICONS.goals}</span></div><div class="questDesc">${filter === 'done' ? 'Выполни и забери награду за первое задание — оно появится здесь.' : 'Смени фильтр, чтобы увидеть другие задания.'}</div></div>`;
    } else if (filter === 'active'){
      html += `<div class="hint">Активных заданий не осталось — все выполнены!</div>`;
    } else {
      html += `<div class="hint">Сейчас нет заданий, готовых к награде.</div>`;
    }
    return html;
  }
  html += shown.map((q, i) => questCardHTML(q, !!save.quests[q.id], anim ? i : -1)).join('');
  if (arr.length > shown.length){
    const rest = arr.length - shown.length;
    html += `<button class="moreBtn" data-goals-more="${tag}">Показать ещё ${Math.min(pageStep, rest)} · осталось ${rest}</button>`;
  }
  return html;
}
function renderAchTab(){
  const total = ACHIEVEMENTS.length;
  const doneTotal = ACHIEVEMENTS.filter(a => save.achievements[a.id]).length;
  const rarCounts = {};
  for (const r of RARITY_ORDER) rarCounts[r] = { total: 0, done: 0 };
  for (const a of ACHIEVEMENTS){
    const r = rarCounts[a.rarity];
    if (!r) continue;
    r.total++;
    if (save.achievements[a.id]) r.done++;
  }
  const leg = rarCounts.legendary;
  let html = `<div class="profileSection">ДОСТИЖЕНИЯ · ${doneTotal} / ${total}</div>`;
  html += `<div class="goalsSummary"><span>Легендарные: <b>${leg.done} / ${leg.total}</b></span><span>Награда за легендарные: монеты</span></div>`;
  html += `<div class="hint" style="margin-top:0">Сортировка по редкости — от легендарных к обычным. За каждое легендарное достижение начисляются монеты.</div>`;
  html += `<div class="filterRow">${[['all', 'Все', doneTotal, total], ...RARITY_ORDER.map(r => [r, RARITIES[r].plural, rarCounts[r].done, rarCounts[r].total])].map(([id, lbl, d, t]) =>
    `<button class="fbtn rbtn-${id} ${goalsState.achRarity === id ? 'on' : ''}" data-goal-rarity="${id}">${lbl} <i>${d}/${t}</i></button>`).join('')}</div>`;
  const arr = ACHIEVEMENTS_SORTED.filter(a => goalsState.achRarity === 'all' || a.rarity === goalsState.achRarity);
  const anim = consumeStagger();
  let lastRarity = null;
  html += arr.map((a, idx) => {
    const rar = RARITIES[a.rarity] || RARITIES.common;
    let head = '';
    if (a.rarity !== lastRarity){
      lastRarity = a.rarity;
      head = `<div class="rarHead" style="--rc:${rar.color}">${rar.plural.toUpperCase()} · ${rarCounts[a.rarity].done} / ${rarCounts[a.rarity].total}</div>`;
    }
    const stCls = staggerCls(idx, anim);
    const stStyle = staggerStyle(idx, anim);
    const done = !!save.achievements[a.id];
    if (isAchSecret(a)){
      return `${head}<div class="achievement locked r-${a.rarity} secret${stCls}"${stStyle}>
        <span class="aico secretIco">❓</span>
        <div class="aBody">
          <b>???<em class="rarBadge" style="color:${rar.color};border-color:${rar.color}66;background:${rar.color}1a">${rar.name}</em></b>
          <small>Прежде чем получить награду, выполните задание</small>
        </div>
        <span class="achState"></span>
      </div>`;
    }
    const progress = Math.min(a.goal, achProgress(a));
    const pct = Math.min(100, progress / (a.goal || 1) * 100);
    const rewardHtml = a.rarity === 'legendary' && a.reward > 0 ? `<span class="legReward">+${a.reward} ${ICONS.coin}</span>` : '';
    return `${head}<div class="achievement ${done ? 'done' : 'locked'} r-${a.rarity}${stCls}"${stStyle}>
      <span class="aico">${a.icon || ICONS.record}</span>
      <div class="aBody">
        <b>${escapeHTML(a.title)}<em class="rarBadge" style="color:${rar.color};border-color:${rar.color}66;background:${rar.color}1a">${rar.name}</em></b>
        <small>${escapeHTML(a.desc)}</small>
        <div class="achBar"><i style="width:${pct}%;background:${rar.color}"></i></div>
        <small class="achProg">${progress} / ${a.goal}${rewardHtml}</small>
      </div>
      <span class="achState">${done ? '✓' : ''}</span>
    </div>`;
  }).join('');
  return html;
}
function renderMaps(){
  $('shop').querySelector('h2').textContent = 'Карты';
  tabsEl.style.display = 'none'; listEl.style.display = '';
  shopCoins.textContent = Math.floor(save.coins);
  const animMap = consumeStagger();
  const mapsHtml = MAPS.map((m, idx)=>{
    const owned=save.ownedMaps.includes(m.id), selected=save.map===m.id;
    const rec = Math.max(save.bestByMap[m.id] || 0, selected ? Math.max(runMaxScore || 0, score || 0) : 0);
    const action = selected ? '<button class="buy sel" disabled>Выбрана</button>' : owned ? `<button class="buy" data-map="${m.id}">Выбрать</button>` : `<button class="buy ${save.coins>=m.price?'':'dim'}" data-buy-map="${m.id}"><span class="ci">${ICONS.coin}</span>${m.price}</button>`;
    return `<div class="mapCard ${selected?'cur':''}${staggerCls(idx, animMap, 8)}"${staggerStyle(idx, animMap, 8)}><div class="mapTop"><div class="mapPreview" style="background:${m.preview}"></div><div class="tx"><div class="nm">${m.name}${selected?'<span class="curBadge">сейчас</span>':''}</div><div class="ds">${m.desc}</div><div class="ds mapRec">Рекорд: ${rec > 0 ? rec + ' очк.' : '—'}</div></div>${action}</div><div class="mapAbout">${m.about}</div></div>`;
  }).join('');
  const statsHtml = MAPS.map(m=>{
    const ms = (isObj(save.mapStats) && isObj(save.mapStats[m.id])) ? save.mapStats[m.id] : {};
    const runs = ms.runs || 0, deaths = ms.deaths || 0;
    const rec = Math.max(save.bestByMap[m.id] || 0, ms.bestScore || 0, m.id === save.map ? Math.max(runMaxScore || 0, score || 0) : 0);
    const avg = deaths > 0 ? Math.round((ms.totalScore || 0) / deaths) : 0;
    const t = ms.totalTime || 0;
    const timeText = t > 0 ? (t >= 60 ? Math.floor(t / 60) + ' мин ' + (t % 60) + ' сек' : t + ' сек') : '—';
    const bestTimeText = (ms.bestTime || 0) > 0 ? ms.bestTime + ' сек' : '—';
    const extra = m.id === 'space'
      ? `<div class="wide"><span>Порталов пройдено</span><b>${ms.portals || 0}</b></div>`
      : m.id === 'mint'
        ? `<div class="wide"><span>Собрано пыльцы</span><b>${ms.pollen || 0}</b></div>`
        : m.id === 'lava'
          ? `<div class="wide"><span>Касаний лавы</span><b>${ms.lavaHits || 0}</b></div>`
          : `<div class="wide"><span>Дебафов собрано</span><b>${ms.debuffs || 0}</b></div>`;
    const empty = !runs ? `<div class="hint" style="margin:2px 0 0">${rec > 0 ? 'Статистика ведётся с этого обновления — сыграй забег, чтобы пополнить.' : 'Ещё не играли — статистика появится после первого забега.'}</div>` : '';
    return `<div class="mapStatsCard ${save.map === m.id ? 'cur' : ''}">
      <div class="msHead"><b>${m.name}</b><span>${runs ? 'Забегов: ' + runs : 'Нет забегов'}</span></div>
      <div class="msGrid">
        <div><span>Рекорд</span><b>${rec > 0 ? rec + ' очк.' : '—'}</b></div>
        <div><span>Средний счёт</span><b>${avg > 0 ? avg : '—'}</b></div>
        <div><span>Лучшее время</span><b>${bestTimeText}</b></div>
        <div><span>Всего времени</span><b>${timeText}</b></div>
        <div><span>Съедено еды</span><b>${ms.food || 0}</b></div>
        <div><span>Заработано монет</span><b>${ms.coins || 0}</b></div>
        ${extra}
      </div>${empty}
    </div>`;
  }).join('');
  listEl.innerHTML = `<div class="profileSection">ВЫБЕРИ КАРТУ</div>${mapsHtml}<div class="profileSection">СТАТИСТИКА КАРТ</div>${statsHtml}<div class="hint">Статистика копится по каждой карте отдельно: забеги, рекорды, время, еда и монеты.</div>`;
}
function renderGoals(){
  $('shop').querySelector('h2').textContent = 'Цели';
  tabsEl.style.display = ''; listEl.style.display = '';
  shopCoins.textContent = Math.floor(save.coins);
  ensureDailyTasks();
  checkAchievements();
  const qDone = QUESTS.filter(q => save.quests[q.id]).length;
  const cDone = QUESTS_BIG.filter(q => save.quests[q.id]).length;
  tabsEl.innerHTML = `<button class="tab ${goalTab==='quests'?'on':''}" data-goal="quests">Задания</button><button class="tab ${goalTab==='campaign'?'on':''}" data-goal="campaign">Квесты</button><button class="tab ${goalTab==='ach'?'on':''}" data-goal="ach">Достижения</button>`;
  let html = '';
  if (goalTab === 'ach') html = renderAchTab();
  else if (goalTab === 'campaign') html = renderQuestTab('quest', QUESTS_BIG, cDone);
  else html = renderQuestTab('task', QUESTS, qDone);
  if (timeRewardsBlocked()) html = `<div class="timeWarn">⚠ Обнаружено изменение времени устройства. Награды за задания и ежедневный бонус временно заблокированы — верните верное время или подключитесь к сети.</div>` + html;
  listEl.innerHTML = html;
  updateGoalBadge();
}
listEl.addEventListener('click', e=>{
  const more = e.target.closest('[data-goals-more]');
  if (more){
    const k = more.dataset.goalsMore;
    if (k === 'task') goalsState.taskShown += 10;
    else if (k === 'quest') goalsState.questShown += 40;
    else if (k === 'taskDone') goalsState.taskDoneShown += 10;
    else if (k === 'questDone') goalsState.questDoneShown += 20;
    clickSound();
    renderGoals();
    return;
  }
  const flt = e.target.closest('[data-goal-filter]');
  if (flt){
    const [type, val] = flt.dataset.goalFilter.split(':');
    if (type === 'task'){ goalsState.taskFilter = val; goalsState.taskShown = 10; goalsState.taskDoneShown = 10; }
    else { goalsState.questFilter = val; goalsState.questShown = 24; goalsState.questDoneShown = 10; }
    staggerOnce = true;
    clickSound();
    renderGoals();
    listEl.scrollTop = 0;
    return;
  }
  const rf = e.target.closest('[data-goal-rarity]');
  if (rf){
    goalsState.achRarity = rf.dataset.goalRarity;
    goalsState.achShown = 40;
    staggerOnce = true;
    clickSound();
    renderGoals();
    listEl.scrollTop = 0;
    return;
  }
  const claim=e.target.closest('[data-claim-quest]');
  if(claim){
    if (timeRewardsBlocked()){ notifyTimeBlocked(); return; }
    const q=findQuest(claim.dataset.claimQuest);
    if(q&&!save.quests[q.id]&&questProgress(q)>=q.goal){
      save.quests[q.id]=true;
      clickSound();
      addCoins(q.reward);
      renderGoals();
    }
    return;
  }
  const choose=e.target.closest('[data-map]');
  if(choose){
    const id=choose.dataset.map;
    if(!save.ownedMaps.includes(id)) return;
    clickSound();
    save.map=id; persist();
    reset();
    state='ready'; pausedFrom='ready';
    if (shopOpen) closeShop(); else { ui(); setNav('game'); }
    return;
  }
  const buy=e.target.closest('[data-buy-map]');
  if(buy){
    const m=MAPS.find(x=>x.id===buy.dataset.buyMap);
    if(!m||save.ownedMaps.includes(m.id)||save.coins<m.price) return;
    clickSound();
    save.coins-=m.price; save.ownedMaps.push(m.id); save.map=m.id;
    persist();
    reset();
    state='ready'; pausedFrom='ready';
    updateHud(false);
    renderMaps();
  }
  const b = e.target.closest('.buy[data-act]'); if (b && !b.disabled) buyAct(b);
});


function profileLevel(){
  const xp = Math.max(0, save.stats.xp || 0);
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const floorXP = (level - 1) * (level - 1) * 100;
  const nextXP = level * level * 100;
  return { level, current: xp - floorXP, need: nextXP - floorXP, total: xp };
}

function drawRadar(){
  const cv=document.getElementById('radar'); if(!cv) return;
  const dpr=window.devicePixelRatio||1; const s=Math.min(listEl.clientWidth-32,240);
  cv.width=s*dpr; cv.height=s*dpr; cv.style.width=s+'px'; cv.style.height=s+'px';
  const ctx=cv.getContext('2d'); ctx.scale(dpr,dpr);
  const cx=s/2,cy=s/2,r=s*0.38;
  const skills = skillValues();
  const labels = skills.map(x => x.label);
  const vals = skills.map(x => x.val / 1000);
  const theme = THEMES.find(t => t.id === ((save.ui && save.ui.theme) || 'white')) || THEMES[0];
  const acc = theme.c;
  ctx.clearRect(0,0,s,s);
  for(let l=1;l<=5;l++){ctx.beginPath();for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3;ctx.lineTo(cx+Math.cos(a)*r*l/5,cy+Math.sin(a)*r*l/5);}ctx.closePath();ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1;ctx.stroke();}
  ctx.beginPath();for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3;ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}ctx.closePath();ctx.strokeStyle='rgba(255,255,255,0.35)';ctx.stroke();
  ctx.beginPath();for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3;const rr=r*Math.max(0,Math.min(1,vals[i]));ctx.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}ctx.closePath();ctx.fillStyle=hexA(acc,0.25);ctx.fill();ctx.strokeStyle=hexA(acc,0.9);ctx.lineWidth=2;ctx.stroke();
  for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3;const rr=r*Math.max(0,Math.min(1,vals[i]));const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;ctx.beginPath();ctx.arc(px,py,2.5,0,TAU);ctx.fillStyle=acc;ctx.fill();}
  for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;ctx.fillStyle='#e8f4f0';ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText(labels[i],x,y-6);}
}
function drawProgress(){
  const cv=document.getElementById('progress'); if(!cv) return;
  const dpr=window.devicePixelRatio||1; const w=Math.min(listEl.clientWidth-32,300),h=96;
  cv.width=w*dpr; cv.height=h*dpr; cv.style.width=w+'px'; cv.style.height=h+'px';
  const ctx=cv.getContext('2d'); ctx.scale(dpr,dpr);
  ctx.clearRect(0,0,w,h);
  const sc=(save.stats.lastScores||[]).slice(-15); if(!sc.length) return;
  const mx=Math.max(...sc,1); const ptx=8;
  ctx.beginPath(); for(let i=0;i<sc.length;i++){const x=ptx+i*(w-2*ptx)/(Math.max(sc.length-1,1));const y=h-8-sc[i]/mx*(h-16); if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
  ctx.lineTo(ptx+(sc.length-1)*(w-2*ptx)/(Math.max(sc.length-1,1)),h-8);ctx.lineTo(ptx,h-8);ctx.closePath();
  const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(96,200,170,0.45)');g.addColorStop(1,'rgba(96,200,170,0.04)');ctx.fillStyle=g;ctx.fill();
  ctx.beginPath(); for(let i=0;i<sc.length;i++){const x=ptx+i*(w-2*ptx)/(Math.max(sc.length-1,1));const y=h-8-sc[i]/mx*(h-16); if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
  ctx.strokeStyle='rgba(96,200,170,0.9)';ctx.lineWidth=2;ctx.stroke();
}
function handleThemeClick(){
  clickSound();
  const t = this.dataset.theme;
  save.ui = save.ui || {}; save.ui.theme = t; persist(); applyAccent(); renderProfile();
}
function uiStyleDescription(style){
  return style === 'material'
    ? 'Material Design 3 — плотные тональные поверхности без размытия, максимальный FPS'
    : 'Liquid Glass — полупрозрачное стекло и размытие';
}
function setUiStyle(style){
  const next = style === 'material' ? 'material' : 'glass';
  save.ui = save.ui || {};
  if (save.ui.uiStyle === next) return;
  save.ui.uiStyle = next;
  persist();
  applyUiStyle();
  clickSound();
  document.querySelectorAll('.uiStyleOpt').forEach(b => {
    const on = b.dataset.uiStyleChoice === next;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const desc = $('uiStyleDesc');
  if (desc) desc.textContent = uiStyleDescription(next);
  if (typeof layout === 'function') layout();
  if (shopOpen && panelPage === 'profile') requestAnimationFrame(() => { if (typeof drawRadar === 'function') drawRadar(); if (typeof drawProgress === 'function') drawProgress(); });
}

function renderProfile(){
  $('shop').querySelector('h2').textContent = 'Профиль';
  tabsEl.style.display = 'none'; listEl.style.display = '';
  shopCoins.textContent = Math.floor(save.coins);
  const lv = profileLevel();
  const ownedCount = Object.values(save.owned).reduce((n,a)=>n+a.length,0);
  const ownedNames = [
    ...save.owned.skin.map(id => SKINS.find(x=>x.id===id)?.name).filter(Boolean),
    ...save.owned.trail.map(id => TRAILS.find(x=>x.id===id)?.name).filter(Boolean),
    ...save.owned.size.map(id => SIZES.find(x=>x.id===id)?.name).filter(Boolean)
  ];
  const radarH = '<canvas id="radar" width="240" height="240"></canvas>';
  const progH = '<canvas id="progress" width="300" height="96"></canvas>';
  const uiStyle = (save.ui && save.ui.uiStyle) === 'material' ? 'material' : 'glass';
  const skills = skillValues();
  const skillsHtml = `<div class="skillStats">${skills.map(s => `<div><span>${s.label}</span><b>${escapeHTML(s.val)} <i>из 1000</i></b></div>`).join('')}</div>`;
  listEl.innerHTML = `
    <div class="profileHero"><div class="avatar">${ICONS.profile}</div><div style="flex:1;min-width:0">
      <div class="profileNick">${escapeHTML(save.nickname)} <button class="x" id="renameProfile" style="width:44px;height:44px;min-width:44px;min-height:44px;font-size:16px;margin-left:4px">✎</button></div>
      <div class="profileSub">Уровень ${lv.level} · ${lv.total} XP</div>
      <div class="xpbar"><i style="width:${Math.min(100,lv.current/lv.need*100)}%"></i></div>
      <div class="profileSub">${lv.current} / ${lv.need} XP до следующего уровня</div>
    </div></div>
    <div class="profileSection">СТАТИСТИКА</div>
    <div class="profileGrid">
      <div class="metric"><b>${escapeHTML(best)}</b><span>${ICONS.record} Рекорд</span></div>
      <div class="metric"><b>${escapeHTML(save.stats.games||0)}</b><span>${ICONS.games} Партий</span></div>
      <div class="metric"><b>${escapeHTML(save.stats.food||0)}</b><span>${ICONS.food} Съедено</span></div>
      <div class="metric"><b>${escapeHTML(save.stats.bonuses||0)}</b><span>${ICONS.bonus} Бонусов</span></div>
      <div class="metric"><b>${escapeHTML(save.stats.gold||0)}</b><span>${ICONS.gold} Золотых</span></div>
      <div class="metric"><b>${escapeHTML(save.stats.portals||0)}</b><span>${ICONS.portal} Порталов</span></div>
      <div class="metric"><b>${escapeHTML(save.stats.bestCombo||0)}</b><span>${ICONS.combo} Лучшая серия</span></div>
      <div class="metric"><b>${escapeHTML(Math.floor(clampNum(save.stats.time||0,0,1e15,0)/60000))} мин</b><span>${ICONS.time} Время в игре</span></div>
    </div>
    <div class="profileSection">НАВЫКИ</div>
    ${radarH}
    ${skillsHtml}
    <div class="profileSection">ПРОГРЕСС · ПОСЛЕДНИЕ ПАРТИИ</div>
    ${progH}
    <div class="profileSection">ЕЖЕДНЕВНЫЙ БОНУС</div>
    <div class="settingsRow" style="border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:10px 12px;background:rgba(255,255,255,.04)">
      <div class="settingsMeta"><b>${timeRewardsBlocked() ? 'Награда заблокирована' : canClaimDaily() ? 'Бонус доступен' : 'Уже получен'}</b><small>${timeRewardsBlocked() ? 'Обнаружено изменение времени устройства' : canClaimDaily() ? 'Забери награду за вход' : 'Возвращайся завтра'} · ${dailyStreakText()}</small></div>
      <button class="buy" id="dailyBonus">${timeRewardsBlocked() ? '—' : canClaimDaily() ? 'Забрать' : 'Завтра'}</button>
    </div>
    <div class="profileSection">НАСТРОЙКИ</div>
    <div class="settingsRow"><span>Звук</span><button class="soundToggle" id="soundToggle">${soundOn?'ВКЛ':'ВЫКЛ'}</button></div>
    <div class="settingsRow"><span>Цвет интерфейса</span><div class="themeRow">${THEMES.map(t=>`<button class="themeDot" data-theme="${t.id}" title="${t.name}" aria-label="${t.name}" style="width:32px;height:32px;border-radius:50%;border:2px solid ${((save.ui&&save.ui.theme)||'white')===t.id?'#fff':'transparent'};background:${t.c};padding:0"></button>`).join('')}</div></div>
    <div class="uiStyleRow">
      <div class="settingsMeta"><b>Стиль интерфейса</b><small id="uiStyleDesc">${uiStyleDescription(uiStyle)}</small></div>
      <div class="uiStyleSwitch" role="group" aria-label="Стиль интерфейса">
        <button type="button" class="uiStyleOpt ${uiStyle === 'glass' ? 'on' : ''}" data-ui-style-choice="glass" aria-pressed="${uiStyle === 'glass'}"><span class="uiPrev uiPrev-glass"></span><span>Liquid Glass</span></button>
        <button type="button" class="uiStyleOpt ${uiStyle === 'material' ? 'on' : ''}" data-ui-style-choice="material" aria-pressed="${uiStyle === 'material'}"><span class="uiPrev uiPrev-material"></span><span>Material 3</span></button>
      </div>
    </div>
    <div class="settingsRow"><span>Режим производительности</span><button class="soundToggle" id="lowFxBtn" aria-pressed="${lowFX}">${lowFX?'ВКЛ':'ВЫКЛ'}</button></div>
    <div class="hint" style="margin:2px 0 10px">${lowFX?'Экономная графика: без свечения и размытий — для слабых устройств.':'Обычная графика. Включите, если игра тормозит.'}</div>
    <div class="profileSection">СОХРАНЕНИЕ</div>
    <div class="settingsRow" style="border-bottom:0">
      <div class="settingsMeta"><b>Резервная копия</b><small>Экспорт и импорт прогресса в файл</small></div>
      <button class="buy" id="exportSave" style="min-width:0;padding:0 12px">Экспорт</button>
      <button class="buy" id="importSave" style="min-width:0;padding:0 12px">Импорт</button>
    </div>
    <div class="profileSection">КОЛЛЕКЦИЯ · ${ownedCount}</div>
    <div class="hint" style="margin-bottom:8px">${ownedNames.map(escapeHTML).join(' · ')}</div>
    <button class="versionRow" id="versionRow">Версия 1</button>
    ${DEV_TOOLS ? `<div id="devPanel" style="display:${devPanelOpen ? 'block' : 'none'};margin:8px 0;padding:10px;background:rgba(255,255,255,.06);border-radius:12px">
      <div class="profileSection">РАЗРАБОТКА</div>
      <div class="settingsRow"><span>Скорость</span><input type="range" id="devSpeed" min="80" max="240" value="${devStepBase || 160}" style="flex:1"></div>
      <div class="settingsRow"><span>Колонки</span><input type="number" id="devCols" min="8" max="24" value="${COLS}" style="width:64px;background:rgba(255,255,255,.08);border-radius:8px;padding:6px;color:#e8f4f0;border:1px solid rgba(255,255,255,.15)"></div>
      <div class="settingsRow"><span>Строки</span><input type="number" id="devRows" min="8" max="30" value="${ROWS}" style="width:64px;background:rgba(255,255,255,.08);border-radius:8px;padding:6px;color:#e8f4f0;border:1px solid rgba(255,255,255,.15)"></div>
      <div class="settingsRow"><span>Еда</span><input type="number" id="devFood" min="1" max="8" value="${FOOD_MAX}" style="width:64px;background:rgba(255,255,255,.08);border-radius:8px;padding:6px;color:#e8f4f0;border:1px solid rgba(255,255,255,.15)"></div>
      <div class="settingsRow"><span>Бонус каждые</span><input type="number" id="devBonus" min="2" max="100" value="${BONUS_EVERY}" style="width:64px;background:rgba(255,255,255,.08);border-radius:8px;padding:6px;color:#e8f4f0;border:1px solid rgba(255,255,255,.15)"></div>
      <div class="settingsRow"><span>Тряска</span><input type="range" id="devShake" min="0" max="14" value="${shakeAmp}" style="flex:1"></div>
      <button class="buy max" id="devApply" style="margin-top:8px">ПРИМЕНИТЬ</button>
      <div class="settingsRow" style="margin-top:10px"><span>Читы</span><div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="buy" id="devCoins" style="margin:0">+5000 монет</button>
        <button class="buy" id="devXp" style="margin:0">+5000 XP</button>
        <button class="buy" id="devUnlock" style="margin:0">Открыть все карты</button>
      </div></div>
    </div>`:''}
  `;
  $('renameProfile').addEventListener('click',()=>{
    const name=prompt('Как тебя называть? (до 18 символов)',save.nickname);
    if(name!==null){ const clean=name.replace(/[<>]/g,'').trim().slice(0,18); if(clean){save.nickname=clean;persist();renderProfile();} }
  });
  // смену темы вешаем один раз через делегирование, чтобы не навешивать обработчики при каждом рендере
  document.querySelectorAll('.themeDot').forEach(d => {
    d.removeEventListener('click', handleThemeClick);
    d.addEventListener('click', handleThemeClick);
  });
  document.querySelectorAll('.uiStyleOpt').forEach(b => b.addEventListener('click', () => setUiStyle(b.dataset.uiStyleChoice)));
  const st=$('soundToggle'); if(st) st.addEventListener('click',()=>{toggleSound(); st.textContent=soundOn?'ВКЛ':'ВЫКЛ';});
  let vt=0,vtT=0; const vr=$('versionRow'); if(vr){vr.addEventListener('click',()=>{const t=Date.now();if(t-vtT>3000)vt=0;vtT=t;vt++;if(DEV_TOOLS && vt>=10){devPanelOpen=true;$('devPanel').style.display='block';vt=0;}});}
  const da=$('devApply'); if(da) da.addEventListener('click',()=>{
  const vSpeed = +($('devSpeed').value), vCols = +($('devCols').value), vRows = +($('devRows').value);
  const vFood = +($('devFood').value), vBonus = +($('devBonus').value), vShake = +($('devShake').value);
  devStepBase = Math.max(80, Math.min(240, Math.round(Number.isFinite(vSpeed) ? vSpeed : 160)));
  COLS = Math.max(8, Math.min(24, Math.round(Number.isFinite(vCols) ? vCols : 15)));
  ROWS = Math.max(8, Math.min(30, Math.round(Number.isFinite(vRows) ? vRows : 20)));
  FOOD_MAX = Math.max(1, Math.min(8, Math.round(Number.isFinite(vFood) ? vFood : 3)));
  BONUS_EVERY = Math.max(2, Math.min(100, Math.round(Number.isFinite(vBonus) ? vBonus : 10)));
  shakeAmp = Math.max(0, Math.min(20, Number.isFinite(vShake) ? vShake : 6));
  saveGridSize(COLS, ROWS);
  layout(); reset(); state = 'ready'; pausedFrom = 'ready'; ui(); renderProfile();
});
  const dc=$('devCoins'); if(dc) dc.addEventListener('click',()=>{save.coins+=5000;persist();updateHud(false);renderProfile();});
  const dx=$('devXp'); if(dx) dx.addEventListener('click',()=>{save.stats.xp=(save.stats.xp||0)+5000;persist();updateHud(false);renderProfile();});
  const du=$('devUnlock'); if(du) du.addEventListener('click',()=>{save.ownedMaps=['sewer','space','mint','lava'];persist();renderProfile();});
  const es=$('exportSave'); if(es) es.addEventListener('click',()=>{
    clickSound();
    syncBest();
    const payload = {
      app: 'slizzen', version: 2,
      save: normalizeSave(save),
      best: Math.max(best || 0, save.stats.bestRunScore || 0, ...Object.values(save.bestByMap || {}).map(v => clampNum(v, 0, 1e12, 0))),
      soundOn: !!soundOn, lowFX: !!lowFX,
      grid: normalizeGridSettings({ cols: COLS, rows: ROWS, food: FOOD_MAX, bonus: BONUS_EVERY, stepBase: devStepBase, shake: shakeAmp })
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'tsnake_save.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  });
  const is=$('importSave'); if(is) is.addEventListener('click',()=>{
    clickSound();
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = (e)=>{
      const file = e.target.files && e.target.files[0]; if(!file) return;
      if (file.size > 1024 * 1024){ alert('Файл слишком большой для сохранения (максимум 1 МБ).'); return; }
      const r = new FileReader();
      r.onerror = ()=>{ alert('Не удалось прочитать файл'); };
      r.onload = (ev)=>{
        let parsed = null;
        try { parsed = JSON.parse(ev.target.result); } catch(err){ alert('Файл не является корректным сохранением'); return; }
        if (!isObj(parsed) || hasUnsafeKeys(parsed)){ alert('Файл не является корректным сохранением'); return; }
        const wrapped = isObj(parsed.save);
        const next = normalizeSave(wrapped ? parsed.save : parsed);
        if (!confirm('Импортировать сохранение? Текущий прогресс будет заменён.')) return;
        save = next;
        if (wrapped){
          const bRaw = clampInt(parsed.best, 0, 1e12, 0);
          best = Math.max(next.stats.bestRunScore || 0, bRaw, ...Object.values(next.bestByMap || {}).map(v => clampNum(v, 0, 1e12, 0)));
          try { localStorage.setItem('tsnake_best', String(best)); } catch(e){}
          if (typeof parsed.soundOn === 'boolean'){ soundOn = parsed.soundOn; try { localStorage.setItem('tsnake_sound', soundOn ? '1' : '0'); } catch(e){} }
          if (typeof parsed.lowFX === 'boolean'){ lowFX = parsed.lowFX; try { localStorage.setItem('tsnake_lowfx', lowFX ? '1' : '0'); } catch(e){} document.documentElement.classList.toggle('low-fx', lowFX); }
          if (isObj(parsed.grid)){ try { localStorage.setItem('tsnake_grid', JSON.stringify(normalizeGridSettings(parsed.grid))); } catch(e){} }
        }
        persist();
        alert('Сохранение загружено. Страница перезагрузится.');
        location.reload();
      };
      r.readAsText(file);
    };
    inp.click();
  });
  const db=$('dailyBonus'); if(db) db.addEventListener('click',()=>{if(timeRewardsBlocked()){notifyTimeBlocked();}else if(canClaimDaily()){claimDailyBonus();}else{alert('Бонус будет доступен через 24 часа с последнего получения.');}});
    const fxBtn=$('lowFxBtn'); if(fxBtn) fxBtn.addEventListener('click',()=>{ setLowFX(!lowFX); fxBtn.textContent = lowFX?'ВКЛ':'ВЫКЛ'; fxBtn.setAttribute('aria-pressed', String(lowFX)); renderProfile(); });
requestAnimationFrame(()=>{drawRadar();drawProgress();});
}
function canClaimDaily(){
  if (timeRewardsBlocked()) return false;
  const now = timeNow();
  const last = save.daily.lastVisit || 0;
  const diff = now - last;
  return diff >= 24 * 60 * 60 * 1000;
}
function dailyStreakText(){
  return 'серия ' + (save.daily.streak || 0) + ' дн.';
}
function claimDailyBonus(){
  if (timeRewardsBlocked()){ notifyTimeBlocked(); return; }
  const now = timeNow();
  const last = save.daily.lastVisit || 0;
  if (now - last < 24 * 60 * 60 * 1000) return;
  const broken = last > 0 && now - last >= 48 * 60 * 60 * 1000;
  const streak = (broken ? 0 : (save.daily.streak || 0)) + 1;
  const reward = 100 + streak * 50;
  save.daily.streak = streak;
  save.daily.lastVisit = now;
  persist();
  addCoins(reward);
  clickSound();
  alert('Ежедневный бонус!\n+' + reward + ' монет\nСерия: ' + streak + ' день');
  renderProfile();
}


tabsEl.addEventListener('click', e => {
  const b = e.target.closest('.tab'); if (!b) return;
  clickSound();
  if (b.dataset.goal){
    goalTab = b.dataset.goal;
    if (goalTab === 'campaign'){ goalsState.questShown = 24; goalsState.questDoneShown = 10; }
    else if (goalTab === 'quests'){ goalsState.taskShown = 10; goalsState.taskDoneShown = 10; }
    staggerOnce = true;
    renderGoals();
  } else {
    tab = b.dataset.tab;
    save.ui = save.ui || {}; save.ui.tab = tab; persist();
    staggerOnce = true;
    renderShop();
  }
  listEl.scrollTop = 0;
});
function buyAct(b){
  const { act, cat, id } = b.dataset;
  if (!act || !['buy', 'eq', 'up'].includes(act)) return;
  clickSound();
  const nope = () => b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 220 });
  if (act === 'buy'){
    const it = (CATS[cat] || []).find(x => x.id === id);
    if (!it) return;
    if (save.coins < it.price || save.owned[cat].includes(id)) return nope();
    save.coins -= it.price; save.owned[cat].push(id); save.eq[cat] = id;
  } else if (act === 'eq'){
    if (!(CATS[cat] || []).some(x => x.id === id) || !save.owned[cat].includes(id)) return;
    save.eq[cat] = id;
  } else if (act === 'up'){
    const u = UPGS.find(x => x.id === id), lvl = save.upg[id] || 0;
    if (!u || lvl >= u.prices.length || save.coins < u.prices[lvl]) return nope();
    save.coins -= u.prices[lvl]; save.upg[id] = lvl + 1;
  }
  persist(); applyCosmetics(); updateHud(false); renderShop();
}

