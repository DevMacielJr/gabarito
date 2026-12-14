// Lição, XP, foguinho, protetor e caderno de erros.
const { test, expect } = require('@playwright/test');
const { dkey, openApp, readState, answer, playLesson } = require('./helpers');

test('boas-vindas: define meta e data da prova', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('[data-act=onb-next]');
  await page.click('[data-act=onb-goal][data-n="20"]');
  await page.click('[data-act=onb-next]');
  await page.fill('#onbExam', '2027-01-31');
  await page.fill('#onbExamName', 'IBGE');
  await page.click('[data-act=onb-exam]');
  await page.click('[data-act=onb-done]');
  await expect(page.locator('.exam-chip')).toContainText('IBGE');
  const s = await readState(page);
  expect(s.settings.goal).toBe(20);
  expect(s.settings.exam).toBe('2027-01-31');
});

test('lição perfeita dá XP e bônus, e marca a lição como feita', async ({ page }) => {
  await openApp(page);
  await page.click('.node.current');
  await page.click('.sheet [data-act=start]');
  await playLesson(page);
  await expect(page.locator('.full')).toContainText(/perfeita/i);
  const s = await readState(page);
  expect(s.xp).toBe(5 * 10 + 10);
  expect(s.perfect).toBe(1);
  expect(Object.keys(s.done)).toHaveLength(1);
});

test('erro mostra a Capi triste e o texto da resposta certa, e vai para o caderno', async ({ page }) => {
  await openApp(page);
  await page.click('.node.current');
  await page.click('.sheet [data-act=start]');
  await answer(page, false);
  await expect(page.locator('.l-foot.bad .capi')).toBeVisible();
  await expect(page.locator('.fb-ans')).toBeVisible();
  await expect(page.locator('.fb-title')).toContainText('Resposta certa');
  await page.click('[data-act=next]');
  await playLesson(page);
  const s = await readState(page);
  expect(Object.keys(s.wrong)).toHaveLength(1);
  expect(s.perfect).toBe(0);
});

test('vidas: cada erro custa uma vida', async ({ page }) => {
  await openApp(page, { settings: { hearts: true } });
  await page.click('.node.current');
  await page.click('.sheet [data-act=start]');
  await answer(page, false);
  expect((await readState(page)).hearts).toBe(19);
});

test('bater a meta acende o foguinho e o 7º dia seguido dá um protetor', async ({ page }) => {
  const days = {};
  for (let i = 1; i <= 6; i++) { const d = new Date(); d.setDate(d.getDate() - i); days[dkey(d)] = { q: 10, c: 8, xp: 80, goal: true }; }
  await openApp(page, { days, settings: { goal: 5 } });
  await page.click('.node.current');
  await page.click('.sheet [data-act=start]');
  await playLesson(page);
  await page.click('[data-act=after-result]');
  await expect(page.locator('.full')).toContainText('7');
  const s = await readState(page);
  expect(s.days[dkey(new Date())].goal).toBe(true);
  expect(s.freezes).toBe(1);
  expect(s.bestStreak).toBe(7);
});
