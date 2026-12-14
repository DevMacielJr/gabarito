// Funções de apoio para os testes.
const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/** Abre o app já com o estado informado (pula as boas-vindas). */
async function openApp(page, state = {}) {
  // Grava o estado antes de qualquer script do app rodar (só na primeira carga da aba),
  // para o app não sobrescrever o que o teste preparou.
  const seed = Object.assign({ onboarded: true }, state, { settings: Object.assign({ hearts: false }, state.settings) });
  await page.addInitScript(s => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    localStorage.setItem('gab.state', JSON.stringify(s));
    sessionStorage.setItem('__seeded', '1');
  }, seed);
  await page.goto('/');
  await page.locator('.nav').waitFor();
}

/** Lê o estado salvo do jogador. */
const readState = page => page.evaluate(() => JSON.parse(localStorage.getItem('gab.state')));

/** Responde a questão atual da lição: certo (true) ou errado (false). */
async function answer(page, correct) {
  const gab = await page.evaluate(() => LS.queue[0].q.gab);
  const options = await page.locator('[data-act=pick]').evaluateAll(els => els.map(e => e.dataset.v));
  const pick = correct ? gab : options.find(v => v !== gab);
  await page.click(`[data-act=pick][data-v="${pick}"]`);
  await page.click('[data-act=check]');
}

/** Faz a lição atual até a tela de resultado, acertando tudo ou errando a primeira. */
async function playLesson(page, { missFirst = false } = {}) {
  let first = true;
  for (let i = 0; i < 30; i++) {
    if (await page.locator('[data-act=after-result]').count()) return;
    await answer(page, !(missFirst && first));
    first = false;
    await page.click('[data-act=next]');
  }
  throw new Error('a lição não terminou');
}

module.exports = { dkey, openApp, readState, answer, playLesson };
