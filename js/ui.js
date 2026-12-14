/* Gabaritô · ui.js
   Utilidades de interface: toast, folhas, modais, sons e confete. */
'use strict';

/* ---------- UI helpers ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => { t.className = ''; }, 2600); }
function overlay(html) { const o = $('#overlay'); o.className = 'show'; o.innerHTML = html; }
function closeOverlay() { const o = $('#overlay'); o.className = ''; o.innerHTML = ''; }
function sheet(inner, style = '') { overlay(`<div class="backdrop" data-act="close-overlay"></div><div class="sheet" style="${style}"><div class="grab"></div>${inner}</div>`); }
function modal(inner) { overlay(`<div class="backdrop"></div><div class="modal">${inner}</div>`); }

let AC;
function unlockAudio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); }
function tone(f, t0, dur, type = 'sine', vol = .14) {
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .05);
}
function sound(k) {
  if (!S.settings.sound || !AC) return;
  try {
    if (k === 'ok') { tone(880, 0, .12); tone(1320, .08, .22); }
    else if (k === 'bad') { tone(220, 0, .18, 'square', .06); tone(165, .12, .25, 'square', .06); }
    else if (k === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, .3)); }
    else if (k === 'fire') { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .07, .25, 'triangle', .12)); }
  } catch (e) {}
}
function confetti() {
  const c = document.createElement('div'); c.className = 'confetti';
  const cols = ['#2BB673', '#2F9BFF', '#FFC531', '#FF5A5F', '#9B5DE5', '#FF9F1C'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % 6];
    p.style.animationDelay = Math.random() * .5 + 's'; p.style.animationDuration = (1.8 + Math.random() * 1.4) + 's';
    c.appendChild(p);
  }
  document.body.appendChild(c); setTimeout(() => c.remove(), 4000);
}

function examInfo() {
  const ex = S.settings.exam; if (!ex) return null;
  const d = diffDays(dkey(), ex), name = S.settings.examName || 'a prova';
  return { days: d, name, text: d > 1 ? `Faltam <b>${d}</b> dias para ${esc(name)}` : d === 1 ? `É <b>amanhã</b>! ${esc(name)}` : d === 0 ? `É <b>hoje</b>! Boa prova!` : `${esc(name)} já passou` };
}

function weekRow() {
  const t = dkey(); let h = '';
  for (let i = 6; i >= 0; i--) {
    const k = addDays(t, -i), d = S.days[k], cls = d && d.goal ? 'on' : d && d.frozen ? 'fz' : '';
    h += `<div class="wday ${cls} ${i === 0 ? 'today' : ''}"><span>${WD[parseKey(k).getDay()]}</span><i>${cls === 'on' ? I('check') : cls === 'fz' ? I('snow') : ''}</i></div>`;
  }
  return `<div class="week">${h}</div>`;
}
