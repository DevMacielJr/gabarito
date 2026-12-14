/* Gabaritô — trilha diária de questões de concurso (app web instalável)
   Tudo fica salvo no próprio iPhone (localStorage). Sem servidor, sem custo. */
'use strict';
{
const LESSON_SIZE = 5, MAX_HEARTS = 20, HEART_MIN = 30, XP_Q = 10, XP_RETRY = 5, XP_PERFECT = 10;
const MAX_FREEZES = 2;
const BANK_VERSION = 4, SIM_SEC_PER_Q = 180, WEEK_XP = 50;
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

/* ---------- desafios da semana ---------- */
function weekKey(d = new Date()) { const x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dkey(x); }
function wk() {
  const k = weekKey();
  if (!S.week[k]) { S.week[k] = { q: 0, c: 0, perfect: 0, lessons: 0, goalDays: 0, sim: 0, review: 0 }; Object.keys(S.week).sort().slice(0, -4).forEach(o => delete S.week[o]); }
  return S.week[k];
}
const CHALLENGES = [
  ['q100', 'q', 100, 'Resolva 100 questões', 'pencil'], ['c60', 'c', 60, 'Acerte 60 questões', 'check-circle'],
  ['perf3', 'perfect', 3, 'Faça 3 lições perfeitas', 'medal'], ['goal5', 'goalDays', 5, 'Bata a meta em 5 dias', 'fire'],
  ['sim1', 'sim', 1, 'Conclua 1 simulado', 'clock'], ['rev15', 'review', 15, 'Revise 15 questões do caderno de erros', 'refresh'],
  ['les6', 'lessons', 6, 'Conclua 6 lições', 'book']
];
function weekChallenges() {
  const k = weekKey(), W = S.week[k] || {}, pool = CHALLENGES.slice(), out = [];
  let seed = parseInt(hash(k), 36) % 233280 || 7;
  while (out.length < 3) { seed = (seed * 9301 + 49297) % 233280; out.push(pool.splice(seed % pool.length, 1)[0]); }
  return out.map(([id, key, n, text, icon]) => ({ id, n, text, icon, v: Math.min(n, W[key] || 0), claimed: !!S.claimed[k + ':' + id] }));
}
function weekHTML() {
  const ch = weekChallenges(), left = 7 - diffDays(weekKey(), dkey()), all = ch.every(c => c.claimed);
  return `<section class="weekcard"><div class="wk-head"><h3>Desafios da semana</h3><span>${left === 1 ? 'termina hoje' : `faltam ${left} dias`}</span></div>
  ${ch.map(c => `<div class="wk-row ${c.claimed ? 'claimed' : ''}"><span class="wk-ic">${I(c.icon)}</span><div class="wk-main"><div class="wk-t">${c.text}</div>
    <div class="bar sm ${c.v ? '' : 'zero'}"><i style="width:${c.v / c.n * 100}%"></i></div><small>${c.v}/${c.n}</small></div>
    ${c.claimed ? `<span class="wk-done" aria-label="Resgatado">${I('check')}</span>` : c.v >= c.n ? `<button class="btn small gold wk-claim" data-act="claim" data-id="${c.id}">+${WEEK_XP} XP</button>` : `<span class="wk-xp">+${WEEK_XP} XP</span>`}</div>`).join('')}
  <p class="wk-foot">${all ? 'Semana completa! Bônus resgatado.' : 'Complete os três e ganhe um protetor de foguinho de bônus.'}</p></section>`;
}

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
  setQuestions(qs); S.customQuestions = true; save();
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
      if (applyImport(txt, silent)) { S.lastSheetSync = dkey(); save(); if (silent) toast('Questões atualizadas da planilha'); return; }
    } catch (e) { /* tenta o próximo formato */ }
  }
  if (!silent) modal(`<div class="big-ic">${I('link')}</div><h3>Não consegui ler a planilha</h3>
    <p>No Google Planilhas, toque em <b>Compartilhar → Acesso geral → Qualquer pessoa com o link (Leitor)</b> e copie o link de novo.</p>
    <button class="btn" data-act="close-overlay">ENTENDI</button>`);
}

async function loadDefaultQuestions() {
  if (window.GAB_EMBEDDED_CSV) { setQuestions(questionsFromCSV(window.GAB_EMBEDDED_CSV).qs); return; }
  try { const r = await fetch(S && S.settings.bank === 'geral' ? 'questoes-geral.csv' : 'questoes.csv', { cache: 'no-store' }); if (r.ok) setQuestions(questionsFromCSV(await r.text()).qs); } catch (e) {}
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
function capi(size = 96, cls = '', mood = '') {
  const happy = mood === 'happy', sad = mood === 'sad';
  return `<svg class="capi ${cls}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="113" rx="34" ry="5" fill="#000" opacity=".08"/>
  <circle cx="29" cy="36" r="10" fill="#8A5A2E"/><circle cx="29" cy="36" r="5" fill="#5E3B1C"/>
  <circle cx="91" cy="36" r="10" fill="#8A5A2E"/><circle cx="91" cy="36" r="5" fill="#5E3B1C"/>
  <rect x="16" y="27" width="88" height="82" rx="40" fill="#B67D46"/>
  <path d="M24 60 Q60 40 96 60" stroke="#C99260" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/>
  <ellipse cx="60" cy="87" rx="30" ry="20" fill="#8E5F33"/>
  <ellipse cx="51" cy="81" rx="3.6" ry="2.6" fill="#3B2412"/><ellipse cx="69" cy="81" rx="3.6" ry="2.6" fill="#3B2412"/>
  ${happy ? '<path d="M49 90 Q60 106 71 90 Z" fill="#3B2412"/><path d="M54 97 Q60 103 66 97 Q60 95 54 97Z" fill="#FF7B8A"/>' : sad ? '<path d="M52 97 Q60 90 68 97" stroke="#3B2412" stroke-width="3" fill="none" stroke-linecap="round"/>' : '<path d="M52 93 Q60 99 68 93" stroke="#3B2412" stroke-width="3" fill="none" stroke-linecap="round"/>'}
  <ellipse cx="25" cy="74" rx="7" ry="4" fill="#FF8FA3" opacity=".55"/><ellipse cx="95" cy="74" rx="7" ry="4" fill="#FF8FA3" opacity=".55"/>
  <circle cx="42" cy="57" r="13" fill="#fff" stroke="#24303F" stroke-width="4"/>
  <circle cx="78" cy="57" r="13" fill="#fff" stroke="#24303F" stroke-width="4"/>
  <path d="M55 56 Q60 52 65 56" stroke="#24303F" stroke-width="4" fill="none"/>
  ${happy ? '<path d="M35 60 Q42 51 49 60M71 60 Q78 51 85 60" stroke="#24303F" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : sad ? '<circle cx="43" cy="62" r="5" fill="#24303F"/><circle cx="79" cy="62" r="5" fill="#24303F"/><path d="M30 41 L52 35M68 35 L90 41" stroke="#24303F" stroke-width="4" stroke-linecap="round"/><path d="M95 66 q-5 8 0 11 q5 -3 0 -11z" fill="#7CC8FF"/>'
    : '<circle cx="44" cy="59" r="5.5" fill="#24303F"/><circle cx="80" cy="59" r="5.5" fill="#24303F"/><circle cx="46" cy="57" r="1.8" fill="#fff"/><circle cx="82" cy="57" r="1.8" fill="#fff"/>'}
  <circle cx="60" cy="22" r="12" fill="#FF9F1C"/><circle cx="56" cy="18" r="3" fill="#FFC56B"/>
  <path d="M60 11 q6 -8 13 -4 q-5 6 -13 4z" fill="#2BB673"/>
</svg>`;
}


const ICONS = {
  fire: 'M12 2.5c.8 3.2 3 4.8 4.6 7 1.4 1.9 2.4 3.6 2.4 5.8a7 7 0 0 1-14 0c0-2.6 1.2-4.6 2.8-6.2.2 1.8 1 3 2.2 3.6C9.4 9 10.4 5.8 12 2.5z',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2l-5.6 3 1.1-6.2L3 9.6l6.2-.9z',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  'heart-broken': 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10zM12 7.3l-1.6 4 3.2 1.6-1.6 3.8',
  home: 'M4 11 12 4.5l8 6.5v8.5a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z',
  refresh: 'M19.5 10.5A7.7 7.7 0 0 0 5.8 7.2M4.5 13.5a7.7 7.7 0 0 0 13.7 3.3M5 3.5v4h4M19 20.5v-4h-4',
  chart: '<rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="7" width="4" height="13" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5" stroke-dasharray="3.3 2.6" stroke-width="3" stroke-linecap="butt"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  shield: 'M12 3l7 2.8V11c0 4.7-3.3 8.2-7 9.8-3.7-1.6-7-5.1-7-9.8V5.8zM12 8v7M9 9.7l6 3.6M15 9.7l-6 3.6',
  snow: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9',
  trophy: 'M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 6H5v1a3 3 0 0 0 3 3M16.5 6H19v1a3 3 0 0 1-3 3M12 14v4M8.5 20.5h7',
  bolt: 'M13 2.5 5 13.5h6.5l-1 8 8-11h-6.5z',
  clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.4 1.6M10 3h4"/>',
  'check-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.3l2.7 2.7 5.3-5.6"/>',
  'x-circle': '<circle cx="12" cy="12" r="8.5"/><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"/>',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6 6 18',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  book: 'M3 5.5C5.5 4.5 8.5 4.5 12 6.5v13c-3.5-2-6.5-2-9-1zM21 5.5c-2.5-1-5.5-1-9 1v13c3.5-2 6.5-2 9-1z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
  volume: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  archive: '<rect x="3.5" y="4" width="17" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
  alert: 'M12 4 2.8 19.5h18.4zM12 10v4.5M12 17.2v.3',
  sprout: 'M12 20v-8M12 13c0-4-2.8-6.5-7-6.5 0 4 2.8 6.5 7 6.5zM12 11c0-4 2.8-6.5 7-6.5 0 4-2.8 6.5-7 6.5z',
  dumbbell: 'M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11',
  building: 'M3.5 9.5 12 4l8.5 5.5zM5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3.5 20h17',
  pencil: 'M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5zM13.5 7l3 3',
  books: '<rect x="3.5" y="4" width="4" height="16" rx="1"/><rect x="9.5" y="4" width="4" height="16" rx="1"/><path d="M15 5.5l3.5-1 3 14.6-3.5.9z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  cloud: 'M7 18.5h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.5 1.6A3.3 3.3 0 0 0 7 18.5z',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 3h7l-2 6.8M8.5 3l2 6.8"/>'
};
/* Ícones em linha (estilo B): herdam a cor do texto ao redor */
const I = (n, cls = '') => `<svg class="si ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(ICONS[n] || '').startsWith('<') ? ICONS[n] : `<path d="${ICONS[n] || ''}"/>`}</svg>`;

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

/* ---------- render principal ---------- */
function render() {
  const app = $('#app');
  if (!S.onboarded) { app.innerHTML = onboardingHTML(); return; }
  regenHearts();
  const keepScroll = window.scrollY;
  app.innerHTML = topbarHTML() + `<main id="main">${tab === 'trilha' ? trailHTML() : tab === 'treinar' ? trainHTML() : tab === 'perfil' ? profileHTML() : settingsHTML()}</main>` + navHTML();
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
      <button class="stat ${st.doneToday ? 'fire-on' : 'fire-off'}" data-act="streak-info" aria-label="Foguinho">${I('fire')}<b>${st.streak}</b></button>
      <span class="stat xp">${I('star')}<b>${S.xp}</b></span>
      ${S.settings.hearts ? `<button class="stat heart" data-act="hearts-info" aria-label="Vidas">${I('heart')}<b>${S.hearts}</b></button>` : ''}
    </div></header>`;
}

function navHTML() {
  const due = dueReview().length;
  const it = (id, ic, label, badge) => `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}"><span class="ic">${ic}</span>${label}${badge ? `<span class="badge">${badge}</span>` : ''}</button>`;
  return `<nav class="nav"><div class="nav-in">${it('trilha', I('home'), 'Trilha')}${it('treinar', I('target'), 'Treinar', due)}${it('perfil', I('chart'), 'Perfil')}${it('ajustes', I('gear'), 'Ajustes')}</div></nav>`;
}

function trailHTML() {
  let h = '';
  if (isIOS() && !isStandalone() && !S.hideInstall)
    h += `<div class="banner">${I('phone')}<span>Instale: toque em <b>Compartilhar</b> e depois <b>Adicionar à Tela de Início</b>.</span><button class="x" data-act="hide-install" aria-label="Fechar">${I('x')}</button></div>`;
  if (!Q.length) return h + `<div class="empty">${capi(110, 'bounce')}<h2 style="margin-top:12px">Nenhuma questão ainda</h2><p style="color:var(--muted);font-weight:700">Importe sua planilha em Ajustes.</p><button class="btn" data-act="tab" data-tab="ajustes">IR PARA AJUSTES</button></div>`;

  const st = streakInfo(), t = today(), goal = S.settings.goal, pct = Math.min(100, t.q / goal * 100), ex = examInfo();
  h += `<section class="goalcard">
    <div class="goal-top"><div>
      <div class="goal-title">${st.doneToday ? 'Meta de hoje concluída!' : 'Meta de hoje'}</div>
      <div class="goal-sub">${st.doneToday ? `Foguinho aceso: <b>${st.streak} ${plural(st.streak, 'dia', 'dias')}</b>. Volte amanhã!` : `Faltam <b>${goal - t.q} ${plural(goal - t.q, 'questão', 'questões')}</b> para ${st.streak ? `manter seus ${st.streak} ${plural(st.streak, 'dia', 'dias')}` : 'acender o foguinho'}`}</div>
    </div><div class="goal-flame ${st.doneToday ? 'on' : ''}">${I('fire')}</div></div>
    <div class="bar ${t.q ? '' : 'zero'}"><i style="width:${pct}%"></i></div>
    <div class="bar-label"><span>${Math.min(t.q, goal)}/${goal} questões</span><span>${t.xp || 0} XP hoje</span></div>
    ${ex ? `<div class="exam-chip">${I('calendar')}<span>${ex.text}</span></div>` : ''}
  </section>`;
  h += weekHTML();

  const firstCur = T.lessons.find(l => lessonState(l) === 'current');
  T.units.forEach((u, ui) => {
    const [c, cd] = UNIT_COLORS[ui % UNIT_COLORS.length];
    const doneCount = u.lessons.filter(l => S.done[l.key]).length;
    h += `<section class="unit" style="--c:${c};--cd:${cd}">
      <div class="unit-head"><div><small>UNIDADE ${ui + 1}</small><h2>${esc(u.name)}</h2><p>${u.topics.length} ${plural(u.topics.length, 'assunto', 'assuntos')} · ${doneCount}/${u.lessons.length} lições</p></div>
      <button class="unit-guide" data-act="guide" data-unit="${ui}" aria-label="Resumo da unidade">${I('book')}</button></div><div class="path">`;
    let lastTopic = null;
    u.lessons.forEach((l, li) => {
      if (l.topic !== lastTopic) { h += `<div class="topic-label">${esc(l.topic)}</div>`; lastTopic = l.topic; }
      const s = lessonState(l), off = OFFSETS[li % OFFSETS.length], bubble = firstCur && firstCur.key === l.key;
      const deco = li % 6 === 2 ? `<div class="deco ${off >= 0 ? 'left' : 'right'}">${capi(74, s === 'current' ? 'bounce' : '')}</div>` : '';
      h += `<div class="node-wrap ${bubble ? 'has-bubble' : ''}" style="transform:translateX(${off}px)">${bubble ? '<div class="start-bubble">COMEÇAR</div>' : ''}${deco}
        <button class="node ${s}" data-act="node" data-key="${esc(l.key)}" aria-label="${esc(l.topic)} lição ${l.idx + 1}">${s === 'done' ? I('check') : s === 'current' ? I('star') : I('lock')}</button></div>`;
    });
    h += `<div class="node-wrap"><div class="trophy ${doneCount === u.lessons.length ? 'won' : ''}">${I('trophy')}</div></div></div></section>`;
  });
  return h;
}

function dueReview() { const t = dkey(); return Object.keys(S.wrong).filter(id => QI[id] && S.wrong[id].due <= t); }

function reviewHTML() {
  const all = Object.keys(S.wrong).filter(id => QI[id]), due = dueReview();
  let h = `<div class="group"><h3>${I('refresh')} Caderno de erros</h3><p>Questão errada volta para revisão em 1, 3, 7 e 15 dias, até você dominar. Revisar não gasta vidas e cada acerto devolve uma vida.</p>
    <div class="grid2"><div class="tile red"><b>${due.length}</b><span>para revisar hoje</span></div><div class="tile"><b>${all.length}</b><span>no caderno</span></div></div>
    <button class="btn red" data-act="review" ${due.length ? '' : 'disabled'}>${I('refresh')} REVISAR HOJE${due.length ? ` (${Math.min(due.length, 15)})` : ''}</button>
    ${all.length && !due.length ? `<button class="btn ghost" data-act="review-all">Revisar todo o caderno mesmo assim</button>` : ''}`;
  if (all.length) {
    h += `<details class="qdet"><summary>Ver questões no caderno (${all.length})</summary><div class="qlist">` + all.slice(0, 60).map(id => {
      const q = QI[id], w = S.wrong[id];
      return `<div class="qitem"><small>${esc(q.materia)} · ${esc(q.assunto)} <span class="boxes">${[0, 1, 2, 3].map(i => `<i class="${i < w.box ? 'on' : ''}"></i>`).join('')}</span> ${w.due <= dkey() ? '· <b style="color:var(--red)">hoje</b>' : '· ' + brDate(w.due)}</small><div>${esc(q.enunciado.length > 110 ? q.enunciado.slice(0, 110) + '…' : q.enunciado)}</div></div>`;
    }).join('') + `</div></details>`;
  } else h += `<p style="font-size:13px!important">Nenhum erro guardado ainda. Quando errar uma questão, ela aparece aqui.</p>`;
  return h + '</div>';
}

function filterQs() {
  return Q.filter(q => (!F.materia || q.materia === F.materia) && (!F.assunto || q.assunto === F.assunto) && (!F.banca || q.banca === F.banca) && (!F.ano || q.ano === F.ano) && (!F.tipo || q.type === F.tipo));
}

function trainHTML() {
  const uniq = arr => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  const opt = (id, label, vals, cur, fv = v => v) => `<label class="fl"><span>${label}</span><select class="field" id="${id}"><option value="">Todos</option>${vals.map(v => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(fv(v))}</option>`).join('')}</select></label>`;
  const fq = filterQs(), sims = S.sims.slice(0, 5);
  return `<section class="page"><h2>Treinar</h2>
  <div class="group"><h3>${I('clock')} Simulado</h3><p>Prova cronometrada com questões misturadas. A correção só aparece no final, como no dia da prova. Não gasta vidas.</p>
    ${provaOk() ? `<button class="btn prova-btn" data-act="sim-prova">${I('trophy')}<span>PROVA COMPLETA ${esc(PROVA.nome.toUpperCase())}<small>${PROVA.partes.map(([m, k]) => k + ' ' + (m === 'Língua Portuguesa' ? 'Português' : m === 'Conhecimentos Técnicos' ? 'Técnicos' : m)).join(' + ')} · ${PROVA.horas} horas</small></span></button>` : ''}
    <div class="chips">${[30, 60, 120].map(n => `<button class="chip" data-act="sim-start" data-n="${n}" ${Q.length < n ? 'disabled' : ''}>${n} questões</button>`).join('')}</div>
    <p style="font-size:13px!important">${Q.length < 30 ? `Você tem ${Q.length} questões; o simulado precisa de pelo menos 30.` : `3 minutos por questão · ${Q.length} questões no seu banco.`}</p>
    ${sims.length ? `<div class="sim-hist"><b>Últimos simulados</b>${sims.map(x => `<div class="sim-h"><span>${brDate(x.at)}</span><small>${x.c}/${x.n} · ${fmtTime(x.secs)}</small>${x.model ? '<i class="sim-tag">prova</i>' : ''}<b style="color:${x.c / x.n >= .7 ? 'var(--green)' : x.c / x.n >= .5 ? 'var(--orange)' : 'var(--red)'}">${Math.round(x.c / x.n * 100)}%</b></div>`).join('')}</div>` : ''}</div>

  <div class="group"><h3>${I('sliders')} Treino personalizado</h3><p>Escolha exatamente o que quer treinar.</p>
    <div class="fgrid">${opt('f-materia', 'Matéria', uniq(Q.map(q => q.materia)), F.materia)}${opt('f-assunto', 'Assunto', uniq(Q.filter(q => !F.materia || q.materia === F.materia).map(q => q.assunto)), F.assunto)}
      ${opt('f-banca', 'Banca', uniq(Q.map(q => q.banca)), F.banca)}${opt('f-ano', 'Ano', uniq(Q.map(q => q.ano)), F.ano)}${opt('f-tipo', 'Tipo', ['me', 'ce'], F.tipo, v => v === 'me' ? 'Múltipla escolha' : 'Certo ou errado')}</div>
    <div class="chips">${[10, 20, 30].map(n => `<button class="chip ${F.n === n ? 'on' : ''}" data-act="f-n" data-n="${n}">${n} questões</button>`).join('')}</div>
    <button class="btn blue" data-act="f-start" ${fq.length ? '' : 'disabled'}>${I('bolt')} ${fq.length ? `TREINAR ${Math.min(F.n, fq.length)} DE ${fq.length}` : 'NENHUMA QUESTÃO COM ESSES FILTROS'}</button></div>

  ${reviewHTML()}
  <button class="btn blue" data-act="practice" ${Q.length ? '' : 'disabled'}>${I('bolt')} PRÁTICA RÁPIDA · 10 ALEATÓRIAS</button></section>`;
}

const ACH = [
  ['sprout', 'Primeiro passo', 'Conclua 1 lição', () => S.lessons >= 1],
  ['fire', 'Semana em chamas', '7 dias seguidos', () => S.bestStreak >= 7],
  ['dumbbell', 'Mês de foco', '30 dias seguidos', () => S.bestStreak >= 30],
  ['building', 'Rumo à posse', '100 dias seguidos', () => S.bestStreak >= 100],
  ['pencil', 'Centena', '100 questões', () => S.totalQ >= 100],
  ['books', 'Maratonista', '1.000 questões', () => S.totalQ >= 1000],
  ['medal', 'Perfeccionista', '10 lições perfeitas', () => S.perfect >= 10],
  ['trophy', 'Matéria fechada', 'Conclua uma unidade', () => T.units.some(u => u.lessons.length && u.lessons.every(l => S.done[l.key]))],
  ['star', 'Mil XP', 'Junte 1.000 XP', () => S.xp >= 1000]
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
      <div class="tile"><b style="color:var(--orange)">${I('fire')} ${st.streak}</b><span>dias seguidos</span></div>
      <div class="tile"><b>${I('trophy')} ${S.bestStreak}</b><span>recorde</span></div>
      <div class="tile"><b style="color:var(--gold-d)">${I('star')} ${S.xp}</b><span>XP total</span></div>
      <div class="tile"><b>${I('check-circle')} ${S.totalQ}</b><span>questões</span></div>
      <div class="tile"><b style="color:var(--green)">${I('target')} ${acc}%</b><span>acertos</span></div>
      <div class="tile"><b style="color:var(--blue)">${I('shield')} ${S.freezes}/${MAX_FREEZES}</b><span>protetores</span></div>
    </div>
    <p style="font-size:13px;margin-top:8px">A cada 7 dias seguidos você ganha um protetor, que salva o foguinho se você faltar um dia.</p>
    <h3>Calendário</h3>${calendarHTML()}
    <h3>Desempenho por matéria</h3>`;
  if (!T.units.length) h += '<p>Sem matérias ainda.</p>';
  T.units.forEach((u, ui) => {
    const b = S.bySubject[u.name] || { q: 0, c: 0 }, p = b.q ? Math.round(b.c / b.q * 100) : 0;
    h += `<div class="subj" style="--c:${UNIT_COLORS[ui % UNIT_COLORS.length][0]}"><div class="subj-top"><b>${esc(u.name)}</b><span>${b.q ? `${p}% · ${b.c}/${b.q}` : 'sem respostas'}</span></div><div class="bar ${b.q ? '' : 'zero'}"><i style="width:${p}%"></i></div></div>`;
  });
  const weak = Object.entries(S.byTopic).filter(([k, v]) => v.q >= 3 && Q.some(q => q.materia + '|' + q.assunto === k))
    .map(([k, v]) => ({ k, m: k.split('|')[0], a: k.split('|').slice(1).join('|'), v, p: Math.round(v.c / v.q * 100) }))
    .sort((x, y) => x.p - y.p || y.v.q - x.v.q).slice(0, 6);
  const tone = p => p >= 70 ? 'var(--green)' : p >= 50 ? 'var(--orange)' : 'var(--red)';
  h += `<h3>Assuntos para reforçar</h3>` + (weak.length ? weak.map(w => `<div class="weak"><div class="weak-main"><div class="subj-top"><b>${esc(w.a)}</b><span>${w.p}% · ${w.v.c}/${w.v.q}</span></div><small>${esc(w.m)}</small>
      <div class="bar"><i style="width:${Math.max(w.p, 4)}%;background:${tone(w.p)}"></i></div></div><button class="btn small ghost weak-btn" data-act="topic-practice" data-k="${esc(w.k)}">TREINAR</button></div>`).join('')
    : '<p>Responda pelo menos 3 questões de um assunto para ver aqui onde você mais erra.</p>');
  h += `<h3>Conquistas</h3><div class="badges">` + ACH.map(([i, n, d, f]) => `<div class="badge-c ${f() ? 'on' : 'off'}"><div class="bi">${I(i)}</div><b>${n}</b><small>${d}</small></div>`).join('') + '</div></section>';
  return h;
}

function settingsHTML() {
  const s = S.settings;
  const tg = (k, label, sub) => `<label class="tg"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="sw" data-toggle="${k}" ${s[k] ? 'checked' : ''}></label>`;
  let hours = ''; for (let i = 6; i <= 23; i++) hours += `<option value="${i}" ${i === s.hour ? 'selected' : ''}>${pad(i)}:00</option>`;
  return `<section class="page"><h2>Ajustes</h2>
  <div class="group"><h3>${I('target')} Meta diária</h3><p>Quantas questões por dia mantêm o foguinho aceso.</p>
    <div class="chips">${[5, 10, 15, 20, 30, 50].map(n => `<button class="chip ${n === s.goal ? 'on' : ''}" data-act="goal" data-n="${n}">${n}</button>`).join('')}</div></div>

  <div class="group"><h3>${I('calendar')} Data da prova</h3><p>Aparece na trilha e no widget de contagem regressiva.</p>
    <input class="field" type="date" id="examDate" value="${esc(s.exam)}">
    <input class="field" id="examName" placeholder="Nome do concurso (ex.: INSS)" value="${esc(s.examName)}" maxlength="40">
    <button class="btn small blue" data-act="save-exam">SALVAR DATA</button></div>

  <div class="group"><h3>${I('file')} Minhas questões</h3><p>${Q.length} questões · ${T.units.length} ${plural(T.units.length, 'matéria', 'matérias')} · ${T.lessons.length} lições de até ${LESSON_SIZE} questões.</p>
    <div class="fl"><span>Banco pronto do app</span></div>
    <div class="chips">${[['ibge', 'IBGE Recenseador'], ['geral', 'Geral (outros concursos)']].map(([v, l]) => `<button class="chip ${!S.customQuestions && (s.bank || 'ibge') === v ? 'on' : ''}" data-act="bank" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="fl"><span>Ou use as suas questões</span></div>
    <input class="field" id="sheetUrl" inputmode="url" placeholder="Cole o link da planilha do Google" value="${esc(s.sheetUrl)}">
    <button class="btn small" data-act="sheet">${I('link')} IMPORTAR DA PLANILHA</button>
    <label class="btn small ghost">${I('file')} IMPORTAR ARQUIVO .CSV<input type="file" accept=".csv,.txt,text/csv,text/plain" id="csvFile" hidden></label>
    <button class="link" data-act="csv-help">Como montar a planilha?</button></div>

  <div class="group"><h3>${I('phone')} Widget e lembretes</h3><p>O widget e as notificações usam o app gratuito <b>Scriptable</b>. Veja o passo a passo no guia.</p>
    ${tg('widget', 'Já instalei o widget', 'Atualiza o widget sozinho quando você bate a meta')}
    <label class="tg"><span>${I('bell')} Horário do lembrete<small>Só avisa se a meta ainda não foi feita</small></span><select class="field" id="hour" style="width:110px;margin:0">${hours}</select></label>
    <button class="btn small orange" data-act="sync">${I('refresh')} ATUALIZAR WIDGET AGORA</button></div>

  <div class="group"><h3>${I('sliders')} Jogo</h3>
    ${tg('hearts', I('heart') + ' Vidas', 'Perde 1 a cada erro; recupera 1 a cada 30 min')}
    ${tg('sound', I('volume') + ' Sons')}</div>

  <div class="group"><h3>${I('sun')} Aparência</h3><p>O modo escuro cansa menos a vista à noite.</p>
    <div class="chips">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([v, l]) => `<button class="chip ${(s.theme || 'auto') === v ? 'on' : ''}" data-act="theme" data-v="${v}">${l}</button>`).join('')}</div></div>

  ${cloudHTML()}

  <div class="group"><h3>${I('archive')} Backup</h3><p>Sem a nuvem, seus dados ficam só neste aparelho. Faça backup de vez em quando.</p>
    <button class="btn small ghost" data-act="export">${I('upload')} EXPORTAR PROGRESSO</button>
    <label class="btn small ghost">${I('download')} RESTAURAR BACKUP<input type="file" accept=".json,application/json" id="backupFile" hidden></label>
    <button class="btn small danger" data-act="reset">ZERAR PROGRESSO</button></div>
  <p class="ver">Gabaritô v2 · feito com carinho para concurseiros</p></section>`;
}

/* ---------- onboarding ---------- */
function onboardingHTML() {
  const dots = `<div class="dots">${[0, 1, 2, 3].map(i => `<i class="${i === onbStep ? 'on' : ''}"></i>`).join('')}</div>`;
  if (onbStep === 0) return `<div class="onb"><div class="onb-body"><div class="speech">Oi! Eu sou a Capi</div>${capi(150, 'bounce')}
    <h1>Seu concurso, um dia de cada vez</h1><p>Resolva questões todo dia, mantenha o foguinho aceso e chegue à prova voando.</p></div>${dots}<button class="btn" data-act="onb-next">COMEÇAR</button></div>`;
  if (onbStep === 1) return `<div class="onb"><div class="onb-body">${capi(90)}<h1>Qual sua meta diária?</h1><p>Você pode mudar depois.</p>
    <div class="opts">${[[5, 'Leve'], [10, 'Regular'], [20, 'Sério'], [30, 'Intenso']].map(([n, l]) => `<button class="opt ${S.settings.goal === n ? 'on' : ''}" data-act="onb-goal" data-n="${n}">${l}<span>${n} questões/dia</span></button>`).join('')}</div></div>${dots}<button class="btn" data-act="onb-next">CONTINUAR</button></div>`;
  if (onbStep === 2) return `<div class="onb"><div class="onb-body">${capi(90)}<h1>Quando é a sua prova?</h1><p>Vou fazer a contagem regressiva para você. Se ainda não sabe, pode pular.</p>
    <div class="opts"><input class="field" type="date" id="onbExam" value="${esc(S.settings.exam)}"><input class="field" id="onbExamName" placeholder="Nome do concurso (ex.: INSS)" value="${esc(S.settings.examName)}" maxlength="40"></div></div>${dots}
    <button class="btn" data-act="onb-exam">CONTINUAR</button><button class="link" data-act="onb-next">Pular</button></div>`;
  return `<div class="onb"><div class="onb-body">${capi(90, 'bounce')}<h1>Coloque na tela do iPhone</h1>
    <div class="steps">
      <div class="step"><b class="n">1</b><span>Abra este site no <b>Safari</b></span></div>
      <div class="step"><b class="n">2</b><span>Toque em <b>Compartilhar</b> ${I('upload', 'inl')} na barra de baixo</span></div>
      <div class="step"><b class="n">3</b><span>Escolha <b>Adicionar à Tela de Início</b></span></div>
      <div class="step"><b class="n">4</b><span>Para o widget, siga o guia do <b>Scriptable</b> (grátis)</span></div>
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
      <button class="alt ${cls('C')}" data-act="pick" data-v="C" ${LS.checked ? 'disabled' : ''}><span class="big">${I('check-circle')}</span>Certo</button>
      <button class="alt ${cls('E')}" data-act="pick" data-v="E" ${LS.checked ? 'disabled' : ''}><span class="big">${I('x-circle')}</span>Errado</button></div>`;
  else alts = `<div class="alts">${q.alts.map(a => `<button class="alt ${cls(a.l)}" data-act="pick" data-v="${a.l}" ${LS.checked ? 'disabled' : ''}><span class="letter">${a.l}</span><span>${fmt(a.t)}</span></button>`).join('')}</div>`;

  let foot;
  if (!LS.checked) foot = `<div class="l-foot"><button class="btn" data-act="check" ${LS.sel ? '' : 'disabled'}>VERIFICAR</button></div>`;
  else {
    const right = q.type === 'ce' ? (q.gab === 'C' ? 'Certo' : 'Errado') : q.gab;
    const praise = ['Mandou bem!', 'Isso aí!', 'Gabaritou!', 'Excelente!', 'Na mosca!'][Math.floor(Math.random() * 5)];
    const seed = parseInt(hash(q.id), 36);
    const sub = LS.ok ? (LS.combo >= 3 ? `${LS.combo} seguidas! A Capi está orgulhosa.` : ['A Capi aprovou!', 'Tá ficando craque!', 'Mais um passo rumo à posse.', 'Isso é nível de aprovado.'][seed % 4])
      : ['Quase! Leia o comentário e bora.', 'Errar aqui é acertar na prova.', 'Calma, essa volta na revisão.', 'Faz parte. A próxima é sua!'][seed % 4];
    foot = `<div class="l-foot ${LS.ok ? 'ok' : 'bad'}"><div class="fb-row">${capi(58, LS.ok ? 'cheer' : 'shake', LS.ok ? 'happy' : 'sad')}<div class="fb-main"><div class="fb-title">${LS.ok ? I('check-circle') + ' ' + praise : I('x-circle') + ' Resposta certa: ' + right}</div><div class="fb-sub">${sub}</div></div></div>
      ${!LS.ok && q.type === 'me' && q.alts.find(x => x.l === q.gab) ? `<div class="fb-ans"><b>${q.gab})</b> ${esc(q.alts.find(x => x.l === q.gab).t)}</div>` : ''}
      ${q.com ? `<div class="fb-com">${fmt(q.com)}</div>` : ''}<button class="btn" data-act="next">CONTINUAR</button></div>`;
  }
  const kind = LS.mode === 'review' ? 'REVISÃO DE ERROS' : LS.mode === 'practice' ? 'TREINO' : (q.type === 'ce' ? 'JULGUE O ITEM' : 'ESCOLHA A ALTERNATIVA');
  overlay(`<div class="full lesson">
    <div class="l-top"><button class="x" data-act="quit" aria-label="Sair">${I('x')}</button><div class="l-bar"><i style="width:${Math.max(prog, 3)}%"></i></div>
      ${S.settings.hearts && LS.mode !== 'review' ? `<span class="l-hearts">${I('heart')} ${S.hearts}</span>` : ''}</div>
    ${comboMsg ? `<div class="combo">${comboMsg}</div>` : ''}
    <div class="l-body">
      ${item.retry ? '<div class="retry-tag">' + I('refresh') + ' VOCÊ ERROU ESSA ANTES</div>' : ''}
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
  const msg = LS.ok && [3, 5, 10, 15].includes(LS.combo) ? `${I('fire')} ${LS.combo} acertos seguidos!` : '';
  renderLesson(msg);
}

function finishSession() {
  const perfect = LS.correctFirst === LS.total;
  if (perfect && LS.mode === 'lesson') { addXP(XP_PERFECT); LS.xp += XP_PERFECT; S.perfect++; }
  if (LS.mode === 'lesson') {
    wk().lessons++; if (perfect) wk().perfect++;
    if (!S.done[LS.key]) S.lessons++;
    const prev = S.done[LS.key] || { times: 0, best: 0 };
    S.done[LS.key] = { times: prev.times + 1, best: Math.max(prev.best, Math.round(LS.correctFirst / LS.total * 100)) };
  }
  save();
  const secs = Math.round((Date.now() - LS.start) / 1000), acc = Math.round(LS.correctFirst / LS.total * 100);
  const title = LS.mode === 'review' ? 'Revisão concluída!' : perfect ? 'Lição perfeita!' : 'Lição concluída!';
  sound('win'); confetti();
  overlay(`<div class="full"><div class="result">${capi(150, 'bounce')}<h1>${title}</h1>
    <p>${perfect ? 'Sem nenhum erro. Gabaritou!' : acc >= 70 ? 'Ótimo ritmo, continue assim!' : 'Errar faz parte. As questões erradas foram para o caderno de revisão.'}</p>
    <div class="rtiles">
      <div class="rtile" style="--c:var(--gold)"><small>XP GANHO</small><b>${I('star')} ${LS.xp}</b></div>
      <div class="rtile" style="--c:var(--green)"><small>ACERTOS</small><b>${I('target')} ${acc}%</b></div>
      <div class="rtile" style="--c:var(--blue)"><small>TEMPO</small><b>${I('clock')} ${Math.floor(secs / 60)}:${pad(secs % 60)}</b></div>
    </div></div>
    <div class="foot-actions"><button class="btn" data-act="after-result">CONTINUAR</button></div></div>`);
}

function streakScreen() {
  const st = streakInfo(), d = today(), sync = S.settings.widget;
  sound('fire');
  overlay(`<div class="full"><div class="result"><div class="big-flame">${I('fire')}</div>
    <div class="streak-num" id="snum">${Math.max(0, st.streak - 1)}</div><div class="streak-label">${plural(st.streak, 'dia seguido!', 'dias seguidos!')}</div>
    ${weekRow()}
    <p>${st.streak === 1 ? 'Você acendeu o foguinho! Volte amanhã para não deixar apagar.' : `Meta de ${S.settings.goal} questões batida. Você está pegando fogo!`}</p>
    ${d.freezeWon ? '<p style="color:var(--blue)">Você ganhou um protetor de foguinho!</p>' : ''}
    ${st.streak === S.bestStreak && st.streak > 1 ? '<p style="color:var(--gold-d)">Novo recorde pessoal!</p>' : ''}
    </div><div class="foot-actions"><button class="btn orange" data-act="streak-continue">${sync ? 'CONTINUAR E ATUALIZAR WIDGET' : 'CONTINUAR'}</button>
    ${sync ? '<button class="link" data-act="close-render">Agora não</button>' : ''}</div></div>`);
  setTimeout(() => { const el = $('#snum'); if (el) { el.textContent = st.streak; el.animate && el.animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 400 }); } }, 650);
}

function noHearts(midLesson) {
  const due = Object.keys(S.wrong).filter(id => QI[id]).length;
  modal(`<div class="big-ic red">${I('heart-broken')}</div><h3>Suas vidas acabaram</h3>
    <p>${midLesson ? 'As questões que você respondeu já contam para a meta. ' : ''}Você ganha 1 vida a cada ${HEART_MIN} min (próxima em ${minutesToHeart()} min), ou recupera vidas revisando seus erros.</p>
    ${due ? '<button class="btn red" data-act="review-all">REVISAR ERROS</button>' : ''}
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
    if (Array.isArray(d.questions) && d.questions.length) { setQuestions(d.questions); S.customQuestions = true; }
    save(); applyTheme();
    closeOverlay(); render(); toast('Backup restaurado');
  } catch (e) { toast('Arquivo de backup inválido'); }
}

/* ---------- simulado ---------- */
const PROVA = { nome: 'IBGE · Recenseador', horas: 4, partes: [['Língua Portuguesa', 15], ['Matemática', 15], ['Conhecimentos Técnicos', 30]], minTotal: 18, minParte: 1 };
const provaOk = () => PROVA.partes.every(([m]) => Q.some(q => q.materia === m));
function startSim(n, model) {
  let qs = shuffle(Q).slice(0, n), dur = n * SIM_SEC_PER_Q;
  if (model) { qs = PROVA.partes.flatMap(([m, k]) => shuffle(Q.filter(q => q.materia === m)).slice(0, k)); dur = PROVA.horas * 3600; }
  SIM = { qs, ans: {}, idx: 0, start: Date.now(), dur, grid: false, model: !!model };
  SIM.timer = setInterval(simTick, 1000);
  renderSim();
}
const simLeft = () => Math.max(0, Math.round(SIM.dur - (Date.now() - SIM.start) / 1000));
function simTick() {
  if (!SIM || SIM.done) return;
  const left = simLeft(), el = $('#simTime');
  if (el) { el.textContent = fmtTime(left); el.parentNode.classList.toggle('low', left < 300); }
  if (left <= 0) finishSim(true);
}
function renderSim() {
  const q = SIM.qs[SIM.idx], n = SIM.qs.length, a = SIM.ans[SIM.idx], answered = Object.keys(SIM.ans).length;
  const meta = [q.materia, q.assunto, q.banca, q.ano].filter(Boolean).map(x => `<span class="tag">${esc(x)}</span>`).join('');
  const alts = q.type === 'ce'
    ? `<div class="alts ce">${[['C', 'Certo', 'check-circle'], ['E', 'Errado', 'x-circle']].map(([v, l, ic]) => `<button class="alt ${a === v ? 'sel' : ''}" data-act="sim-pick" data-v="${v}"><span class="big">${I(ic)}</span>${l}</button>`).join('')}</div>`
    : `<div class="alts">${q.alts.map(x => `<button class="alt ${a === x.l ? 'sel' : ''}" data-act="sim-pick" data-v="${x.l}"><span class="letter">${x.l}</span><span>${fmt(x.t)}</span></button>`).join('')}</div>`;
  const grid = SIM.grid ? `<div class="sim-grid">${SIM.qs.map((_, i) => `<button class="sg ${SIM.ans[i] ? 'on' : ''} ${i === SIM.idx ? 'cur' : ''}" data-act="sim-go" data-i="${i}">${i + 1}</button>`).join('')}</div>` : '';
  overlay(`<div class="full sim-mode">
    <div class="l-top"><button class="x" data-act="sim-quit" aria-label="Sair do simulado">${I('x')}</button>
      <div class="sim-count">Questão <b>${SIM.idx + 1}</b> de ${n}</div>
      <div class="sim-time ${simLeft() < 300 ? 'low' : ''}">${I('clock')}<span id="simTime">${fmtTime(simLeft())}</span></div></div>
    <div class="sim-bar"><i style="width:${answered / n * 100}%"></i></div>
    <div class="l-body">
      <button class="link sim-map" data-act="sim-grid">${SIM.grid ? 'Esconder mapa' : `Mapa das questões · ${answered} de ${n} respondidas`}</button>${grid}
      <div class="l-kind">SIMULADO</div><div class="q-meta">${meta}</div>
      <div class="q-row"><div class="q-text">${fmt(q.enunciado)}</div></div>${alts}
      ${a ? '<button class="link" data-act="sim-clear">Apagar minha resposta</button>' : ''}
    </div>
    <div class="l-foot sim-foot"><button class="btn ghost" data-act="sim-prev" ${SIM.idx ? '' : 'disabled'}>ANTERIOR</button>
      ${SIM.idx < n - 1 ? '<button class="btn blue" data-act="sim-next">PRÓXIMA</button>' : '<button class="btn" data-act="sim-end">ENTREGAR</button>'}</div></div>`);
}
function finishSim(timeUp) {
  if (!SIM || SIM.done) return;
  SIM.done = true; clearInterval(SIM.timer);
  const n = SIM.qs.length, secs = Math.min(SIM.dur, Math.round((Date.now() - SIM.start) / 1000)), per = {};
  let c = 0, w = 0, b = 0, cec = 0, cew = 0;
  SIM.qs.forEach((q, i) => {
    const a = SIM.ans[i], p = per[q.materia] || (per[q.materia] = { n: 0, c: 0 }); p.n++;
    if (!a) { b++; return; }
    const ok = a === q.gab; recordAnswer(q, ok, 'sim');
    if (ok) { c++; p.c++; addXP(XP_Q); } else w++;
    if (q.type === 'ce') { if (ok) cec++; else cew++; }
  });
  wk().sim++;
  S.sims.unshift({ at: dkey(), n, c, w, b, secs, model: SIM.model || undefined }); S.sims = S.sims.slice(0, 20); save();
  SIM.result = { n, c, w, b, secs, per, cec, cew, timeUp };
  if (SIM.model) SIM.result.aprov = c >= PROVA.minTotal && PROVA.partes.every(([m]) => !per[m] || per[m].c >= PROVA.minParte);
  sound('win'); if (c / n >= .7) confetti();
  renderSimResult();
}
function renderSimResult() {
  const r = SIM.result, pct = Math.round(r.c / r.n * 100), tone = p => p >= 70 ? 'var(--green)' : p >= 50 ? 'var(--orange)' : 'var(--red)';
  overlay(`<div class="full"><div class="l-body sim-res">
    <div class="res-top">${capi(92, 'bounce', pct >= 60 ? 'happy' : 'sad')}<div><h1>${r.timeUp ? 'Tempo esgotado!' : 'Simulado entregue!'}</h1>
      <p>${pct >= 80 ? 'Resultado de aprovado. Continue assim!' : pct >= 60 ? 'Bom resultado. Revise os erros para subir mais.' : 'Os erros foram para o caderno. Revise e tente de novo.'}</p></div></div>
    <div class="ring" style="--p:${pct * 3.6}deg;--rc:${tone(pct)}"><div><b>${pct}%</b><small>${r.c} de ${r.n}</small></div></div>
    <div class="rtiles four">
      <div class="rtile" style="--c:var(--green)"><small>ACERTOS</small><b>${r.c}</b></div>
      <div class="rtile" style="--c:var(--red)"><small>ERROS</small><b>${r.w}</b></div>
      <div class="rtile" style="--c:#8A8F98"><small>EM BRANCO</small><b>${r.b}</b></div>
      <div class="rtile" style="--c:var(--blue)"><small>TEMPO</small><b>${fmtTime(r.secs)}</b></div></div>
    ${SIM.model ? `<p class="cespe aprov ${r.aprov ? 'ok' : 'bad'}">${r.aprov ? I('check-circle') : I('x-circle')} <span><b>${r.aprov ? 'Aprovado' : 'Ainda não aprovado'}</b> pelas regras do edital: você fez <b>${r.c} de ${r.n} pontos</b>. É preciso fazer no mínimo ${PROVA.minTotal} pontos e pelo menos ${PROVA.minParte} ponto em cada disciplina. A classificação depende da nota: quanto mais pontos, melhor.</span></p>` : ''}
    ${r.cec + r.cew ? `<p class="cespe">Nos itens de certo ou errado, a nota no estilo Cebraspe (cada erro anula um acerto) seria <b>${r.cec - r.cew}</b> de ${r.cec + r.cew}.</p>` : ''}
    <h3>Por matéria</h3>${Object.entries(r.per).map(([m, p]) => { const v = Math.round(p.c / p.n * 100); return `<div class="subj"><div class="subj-top"><b>${esc(m)}</b><span>${v}% · ${p.c}/${p.n}</span></div><div class="bar ${p.c ? '' : 'zero'}"><i style="width:${v}%;background:${tone(v)}"></i></div></div>`; }).join('')}
    ${SIM.review ? simReviewHTML() : ''}
  </div><div class="foot-actions two"><button class="btn ghost" data-act="sim-review">${SIM.review ? 'ESCONDER CORREÇÃO' : 'VER CORREÇÃO'}</button><button class="btn" data-act="sim-close">CONCLUIR</button></div></div>`);
}
function simReviewHTML() {
  return '<h3>Correção</h3>' + SIM.qs.map((q, i) => {
    const a = SIM.ans[i], ok = a === q.gab, lab = v => !v ? 'em branco' : q.type === 'ce' ? (v === 'C' ? 'Certo' : 'Errado') : v;
    return `<div class="corr ${!a ? 'blank' : ok ? 'ok' : 'bad'}"><div class="corr-h"><b>${i + 1}.</b> ${esc(q.materia)} · ${esc(q.assunto)}<span>${!a ? '–' : ok ? I('check') : I('x')}</span></div>
      <div class="corr-q">${fmt(q.enunciado)}</div>
      ${q.type === 'me' ? `<div class="corr-alts">${q.alts.map(x => `<div class="${x.l === q.gab ? 'g' : x.l === a ? 'w' : ''}"><b>${x.l})</b> ${esc(x.t)}</div>`).join('')}</div>` : ''}
      <div class="corr-a">Sua resposta: <b>${lab(a)}</b> · Gabarito: <b>${lab(q.gab)}</b></div>${q.com ? `<div class="corr-c">${fmt(q.com)}</div>` : ''}</div>`;
  }).join('');
}

/* ---------- nuvem (Supabase, grátis) ---------- */
let CL = Object.assign({ url: '', key: '', code: '', last: '', err: '' }, store.get('cloud', {}) || {});
const cloudOn = () => !!(CL.url && CL.key && CL.code);
function cloudHTML() {
  return `<div class="group"><h3>${I('cloud')} Nuvem e vários aparelhos</h3>
    <p>Guarda seu progresso online (grátis, no Supabase) para usar no iPhone e no computador. O passo a passo está no guia do GitHub.</p>
    <input class="field" id="cl-url" inputmode="url" autocapitalize="off" placeholder="URL do projeto (https://xxxx.supabase.co)" value="${esc(CL.url)}">
    <input class="field" id="cl-key" autocapitalize="off" placeholder="Chave pública (anon public key)" value="${esc(CL.key)}">
    <div class="cl-code"><input class="field" id="cl-code" autocapitalize="off" placeholder="Código de sincronização" value="${esc(CL.code)}"><button class="btn small ghost" data-act="cl-gen">GERAR</button></div>
    <p style="font-size:13px!important">Use o mesmo código em todos os seus aparelhos e guarde-o como uma senha.</p>
    <button class="btn small blue" data-act="cl-save">${I('cloud')} ${cloudOn() ? 'SINCRONIZAR AGORA' : 'CONECTAR'}</button>
    ${CL.code ? `<button class="btn small ghost" data-act="cl-copy">${I('copy')} COPIAR CÓDIGO</button>` : ''}
    ${cloudOn() ? `<p class="cl-status ${CL.err ? 'err' : ''}">${CL.err ? 'Erro: ' + esc(CL.err) : CL.last ? 'Última sincronização: ' + esc(CL.last) : 'Conectado.'}</p><button class="link" style="color:var(--red)" data-act="cl-off">Desconectar deste aparelho</button>` : ''}</div>`;
}
async function cloudRPC(fn, body) {
  const r = await fetch(`${CL.url}/rest/v1/rpc/${fn}`, { method: 'POST', cache: 'no-store', headers: Object.assign({ apikey: CL.key, 'Content-Type': 'application/json' }, CL.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + CL.key } : {}), body: JSON.stringify(body) });
  if (!r.ok) { let m = 'HTTP ' + r.status; try { const j = await r.json(); if (j.message) m += ' · ' + j.message; } catch (e) {} throw new Error(m); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const cloudPull = () => cloudRPC('get_progresso', { p_code: CL.code });
const cloudPush = () => cloudRPC('set_progresso', { p_code: CL.code, p_data: { state: S, questions: Q } });
function applyRemote(remote) {
  S = Object.assign(defaultState(), remote.state); S.settings = Object.assign(defaultState().settings, remote.state.settings || {});
  store.set('state', S);
  if (Array.isArray(remote.questions) && remote.questions.length) setQuestions(remote.questions);
  applyTheme();
}
function cloudDone(err) {
  CL.err = err ? String(err.message || err).slice(0, 140) : '';
  if (!err) CL.last = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  store.set('cloud', CL);
}
async function cloudSync(loud) {
  if (!cloudOn() || cloudBusy || SIM) return;
  cloudBusy = true;
  try {
    const remote = await cloudPull(), rt = remote && remote.state ? remote.state.updatedAt || 0 : 0;
    if (rt > (S.updatedAt || 0) + 1000) { applyRemote(remote); if (!LS) render(); if (loud) toast('Progresso baixado da nuvem'); }
    else if (!remote || (S.updatedAt || 0) > rt) { await cloudPush(); if (loud) toast('Progresso enviado para a nuvem'); }
    else if (loud) toast('Tudo sincronizado');
    cloudDone();
  } catch (e) { cloudDone(e); if (loud) toast('Não consegui sincronizar. Veja o erro em Ajustes.'); }
  cloudBusy = false;
  if (loud && tab === 'ajustes' && !LS && !SIM) render();
}
let cloudT;
function cloudSoon() { if (!cloudOn()) return; clearTimeout(cloudT); cloudT = setTimeout(() => cloudSync(false), 4000); }
async function cloudConnect() {
  const url = $('#cl-url').value.trim().replace(/\/+$/, ''), key = $('#cl-key').value.trim(), code = $('#cl-code').value.trim();
  if (!/^https:\/\/.+/.test(url)) return toast('A URL precisa começar com https://');
  if (key.length < 20) return toast('Cole a chave pública (anon key) do Supabase');
  if (code.length < 16) return toast('O código precisa ter pelo menos 16 caracteres. Toque em GERAR.');
  const first = CL.code !== code || CL.url !== url;
  CL = Object.assign(CL, { url, key, code }); store.set('cloud', CL);
  if (!first) return cloudSync(true);
  toast('Conectando…');
  try {
    const remote = await cloudPull();
    if (remote && remote.state) {
      cloudPending = remote;
      modal(`${capi(80)}<h3>Achei progresso na nuvem</h3><p>Esse código já tem um progresso salvo (${remote.state.xp || 0} XP). Qual você quer manter?</p>
        <button class="btn" data-act="cl-use-remote">USAR O DA NUVEM</button><button class="btn ghost" data-act="cl-use-local">USAR O DESTE APARELHO</button>`);
      return;
    }
    await cloudPush(); cloudDone(); toast('Conectado! Progresso enviado para a nuvem.');
  } catch (e) { cloudDone(e); toast('Não consegui conectar. Veja o erro em Ajustes.'); }
  render();
}

/* ---------- tema ---------- */
function applyTheme() {
  const t = S.settings.theme || 'auto';
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#11161F' : '#ffffff';
}
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}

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
      ${s === 'locked' ? `<button class="btn" disabled>${I('lock')} COMPLETE AS LIÇÕES ANTERIORES</button><button class="link" data-act="start" data-key="${esc(L.key)}">Quero fazer mesmo assim</button>`
        : `<button class="btn" style="background:${c}" data-act="start" data-key="${esc(L.key)}">${s === 'done' ? 'PRATICAR DE NOVO' : 'COMEÇAR'} · +${L.qs.length * XP_Q} XP</button>`}`, `--c:${c}`);
  },
  'start': b => { const L = lessonByKey(b.dataset.key); closeOverlay(); startSession('lesson', L.qs, L.key, L.topic); },
  'guide': b => {
    const u = T.units[+b.dataset.unit], [c] = UNIT_COLORS[+b.dataset.unit % UNIT_COLORS.length];
    sheet(`<small>UNIDADE ${+b.dataset.unit + 1}</small><h3>${esc(u.name)}</h3><p>Assuntos desta unidade:</p><ul>${u.topics.map(t => {
      const ls = u.lessons.filter(l => l.topic === t.name), d = ls.filter(l => S.done[l.key]).length;
      return `<li>${esc(t.name)} <span style="color:var(--muted)">· ${t.qs.length} questões · ${d}/${ls.length} lições ${d === ls.length ? I('check') : ''}</span></li>`; }).join('')}</ul>
      <button class="btn" style="background:${c}" data-act="unit-practice" data-unit="${b.dataset.unit}">${I('bolt')} TREINAR 10 QUESTÕES DESTA MATÉRIA</button>`, `--c:${c}`);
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
  'goal': b => { S.settings.goal = +b.dataset.n; const d = S.days[dkey()]; if (d && !d.goal && d.q >= S.settings.goal) { d.goal = true; } save(); render(); toast(`Meta: ${S.settings.goal} questões por dia`); },
  'save-exam': () => { S.settings.exam = $('#examDate').value; S.settings.examName = $('#examName').value.trim(); save(); render(); toast(S.settings.exam ? 'Data da prova salva' : 'Data removida'); },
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
  'reset': () => modal(`<div class="big-ic red">${I('alert')}</div><h3>Zerar todo o progresso?</h3><p>Foguinho, XP, lições e caderno de erros serão apagados. As questões continuam.</p>
      <button class="btn red" data-act="reset-yes">SIM, ZERAR</button><button class="link" data-act="close-overlay">Cancelar</button>`),
  'reset-yes': () => { const keep = S.settings; S = defaultState(); S.settings = keep; S.onboarded = true; save(); closeOverlay(); render(); toast('Progresso zerado'); },
  'streak-info': () => { const st = streakInfo(); sheet(`<div style="text-align:center"><div class="big-flame sm">${I('fire')}</div><h3>${st.streak} ${plural(st.streak, 'dia seguido', 'dias seguidos')}</h3>
      <p>${st.doneToday ? 'Meta de hoje feita!' : `Resolva mais ${S.settings.goal - today().q} questões hoje para ${st.streak ? 'manter' : 'acender'} o foguinho.`}</p>${weekRow()}
      <p>${I('shield')} Protetores: ${S.freezes}/${MAX_FREEZES} · ${I('trophy')} Recorde: ${S.bestStreak}</p></div><button class="btn orange" data-act="close-overlay">BORA!</button>`); },
  'hearts-info': () => { regenHearts(); sheet(`<div style="text-align:center"><div class="big-ic red">${I('heart')}</div><h3>${S.hearts} de ${MAX_HEARTS} vidas</h3>
      <p>${S.hearts >= MAX_HEARTS ? 'Vidas cheias!' : `Próxima vida em ${minutesToHeart()} min.`} Cada erro em lição custa uma vida. Revisar o caderno de erros não custa e devolve vidas.</p></div>
      <button class="btn" data-act="close-overlay">OK</button>`); },
  'claim': b => {
    const k = weekKey(), id = b.dataset.id, c = weekChallenges().find(x => x.id === id);
    if (!c || c.claimed || c.v < c.n) return;
    S.claimed[k + ':' + id] = true; addXP(WEEK_XP);
    let msg = `+${WEEK_XP} XP!`;
    if (weekChallenges().every(x => x.claimed) && !S.claimed[k + ':all']) {
      S.claimed[k + ':all'] = true;
      if (S.freezes < MAX_FREEZES) { S.freezes++; msg = `+${WEEK_XP} XP e um protetor de foguinho!`; } else { addXP(100); msg = `+${WEEK_XP} XP e +100 XP de bônus!`; }
    }
    save(); sound('win'); confetti(); render(); toast(msg);
  },
  'f-n': b => { F.n = +b.dataset.n; render(); },
  'f-start': () => startSession('practice', shuffle(filterQs()).slice(0, F.n)),
  'topic-practice': b => { const [m, ...a] = b.dataset.k.split('|'); startSession('practice', shuffle(Q.filter(q => q.materia === m && q.assunto === a.join('|'))).slice(0, 10)); },
  'sim-start': b => { const n = +b.dataset.n; modal(`${capi(80)}<h3>Simulado de ${n} questões</h3><p>Tempo: <b>${fmtTime(n * SIM_SEC_PER_Q)}</b>. Você pode pular e voltar às questões. A correção aparece só quando você entregar.</p>
      <button class="btn" data-act="sim-go-start" data-n="${n}">COMEÇAR</button><button class="link" data-act="close-overlay">Agora não</button>`); },
  'sim-go-start': b => { closeOverlay(); startSim(+b.dataset.n, b.dataset.model === '1'); },
  'sim-prova': () => { const tot = PROVA.partes.reduce((a, [, k]) => a + k, 0); modal(`${capi(80)}<h3>Prova completa</h3><p>${PROVA.partes.map(([m, k]) => `<b>${k}</b> de ${esc(m)}`).join(', ')}, num total de ${tot} questões. Tempo: <b>${PROVA.horas} horas</b>, como no dia da prova.</p><p>Aprovação: pelo menos ${PROVA.minTotal} pontos e ${PROVA.minParte} ponto em cada disciplina.</p>
      <button class="btn" data-act="sim-go-start" data-n="${tot}" data-model="1">COMEÇAR</button><button class="link" data-act="close-overlay">Agora não</button>`); },
  'bank': async b => { S.settings.bank = b.dataset.v; S.customQuestions = false; S.settings.sheetUrl = ''; await loadDefaultQuestions(); S.bankVersion = BANK_VERSION; save(); render(); toast(`Banco carregado: ${Q.length} questões`); },
  'sim-pick': b => { SIM.ans[SIM.idx] = b.dataset.v; renderSim(); },
  'sim-clear': () => { delete SIM.ans[SIM.idx]; renderSim(); },
  'sim-prev': () => { if (SIM.idx > 0) { SIM.idx--; renderSim(); } },
  'sim-next': () => { if (SIM.idx < SIM.qs.length - 1) { SIM.idx++; renderSim(); } },
  'sim-go': b => { SIM.idx = +b.dataset.i; SIM.grid = false; renderSim(); },
  'sim-grid': () => { SIM.grid = !SIM.grid; renderSim(); },
  'sim-end': () => { const left = SIM.qs.length - Object.keys(SIM.ans).length; modal(`${capi(80)}<h3>Entregar o simulado?</h3><p>${left ? `Você deixou <b>${left}</b> ${plural(left, 'questão', 'questões')} em branco.` : 'Você respondeu todas as questões.'}</p>
      <button class="btn" data-act="sim-finish">ENTREGAR</button><button class="link" data-act="sim-back">Voltar à prova</button>`); },
  'sim-back': () => renderSim(),
  'sim-finish': () => finishSim(false),
  'sim-quit': () => modal(`${capi(80, '', 'sad')}<h3>Sair do simulado?</h3><p>Suas respostas serão perdidas e nada será contado.</p>
      <button class="btn" data-act="sim-back">CONTINUAR A PROVA</button><button class="link" style="color:var(--red)" data-act="sim-abort">Sair</button>`),
  'sim-abort': () => { clearInterval(SIM.timer); SIM = null; closeOverlay(); render(); },
  'sim-review': () => { SIM.review = !SIM.review; renderSimResult(); },
  'sim-close': () => { SIM = null; closeOverlay(); if (celebrateGoal) { celebrateGoal = false; streakScreen(); } else render(); },
  'theme': b => { S.settings.theme = b.dataset.v; save(); applyTheme(); render(); },
  'cl-gen': () => { const a = new Uint8Array(18); crypto.getRandomValues(a); $('#cl-code').value = 'gab-' + Array.from(a, x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); },
  'cl-save': () => cloudConnect(),
  'cl-copy': () => { try { navigator.clipboard.writeText(CL.code).then(() => toast('Código copiado'), () => toast(CL.code)); } catch (e) { toast(CL.code); } },
  'cl-off': () => { CL = { url: CL.url, key: CL.key, code: '', last: '', err: '' }; store.set('cloud', CL); render(); toast('Nuvem desconectada neste aparelho'); },
  'cl-use-remote': () => { if (cloudPending) applyRemote(cloudPending); cloudPending = null; cloudDone(); closeOverlay(); render(); toast('Progresso da nuvem carregado'); },
  'cl-use-local': async () => { cloudPending = null; closeOverlay(); try { await cloudPush(); cloudDone(); toast('Progresso deste aparelho enviado'); } catch (e) { cloudDone(e); toast('Não consegui enviar.'); } render(); },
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
  else if (t.id && t.id.startsWith('f-')) { const k = t.id.slice(2); F[k] = t.value; if (k === 'materia') F.assunto = ''; render(); }
  else if (t.id === 'hour') { S.settings.hour = +t.value; save(); toast('Toque em "Atualizar widget" para aplicar'); }
  else if (t.id === 'csvFile' && t.files[0]) { const r = new FileReader(); r.onload = () => applyImport(String(r.result)); r.readAsText(t.files[0], 'utf-8'); t.value = ''; }
  else if (t.id === 'backupFile' && t.files[0]) { const r = new FileReader(); r.onload = () => importBackup(String(r.result)); r.readAsText(t.files[0]); t.value = ''; }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (cloudOn()) { clearTimeout(cloudT); cloudSync(false); } return; }
  if (!LS && !SIM) { regenHearts(); applyFreezes(); render(); }
  if (SIM) simTick();
  cloudSync(false);
});

/* ---------- início ---------- */
async function init() {
  const saved = store.get('state', null);
  if (saved) { S = Object.assign(defaultState(), saved); S.settings = Object.assign(defaultState().settings, saved.settings || {}); }
  const qs = store.get('questions', null);
  if (Array.isArray(qs) && qs.length) setQuestions(qs); else await loadDefaultQuestions();
  if (!S.customQuestions && !S.settings.sheetUrl && (S.bankVersion || 0) < BANK_VERSION) { await loadDefaultQuestions(); S.bankVersion = BANK_VERSION; save(true); }
  applyTheme();
  if (!S.heartsV3) { S.hearts = MAX_HEARTS; S.heartsAt = Date.now(); S.heartsV3 = true; save(); }
  regenHearts(); applyFreezes(); render();
  if (S.settings.sheetUrl && S.lastSheetSync !== dkey() && navigator.onLine !== false) importFromSheet(S.settings.sheetUrl, true);
  if (cloudOn()) cloudSync(false);
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js'); } catch (e) {} }
}
init();
}
