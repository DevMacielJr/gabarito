/* Gabaritô · simulado.js
   Simulado cronometrado e prova completa no formato do edital. */
'use strict';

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
    <div class="l-body" tabindex="0">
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
  overlay(`<div class="full"><div class="l-body sim-res" tabindex="0">
    <div class="res-top">${capi(92, 'bounce', pct >= 60 ? 'happy' : 'sad')}<div><h1>${r.timeUp ? 'Tempo esgotado!' : 'Simulado entregue!'}</h1>
      <p>${pct >= 80 ? 'Resultado de aprovado. Continue assim!' : pct >= 60 ? 'Bom resultado. Revise os erros para subir mais.' : 'Os erros foram para o caderno. Revise e tente de novo.'}</p></div></div>
    <div class="ring" style="--p:${pct * 3.6}deg;--rc:${tone(pct)}"><div><b>${pct}%</b><small>${r.c} de ${r.n}</small></div></div>
    <div class="rtiles four">
      <div class="rtile" style="--c:var(--green)"><small>ACERTOS</small><b>${r.c}</b></div>
      <div class="rtile" style="--c:var(--red)"><small>ERROS</small><b>${r.w}</b></div>
      <div class="rtile" style="--c:var(--muted)"><small>EM BRANCO</small><b>${r.b}</b></div>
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
