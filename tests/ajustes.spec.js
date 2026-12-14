// Modo escuro, troca de banco e sincronização com a nuvem (Supabase simulado).
const { test, expect } = require('@playwright/test');
const { openApp, readState } = require('./helpers');

test('modo escuro muda o tema e a cor da barra do sistema', async ({ page }) => {
  await openApp(page);
  await page.click('[data-tab=ajustes]');
  await page.click('[data-act=theme][data-v=dark]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#11161F');
  await page.click('[data-act=theme][data-v=light]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('modo automático segue o sistema', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'dark' });
  const page = await ctx.newPage();
  await openApp(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await ctx.close();
});

test('troca entre o banco do IBGE e o banco geral', async ({ page }) => {
  await openApp(page);
  await page.click('[data-tab=ajustes]');
  await page.click('[data-act=bank][data-v=geral]');
  await expect.poll(() => page.evaluate(() => T.units.map(u => u.name))).toContain('Direito Constitucional');
  await page.click('[data-act=bank][data-v=ibge]');
  await expect.poll(() => page.evaluate(() => T.units.map(u => u.name))).toEqual(['Língua Portuguesa', 'Matemática', 'Conhecimentos Técnicos']);
});

test('nuvem: dois aparelhos com o mesmo código compartilham o progresso', async ({ browser }) => {
  const db = {};
  const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST,OPTIONS', 'content-type': 'application/json' };
  async function device(xp) {
    const ctx = await browser.newContext();
    await ctx.route('https://teste.supabase.co/**', route => {
      const req = route.request();
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: H });
      if (req.headers().apikey !== 'chave-publica-de-teste-123456') return route.fulfill({ status: 401, headers: H, body: '{"message":"chave inválida"}' });
      const body = JSON.parse(req.postData()), fn = req.url().split('/').pop();
      if (fn === 'get_progresso') return route.fulfill({ status: 200, headers: H, body: JSON.stringify(db[body.p_code] || null) });
      db[body.p_code] = body.p_data;
      return route.fulfill({ status: 204, headers: H, body: '' });
    });
    const page = await ctx.newPage();
    await openApp(page, { xp, updatedAt: Date.now() });
    await page.click('[data-tab=ajustes]');
    await page.fill('#cl-url', 'https://teste.supabase.co/');
    await page.fill('#cl-key', 'chave-publica-de-teste-123456');
    return page;
  }
  const a = await device(500);
  await a.click('[data-act=cl-gen]');
  const code = await a.inputValue('#cl-code');
  await a.click('[data-act=cl-save]');
  await expect(a.locator('.cl-status')).toContainText('Última sincronização');
  expect(db[code].state.xp).toBe(500);

  const b = await device(20);
  await b.fill('#cl-code', code);
  await b.click('[data-act=cl-save]');
  await expect(b.locator('.modal')).toContainText('500 XP');
  await b.click('[data-act=cl-use-remote]');
  expect((await readState(b)).xp).toBe(500);

  await a.fill('#cl-key', 'chave-errada-xxxxxxxxxxxxxxx');
  await a.click('[data-act=cl-save]');
  await expect(a.locator('.cl-status.err')).toContainText('401');
});

test('atualização do banco: quem não importou questões recebe o banco novo', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    localStorage.setItem('gab.state', JSON.stringify({ onboarded: true, bankVersion: 1, settings: { hearts: false } }));
    localStorage.setItem('gab.questions', JSON.stringify([{ id: 'velha', materia: 'Antiga', assunto: 'X', banca: '', ano: '', tipo: 'CE', enunciado: 'questão antiga', alts: {}, gab: 'C', coment: '' }]));
    sessionStorage.setItem('__seeded', '1');
  });
  await page.goto('/');
  await page.locator('.nav').waitFor();
  expect(await page.evaluate(() => Q.length)).toBeGreaterThan(200);
  expect(await page.evaluate(() => Q.some(q => q.materia === 'Antiga'))).toBe(false);
  expect((await readState(page)).bankVersion).toBe(await page.evaluate(() => BANK_VERSION));
});
