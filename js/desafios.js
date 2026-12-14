/* Gabaritô · desafios.js
   Desafios da semana: sorteio por semana, progresso e recompensas. */
'use strict';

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
