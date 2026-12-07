// Gera as imagens de fundo dos widgets (Capi em cada humor).
// Uso: node tools/gerar-imagens-widget.js   (precisa do Playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'widget', 'img');
fs.mkdirSync(OUT, { recursive: true });

const INK = '#24303F', BODY = '#B67D46', EAR = '#8A5A2E', EAR_IN = '#5E3B1C', SNOUT = '#8E5F33', NOSE = '#3B2412';

// estado: [cor de cima, cor de baixo, olhos, boca, sobrancelha, acessórios]
const STATES = {
  manha:  ['#3FE0C5', '#16A6C9', 'up',      'smile',  null,      ['sun', 'mug']],
  tarde:  ['#5AB4FF', '#2F62F0', 'down',    'flat',   null,      ['book']],
  noite:  ['#A77BFF', '#6436E0', 'plead',   'small',  'sad',     ['sparkles']],
  urgente:['#FF5FAE', '#D61F6E', 'worried', 'wavy',   'worried', ['sweat']],
  ultima: ['#FF5A4E', '#A8102A', 'panic',   'scream', 'up',      ['fire', 'sweat']],
  feito:  ['#FFC23D', '#FF7A00', 'happy',   'open',   null,      ['confetti']],
  apagado:['#22307A', '#0B1233', 'sleep',   'o',      null,      ['stars', 'moon', 'zzz']],
  prova:  ['#3DDC97', '#14996A', 'normal',  'smile',  null,      ['cap', 'calendar']]
};

function eyes(kind) {
  const L = [196, 372], R = [316, 372];
  const lens = ([x, y]) => `<circle cx="${x}" cy="${y}" r="42" fill="#fff" stroke="${INK}" stroke-width="10"/>`;
  const pupil = ([x, y], dx, dy, r, hl = true) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="${INK}"/>${hl ? `<circle cx="${x + dx + r * .35}" cy="${y + dy - r * .4}" r="${r * .32}" fill="#fff"/>` : ''}`;
  const arc = ([x, y], up) => `<path d="M${x - 18} ${y + (up ? 6 : -2)} Q${x} ${y + (up ? -16 : 14)} ${x + 18} ${y + (up ? 6 : -2)}" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
  let inner = '';
  switch (kind) {
    case 'up': inner = pupil(L, 2, -10, 15) + pupil(R, -2, -10, 15); break;
    case 'down': inner = pupil(L, 4, 12, 15) + pupil(R, -4, 12, 15); break;
    case 'plead': inner = [L, R].map(p => `<circle cx="${p[0]}" cy="${p[1] + 4}" r="25" fill="${INK}"/><circle cx="${p[0] + 8}" cy="${p[1] - 6}" r="9" fill="#fff"/><circle cx="${p[0] - 9}" cy="${p[1] + 12}" r="4.5" fill="#fff"/>`).join(''); break;
    case 'worried': inner = pupil(L, 3, 6, 13) + pupil(R, -3, 6, 13); break;
    case 'panic': inner = pupil(L, 0, 0, 7, false) + pupil(R, 0, 0, 7, false); break;
    case 'happy': inner = arc(L, true) + arc(R, true); break;
    case 'sleep': inner = arc(L, false) + arc(R, false); break;
    default: inner = pupil(L, 3, 4, 15) + pupil(R, -3, 4, 15);
  }
  return lens(L) + lens(R) + `<path d="M238 368 Q256 356 274 368" stroke="${INK}" stroke-width="10" fill="none"/>` + inner;
}
function brows(kind) {
  const s = `stroke="${INK}" stroke-width="10" stroke-linecap="round" fill="none"`;
  if (kind === 'worried') return `<path d="M160 316 L222 300" ${s}/><path d="M290 300 L352 316" ${s}/>`;
  if (kind === 'sad') return `<path d="M166 312 Q196 300 224 306" ${s}/><path d="M288 306 Q316 300 346 312" ${s}/>`;
  if (kind === 'up') return `<path d="M164 300 Q196 282 228 298" ${s}/><path d="M284 298 Q316 282 348 300" ${s}/>`;
  return '';
}
function mouth(kind) {
  const s = `stroke="${NOSE}" stroke-width="8" fill="none" stroke-linecap="round"`;
  switch (kind) {
    case 'open': return `<path d="M226 472 Q256 516 286 472 Z" fill="${NOSE}"/><path d="M240 492 Q256 508 272 492 Q256 486 240 492Z" fill="#FF7B8A"/>`;
    case 'scream': return `<ellipse cx="256" cy="488" rx="20" ry="22" fill="${NOSE}"/><ellipse cx="256" cy="500" rx="12" ry="8" fill="#FF7B8A"/>`;
    case 'wavy': return `<path d="M232 486 Q244 476 256 486 Q268 496 280 486" ${s}/>`;
    case 'small': return `<path d="M244 486 Q256 480 268 486" ${s}/>`;
    case 'flat': return `<path d="M240 484 L272 484" ${s}/>`;
    case 'o': return `<ellipse cx="256" cy="486" rx="8" ry="9" fill="${NOSE}"/>`;
    default: return `<path d="M232 478 Q256 498 280 478" ${s}/>`;
  }
}
function acc(list, where) {
  let h = '';
  for (const a of list) {
    if (where === 'back') {
      if (a === 'sun') h += `<circle cx="452" cy="262" r="30" fill="#FFE66D" opacity=".9"/>`;
      if (a === 'moon') h += `<circle cx="448" cy="290" r="28" fill="#FFF3B0"/><circle cx="461" cy="280" r="25" fill="#1D2A6E"/>`;
      if (a === 'stars') for (const [x, y, r] of [[40, 250, 4], [80, 330, 3], [470, 380, 3], [430, 230, 3], [60, 420, 3], [480, 460, 4], [30, 300, 2]]) h += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85"/>`;
      if (a === 'fire') for (const [x, s] of [[70, 1.1], [180, .8], [340, .9], [450, 1.15]]) h += `<g transform="translate(${x} 512) scale(${s})"><path d="M-60 0 C-70 -80 -20 -110 -10 -190 C30 -130 70 -100 60 0Z" fill="#FF8A1F"/><path d="M-30 0 C-36 -50 -6 -70 0 -120 C24 -80 40 -60 32 0Z" fill="#FFD23F"/></g>`;
      if (a === 'confetti') for (const [x, y, c, r] of [[50, 270, '#fff', 20], [70, 380, '#2BB673', -30], [440, 250, '#2F9BFF', 40], [470, 340, '#fff', 10], [30, 460, '#9B5DE5', 60], [455, 430, '#2BB673', -20], [420, 300, '#9B5DE5', 15]]) h += `<rect x="${x}" y="${y}" width="16" height="26" rx="4" fill="${c}" transform="rotate(${r} ${x} ${y})" opacity=".9"/>`;
    } else {
      if (a === 'mug') h += `<g transform="translate(316 438)"><circle cx="70" cy="34" r="20" fill="none" stroke="#fff" stroke-width="10"/><rect x="0" y="0" width="74" height="80" rx="12" fill="#fff"/><rect x="0" y="22" width="74" height="16" fill="#FF8A00"/><path d="M22 -14 q8 -12 0 -24 M48 -14 q8 -12 0 -24" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/></g><ellipse cx="322" cy="500" rx="26" ry="20" fill="${EAR}"/>`;
      if (a === 'book') h += `<path d="M150 512 L162 460 Q210 448 256 470 Q302 448 350 460 L362 512Z" fill="#fff"/><path d="M256 470 L256 512" stroke="#C9D3E6" stroke-width="5"/><path d="M180 478 L238 486 M182 494 L236 500 M276 486 L332 478 M278 500 L330 494" stroke="#C9D3E6" stroke-width="5" stroke-linecap="round"/><ellipse cx="150" cy="500" rx="26" ry="20" fill="${EAR}"/><ellipse cx="362" cy="500" rx="26" ry="20" fill="${EAR}"/>`;
      if (a === 'sweat') h += `<path d="M418 300 C404 324 400 336 412 346 C426 356 440 344 434 328 C432 320 426 312 418 300Z" fill="#9FE3FF" stroke="#fff" stroke-width="4"/>`;
      if (a === 'sparkles') for (const [x, y, s] of [[96, 300, 1], [420, 270, .8], [440, 380, .6]]) h += `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -26 Q4 -4 26 0 Q4 4 0 26 Q-4 4 -26 0 Q-4 -4 0 -26Z" fill="#fff"/>`;
      if (a === 'zzz') h += `<g fill="#fff" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900"><text x="70" y="400" font-size="40">z</text><text x="44" y="356" font-size="30" opacity=".8">z</text><text x="66" y="318" font-size="22" opacity=".6">z</text></g>`;
      if (a === 'calendar') h += `<g transform="translate(318 430) rotate(8)"><rect width="92" height="96" rx="14" fill="#fff"/><rect width="92" height="28" rx="14" fill="#FF5A5F"/><rect y="14" width="92" height="14" fill="#FF5A5F"/><rect x="18" y="-10" width="10" height="22" rx="5" fill="${INK}"/><rect x="64" y="-10" width="10" height="22" rx="5" fill="${INK}"/><path d="M28 64 l12 12 l26 -28" stroke="#2BB673" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><ellipse cx="324" cy="504" rx="26" ry="20" fill="${EAR}"/>`;
    }
  }
  return h;
}
function capi(st) {
  const [, , e, m, b, list] = st;
  const top = list.includes('cap')
    ? `<path d="M256 214 L346 248 L256 282 L166 248Z" fill="${INK}"/><path d="M206 262 L206 296 Q256 316 306 296 L306 262 L256 282Z" fill="#2E3B4E"/><path d="M346 248 L346 300" stroke="#FFC531" stroke-width="6"/><circle cx="346" cy="304" r="9" fill="#FFC531"/>`
    : `<circle cx="256" cy="262" r="30" fill="#FF9F1C"/><circle cx="246" cy="252" r="8" fill="#FFC56B"/><path d="M256 234 q14 -20 32 -10 q-12 15 -32 10z" fill="#2BB673"/>`;
  return `<g>
    <circle cx="148" cy="302" r="30" fill="${EAR}"/><circle cx="148" cy="302" r="15" fill="${EAR_IN}"/>
    <circle cx="364" cy="302" r="30" fill="${EAR}"/><circle cx="364" cy="302" r="15" fill="${EAR_IN}"/>
    <rect x="110" y="282" width="292" height="320" rx="140" fill="${BODY}"/>
    <path d="M130 352 Q256 300 382 352" stroke="#C99260" stroke-width="14" fill="none" opacity=".45" stroke-linecap="round"/>
    <ellipse cx="256" cy="462" rx="92" ry="54" fill="${SNOUT}"/>
    <ellipse cx="228" cy="446" rx="10" ry="7" fill="${NOSE}"/><ellipse cx="284" cy="446" rx="10" ry="7" fill="${NOSE}"/>
    <ellipse cx="140" cy="424" rx="20" ry="12" fill="#FF8FA3" opacity=".55"/><ellipse cx="372" cy="424" rx="20" ry="12" fill="#FF8FA3" opacity=".55"/>
    ${top}${eyes(e)}${brows(b)}${mouth(m)}${acc(list, 'front')}
  </g>`;
}
function scene(name, w) {
  const st = STATES[name], [c1, c2] = st;
  const dx = w === 512 ? 0 : w - 512 - 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="512" viewBox="0 0 ${w} 512">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <rect width="${w}" height="512" fill="url(#g)"/>
    <circle cx="${w * .12}" cy="470" r="120" fill="#fff" opacity=".07"/><circle cx="${w * .9}" cy="40" r="90" fill="#fff" opacity=".07"/>
    <g transform="translate(${dx} 0)">${acc(st[5], 'back')}${capi(st)}</g></svg>`;
}
// Silhueta para a tela de bloqueio (branca, fundo transparente)
const lock = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="96 210 320 302">
  <mask id="m"><rect x="0" y="0" width="512" height="512" fill="#000"/>
  <circle cx="148" cy="302" r="30" fill="#fff"/><circle cx="364" cy="302" r="30" fill="#fff"/>
  <rect x="110" y="282" width="292" height="230" rx="120" fill="#fff"/>
  <circle cx="256" cy="262" r="30" fill="#fff"/>
  <circle cx="196" cy="372" r="40" fill="none" stroke="#000" stroke-width="12"/><circle cx="316" cy="372" r="40" fill="none" stroke="#000" stroke-width="12"/>
  <path d="M238 368 Q256 356 274 368" stroke="#000" stroke-width="12" fill="none"/>
  <circle cx="199" cy="376" r="13" fill="#000"/><circle cx="313" cy="376" r="13" fill="#000"/>
  <ellipse cx="228" cy="450" rx="11" ry="8" fill="#000"/><ellipse cx="284" cy="450" rx="11" ry="8" fill="#000"/>
  <path d="M234 482 Q256 500 278 482" stroke="#000" stroke-width="9" fill="none" stroke-linecap="round"/></mask>
  <rect x="0" y="0" width="512" height="512" fill="#fff" mask="url(#m)"/></svg>`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  async function shot(svg, file, w, h, transparent) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await p.screenshot({ path: path.join(OUT, file), omitBackground: !!transparent });
  }
  for (const n of Object.keys(STATES)) {
    await shot(scene(n, 512), `${n}.png`, 512, 512);
    await shot(scene(n, 1096), `${n}-largo.png`, 1096, 512);
  }
  await shot(lock, 'capi-bloqueio.png', 256, 256, true);
  await b.close();
  console.log('ok', fs.readdirSync(OUT).length, 'imagens');
})();
