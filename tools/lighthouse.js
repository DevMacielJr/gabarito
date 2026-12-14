// Roda o Lighthouse (desempenho, acessibilidade, boas práticas e SEO) no app servido em localhost.
// Uso: npm start (em outro terminal) e depois npm run lighthouse
const { execFileSync } = require('child_process');
const fs = require('fs');

const url = process.argv[2] || 'http://localhost:8765/';
const chrome = process.env.CHROME_PATH || require('@playwright/test').chromium.executablePath();
fs.mkdirSync('.lighthouse', { recursive: true });
execFileSync('npx', ['--yes', 'lighthouse@12', url, '--quiet', '--output=json', '--output=html', '--output-path=.lighthouse/relatorio',
  '--form-factor=mobile', `--chrome-flags=--headless=new --no-sandbox`], { stdio: 'inherit', env: { ...process.env, CHROME_PATH: chrome } });
const r = JSON.parse(fs.readFileSync('.lighthouse/relatorio.report.json', 'utf8'));
for (const [k, c] of Object.entries(r.categories)) console.log(`${c.title.padEnd(16)} ${Math.round(c.score * 100)}`);
for (const a of Object.values(r.audits)) if (a.score !== null && a.score < 0.9 && a.scoreDisplayMode === 'binary') console.log('  falhou:', a.id, '-', a.title);
