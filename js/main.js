// Точка входа: игровой цикл и инициализация приложения

let lastPlayingCls = null, lastDayCheck = 0, lastGuardCheck = 0;

function frame(t){
  if (document.hidden){ lastT = t; requestAnimationFrame(frame); return; }
  const dt = Math.min(50, t - lastT); lastT = t;
  if (t - lastGuardCheck > 5000){
    lastGuardCheck = t;
    updateTimeGuard();
    syncServerTime(false);
  }
  if (t - lastDayCheck > 30000){
    lastDayCheck = t;
    if (ensureDailyTasks() && typeof shopOpen !== 'undefined' && shopOpen && panelPage === 'goals') renderGoals();
  }
  const playingNow = state === 'play';
  if (playingNow !== lastPlayingCls){ lastPlayingCls = playingNow; document.documentElement.classList.toggle('playing', playingNow); }
  if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
  if (recoil > 0) recoil = Math.max(0, recoil - dt / 400);
  const e = updateFrame(dt);
  renderFrame(e, dt);
  requestAnimationFrame(frame);
}
applyCosmetics(); applyMap();
if (save.ui){
  tab = save.ui.tab || 'trail';
  panelPage = 'game';
  shopOpen = false;
  save.ui.shopOpen = false; save.ui.panelPage = 'game';
}
applyAccent();
applyUiStyle();
applyIcons();
layout(); reset(); ui();
if (shopOpen){
  shopEl.classList.add('open');
  if (panelPage === 'shop') renderShop(); else if (panelPage === 'profile') renderProfile(); else if (panelPage === 'goals') renderGoals(); else renderMaps();
  setNav(panelPage);
} else {
  setNav(panelPage);
}
requestAnimationFrame(frame);
addEventListener('pagehide', () => { syncBest(); persist(); });
addEventListener('beforeunload', () => { syncBest(); persist(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden){
    if (state === 'play'){ state = 'paused'; ui(); }
    suspendAudio();
  } else if (audioCtx) {
    resumeAudio();
  }
  persist();
  if (!document.hidden){
    const guardChanged = updateTimeGuard();
    syncServerTime(true);
    if (ensureDailyTasks() && typeof shopOpen !== 'undefined' && shopOpen && panelPage === 'goals') renderGoals();
  }
});
addEventListener('blur', () => {
  if (state === 'play'){ state = 'paused'; ui(); persist(); }
  suspendAudio();
});
addEventListener('focus', () => { if (audioCtx) resumeAudio(); updateTimeGuard(); syncServerTime(true); });
addEventListener('pageshow', () => { if (audioCtx) resumeAudio(); });
if ('serviceWorker' in navigator && location.protocol !== 'file:') { window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(()=>{})); }
