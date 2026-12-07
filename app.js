/* Gabaritô — trilha diária de questões de concurso (app web instalável)
   Tudo fica salvo no próprio iPhone (localStorage). Sem servidor, sem custo. */
'use strict';
{
const LESSON_SIZE = 5, MAX_HEARTS = 5, HEART_MIN = 30, XP_Q = 10, XP_RETRY = 5, XP_PERFECT = 10;
const MAX_FREEZES = 2;
const SCRIPT_NAME = 'Gabarito'; // nome do script no app Scriptable
const UNIT_COLORS = [['#2BB673','#1E9158'],['#2F9BFF','#1777D1'],['#9B5DE5','#7A3FC4'],['#FF9F1C','#D97F00'],['#F15BB5','#C93A92'],['#00BBA7','#00917F']];
const OFFSETS = [0, 48, 72, 48, 0, -48, -72, -48];
const WD = ['D','S','T','Q','Q','S','S'];
const MONTHS = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = s => esc(s).replace(/\n/g, '<br>');
const plural = (n, a, b) => n === 1 ? a : b;
const isStandalone = () => window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- armazenamento ---------- */
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('gab.' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('gab.' + k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- datas (sempre no fuso local) ---------- */
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
const diffDays = (a, b) => { const A = parseKey(a), B = parseKey(b); return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 864e5); };
const brDate = k => { const [y, m, d] = k.split('-'); return d + '/' + m + '/' + y; };

/* ---------- estado ---------- */
function defaultState() {
  return {
    xp: 0, days: {}, done: {}, wrong: {}, hearts: MAX_HEARTS, heartsAt: Date.now(),
    freezes: 0, bestStreak: 0, perfect: 0, lessons: 0, totalQ: 0, totalC: 0, bySubject: {},
    since: dkey(), onboarded: false, hideInstall: false, lastSheetSync: '',
    settings: { goal: 10, hour: 20, exam: '', examName: '', hearts: true, sound: true, widget: false, sheetUrl: '' }
  };
}
let S = defaultState();
let Q = [], QI = {}, T = { units: [], lessons: [] };
let tab = 'trilha', calOffset = 0, LS = null, onbStep = 0, scrolledOnce = false, celebrateGoal = false;

function save() { store.set('state', S); }
function today() { const k = dkey(); return S.days[k] || { q: 0, c: 0, xp: 0 }; }
function todayRec() { const k = dkey(); return S.days[k] || (S.days[k] = { q: 0, c: 0, xp: 0 }); }
const dayOk = k => { const d = S.days[k]; return !!(d && (d.goal || d.frozen)); };

function streakInfo() {
  const t = dkey();
  const doneToday = !!(S.days[t] && S.days[t].goal);
  let k = doneToday ? t : addDays(t, -1), n = 0;
  while (dayOk(k)) { n++; k = addDays(k, -1); }
  return { streak: n, doneToday, last: n ? (doneToday ? t : addDays(t, -1)) : '' };
}

/* Protetor de foguinho: cobre dias perdidos automaticamente */
function applyFreezes() {
  const t = dkey(); let k = addDays(t, -1); const gap = [];
  for (let i = 0; i < 60 && !dayOk(k); i++) { gap.push(k); k = addDays(k, -1); }
  if (!gap.length || !dayOk(k) || gap.length > S.freezes) return;
  gap.forEach(g => { S.days[g] = Object.assign(S.days[g] || { q: 0, c: 0, xp: 0 }, { frozen: true }); });
  S.freezes -= gap.length; save();
  setTimeout(() => toast(`🧊 ${gap.length} protetor${gap.length > 1 ? 'es' : ''} salvou seu foguinho!`), 600);
}

function regenHearts() {
  if (S.hearts >= MAX_HEARTS) { S.hearts = MAX_HEARTS; S.heartsAt = Date.now(); return; }
  const step = HEART_MIN * 60000, n = Math.floor((Date.now() - S.heartsAt) / step);
  if (n > 0) { S.hearts = Math.min(MAX_HEARTS, S.hearts + n); S.heartsAt += n * step; if (S.hearts >= MAX_HEARTS) S.heartsAt = Date.now(); save(); }
}
function loseHeart() {
  if (S.hearts >= MAX_HEARTS) S.heartsAt = Date.now();
  S.hearts = Math.max(0, S.hearts - 1);
}
function minutesToHeart() { return Math.max(1, Math.ceil((S.heartsAt + HEART_MIN * 60000 - Date.now()) / 60000)); }

function addXP(n) { S.xp += n; todayRec().xp += n; }

function recordAnswer(q, ok, mode) {
  const k = dkey(), d = todayRec();
  d.q++; if (ok) d.c++;
  S.totalQ++; if (ok) S.totalC++;
  const bs = S.bySubject[q.materia] || (S.bySubject[q.materia] = { q: 0, c: 0 });
  bs.q++; if (ok) bs.c++;
  const w = S.wrong[q.id];
  if (!ok) S.wrong[q.id] = { box: 0, due: addDays(k, 1), n: (w ? w.n : 0) + 1 };
  else if (w && mode === 'review') { w.box++; if (w.box >= 4) delete S.wrong[q.id]; else w.due = addDays(k, [1, 3, 7, 15][w.box]); }
  if (!d.goal && d.q >= S.settings.goal) {
    d.goal = true; celebrateGoal = true;
    const st = streakInfo();
    S.bestStreak = Math.max(S.bestStreak, st.streak);
    if (st.streak > 0 && st.streak % 7 === 0 && S.freezes < MAX_FREEZES) { S.freezes++; d.freezeWon = true; }
  }
  save();
}

/* ---------- questões: importação de CSV ---------- */
function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const cnt = ch => first.split(ch).length;
  const delim = [';', ',', '\t'].sort((a, b) => cnt(b) - cnt(a))[0];
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}

const ALIAS = { materia: 'materia', disciplina: 'materia', assunto: 'assunto', topico: 'assunto', tema: 'assunto', banca: 'banca', ano: 'ano',
  enunciado: 'enunciado', questao: 'enunciado', pergunta: 'enunciado', a: 'A', b: 'B', c: 'C', d: 'D', e: 'E',
  gabarito: 'gabarito', resposta: 'gabarito', correta: 'gabarito', comentario: 'comentario', explicacao: 'comentario', justificativa: 'comentario' };

function questionsFromCSV(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return { qs: [], skipped: [] };
  const head = rows[0].map(h => ALIAS[norm(h).replace(/^alternativa\s*/, '')] || null);
  const qs = [], skipped = [], seen = new Set();
  rows.slice(1).forEach((r, i) => {
    const o = {}; head.forEach((h, j) => { if (h) o[h] = (r[j] || '').trim(); });
    const line = i + 2;
    if (!o.enunciado) { skipped.push(`linha ${line}: sem enunciado`); return; }
    const letters = ['A', 'B', 'C', 'D', 'E'].filter(l => o[l]);
    const type = letters.length >= 2 ? 'me' : 'ce';
    let g = norm(o.gabarito).toUpperCase();
    if (type === 'ce') g = /^(C|CERTO|V|VERDADEIRO|CORRETO)$/.test(g) ? 'C' : /^(E|ERRADO|F|FALSO|INCORRETO)$/.test(g) ? 'E' : '';
    else g = g.charAt(0);
    if (!g || (type === 'me' && !letters.includes(g))) { skipped.push(`linha ${line}: gabarito inválido`); return; }
    const materia = o.materia || 'Geral', assunto = o.assunto || 'Geral';
    let id = hash(materia + '|' + o.enunciado + '|' + (o.A || ''));
    while (seen.has(id)) id += 'x';
    seen.add(id);
    qs.push({ id, materia, assunto, banca: o.banca || '', ano: o.ano || '', enunciado: o.enunciado, type,
      alts: type === 'me' ? letters.map(l => ({ l, t: o[l] })) : [], gab: g, com: o.comentario || '' });
  });
  return { qs, skipped };
}

function setQuestions(qs) {
  Q = qs; store.set('questions', Q);
  QI = {}; Q.forEach(q => { QI[q.id] = q; });
  buildTrail();
}

function applyImport(text, silent) {
  const { qs, skipped } = questionsFromCSV(text);
  if (!qs.length) { if (!silent) toast('Não encontrei questões. Confira as colunas do modelo.'); return false; }
  const before = Q.length;
  setQuestions(qs);
  if (!silent) {
    modal(`${capi(80, 'bounce')}<h3>Questões importadas!</h3>
      <p><b style="color:var(--green)">${qs.length}</b> questões em <b>${T.units.length}</b> ${plural(T.units.length, 'matéria', 'matérias')} e <b>${T.lessons.length}</b> lições.${before ? ` Antes eram ${before}.` : ''}</p>
      ${skipped.length ? `<p style="font-size:13px">${skipped.length} ${plural(skipped.length, 'linha ignorada', 'linhas ignoradas')}: ${esc(skipped.slice(0, 4).join('; '))}${skipped.length > 4 ? '…' : ''}</p>` : ''}
      <button class="btn" data-act="close-go-trail">VER TRILHA</button>`);
  }
  render();
  return true;
}

function sheetCsvUrls(u) {
  u = u.trim();
  if (/output=csv|format=csv|tqx=out:csv/.test(u)) return [u];
  const m = u.match(/\/spreadsheets\/d\/(e\/)?([a-zA-Z0-9_-]+)/);
  if (!m) return [u];
  const gid = (u.match(/[#&?]gid=(\d+)/) || [])[1] || '0';
  if (m[1]) return [`https://docs.google.com/spreadsheets/d/e/${m[2]}/pub?output=csv&gid=${gid}`];
  return [`https://docs.google.com/spreadsheets/d/${m[2]}/export?format=csv&gid=${gid}`,
          `https://docs.google.com/spreadsheets/d/${m[2]}/gviz/tq?tqx=out:csv&gid=${gid}`];
}

async function importFromSheet(url, silent) {
  if (!url) return;
  if (!silent) toast('Buscando a planilha…');
  for (const u of sheetCsvUrls(url)) {
    try {
      const r = await fetch(u, { cache: 'no-store' });
      if (!r.ok) continue;
      const txt = await r.text();
      if (/^\s*<(!doctype|html)/i.test(txt)) continue;
      if (applyImport(txt, silent)) { S.lastSheetSync = dkey(); save(); if (silent) toast('📥 Questões atualizadas da planilha'); return; }
    } catch (e) { /* tenta o próximo formato */ }
  }
  if (!silent) modal(`<div style="font-size:48px">🔗</div><h3>Não consegui ler a planilha</h3>
    <p>No Google Planilhas, toque em <b>Compartilhar → Acesso geral → Qualquer pessoa com o link (Leitor)</b> e copie o link de novo.</p>
    <button class="btn" data-act="close-overlay">ENTENDI</button>`);
}

async function loadDefaultQuestions() {
  if (window.GAB_EMBEDDED_CSV) { setQuestions(questionsFromCSV(window.GAB_EMBEDDED_CSV).qs); return; }
  try { const r = await fetch('questoes.csv'); if (r.ok) setQuestions(questionsFromCSV(await r.text()).qs); } catch (e) {}
}

/* ---------- trilha ---------- */
function buildTrail() {
  const units = [], um = {};
  for (const q of Q) {
    let u = um[q.materia];
    if (!u) { u = um[q.materia] = { name: q.materia, topics: [], tm: {} }; units.push(u); }
    let t = u.tm[q.assunto];
    if (!t) { t = u.tm[q.assunto] = { name: q.assunto, qs: [] }; u.topics.push(t); }
    t.qs.push(q);
  }
  const lessons = [];
  units.forEach((u, ui) => {
    u.lessons = [];
    u.topics.forEach(t => {
      const n = Math.ceil(t.qs.length / LESSON_SIZE);
      for (let i = 0; i < n; i++) {
        const L = { key: u.name + '|' + t.name + '|' + i, unit: ui, unitName: u.name, topic: t.name, idx: i, of: n, qs: t.qs.slice(i * LESSON_SIZE, (i + 1) * LESSON_SIZE) };
        u.lessons.push(L); lessons.push(L);
      }
    });
  });
  T = { units, lessons };
}
const lessonByKey = k => T.lessons.find(l => l.key === k);
function lessonState(L) {
  if (S.done[L.key]) return 'done';
  const ul = T.units[L.unit].lessons;
  return ul.findIndex(l => !S.done[l.key]) === ul.indexOf(L) ? 'current' : 'locked';
}

/* ---------- mascote: Capi, a capivara concurseira ---------- */
function capi(size = 96, cls = '') {
  return `<svg class="capi ${cls}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="113" rx="34" ry="5" fill="#000" opacity=".08"/>
  <circle cx="29" cy="36" r="10" fill="#8A5A2E"/><circle cx="29" cy="36" r="5" fill="#5E3B1C"/>
  <circle cx="91" cy="36" r="10" fill="#8A5A2E"/><circle cx="91" cy="36" r="5" fill="#5E3B1C"/>
  <rect x="16" y="27" width="88" height="82" rx="40" fill="#B67D46"/>
  <path d="M24 60 Q60 40 96 60" stroke="#C99260" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/>
  <ellipse cx="60" cy="87" rx="30" ry="20" fill="#8E5F33"/>
  <ellipse cx="51" cy="81" rx="3.6" ry="2.6" fill="#3B2412"/><ellipse cx="69" cy="81" rx="3.6" ry="2.6" fill="#3B2412"/>
  <path d="M52 93 Q60 99 68 93" stroke="#3B2412" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="25" cy="74" rx="7" ry="4" fill="#FF8FA3" opacity=".55"/><ellipse cx="95" cy="74" rx="7" ry="4" fill="#FF8FA3" opacity=".55"/>
  <circle cx="42" cy="57" r="13" fill="#fff" stroke="#24303F" stroke-width="4"/>
  <circle cx="78" cy="57" r="13" fill="#fff" stroke="#24303F" stroke-width="4"/>
  <path d="M55 56 Q60 52 65 56" stroke="#24303F" stroke-width="4" fill="none"/>
  <circle cx="44" cy="59" r="5.5" fill="#24303F"/><circle cx="80" cy="59" r="5.5" fill="#24303F"/>
  <circle cx="46" cy="57" r="1.8" fill="#fff"/><circle cx="82" cy="57" r="1.8" fill="#fff"/>
  <circle cx="60" cy="22" r="12" fill="#FF9F1C"/><circle cx="56" cy="18" r="3" fill="#FFC56B"/>
  <path d="M60 11 q6 -8 13 -4 q-5 6 -13 4z" fill="#2BB673"/>
</svg>`;
}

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
  return { days: d, name, text: d > 1 ? `Faltam <b>${d}</b> dias para ${esc(name)}` : d === 1 ? `É <b>amanhã</b>! ${esc(name)}` : d === 0 ? `É <b>hoje</b>! Boa prova 🍀` : `${esc(name)} já passou` };
}

function weekRow() {
  const t = dkey(); let h = '';
  for (let i = 6; i >= 0; i--) {
    const k = addDays(t, -i), d = S.days[k], cls = d && d.goal ? 'on' : d && d.frozen ? 'fz' : '';
    h += `<div class="wday ${cls} ${i === 0 ? 'today' : ''}"><span>${WD[parseKey(k).getDay()]}</span><i>${cls === 'on' ? '✓' : cls === 'fz' ? '❄' : ''}</i></div>`;
  }
  return `<div class="week">${h}</div>`;
}

/* ---------- render principal ---------- */
function render() {
  const app = $('#app');
  if (!S.onboarded) { app.innerHTML = onboardingHTML(); return; }
  regenHearts();
  const keepScroll = window.scrollY;
  app.innerHTML = topbarHTML() + `<main id="main">${tab === 'trilha' ? trailHTML() : tab === 'erros' ? reviewHTML() : tab === 'perfil' ? profileHTML() : settingsHTML()}</main>` + navHTML();
  if (tab === 'trilha' && !scrolledOnce) {
    scrolledOnce = true;
    const cur = document.querySelector('.has-bubble');
    if (cur && cur.getBoundingClientRect().top > innerHeight * .7) cur.scrollIntoView({ block: 'center' });
  } else window.scrollTo(0, keepScroll);
}

function topbarHTML() {
  const st = streakInfo();
  return `<header class="topbar">
    <div class="brand">${capi(34)}<span>Gabaritô</span></div>
    <div class="stats">
      <button class="stat ${st.doneToday ? 'fire-on' : 'fire-off'}" data-act="streak-info" aria-label="Foguinho"><span class="em">🔥</span><b>${st.streak}</b></button>
      <span class="stat xp"><span class="em">⭐</span><b>${S.xp}</b></span>
      ${S.settings.hearts ? `<button class="stat heart" data-act="hearts-info" aria-label="Vidas"><span class="em">❤️</span><b>${S.hearts}</b></button>` : ''}
    </div></header>`;
}

function navHTML() {
  const due = dueReview().length;
  const it = (id, ic, label, badge) => `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}"><span class="ic">${ic}</span>${label}${badge ? `<span class="badge">${badge}</span>` : ''}</button>`;
  return `<nav class="nav"><div class="nav-in">${it('trilha', '🏠', 'Trilha')}${it('erros', '🔁', 'Erros', due)}${it('perfil', '📊', 'Perfil')}${it('ajustes', '⚙️', 'Ajustes')}</div></nav>`;
}

function trailHTML() {
  let h = '';
  if (isIOS() && !isStandalone() && !S.hideInstall)
    h += `<div class="banner">📲 <span>Instale: toque em <b>Compartilhar</b> e depois <b>Adicionar à Tela de Início</b>.</span><button class="x" data-act="hide-install" aria-label="Fechar">✕</button></div>`;
  if (!Q.length) return h + `<div class="empty">${capi(110, 'bounce')}<h2 style="margin-top:12px">Nenhuma questão ainda</h2><p style="color:var(--muted);font-weight:700">Importe sua planilha em Ajustes.</p><button class="btn" data-act="tab" data-tab="ajustes">IR PARA AJUSTES</button></div>`;

  const st = streakInfo(), t = today(), goal = S.settings.goal, pct = Math.min(100, t.q / goal * 100), ex = examInfo();
  h += `<section class="goalcard">
    <div class="goal-top"><div>
      <div class="goal-title">${st.doneToday ? 'Meta de hoje concluída! 🎉' : 'Meta de hoje'}</div>
      <div class="goal-sub">${st.doneToday ? `Foguinho aceso: <b>${st.streak} ${plural(st.streak, 'dia', 'dias')}</b>. Volte amanhã!` : `Faltam <b>${goal - t.q} ${plural(goal - t.q, 'questão', 'questões')}</b> para ${st.streak ? `manter seus ${st.streak} ${plural(st.streak, 'dia', 'dias')}` : 'acender o foguinho'}`}</div>
    </div><div class="goal-flame ${st.doneToday ? 'on' : ''}">🔥</div></div>
    <div class="bar ${t.q ? '' : 'zero'}"><i style="width:${pct}%"></i></div>
    <div class="bar-label"><span>${Math.min(t.q, goal)}/${goal} questões</span><span>${t.xp || 0} XP hoje</span></div>
    ${ex ? `<div class="exam-chip">📅 <span>${ex.text}</span></div>` : ''}
  </section>`;

  const firstCur = T.lessons.find(l => lessonState(l) === 'current');
  T.units.forEach((u, ui) => {
    const [c, cd] = UNIT_COLORS[ui % UNIT_COLORS.length];
    const doneCount = u.lessons.filter(l => S.done[l.key]).length;
    h += `<section class="unit" style="--c:${c};--cd:${cd}">
      <div class="unit-head"><div><small>UNIDADE ${ui + 1}</small><h2>${esc(u.name)}</h2><p>${u.topics.length} ${plural(u.topics.length, 'assunto', 'assuntos')} · ${doneCount}/${u.lessons.length} lições</p></div>
      <button class="unit-guide" data-act="guide" data-unit="${ui}" aria-label="Resumo da unidade">📖</button></div><div class="path">`;
    let lastTopic = null;
    u.lessons.forEach((l, li) => {
      if (l.topic !== lastTopic) { h += `<div class="topic-label">${esc(l.topic)}</div>`; lastTopic = l.topic; }
      const s = lessonState(l), off = OFFSETS[li % OFFSETS.length], bubble = firstCur && firstCur.key === l.key;
      const deco = li % 6 === 2 ? `<div class="deco ${off >= 0 ? 'left' : 'right'}">${capi(74, s === 'current' ? 'bounce' : '')}</div>` : '';
      h += `<div class="node-wrap ${bubble ? 'has-bubble' : ''}" style="transform:translateX(${off}px)">${bubble ? '<div class="start-bubble">COMEÇAR</div>' : ''}${deco}
        <button class="node ${s}" data-act="node" data-key="${esc(l.key)}" aria-label="${esc(l.topic)} lição ${l.idx + 1}">${s === 'done' ? '✔' : s === 'current' ? '★' : '🔒'}</button></div>`;
    });
    h += `<div class="node-wrap"><div class="trophy ${doneCount === u.lessons.length ? 'won' : ''}">🏆</div></div></div></section>`;
  });
  return h;
}

function dueReview() { const t = dkey(); return Object.keys(S.wrong).filter(id => QI[id] && S.wrong[id].due <= t); }

function reviewHTML() {
  const all = Object.keys(S.wrong).filter(id => QI[id]), due = dueReview();
  let h = `<section class="page"><div class="hero">${capi(84)}<div><h2>Caderno de erros</h2><p>Questão errada volta para revisão em 1, 3, 7 e 15 dias, até você dominar.</p></div></div>
    <div class="grid2"><div class="tile red"><b>${due.length}</b><span>para revisar hoje</span></div><div class="tile"><b>${all.length}</b><span>no caderno</span></div></div>
    <button class="btn red" data-act="review" ${due.length ? '' : 'disabled'}>🔁 REVISAR HOJE${due.length ? ` (${Math.min(due.length, 15)})` : ''}</button>
    ${all.length && !due.length ? `<button class="btn ghost" data-act="review-all">Revisar todo o caderno mesmo assim</button>` : ''}
    <p style="font-size:13px">Revisar não gasta vidas e cada acerto devolve uma ❤️.</p>
    <button class="btn blue" data-act="practice" ${Q.length ? '' : 'disabled'}>⚡ PRÁTICA RÁPIDA · 10 ALEATÓRIAS</button>`;
  if (all.length) {
    h += `<h3>Questões no caderno</h3><div class="qlist">` + all.slice(0, 60).map(id => {
      const q = QI[id], w = S.wrong[id];
      return `<div class="qitem"><small>${esc(q.materia)} · ${esc(q.assunto)} <span class="boxes">${[0, 1, 2, 3].map(i => `<i class="${i < w.box ? 'on' : ''}"></i>`).join('')}</span> ${w.due <= dkey() ? '· <b style="color:var(--red)">hoje</b>' : '· ' + brDate(w.due)}</small><div>${esc(q.enunciado.length > 110 ? q.enunciado.slice(0, 110) + '…' : q.enunciado)}</div></div>`;
    }).join('') + `</div>`;
  } else h += `<div class="empty" style="padding:24px 0"><div style="font-size:44px">🎯</div><p>Nenhum erro guardado. Quando errar uma questão, ela aparece aqui.</p></div>`;
  return h + '</section>';
}

const ACH = [
  ['🌱', 'Primeiro passo', 'Conclua 1 lição', () => S.lessons >= 1],
  ['🔥', 'Semana em chamas', '7 dias seguidos', () => S.bestStreak >= 7],
  ['💪', 'Mês de foco', '30 dias seguidos', () => S.bestStreak >= 30],
  ['🏛️', 'Rumo à posse', '100 dias seguidos', () => S.bestStreak >= 100],
  ['✍️', 'Centena', '100 questões', () => S.totalQ >= 100],
  ['📚', 'Maratonista', '1.000 questões', () => S.totalQ >= 1000],
  ['💯', 'Perfeccionista', '10 lições perfeitas', () => S.perfect >= 10],
  ['🏆', 'Matéria fechada', 'Conclua uma unidade', () => T.units.some(u => u.lessons.length && u.lessons.every(l => S.done[l.key]))],
  ['⭐', 'Mil XP', 'Junte 1.000 XP', () => S.xp >= 1000]
];

function calendarHTML() {
  const now = new Date(), base = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const y = base.getFullYear(), m = base.getMonth(), days = new Date(y, m + 1, 0).getDate(), first = base.getDay(), t = dkey();
  let g = WD.map(d => `<div class="wd">${d}</div>`).join('');
  for (let i = 0; i < first; i++) g += '<div></div>';
  for (let d = 1; d <= days; d++) {
    const k = y + '-' + pad(m + 1) + '-' + pad(d), r = S.days[k];
    const cls = [r && r.goal ? 'goal' : r && r.frozen ? 'frozen' : r && r.q ? 'partial' : '', k === t ? 'today' : '', k > t ? 'future' : ''].join(' ');
    g += `<div class="cd ${cls}">${d}</div>`;
  }
  return `<div class="cal"><div class="cal-head"><button data-act="cal" data-d="-1" aria-label="Mês anterior">‹</button><span>${MONTHS[m]} ${y}</span><button data-act="cal" data-d="1" aria-label="Próximo mês" ${calOffset >= 0 ? 'disabled style="opacity:.3"' : ''}>›</button></div>
    <div class="cal-grid">${g}</div>
    <div class="cal-legend"><span><i style="background:var(--orange)"></i>meta batida</span><span><i style="background:#BFE6FF"></i>protetor usado</span><span><i style="background:var(--orange);width:6px;height:6px"></i>começou, sem bater a meta</span></div></div>`;
}

function profileHTML() {
  const st = streakInfo(), acc = S.totalQ ? Math.round(S.totalC / S.totalQ * 100) : 0;
  let h = `<section class="page"><div class="hero">${capi(84, 'bounce')}<div><h2>Seu progresso</h2><p>Estudando desde ${brDate(S.since)}</p></div></div>
    <div class="grid3">
      <div class="tile"><b style="color:var(--orange)">🔥 ${st.streak}</b><span>dias seguidos</span></div>
      <div class="tile"><b>🏆 ${S.bestStreak}</b><span>recorde</span></div>
      <div class="tile"><b style="color:var(--gold-d)">⭐ ${S.xp}</b><span>XP total</span></div>
      <div class="tile"><b>✅ ${S.totalQ}</b><span>questões</span></div>
      <div class="tile"><b style="color:var(--green)">🎯 ${acc}%</b><span>acertos</span></div>
      <div class="tile"><b style="color:var(--blue)">🧊 ${S.freezes}/${MAX_FREEZES}</b><span>protetores</span></div>
    </div>
    <p style="font-size:13px;margin-top:8px">🧊 A cada 7 dias seguidos você ganha um protetor, que salva o foguinho se você faltar um dia.</p>
    <h3>Calendário</h3>${calendarHTML()}
    <h3>Desempenho por matéria</h3>`;
  if (!T.units.length) h += '<p>Sem matérias ainda.</p>';
  T.units.forEach((u, ui) => {
    const b = S.bySubject[u.name] || { q: 0, c: 0 }, p = b.q ? Math.round(b.c / b.q * 100) : 0;
    h += `<div class="subj" style="--c:${UNIT_COLORS[ui % UNIT_COLORS.length][0]}"><div class="subj-top"><b>${esc(u.name)}</b><span>${b.q ? `${p}% · ${b.c}/${b.q}` : 'sem respostas'}</span></div><div class="bar ${b.q ? '' : 'zero'}"><i style="width:${p}%"></i></div></div>`;
  });
  h += `<h3>Conquistas</h3><div class="badges">` + ACH.map(([i, n, d, f]) => `<div class="badge-c ${f() ? 'on' : 'off'}"><div class="bi">${i}</div><b>${n}</b><small>${d}</small></div>`).join('') + '</div></section>';
  return h;
}

function settingsHTML() {
  const s = S.settings;
  const tg = (k, label, sub) => `<label class="tg"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="sw" data-toggle="${k}" ${s[k] ? 'checked' : ''}></label>`;
  let hours = ''; for (let i = 6; i <= 23; i++) hours += `<option value="${i}" ${i === s.hour ? 'selected' : ''}>${pad(i)}:00</option>`;
  return `<section class="page"><h2>Ajustes</h2>
  <div class="group"><h3>🎯 Meta diária</h3><p>Quantas questões por dia mantêm o foguinho aceso.</p>
    <div class="chips">${[5, 10, 15, 20, 30, 50].map(n => `<button class="chip ${n === s.goal ? 'on' : ''}" data-act="goal" data-n="${n}">${n}</button>`).join('')}</div></div>

  <div class="group"><h3>📅 Data da prova</h3><p>Aparece na trilha e no widget de contagem regressiva.</p>
    <input class="field" type="date" id="examDate" value="${esc(s.exam)}">
    <input class="field" id="examName" placeholder="Nome do concurso (ex.: INSS)" value="${esc(s.examName)}" maxlength="40">
    <button class="btn small blue" data-act="save-exam">SALVAR DATA</button></div>

  <div class="group"><h3>📝 Minhas questões</h3><p>${Q.length} questões · ${T.units.length} ${plural(T.units.length, 'matéria', 'matérias')} · ${T.lessons.length} lições de até ${LESSON_SIZE} questões.</p>
    <input class="field" id="sheetUrl" inputmode="url" placeholder="Cole o link da planilha do Google" value="${esc(s.sheetUrl)}">
    <button class="btn small" data-act="sheet">🔗 IMPORTAR DA PLANILHA</button>
    <label class="btn small ghost">📄 IMPORTAR ARQUIVO .CSV<input type="file" accept=".csv,.txt,text/csv,text/plain" id="csvFile" hidden></label>
    <button class="link" data-act="csv-help">Como montar a planilha?</button></div>

  <div class="group"><h3>📱 Widget e lembretes</h3><p>O widget e as notificações usam o app gratuito <b>Scriptable</b>. Veja o passo a passo no guia.</p>
    ${tg('widget', 'Já instalei o widget', 'Atualiza o widget sozinho quando você bate a meta')}
    <label class="tg"><span>🔔 Horário do lembrete<small>Só avisa se a meta ainda não foi feita</small></span><select class="field" id="hour" style="width:110px;margin:0">${hours}</select></label>
    <button class="btn small orange" data-act="sync">🔄 ATUALIZAR WIDGET AGORA</button></div>

  <div class="group"><h3>🎮 Jogo</h3>
    ${tg('hearts', '❤️ Vidas', 'Perde 1 a cada erro; recupera 1 a cada 30 min')}
    ${tg('sound', '🔊 Sons')}</div>

  <div class="group"><h3>💾 Backup</h3><p>Seus dados ficam só neste iPhone. Faça backup de vez em quando.</p>
    <button class="btn small ghost" data-act="export">⬆️ EXPORTAR PROGRESSO</button>
    <label class="btn small ghost">⬇️ RESTAURAR BACKUP<input type="file" accept=".json,application/json" id="backupFile" hidden></label>
    <button class="btn small danger" data-act="reset">ZERAR PROGRESSO</button></div>
  <p class="ver">Gabaritô v1 · feito com 🧡 para concurseiros</p></section>`;
}

/* ---------- onboarding ---------- */
function onboardingHTML() {
  const dots = `<div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i === onbStep ? 'on' : ''}"></i>`).join('')}</div>`;
  if (onbStep === 0) return `<div class="onb"><div class="onb-body"><div class="speech">Oi! Eu sou a Capi 🧡</div>${capi(150, 'bounce')}
    <h1>Seu concurso, um dia de cada vez</h1><p>Resolva questões todo dia, mantenha o foguinho aceso e chegue à prova voando.</p></div>${dots}<button class="btn" data-act="onb-next">COMEÇAR</button></div>`;
  if (onbStep === 1) return `<div class="onb"><div class="onb-body">${capi(90)}<h1>Qual sua meta diária?</h1><p>Você pode mudar depois.</p>
    <div class="opts">${[[5, 'Leve'], [10, 'Regular'], [20, 'Sério'], [30, 'Intenso']].map(([n, l]) => `<button class="opt ${S.settings.goal === n ? 'on' : ''}" data-act="onb-goal" data-n="${n}">${l}<span>${n} questões/dia</span></button>`).join('')}</div></div>${dots}<button class="btn" data-act="onb-next">CONTINUAR</button></div>`;
  if (onbStep === 2) return `<div class="onb"><div class="onb-body">${capi(90)}<h1>Quando é a sua prova?</h1><p>Vou fazer a contagem regressiva para você. Se ainda não sabe, pode pular.</p>
    <div class="opts"><input class="field" type="date" id="onbExam" value="${esc(S.settings.exam)}"><input class="field" id="onbExamName" placeholder="Nome do concurso (ex.: INSS)" value="${esc(S.settings.examName)}" maxlength="40"></div></div>${dots}
    <button class="btn" data-act="onb-exam">CONTINUAR</button><button class="link" data-act="onb-next">Pular</button></div>`;
  return `<div class="onb"><div class="onb-body">${capi(90, 'bounce')}<h1>Coloque na tela do iPhone</h1>
    <div class="steps">
      <div class="step"><b class="n">1</b><span>Abra este site no <b>Safari</b></span></div>
      <div class="step"><b class="n">2</b><span>Toque em <b>Compartilhar</b> ⬆️ na barra de baixo</span></div>
      <div class="step"><b class="n">3</b><span>Escolha <b>Adicionar à Tela de Início</b></span></div>
      <div class="step"><b class="n">4</b><span>Para o widget 🔥, siga o guia do <b>Scriptable</b> (grátis)</span></div>
    </div></div>${dots}<button class="btn" data-act="onb-done">${isStandalone() ? 'BORA ESTUDAR!' : 'ENTENDI'}</button></div>`;
}

/* ---------- sessão de questões ---------- */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function startSession(mode, qs, key, title) {
  regenHearts();
  if (!qs.length) return toast('Sem questões para essa sessão.');
  if (S.settings.hearts && mode !== 'review' && S.hearts <= 0) return noHearts();
  LS = { mode, key, title, queue: qs.map(q => ({ q, retry: false })), total: qs.length, doneItems: 0, correctFirst: 0, xp: 0, combo: 0, start: Date.now(), sel: null, checked: false, ok: false };
  renderLesson();
}

function renderLesson(comboMsg) {
  const item = LS.queue[0], q = item.q, prog = LS.doneItems / (LS.doneItems + LS.queue.length) * 100;
  const meta = [q.materia, q.assunto, q.banca, q.ano].filter(Boolean).map(x => `<span class="tag">${esc(x)}</span>`).join('');
  let alts;
  const cls = v => {
    if (!LS.checked) return LS.sel === v ? 'sel' : '';
    if (v === q.gab) return 'right';
    return v === LS.sel ? 'wrong' : 'dim';
  };
  if (q.type === 'ce') alts = `<div class="alts ce">
      <button class="alt ${cls('C')}" data-act="pick" data-v="C" ${LS.checked ? 'disabled' : ''}><span class="big">✅</span>Certo</button>
      <button class="alt ${cls('E')}" data-act="pick" data-v="E" ${LS.checked ? 'disabled' : ''}><span class="big">❌</span>Errado</button></div>`;
  else alts = `<div class="alts">${q.alts.map(a => `<button class="alt ${cls(a.l)}" data-act="pick" data-v="${a.l}" ${LS.checked ? 'disabled' : ''}><span class="letter">${a.l}</span><span>${fmt(a.t)}</span></button>`).join('')}</div>`;

  let foot;
  if (!LS.checked) foot = `<div class="l-foot"><button class="btn" data-act="check" ${LS.sel ? '' : 'disabled'}>VERIFICAR</button></div>`;
  else {
    const right = q.type === 'ce' ? (q.gab === 'C' ? 'Certo' : 'Errado') : q.gab;
    const praise = ['Mandou bem!', 'Isso aí!', 'Gabaritou!', 'Excelente!', 'Na mosca!'][Math.floor(Math.random() * 5)];
    foot = `<div class="l-foot ${LS.ok ? 'ok' : 'bad'}"><div class="fb-title">${LS.ok ? '✅ ' + praise : '❌ Resposta certa: ' + right}</div>
      ${q.com ? `<div class="fb-com">${fmt(q.com)}</div>` : ''}<button class="btn" data-act="next">CONTINUAR</button></div>`;
  }
  const kind = LS.mode === 'review' ? '🔁 REVISÃO DE ERROS' : LS.mode === 'practice' ? '⚡ PRÁTICA RÁPIDA' : (q.type === 'ce' ? 'JULGUE O ITEM' : 'ESCOLHA A ALTERNATIVA');
  overlay(`<div class="full lesson">
    <div class="l-top"><button class="x" data-act="quit" aria-label="Sair">✕</button><div class="l-bar"><i style="width:${Math.max(prog, 3)}%"></i></div>
      ${S.settings.hearts && LS.mode !== 'review' ? `<span class="l-hearts">❤️ ${S.hearts}</span>` : ''}</div>
    ${comboMsg ? `<div class="combo">${comboMsg}</div>` : ''}
    <div class="l-body">
      ${item.retry ? '<div class="retry-tag">🔁 VOCÊ ERROU ESSA ANTES</div>' : ''}
      <div class="l-kind">${kind}</div>
      <div class="q-meta">${meta}</div>
      <div class="q-row"><div class="q-text">${fmt(q.enunciado)}</div></div>
      ${alts}
    </div>${foot}</div>`);
}

function check() {
  const item = LS.queue[0], q = item.q;
  LS.ok = LS.sel === q.gab; LS.checked = true;
  if (!item.retry) { recordAnswer(q, LS.ok, LS.mode); if (LS.ok) LS.correctFirst++; }
  if (LS.ok) {
    const gain = item.retry ? XP_RETRY : XP_Q; LS.xp += gain; addXP(gain); LS.combo++; sound('ok');
    if (LS.mode === 'review' && S.hearts < MAX_HEARTS) S.hearts++;
  } else {
    LS.combo = 0; sound('bad');
    if (S.settings.hearts && LS.mode !== 'review') loseHeart();
  }
  save(); renderLesson();
}

function next() {
  const item = LS.queue.shift(); LS.doneItems++;
  if (!LS.ok && !item.retry) LS.queue.push({ q: item.q, retry: true });
  LS.sel = null; LS.checked = false;
  if (S.settings.hearts && LS.mode !== 'review' && S.hearts <= 0) return noHearts(true);
  if (!LS.queue.length) return finishSession();
  const msg = LS.ok && [3, 5, 10, 15].includes(LS.combo) ? `🔥 ${LS.combo} acertos seguidos!` : '';
  renderLesson(msg);
}

function finishSession() {
  const perfect = LS.correctFirst === LS.total;
  if (perfect && LS.mode === 'lesson') { addXP(XP_PERFECT); LS.xp += XP_PERFECT; S.perfect++; }
  if (LS.mode === 'lesson') {
    if (!S.done[LS.key]) S.lessons++;
    const prev = S.done[LS.key] || { times: 0, best: 0 };
    S.done[LS.key] = { times: prev.times + 1, best: Math.max(prev.best, Math.round(LS.correctFirst / LS.total * 100)) };
  }
  save();
  const secs = Math.round((Date.now() - LS.start) / 1000), acc = Math.round(LS.correctFirst / LS.total * 100);
  const title = LS.mode === 'review' ? 'Revisão concluída!' : perfect ? 'Lição perfeita!' : 'Lição concluída!';
  sound('win'); confetti();
  overlay(`<div class="full"><div class="result">${capi(150, 'bounce')}<h1>${title}</h1>
    <p>${perfect ? 'Sem nenhum erro. Gabaritou! 💯' : acc >= 70 ? 'Ótimo ritmo, continue assim!' : 'Errar faz parte. As questões erradas foram para o caderno de revisão.'}</p>
    <div class="rtiles">
      <div class="rtile" style="--c:var(--gold)"><small>XP GANHO</small><b>⭐ ${LS.xp}</b></div>
      <div class="rtile" style="--c:var(--green)"><small>ACERTOS</small><b>🎯 ${acc}%</b></div>
      <div class="rtile" style="--c:var(--blue)"><small>TEMPO</small><b>⏱ ${Math.floor(secs / 60)}:${pad(secs % 60)}</b></div>
    </div></div>
    <div class="foot-actions"><button class="btn" data-act="after-result">CONTINUAR</button></div></div>`);
}

function streakScreen() {
  const st = streakInfo(), d = today(), sync = S.settings.widget;
  sound('fire');
  overlay(`<div class="full"><div class="result"><div class="big-flame">🔥</div>
    <div class="streak-num" id="snum">${Math.max(0, st.streak - 1)}</div><div class="streak-label">${plural(st.streak, 'dia seguido!', 'dias seguidos!')}</div>
    ${weekRow()}
    <p>${st.streak === 1 ? 'Você acendeu o foguinho! Volte amanhã para não deixar apagar.' : `Meta de ${S.settings.goal} questões batida. Você está pegando fogo!`}</p>
    ${d.freezeWon ? '<p style="color:var(--blue)">🧊 Você ganhou um protetor de foguinho!</p>' : ''}
    ${st.streak === S.bestStreak && st.streak > 1 ? '<p style="color:var(--gold-d)">🏆 Novo recorde pessoal!</p>' : ''}
    </div><div class="foot-actions"><button class="btn orange" data-act="streak-continue">${sync ? 'CONTINUAR E ATUALIZAR WIDGET' : 'CONTINUAR'}</button>
    ${sync ? '<button class="link" data-act="close-render">Agora não</button>' : ''}</div></div>`);
  setTimeout(() => { const el = $('#snum'); if (el) { el.textContent = st.streak; el.animate && el.animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 400 }); } }, 650);
}

function noHearts(midLesson) {
  const due = Object.keys(S.wrong).filter(id => QI[id]).length;
  modal(`<div style="font-size:56px">💔</div><h3>Suas vidas acabaram</h3>
    <p>${midLesson ? 'As questões que você respondeu já contam para a meta. ' : ''}Você ganha 1 vida a cada ${HEART_MIN} min (próxima em ${minutesToHeart()} min), ou recupera vidas revisando seus erros.</p>
    ${due ? '<button class="btn red" data-act="review-all">🔁 REVISAR ERROS</button>' : ''}
    <button class="link" data-act="close-render">Sair</button>`);
}

/* ---------- widget (Scriptable) ---------- */
function widgetURL() {
  const st = streakInfo(), t = dkey();
  let week = ''; for (let i = 6; i >= 0; i--) { const k = addDays(t, -i), d = S.days[k]; week += d && d.goal ? '1' : d && d.frozen ? 'f' : '0'; }
  const p = { streak: st.streak, last: st.last, today: t, todayQ: today().q, goal: S.settings.goal, freezes: S.freezes, exam: S.settings.exam, examName: S.settings.examName, hour: S.settings.hour, week, xp: S.xp };
  return `scriptable:///run/${SCRIPT_NAME}?` + Object.entries(p).map(([k, v]) => k + '=' + encodeURIComponent(v == null ? '' : v)).join('&');
}
function syncWidget() { location.href = widgetURL(); }

/* ---------- backup ---------- */
async function exportBackup() {
  const data = JSON.stringify({ app: 'gabarito', v: 1, at: new Date().toISOString(), state: S, questions: Q });
  const name = `gabarito-backup-${dkey()}.json`;
  try {
    const file = new File([data], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Backup Gabaritô' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); toast('Backup gerado');
  } catch (e) { toast('Não foi possível exportar aqui.'); }
}
function importBackup(text) {
  try {
    const d = JSON.parse(text);
    if (d.app !== 'gabarito' || !d.state) throw 0;
    S = Object.assign(defaultState(), d.state); S.settings = Object.assign(defaultState().settings, d.state.settings || {});
    save(); if (Array.isArray(d.questions) && d.questions.length) setQuestions(d.questions);
    closeOverlay(); render(); toast('✅ Backup restaurado');
  } catch (e) { toast('Arquivo de backup inválido'); }
}

/* ---------- ações ---------- */
const A = {
  'tab': b => { tab = b.dataset.tab; closeOverlay(); render(); window.scrollTo(0, 0); },
  'close-overlay': () => closeOverlay(),
  'close-render': () => { closeOverlay(); LS = null; render(); },
  'close-go-trail': () => { closeOverlay(); tab = 'trilha'; render(); window.scrollTo(0, 0); },
  'hide-install': () => { S.hideInstall = true; save(); render(); },
  'node': b => {
    const L = lessonByKey(b.dataset.key); if (!L) return;
    const s = lessonState(L), [c] = UNIT_COLORS[L.unit % UNIT_COLORS.length], info = S.done[L.key];
    sheet(`<small>UNIDADE ${L.unit + 1} · ${esc(L.unitName)}</small><h3>${esc(L.topic)}</h3>
      <p>Lição ${L.idx + 1} de ${L.of} · ${L.qs.length} ${plural(L.qs.length, 'questão', 'questões')}${info ? ` · melhor resultado ${info.best}%` : ''}</p>
      ${s === 'locked' ? `<button class="btn" disabled>🔒 COMPLETE AS LIÇÕES ANTERIORES</button><button class="link" data-act="start" data-key="${esc(L.key)}">Quero fazer mesmo assim</button>`
        : `<button class="btn" style="background:${c}" data-act="start" data-key="${esc(L.key)}">${s === 'done' ? 'PRATICAR DE NOVO' : 'COMEÇAR'} · +${L.qs.length * XP_Q} XP</button>`}`, `--c:${c}`);
  },
  'start': b => { const L = lessonByKey(b.dataset.key); closeOverlay(); startSession('lesson', L.qs, L.key, L.topic); },
  'guide': b => {
    const u = T.units[+b.dataset.unit], [c] = UNIT_COLORS[+b.dataset.unit % UNIT_COLORS.length];
    sheet(`<small>UNIDADE ${+b.dataset.unit + 1}</small><h3>${esc(u.name)}</h3><p>Assuntos desta unidade:</p><ul>${u.topics.map(t => {
      const ls = u.lessons.filter(l => l.topic === t.name), d = ls.filter(l => S.done[l.key]).length;
      return `<li>${esc(t.name)} <span style="color:var(--muted)">· ${t.qs.length} questões · ${d}/${ls.length} lições ${d === ls.length ? '✅' : ''}</span></li>`; }).join('')}</ul>
      <button class="btn" style="background:${c}" data-act="unit-practice" data-unit="${b.dataset.unit}">⚡ TREINAR 10 QUESTÕES DESTA MATÉRIA</button>`, `--c:${c}`);
  },
  'unit-practice': b => { const u = T.units[+b.dataset.unit]; closeOverlay(); startSession('practice', shuffle(u.topics.flatMap(t => t.qs)).slice(0, 10)); },
  'pick': b => { if (LS.checked) return; LS.sel = b.dataset.v; renderLesson(); },
  'check': () => { if (LS && LS.sel && !LS.checked) check(); },
  'next': () => next(),
  'quit': () => modal(`${capi(80)}<h3>Sair da lição?</h3><p>As questões que você já respondeu contam para a meta de hoje, mas a lição não será concluída.</p>
      <button class="btn" data-act="resume">CONTINUAR ESTUDANDO</button><button class="link" style="color:var(--red)" data-act="close-render">Sair</button>`),
  'resume': () => renderLesson(),
  'after-result': () => { if (celebrateGoal) { celebrateGoal = false; streakScreen(); } else { closeOverlay(); LS = null; render(); } },
  'streak-continue': () => { closeOverlay(); LS = null; render(); if (S.settings.widget) setTimeout(syncWidget, 150); },
  'review': () => startSession('review', shuffle(dueReview().map(id => QI[id])).slice(0, 15)),
  'review-all': () => { closeOverlay(); startSession('review', shuffle(Object.keys(S.wrong).filter(id => QI[id]).map(id => QI[id])).slice(0, 15)); },
  'practice': () => startSession('practice', shuffle(Q).slice(0, 10)),
  'cal': b => { calOffset = Math.min(0, calOffset + +b.dataset.d); render(); },
  'goal': b => { S.settings.goal = +b.dataset.n; const d = S.days[dkey()]; if (d && !d.goal && d.q >= S.settings.goal) { d.goal = true; } save(); render(); toast(`🎯 Meta: ${S.settings.goal} questões por dia`); },
  'save-exam': () => { S.settings.exam = $('#examDate').value; S.settings.examName = $('#examName').value.trim(); save(); render(); toast(S.settings.exam ? '📅 Data da prova salva' : 'Data removida'); },
  'sheet': () => { const u = $('#sheetUrl').value.trim(); if (!u) return toast('Cole o link da planilha primeiro'); S.settings.sheetUrl = u; save(); importFromSheet(u, false); },
  'csv-help': () => sheet(`<h3>Como montar a planilha</h3><p>Uma linha por questão, com estas colunas na primeira linha:</p>
      <p style="color:var(--ink);font-family:ui-monospace,monospace;font-size:13px;background:var(--soft);padding:10px;border-radius:12px;-webkit-user-select:text;user-select:text">materia;assunto;banca;ano;enunciado;A;B;C;D;E;gabarito;comentario</p>
      <ul><li><b>Múltipla escolha:</b> preencha A a E e ponha a letra no gabarito.</li><li><b>Certo/Errado:</b> deixe A a E vazias e escreva C ou E no gabarito.</li>
      <li>Cada <b>matéria</b> vira uma unidade e cada <b>assunto</b> vira lições de ${LESSON_SIZE} questões.</li>
      <li>No Google Planilhas, compartilhe como <b>Qualquer pessoa com o link</b> e cole o link aqui. O app busca questões novas uma vez por dia.</li></ul>
      ${window.GAB_EMBEDDED_CSV ? '' : '<a class="btn small ghost" href="questoes.csv" download>BAIXAR PLANILHA MODELO</a>'}
      <button class="btn small" data-act="close-overlay">ENTENDI</button>`),
  'sync': () => { if (!S.settings.widget) { S.settings.widget = true; save(); } syncWidget(); },
  'export': () => exportBackup(),
  'reset': () => modal(`<div style="font-size:48px">⚠️</div><h3>Zerar todo o progresso?</h3><p>Foguinho, XP, lições e caderno de erros serão apagados. As questões continuam.</p>
      <button class="btn red" data-act="reset-yes">SIM, ZERAR</button><button class="link" data-act="close-overlay">Cancelar</button>`),
  'reset-yes': () => { const keep = S.settings; S = defaultState(); S.settings = keep; S.onboarded = true; save(); closeOverlay(); render(); toast('Progresso zerado'); },
  'streak-info': () => { const st = streakInfo(); sheet(`<div style="text-align:center"><div class="big-flame" style="font-size:72px">🔥</div><h3>${st.streak} ${plural(st.streak, 'dia seguido', 'dias seguidos')}</h3>
      <p>${st.doneToday ? 'Meta de hoje feita ✅' : `Resolva mais ${S.settings.goal - today().q} questões hoje para ${st.streak ? 'manter' : 'acender'} o foguinho.`}</p>${weekRow()}
      <p>🧊 Protetores: ${S.freezes}/${MAX_FREEZES} · 🏆 Recorde: ${S.bestStreak}</p></div><button class="btn orange" data-act="close-overlay">BORA!</button>`); },
  'hearts-info': () => { regenHearts(); sheet(`<div style="text-align:center"><div style="font-size:56px">❤️</div><h3>${S.hearts} de ${MAX_HEARTS} vidas</h3>
      <p>${S.hearts >= MAX_HEARTS ? 'Vidas cheias!' : `Próxima vida em ${minutesToHeart()} min.`} Cada erro em lição custa uma vida. Revisar o caderno de erros não custa e devolve vidas.</p></div>
      <button class="btn" data-act="close-overlay">OK</button>`); },
  'onb-next': () => { onbStep++; render(); },
  'onb-goal': b => { S.settings.goal = +b.dataset.n; save(); render(); },
  'onb-exam': () => { S.settings.exam = $('#onbExam').value; S.settings.examName = $('#onbExamName').value.trim(); save(); onbStep++; render(); },
  'onb-done': () => { S.onboarded = true; save(); render(); window.scrollTo(0, 0); }
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  unlockAudio();
  const f = A[b.dataset.act]; if (f) { e.preventDefault(); f(b, e); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.toggle) { S.settings[t.dataset.toggle] = t.checked; save(); if (t.dataset.toggle === 'hearts') render(); }
  else if (t.id === 'hour') { S.settings.hour = +t.value; save(); toast('🔔 Toque em "Atualizar widget" para aplicar'); }
  else if (t.id === 'csvFile' && t.files[0]) { const r = new FileReader(); r.onload = () => applyImport(String(r.result)); r.readAsText(t.files[0], 'utf-8'); t.value = ''; }
  else if (t.id === 'backupFile' && t.files[0]) { const r = new FileReader(); r.onload = () => importBackup(String(r.result)); r.readAsText(t.files[0]); t.value = ''; }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !LS) { regenHearts(); applyFreezes(); render(); } });

/* ---------- início ---------- */
async function init() {
  const saved = store.get('state', null);
  if (saved) { S = Object.assign(defaultState(), saved); S.settings = Object.assign(defaultState().settings, saved.settings || {}); }
  const qs = store.get('questions', null);
  if (Array.isArray(qs) && qs.length) setQuestions(qs); else await loadDefaultQuestions();
  regenHearts(); applyFreezes(); render();
  if (S.settings.sheetUrl && S.lastSheetSync !== dkey() && navigator.onLine !== false) importFromSheet(S.settings.sheetUrl, true);
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js'); } catch (e) {} }
}
init();
}
