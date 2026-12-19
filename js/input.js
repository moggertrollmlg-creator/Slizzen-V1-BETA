// Ввод: свайпы, клавиатура, пауза, старт/продолжение забега

// ---------- ввод ----------
let sx = null, sy = null, swipeUsed = false, deathUiAt = 0;
c.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; swipeUsed = false; });
c.addEventListener('pointermove', e => {
  if (sx == null || state !== 'play' || portalRide || swipeUsed) return;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  const adx = Math.abs(dx), ady = Math.abs(dy);
  if (Math.max(adx, ady) > 16 && Math.max(adx, ady) > 1.4 * Math.min(adx, ady)){
    if (adx > ady) setDir(dx > 0 ? 1 : -1, 0); else setDir(0, dy > 0 ? 1 : -1);
    swipeUsed = true;
    sx = e.clientX; sy = e.clientY;
    try { navigator.vibrate && navigator.vibrate(8); } catch(e){}
  }
});
c.addEventListener('pointerup', e => {
  if (state === 'dying'){ sx = null; swipeUsed = false; return; }
  if (swipeUsed){ sx = null; swipeUsed = false; return; }
  if (sx != null && Math.hypot(e.clientX - sx, e.clientY - sy) < 16 && state !== 'play' && !shopOpen && !overlay.classList.contains('hide')){
    if (state === 'dead' && performance.now() - deathUiAt < 250) { sx = null; swipeUsed = false; return; }
    if (state === 'paused') resumeGame(); else start();
  }
  sx = null; swipeUsed = false;
});
c.addEventListener('pointercancel', () => { sx = null; swipeUsed = false; });
function canStartRun(){
  return state === 'ready' || (state === 'dead' && performance.now() - deathUiAt >= 250);
}
function resumeGame(){
  if (state !== 'paused') return;
  clickSound(); state = 'play'; ui();
}
const KEY_DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
                  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const KEY_CHAR = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], 'ц': [0, -1], 'ы': [0, 1], 'ф': [-1, 0], 'в': [1, 0] };
addEventListener('keydown', e => {
  if (shopOpen){ if (e.key === 'Escape') closeShop(); return; }
  const m = KEY_DIR[e.code] || KEY_CHAR[String(e.key || '').toLowerCase()];
  if (m){
    if (state === 'paused') resumeGame();
    else if (canStartRun()) start();
    if (state === 'play') setDir(...m);
    e.preventDefault();
    return;
  }
  if (e.code === 'Space' || e.key === ' '){
    if (state === 'paused') resumeGame();
    else if (canStartRun()) start();
    e.preventDefault();
    return;
  }
  if (e.key === 'p' || e.key === 'P'){ if (state === 'play' || state === 'paused'){ togglePause(); e.preventDefault(); } }
});

$('pauseBtn').addEventListener('click', () => { if (state === 'play' || state === 'paused') togglePause(); });
if (state === 'play' && !shopOpen) ensureBackGuard();
