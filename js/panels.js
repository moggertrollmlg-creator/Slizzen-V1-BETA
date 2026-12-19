// Панели: магазин, карты, цели, профиль, навигация, ежедневный бонус

// ---------- магазин ----------
const shopEl = $('shop'), listEl = $('list'), tabsEl = $('tabs'), shopCoins = $('shopCoins');
const TABS = [['trail', 'Следы'], ['skin', 'Скины'], ['size', 'Размер'], ['upg', 'Улучшения']];
let shopOpen = false, tab = 'trail', goalTab = 'quests';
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
      const next = dx < 0 ? 'ach' : 'quests';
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

function previewHTML(cat, it){
  if (cat === 'skin') return `<div class="sw" style="background:linear-gradient(90deg,rgb(${it.head}),rgb(${it.tail}))"></div>`;
  if (cat === 'size'){ const d = Math.round(12 * it.mult); return `<div class="hd" style="width:${d}px;height:${d}px"></div>`; }
  return it.pv;
}
function renderShop(){
  $('shop').querySelector('h2').textContent = 'Магазин';
  tabsEl.style.display = ''; listEl.style.display = '';
  shopCoins.textContent = Math.floor(save.coins);
  tabsEl.innerHTML = TABS.map(([id, n]) => `<button class="tab ${id === tab ? 'on' : ''}" data-tab="${id}">${n}</button>`).join('');
  let html = '';
  if (tab === 'upg'){
    html += `<div class="hint">Улучшения постоянные: действуют во всех следующих забегах.</div>`;
    for (const u of UPGS){
      const lvl = save.upg[u.id] || 0, max = u.prices.length;
      const pips = Array.from({ length: max }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      let btn;
      if (lvl >= max) btn = `<button class="buy max" disabled>Макс.</button>`;
      else { const p = u.prices[lvl]; btn = `<button class="buy ${save.coins >= p ? '' : 'dim'}" data-act="up" data-id="${u.id}"><span class="ci">${ICONS.coin}</span>${p}</button>`; }
      html += `<div class="card"><div class="pv">${u.pv}</div><div class="tx"><div class="nm">${u.name}</div><div class="ds">${u.desc}</div><div class="pips">${pips}</div></div>${btn}</div>`;
    }
  } else {
    if (tab === 'size') html += `<div class="hint">Большая голова сама подхватывает еду, бонусы и пыльцу рядом с собой — но так же заденет и дебаф. ×1.3 — 4 соседние клетки, ×1.6 — все 8 соседей, ×2 — до 2 клеток. Стены и лава по-прежнему опасны только при входе в клетку.</div>`;
    for (const it of CATS[tab]){
      const owned = save.owned[tab].includes(it.id), eq = save.eq[tab] === it.id;
      let btn;
      if (eq) btn = `<button class="buy sel" disabled>Выбрано</button>`;
      else if (owned) btn = `<button class="buy" data-act="eq" data-cat="${tab}" data-id="${it.id}">Выбрать</button>`;
      else btn = `<button class="buy ${save.coins >= it.price ? '' : 'dim'}" data-act="buy" data-cat="${tab}" data-id="${it.id}"><span class="ci">${ICONS.coin}</span>${it.price}</button>`;
      html += `<div class="card ${eq ? 'eq' : ''}"><div class="pv">${previewHTML(tab, it)}</div><div class="tx"><div class="nm">${it.name}</div><div class="ds">${it.desc}</div></div>${btn}</div>`;
    }
  }
  listEl.innerHTML = html;
}

function questProgress(q){
  if(q.kind==='score') return Math.min(q.goal, save.stats.bestRunScore || score);
  if(q.kind==='food') return Math.min(q.goal, save.stats.food || 0);
  if(q.kind==='bonuses') return Math.min(q.goal, save.stats.bonuses || 0);
  if(q.kind==='games') return Math.min(q.goal, save.stats.games || 0);
  if(q.kind==='coins') return Math.min(q.goal, Math.floor(save.coins || 0));
  if(q.kind==='gold') return Math.min(q.goal, save.stats.gold || 0);
  if(q.kind==='pollen') return Math.min(q.goal, save.stats.pollen || 0);
  if(q.kind==='portal') return Math.min(q.goal, save.stats.portals || 0);
  if(q.kind==='time') return Math.min(q.goal, Math.max(Math.floor((runTime||0)/1000), save.stats.bestTime||0));
  if(q.kind==='shrink') return Math.min(q.goal, save.stats.shrink||0);
  if(q.kind==='debuff') return Math.min(q.goal, save.stats.debuffs||0);
  if(q.kind==='combo') return Math.min(q.goal, save.stats.bestCombo||0);
  if(q.kind==='totaltime') return Math.min(q.goal, Math.floor((save.stats.time||0)/1000));
  if(q.kind==='clean') return Math.min(q.goal, save.stats.cleanRuns||0);
  return 0;
}
function renderMaps(){
  $('shop').querySelector('h2').textContent = 'Карты';
  tabsEl.style.display = 'none'; listEl.style.display = '';
  shopCoins.textContent = Math.floor(save.coins);
  const mapsHtml = MAPS.map(m=>{
    const owned=save.ownedMaps.includes(m.id), selected=save.map===m.id;
    const rec = Math.max(save.bestByMap[m.id] || 0, selected ? Math.max(runMaxScore || 0, score || 0) : 0);
    const action = selected ? '<button class="buy sel" disabled>Выбрана</button>' : owned ? `<button class="buy" data-map="${m.id}">Выбрать</button>` : `<button class="buy ${save.coins>=m.price?'':'dim'}" data-buy-map="${m.id}"><span class="ci">${ICONS.coin}</span>${m.price}</button>`;
    return `<div class="mapCard ${selected?'cur':''}"><div class="mapTop"><div class="mapPreview" style="background:${m.preview}"></div><div class="tx"><div class="nm">${m.name}${selected?'<span class="curBadge">сейчас</span>':''}</div><div class="ds">${m.desc}</div><div class="ds mapRec">Рекорд: ${rec > 0 ? rec + ' очк.' : '—'}</div></div>${action}</div><div class="mapAbout">${m.about}</div></div>`;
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
  checkAchievements();
  const qDone = QUESTS.filter(q => save.quests[q.id]).length;
  const aDone = ACHIEVEMENTS.filter(a => save.achievements[a.id]).length;
  tabsEl.innerHTML = `<button class="tab ${goalTab==='quests'?'on':''}" data-goal="quests">Задания</button><button class="tab ${goalTab==='ach'?'on':''}" data-goal="ach">Достижения</button>`;
  let html = '';
  if (goalTab === 'ach'){
    const active = ACHIEVEMENTS.filter(a => !save.achievements[a.id]).slice(0, 3);
    html += `<div class="profileSection">ДОСТИЖЕНИЯ · ${aDone} / ${ACHIEVEMENTS.length}</div>`;
    html += active.length
      ? active.map(a => `<div class="achievement locked"><span class="aico">${a.icon}</span><div><b>${a.title}</b><small>${a.desc}</small></div></div>`).join('') + `<div class="hint">Показаны 3 ближайших достижения — выполни одно, и появится следующее.</div>`
      : `<div class="achievement"><span class="aico">${ICONS.record}</span><div><b>Все достижения выполнены!</b><small>Получено ${aDone} из ${ACHIEVEMENTS.length}</small></div></div>`;
  } else {
    const active = QUESTS.filter(q => !save.quests[q.id]).slice(0, 3);
    html += `<div class="profileSection">ЗАДАНИЯ · ${qDone} / ${QUESTS.length}</div>`;
    if (active.length){
      html += active.map(q=>{
        const progress=questProgress(q), pct=Math.min(100,progress/q.goal*100);
        return `<div class="questCard"><div class="questTop"><span>${q.title}</span><span>+${q.reward} ${ICONS.coin}</span></div><div class="questDesc">${q.desc}</div><div class="questBar"><i style="width:${pct}%"></i></div><div class="questDesc">${progress+' / '+q.goal}</div>${progress>=q.goal?`<button class="questClaim" data-claim-quest="${q.id}">Забрать награду</button>`:''}</div>`;
      }).join('');
      html += `<div class="hint">Показаны 3 текущих задания — после получения награды появляется следующее.</div>`;
    } else {
      html += `<div class="questCard"><div class="questTop"><span>Все задания выполнены!</span><span>${ICONS.record}</span></div><div class="questDesc">Получено ${qDone} из ${QUESTS.length}</div></div>`;
    }
  }
  listEl.innerHTML = html;
  updateGoalBadge();
}
listEl.addEventListener('click', e=>{
  const claim=e.target.closest('[data-claim-quest]');
  if(claim){
    const q=QUESTS.find(x=>x.id===claim.dataset.claimQuest);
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
      <div class="settingsMeta"><b>${canClaimDaily() ? 'Бонус доступен' : 'Уже получен'}</b><small>${canClaimDaily() ? 'Забери награду за вход' : 'Возвращайся завтра'} · ${dailyStreakText()}</small></div>
      <button class="buy" id="dailyBonus">${canClaimDaily() ? 'Забрать' : 'Завтра'}</button>
    </div>
    <div class="profileSection">НАСТРОЙКИ</div>
    <div class="settingsRow"><span>Звук</span><button class="soundToggle" id="soundToggle">${soundOn?'ВКЛ':'ВЫКЛ'}</button></div>
    <div class="settingsRow"><span>Цвет интерфейса</span><div class="themeRow">${THEMES.map(t=>`<button class="themeDot" data-theme="${t.id}" title="${t.name}" aria-label="${t.name}" style="width:32px;height:32px;border-radius:50%;border:2px solid ${((save.ui&&save.ui.theme)||'white')===t.id?'#fff':'transparent'};background:${t.c};padding:0"></button>`).join('')}</div></div>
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
    if(name!==null && name.trim()){save.nickname=name.trim().slice(0,18);persist();renderProfile();}
  });
  // смену темы вешаем один раз через делегирование, чтобы не навешивать обработчики при каждом рендере
  document.querySelectorAll('.themeDot').forEach(d => {
    d.removeEventListener('click', handleThemeClick);
    d.addEventListener('click', handleThemeClick);
  });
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
        if (!isObj(parsed)){ alert('Файл не является корректным сохранением'); return; }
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
  const db=$('dailyBonus'); if(db) db.addEventListener('click',()=>{if(canClaimDaily()){claimDailyBonus();}else{alert('Бонус будет доступен через 24 часа с последнего получения.');}});
    const fxBtn=$('lowFxBtn'); if(fxBtn) fxBtn.addEventListener('click',()=>{ setLowFX(!lowFX); fxBtn.textContent = lowFX?'ВКЛ':'ВЫКЛ'; fxBtn.setAttribute('aria-pressed', String(lowFX)); renderProfile(); });
requestAnimationFrame(()=>{drawRadar();drawProgress();});
}
function canClaimDaily(){
  const now = Date.now();
  const last = save.daily.lastVisit || 0;
  const diff = now - last;
  return diff >= 24 * 60 * 60 * 1000;
}
function dailyStreakText(){
  return 'серия ' + (save.daily.streak || 0) + ' дн.';
}
function claimDailyBonus(){
  const now = Date.now();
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
    renderGoals();
  } else {
    tab = b.dataset.tab;
    save.ui = save.ui || {}; save.ui.tab = tab; persist();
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

