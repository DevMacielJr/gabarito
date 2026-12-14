/* Gabaritô · base.js
   Constantes, utilidades, armazenamento local, datas e estado do jogador (XP, foguinho, vidas, metas). */
'use strict';

const LESSON_SIZE = 5, MAX_HEARTS = 20, HEART_MIN = 30, XP_Q = 10, XP_RETRY = 5, XP_PERFECT = 10;
const MAX_FREEZES = 2;
const BANK_VERSION = 4, SIM_SEC_PER_Q = 180, WEEK_XP = 50;
const SCRIPT_NAME = 'Gabarito'; // nome do script no app Scriptable
// Pares [cor, sombra]. Tons escolhidos para texto branco ter contraste ≥ 4,5:1 (WCAG AA).
const UNIT_COLORS = [['#15784A','#0F5C38'],['#0B6BCB','#084E99'],['#7B3FCF','#5A2A9E'],['#B35300','#843D00'],['#B8237A','#8A1A5B'],['#007A6C','#005A50']];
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
    heartsV3: true, freezes: 0, bestStreak: 0, perfect: 0, lessons: 0, totalQ: 0, totalC: 0, bySubject: {},
    byTopic: {}, sims: [], week: {}, claimed: {}, updatedAt: 0, bankVersion: 0, customQuestions: false,
    since: dkey(), onboarded: false, hideInstall: false, lastSheetSync: '',
    settings: { goal: 10, hour: 20, exam: '', examName: '', hearts: true, sound: true, widget: false, sheetUrl: '', theme: 'auto', bank: 'ibge' }
  };
}
let S = defaultState();
let Q = [], QI = {}, T = { units: [], lessons: [] };
let tab = 'trilha', calOffset = 0, LS = null, onbStep = 0, scrolledOnce = false, celebrateGoal = false;
let SIM = null, cloudBusy = false, cloudPending = null;
const F = { materia: '', assunto: '', banca: '', ano: '', tipo: '', n: 10 };

function save(quiet) { S.updatedAt = Date.now(); store.set('state', S); if (!quiet) cloudSoon(); }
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
  setTimeout(() => toast(`${gap.length} protetor${gap.length > 1 ? 'es' : ''} salvou seu foguinho!`), 600);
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
const fmtTime = x => { const h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), sec = x % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(sec); };

/* ---------- registro de cada resposta: dia, totais, assunto, semana e caderno de erros ---------- */
function recordAnswer(q, ok, mode) {
  const k = dkey(), d = todayRec();
  d.q++; if (ok) d.c++;
  S.totalQ++; if (ok) S.totalC++;
  const bs = S.bySubject[q.materia] || (S.bySubject[q.materia] = { q: 0, c: 0 });
  bs.q++; if (ok) bs.c++;
  const tk = q.materia + '|' + q.assunto, bt = S.byTopic[tk] || (S.byTopic[tk] = { q: 0, c: 0 });
  bt.q++; if (ok) bt.c++;
  const W = wk(); W.q++; if (ok) W.c++; if (mode === 'review') W.review++;
  const w = S.wrong[q.id];
  if (!ok) S.wrong[q.id] = { box: 0, due: addDays(k, 1), n: (w ? w.n : 0) + 1 };
  else if (w && mode === 'review') { w.box++; if (w.box >= 4) delete S.wrong[q.id]; else w.due = addDays(k, [1, 3, 7, 15][w.box]); }
  if (!d.goal && d.q >= S.settings.goal) {
    d.goal = true; celebrateGoal = true; wk().goalDays++;
    const st = streakInfo();
    S.bestStreak = Math.max(S.bestStreak, st.streak);
    if (st.streak > 0 && st.streak % 7 === 0 && S.freezes < MAX_FREEZES) { S.freezes++; d.freezeWon = true; }
  }
  save();
}
