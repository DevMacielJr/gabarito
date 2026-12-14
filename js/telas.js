/* Gabaritô · telas.js
   Telas principais: trilha, treinar, perfil, ajustes e boas-vindas. */
'use strict';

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
      <button class="stat ${st.doneToday ? 'fire-on' : 'fire-off'}" data-act="streak-info" aria-label="${st.streak} ${plural(st.streak, 'dia', 'dias')} de foguinho">${I('fire')}<b>${st.streak}</b></button>
      <span class="stat xp">${I('star')}<b>${S.xp}</b></span>
      ${S.settings.hearts ? `<button class="stat heart" data-act="hearts-info" aria-label="${S.hearts} ${plural(S.hearts, 'vida', 'vidas')}">${I('heart')}<b>${S.hearts}</b></button>` : ''}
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
    <input class="field" type="date" id="examDate" aria-label="Data da prova" value="${esc(s.exam)}">
    <input class="field" id="examName" aria-label="Nome do concurso" placeholder="Nome do concurso (ex.: INSS)" value="${esc(s.examName)}" maxlength="40">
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
