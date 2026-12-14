/* Gabaritô · questoes.js
   Banco de questões: leitura de CSV/planilha do Google e montagem da trilha (matéria → assunto → lição). */
'use strict';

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
