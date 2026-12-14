// Acessibilidade: roda o axe-core (regras WCAG 2 A e AA) em cada tela do app, no tema claro e no escuro.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { openApp, answer, playLesson } = require('./helpers');

async function checkA11y(page, tela) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const resumo = r.violations.map(v => `${tela} · ${v.id}: ${v.help}\n` + v.nodes.slice(0, 5).map(n => '    ' + n.target.join(' ') + ' → ' + (n.failureSummary || '').split('\n').slice(1).join(' ')).join('\n'));
  expect(resumo, resumo.join('\n')).toEqual([]);
}

for (const theme of ['light', 'dark']) {
  test.describe(`tema ${theme === 'light' ? 'claro' : 'escuro'}`, () => {
    test.beforeEach(async ({ page }) => {
      await openApp(page, { settings: { theme, hearts: true } });
    });

    test('trilha, treinar, perfil e ajustes', async ({ page }) => {
      for (const tela of ['trilha', 'treinar', 'perfil', 'ajustes']) {
        await page.click(`[data-tab=${tela}]`);
        await checkA11y(page, tela);
      }
    });

    test('lição: pergunta, resposta errada e resultado', async ({ page }) => {
      await page.click('.node.current');
      await checkA11y(page, 'detalhe da lição');
      await page.click('.sheet [data-act=start]');
      await checkA11y(page, 'pergunta');
      await answer(page, false);
      await checkA11y(page, 'resposta errada');
      await page.click('[data-act=next]');
      await playLesson(page);
      await checkA11y(page, 'resultado da lição');
    });

    test('simulado e resultado', async ({ page }) => {
      await page.click('[data-tab=treinar]');
      await page.click('[data-act=sim-prova]');
      await page.click('[data-act=sim-go-start]');
      await checkA11y(page, 'simulado');
      await page.evaluate(() => { SIM.qs.forEach((q, i) => { SIM.ans[i] = i < 40 ? q.gab : null; }); });
      await page.evaluate(() => finishSim());
      await page.locator('.aprov').waitFor();
      await checkA11y(page, 'resultado do simulado');
    });
  });
}

test('boas-vindas', async ({ page }) => {
  await page.goto('/');
  await checkA11y(page, 'boas-vindas');
});
