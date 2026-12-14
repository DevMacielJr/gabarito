// Simulado, prova completa, filtros, estatística por assunto e desafios da semana.
const { test, expect } = require('@playwright/test');
const { openApp, readState } = require('./helpers');

test('prova completa: 15 + 15 + 30 questões em 4 horas, com a regra de aprovação do edital', async ({ page }) => {
  await openApp(page, { settings: { hearts: true } });
  await page.click('[data-tab=treinar]');
  await page.click('[data-act=sim-prova]');
  await page.click('[data-act=sim-go-start]');
  await expect(page.locator('.sim-count')).toContainText('de 60');
  await expect(page.locator('#simTime')).toHaveText('4:00:00');
  const per = await page.evaluate(() => SIM.qs.reduce((o, q) => (o[q.materia] = (o[q.materia] || 0) + 1, o), {}));
  expect(per).toEqual({ 'Língua Portuguesa': 15, 'Matemática': 15, 'Conhecimentos Técnicos': 30 });
  // acerta exatamente 18: o mínimo do edital
  const gabs = await page.evaluate(() => SIM.qs.map(q => q.gab));
  const idx = [0, 1, 2, 3, 4, 5, 15, 16, 17, 18, 19, 20, 30, 31, 32, 33, 34, 35];
  for (const i of idx) await page.evaluate(([i, v]) => { SIM.ans[i] = v; }, [i, gabs[i]]);
  await page.click('[data-act=sim-grid]');
  await page.click('[data-act=sim-go][data-i="59"]');
  await page.click('[data-act=sim-end]');
  await page.click('[data-act=sim-finish]');
  await expect(page.locator('.aprov.ok')).toContainText('Aprovado');
  await expect(page.locator('.ring')).toContainText('18 de 60');
  const s = await readState(page);
  expect(s.sims[0]).toMatchObject({ n: 60, c: 18, b: 42, model: true });
  expect(s.hearts).toBe(20); // simulado não gasta vidas
});

test('simulado de 30 questões: correção só no final e mapa das questões', async ({ page }) => {
  await openApp(page);
  await page.click('[data-tab=treinar]');
  await page.click('[data-act=sim-start][data-n="30"]');
  await page.click('[data-act=sim-go-start]');
  await page.click('[data-act=sim-pick] >> nth=0');
  await expect(page.locator('.alt.sel')).toHaveCount(1);
  await expect(page.locator('.alt.right, .alt.wrong')).toHaveCount(0);
  await page.click('[data-act=sim-next]');
  await page.click('[data-act=sim-grid]');
  await expect(page.locator('.sg')).toHaveCount(30);
  await expect(page.locator('.sg.on')).toHaveCount(1);
  await page.click('[data-act=sim-quit]');
  await page.click('[data-act=sim-abort]');
  expect((await readState(page)).sims || []).toHaveLength(0);
});

test('treino personalizado filtra por matéria e assunto', async ({ page }) => {
  await openApp(page);
  await page.click('[data-tab=treinar]');
  await page.selectOption('#f-materia', 'Conhecimentos Técnicos');
  await page.selectOption('#f-assunto', 'Endereço');
  const n = await page.evaluate(() => Q.filter(q => q.assunto === 'Endereço').length);
  await expect(page.locator('[data-act=f-start]')).toContainText(`DE ${n}`);
  await page.click('[data-act=f-start]');
  const assuntos = await page.evaluate(() => [...new Set(LS.queue.map(i => i.q.assunto))]);
  expect(assuntos).toEqual(['Endereço']);
});

test('perfil mostra os assuntos com mais erros', async ({ page }) => {
  await openApp(page, { byTopic: { 'Matemática|Porcentagem': { q: 10, c: 2 }, 'Matemática|Equações do 1º grau': { q: 10, c: 9 } } });
  await page.click('[data-tab=perfil]');
  const first = page.locator('.weak').first();
  await expect(first).toContainText('Porcentagem');
  await expect(first).toContainText('20%');
  await first.locator('[data-act=topic-practice]').click();
  expect(await page.evaluate(() => LS.queue.every(i => i.q.assunto === 'Porcentagem'))).toBe(true);
});

test('desafios da semana: três por semana e resgate dá +50 XP', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('.wk-row')).toHaveCount(3);
  await page.evaluate(() => { const W = wk(); Object.assign(W, { q: 999, c: 999, perfect: 99, lessons: 99, goalDays: 7, sim: 9, review: 99 }); save(); render(); });
  await page.click('[data-act=claim] >> nth=0');
  await expect(page.locator('.wk-done')).toHaveCount(1);
  expect((await readState(page)).xp).toBe(50);
  await page.click('[data-act=claim] >> nth=0');
  await page.click('[data-act=claim] >> nth=0');
  const s = await readState(page);
  expect(s.freezes).toBe(1); // bônus por completar os três
});
