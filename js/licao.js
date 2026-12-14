/* Gabaritô · licao.js
   Motor da lição: perguntas, correção, combo, vidas, caderno de erros e tela de resultado. */
'use strict';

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
    <div class="l-body" tabindex="0">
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
      <div class="rtile" style="--c:var(--gold);--ct:#5A4300;--ct2:var(--gold-t)"><small>XP GANHO</small><b>${I('star')} ${LS.xp}</b></div>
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
