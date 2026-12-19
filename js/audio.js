// Звук: Web Audio API, синтез эффектов, переключатель звука

let soundOn = true;
try { const v = localStorage.getItem('tsnake_sound'); if (v !== null) soundOn = v === '1'; } catch(e){}

function toggleSound(){
  soundOn = !soundOn;
  try { localStorage.setItem('tsnake_sound', soundOn ? '1' : '0'); } catch(e){}
  if (soundOn && typeof popSound === 'function') popSound();
  if (typeof renderProfile === 'function') renderProfile();
}

// ---------- Web Audio ----------
let audioCtx = null, masterGain = null, liveVoices = 0, noiseBuf = null;
const MAX_VOICES = 10;
function ac(){
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.9;
  masterGain.connect(audioCtx.destination);
  return audioCtx;
}
function resumeAudio(){
  if (!soundOn) return;
  const a = ac();
  if (a && a.state !== 'running' && typeof a.resume === 'function'){ try { a.resume().catch(()=>{}); } catch(e){} }
}
function suspendAudio(){
  if (audioCtx && typeof audioCtx.suspend === 'function'){ try { audioCtx.suspend().catch(()=>{}); } catch(e){} }
}
function handleAudioResume(){
  if (document.hidden) return;
  resumeAudio();
}
function tone({type='sine', f0, f1, t=0, dur=0.4, vol=0.2, delay=0}){
  if (liveVoices >= MAX_VOICES) return;
  const a = ac(); if (!a || !masterGain) return;
  try {
    const now = a.currentTime + delay;
    const osc = a.createOscillator(), gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), now + t);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(masterGain);
    osc.onended = () => { liveVoices--; try { osc.disconnect(); gain.disconnect(); } catch(e){} };
    osc.start(now); osc.stop(now + dur + 0.03);
    liveVoices++;
  } catch(e){}
}
function popSound(){ if (!soundOn) return; resumeAudio(); tone({ f0: 520, f1: 260, t: .18, dur: .45, vol: .22 }); }
function clickSound(){ if (!soundOn) return; resumeAudio(); tone({ type: 'square', f0: 600, f1: 1200, t: .08, dur: .13, vol: .12 }); }
function portalSound(){ if (!soundOn) return; resumeAudio(); tone({ f0: 400, f1: 900, t: .15, dur: .36, vol: .18 }); }
function recordSound(){
  if (!soundOn) return; resumeAudio();
  tone({ f0: 520, f1: 780, t: .12, dur: .22, vol: .16 });
  tone({ f0: 660, f1: 990, t: .12, dur: .3, vol: .16, delay: .12 });
  tone({ f0: 880, f1: 1320, t: .12, dur: .4, vol: .14, delay: .27 });
}
function deathSound(){
  if (!soundOn) return; resumeAudio();
  tone({ type: 'triangle', f0: 320, f1: 70, t: .55, dur: .6, vol: .2 });
  tone({ type: 'sine', f0: 160, f1: 40, t: .6, dur: .7, vol: .12, delay: .05 });
}
function levelUpSound(){
  if (!soundOn) return; resumeAudio();
  tone({ f0: 480, f1: 640, t: .1, dur: .18, vol: .12 });
  tone({ f0: 640, f1: 960, t: .1, dur: .3, vol: .12, delay: .12 });
}
function toastSound(){
  if (!soundOn) return; resumeAudio();
  tone({ f0: 740, f1: 980, t: .09, dur: .16, vol: .12 });
  tone({ f0: 980, f1: 1480, t: .1, dur: .3, vol: .12, delay: .1 });
}
function lavaSound(){
  if (!soundOn) return; resumeAudio();
  tone({ type: 'sawtooth', f0: 50 + Math.random() * 30, f1: 30 + Math.random() * 20, t: .4, dur: .5, vol: .12 });
  const a = ac(); if (!a || !masterGain) return;
  try {
    if (!noiseBuf){
      noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 0.08), a.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.1;
    }
    const ns = a.createBufferSource(); ns.buffer = noiseBuf;
    const ng = a.createGain(); ng.gain.value = 0.08;
    ns.connect(ng).connect(masterGain);
    ns.onended = () => { try { ns.disconnect(); ng.disconnect(); } catch(e){} };
    ns.start(a.currentTime + 0.05);
  } catch(e){}
}
['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend'].forEach(ev => addEventListener(ev, handleAudioResume, { passive: true }));
