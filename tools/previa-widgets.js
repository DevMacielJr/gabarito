// Monta uma imagem com a prévia de todos os widgets (para conferir o visual).
// Uso: node tools/previa-widgets.js saida.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const IMG = path.join(__dirname, '..', 'widget', 'img');
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(IMG, f)).toString('base64');
const flame = `<svg width="22" height="22" viewBox="0 0 24 24"><path fill="#fff" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"/></svg>`;
const S = [
  ['manha', '12', 'Bora praticar?'], ['tarde', '12', 'Hora de estudar!'], ['noite', '12', 'Tem 5 minutinhos?'], ['urgente', '12', 'Salve seu foguinho!'],
  ['ultima', '12', 'Última chance!'], ['feito', '13', 'Meta de hoje feita!'], ['apagado', '0', 'Hora de recomeçar'], ['prova', '97', 'dias para INSS', '📅']
];
const small = ([n, num, msg, ic]) => `<div class="w" style="background-image:url(${b64(n + '.png')})"><div class="top">${ic ? `<span style="font-size:19px">${ic}</span>` : flame}<b>${num}</b></div><div class="msg">${msg}</div></div>`;
const html = `<html><head><style>
body{margin:0;background:#1F2A33;font-family:ui-rounded,"SF Pro Rounded",Nunito,system-ui,sans-serif;padding:28px;width:1000px}
h2{color:#fff;font-size:20px;margin:6px 0 14px}
.grid{display:grid;grid-template-columns:repeat(4,170px);gap:26px;margin-bottom:30px}
.w{width:170px;height:170px;border-radius:24px;background-size:cover;color:#fff;text-align:center;padding-top:10px;box-sizing:border-box;text-shadow:0 1px 2px rgba(0,0,0,.18)}
.top{display:flex;justify-content:center;align-items:center;gap:4px}.top b{font-size:30px;font-weight:900;line-height:1}
.msg{font-size:13px;font-weight:800;margin-top:3px;opacity:.95}
.m{width:364px;height:170px;border-radius:24px;background-size:cover;color:#fff;padding:16px 18px;box-sizing:border-box;text-shadow:0 1px 2px rgba(0,0,0,.18)}
.m .top{justify-content:flex-start}.m .msg{font-size:15px}
.bar{width:150px;height:8px;border-radius:4px;background:rgba(255,255,255,.3);margin-top:12px}.bar i{display:block;height:100%;width:60%;border-radius:4px;background:#fff}
.lock{display:flex;gap:26px;align-items:center;background:linear-gradient(#5B6B8C,#2C3550);padding:24px;border-radius:24px;width:max-content}
.circ{width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center;position:relative;color:#fff}
.circ svg.r{position:absolute;inset:0}
.rect{width:170px;height:72px;border-radius:14px;background:rgba(255,255,255,.18);display:flex;gap:8px;align-items:center;padding:0 10px;color:#fff;box-sizing:border-box}
.rect img{width:44px;height:44px}.rect b{font-size:17px;display:block}.rect small{font-size:12px;font-weight:700}
.inl{color:#fff;font-weight:800;font-size:15px}
</style></head><body>
<h2>Tela de início: pequeno (o humor da Capi muda ao longo do dia)</h2><div class="grid">${S.map(small).join('')}</div>
<h2>Tela de início: médio</h2><div class="grid" style="grid-template-columns:repeat(2,364px)">
<div class="m" style="background-image:url(${b64('urgente-largo.png')})"><div class="top">${flame}<b>12</b></div><div class="msg">Salve seu foguinho!</div><div class="bar"><i></i></div><div class="msg" style="font-size:12px;margin-top:6px">6 de 10 questões</div></div>
<div class="m" style="background-image:url(${b64('prova-largo.png')})"><div class="top"><span style="font-size:19px">📅</span><b>97</b></div><div class="msg">dias para INSS</div><div class="msg" style="font-size:12px;margin-top:22px">14/03/2027</div></div></div>
<h2>Tela de bloqueio</h2><div class="lock">
<div class="circ"><svg class="r" viewBox="0 0 72 72"><circle cx="36" cy="36" r="31" stroke="rgba(255,255,255,.3)" stroke-width="6" fill="none"/><circle cx="36" cy="36" r="31" stroke="#fff" stroke-width="6" fill="none" stroke-dasharray="117 195" stroke-linecap="round" transform="rotate(-90 36 36)"/></svg><div style="text-align:center;line-height:1">${flame}<br><b style="font-size:18px">12</b></div></div>
<div class="rect"><img src="${b64('capi-bloqueio.png')}"><div><b>🔥 12 dias</b><small>Faltam 4 questões</small></div></div>
<div class="circ"><div style="text-align:center;line-height:1.1"><span>📅</span><br><b style="font-size:18px">97</b></div></div>
<div class="inl">🔥 12 dias · faltam 4</div></div>
</body></html>`;
(async () => {
  const br = await chromium.launch(); const p = await br.newPage({ deviceScaleFactor: 2 });
  await p.setViewportSize({ width: 1056, height: 900 }); await p.setContent(html);
  await p.screenshot({ path: process.argv[2] || 'previa.png', fullPage: true }); await br.close();
})();
