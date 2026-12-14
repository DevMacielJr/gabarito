/* Gabaritô · acoes.js
   Ações dos botões (delegação de eventos por data-act) e eventos da página. */
'use strict';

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
