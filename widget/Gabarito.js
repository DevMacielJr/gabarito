// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: fire;

/*
  Gabaritô v2: widgets do foguinho e da prova (tela de início e tela de bloqueio) + lembretes.

  1. No app Scriptable, crie um script chamado exatamente "Gabarito" e cole este código.
  2. Adicione um widget do Scriptable e escolha o script "Gabarito".
     - Parâmetro vazio   → FOGUINHO (a Capi muda de humor ao longo do dia)
     - Parâmetro "prova" → CONTAGEM REGRESSIVA da prova  (ou "prova|2027-03-14|INSS")
     Funciona nos tamanhos pequeno e médio e na tela de bloqueio (redondo, retangular e em linha).
  3. No app Gabaritô: Ajustes → "Atualizar widget agora".
*/

// Endereço onde estão as imagens da Capi (o seu GitHub Pages).
const IMG_BASE = 'https://devmacieljr.github.io/gabarito/widget/img/';
const IMG_VERSION = 'v2';

const fm = FileManager.local();
const DIR = fm.documentsDirectory();
const PATH = fm.joinPath(DIR, 'gabarito.json');
const NOTIF_IDS = Array.from({ length: 20 }, (_, i) => 'gabarito-' + i);

const pad = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const diffDays = (a, b) => { const A = parseKey(a), B = parseKey(b); return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 864e5); };
const brDate = k => k.split('-').reverse().join('/');
const dec = v => { try { return decodeURIComponent(String(v).replace(/\+/g, ' ')); } catch (e) { return String(v); } };

function load() { try { if (fm.fileExists(PATH)) return JSON.parse(fm.readString(PATH)); } catch (e) {} return null; }
function save(d) { fm.writeString(PATH, JSON.stringify(d)); }

/* ---------- situação do foguinho, calculada para HOJE ---------- */
function status(d) {
  const today = dkey(new Date());
  if (!d) return { kind: 'nodata', streak: 0, remaining: 0, doneQ: 0, goal: 10 };
  const doneQ = d.today === today ? d.todayQ : 0;
  const base = { remaining: Math.max(0, d.goal - doneQ), doneQ: Math.min(doneQ, d.goal), goal: d.goal };
  if (!d.last || !d.streak) return { kind: 'zero', streak: 0, ...base };
  const gap = diffDays(d.last, today);
  if (gap <= 0) return { kind: 'done', streak: d.streak, ...base, remaining: 0, doneQ: d.goal };
  if (gap === 1) return { kind: 'pending', streak: d.streak, ...base };
  if (gap - 1 <= d.freezes) return { kind: 'pending', streak: d.streak + gap - 1, ...base, frozen: true };
  return { kind: 'lost', streak: 0, ...base };
}

/* Humor da Capi: depende da situação e da hora do dia */
const MOODS = {
  manha:   { msg: 'Bora praticar?',      c: ['#3FE0C5', '#16A6C9'] },
  tarde:   { msg: 'Hora de estudar!',    c: ['#5AB4FF', '#2F62F0'] },
  noite:   { msg: 'Tem 5 minutinhos?',   c: ['#A77BFF', '#6436E0'] },
  urgente: { msg: 'Salve seu foguinho!', c: ['#FF5FAE', '#D61F6E'] },
  ultima:  { msg: 'Última chance!',      c: ['#FF5A4E', '#A8102A'] },
  feito:   { msg: 'Meta de hoje feita!', c: ['#FFC23D', '#FF7A00'] },
  apagado: { msg: 'Hora de recomeçar',   c: ['#22307A', '#0B1233'] },
  prova:   { msg: '',                    c: ['#3DDC97', '#14996A'] }
};
function moodFor(st) {
  if (st.kind === 'done') return 'feito';
  if (st.kind === 'lost') return 'apagado';
  const h = new Date().getHours();
  return h < 12 ? 'manha' : h < 17 ? 'tarde' : h < 20 ? 'noite' : h < 22 ? 'urgente' : 'ultima';
}
function messageFor(st, mood) {
  if (st.kind === 'nodata') return 'Abra o Gabaritô';
  if (st.kind === 'zero' && (mood === 'manha' || mood === 'tarde')) return 'Acenda seu foguinho!';
  return MOODS[mood].msg;
}
/* Próximo momento em que o humor muda (o widget se redesenha sozinho) */
function nextChange() {
  const now = new Date();
  for (const h of [12, 17, 20, 22, 24]) {
    const t = new Date(now); t.setHours(h, 0, 30, 0);
    if (t > now) return t;
  }
  return new Date(now.getTime() + 3600e3);
}

/* ---------- imagens (baixadas uma vez e guardadas no iPhone) ---------- */
async function image(name) {
  const p = fm.joinPath(DIR, `gab-${IMG_VERSION}-${name}`);
  if (fm.fileExists(p)) { try { return fm.readImage(p); } catch (e) {} }
  try {
    const r = new Request(IMG_BASE + name); r.timeoutInterval = 10;
    const img = await r.loadImage();
    fm.writeImage(p, img);
    return img;
  } catch (e) { return null; }
}
function gradient([a, b]) {
  const g = new LinearGradient();
  g.colors = [new Color(a), new Color(b)]; g.locations = [0, 1];
  g.startPoint = new Point(0, 0); g.endPoint = new Point(0.35, 1);
  return g;
}
function symbol(name, size) {
  const s = SFSymbol.named(name); s.applyFont(Font.heavySystemFont(size));
  return s.image;
}
function text(stack, s, font, opts = {}) {
  const t = stack.addText(s);
  t.font = font; t.textColor = opts.color || Color.white();
  t.shadowColor = new Color('#000000', 0.18); t.shadowRadius = 2; t.shadowOffset = new Point(0, 1);
  t.minimumScaleFactor = 0.6; t.lineLimit = opts.lines || 1;
  if (opts.center) t.centerAlignText();
  if (opts.opacity != null) t.textOpacity = opts.opacity;
  return t;
}
function headline(stack, sym, value, center) {
  const row = stack.addStack(); row.centerAlignContent();
  if (center) row.addSpacer();
  const ic = row.addImage(symbol(sym, 18)); ic.imageSize = new Size(20, 20); ic.tintColor = Color.white();
  row.addSpacer(4);
  text(row, String(value), Font.heavyRoundedSystemFont(30));
  if (center) row.addSpacer();
}
function progressBar(stack, frac, width) {
  const bar = stack.addStack(); bar.size = new Size(width, 8); bar.cornerRadius = 4;
  bar.backgroundColor = new Color('#FFFFFF', 0.3);
  const fill = Math.max(0, Math.min(1, frac)) * width;
  if (fill > 0) { const f = bar.addStack(); f.size = new Size(Math.max(8, fill), 8); f.cornerRadius = 4; f.backgroundColor = Color.white(); }
  bar.addSpacer();
}

/* Anel de progresso para o widget redondo da tela de bloqueio */
function ringImage(frac, sym, value) {
  const S = 120, ctx = new DrawContext();
  ctx.size = new Size(S, S); ctx.opaque = false; ctx.respectScreenScale = true;
  const R = 52, cx = S / 2, cy = S / 2, lw = 9;
  const arc = (from, to, color) => {
    const p = new Path(), steps = Math.max(2, Math.ceil((to - from) * 90));
    for (let i = 0; i <= steps; i++) {
      const a = -Math.PI / 2 + 2 * Math.PI * (from + (to - from) * i / steps);
      const pt = new Point(cx + R * Math.cos(a), cy + R * Math.sin(a));
      i ? p.addLine(pt) : p.move(pt);
    }
    ctx.addPath(p); ctx.setStrokeColor(color); ctx.setLineWidth(lw); ctx.strokePath();
  };
  arc(0, 1, new Color('#FFFFFF', 0.28));
  if (frac > 0) arc(0, Math.min(1, frac), Color.white());
  const ic = symbol(sym, 24);
  ctx.drawImageInRect(ic, new Rect(cx - 13, 22, 26, 26));
  ctx.setFont(Font.heavyRoundedSystemFont(value.length > 2 ? 26 : 32));
  ctx.setTextColor(Color.white()); ctx.setTextAlignedCenter();
  ctx.drawTextInRect(value, new Rect(0, 50, S, 44));
  return ctx.getImage();
}

/* ---------- widget do foguinho ---------- */
async function fogoWidget(d, fam) {
  const st = status(d), mood = moodFor(st), msg = messageFor(st, mood), w = new ListWidget();
  const days = `${st.streak} ${st.streak === 1 ? 'dia' : 'dias'}`;
  const sub = st.kind === 'done' ? 'Meta de hoje feita ✓' : st.kind === 'nodata' ? 'Abra o Gabaritô' : `Faltam ${st.remaining} questões`;

  if (fam === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const frac = st.kind === 'done' ? 1 : st.doneQ / st.goal;
    const im = w.addImage(ringImage(frac, 'flame.fill', String(st.streak))); im.applyFillingContentMode(); im.centerAlignImage();
    return w;
  }
  if (fam === 'accessoryInline') { text(w, `🔥 ${days}${st.kind === 'done' ? ' · meta feita' : st.kind === 'nodata' ? '' : ' · faltam ' + st.remaining}`, Font.boldRoundedSystemFont(14)); return w; }
  if (fam === 'accessoryRectangular') {
    const row = w.addStack(); row.centerAlignContent();
    const capi = await image('capi-bloqueio.png');
    if (capi) { const ci = row.addImage(capi); ci.imageSize = new Size(40, 40); row.addSpacer(8); }
    const col = row.addStack(); col.layoutVertically();
    const top = col.addStack(); top.centerAlignContent();
    const fl = top.addImage(symbol('flame.fill', 14)); fl.imageSize = new Size(15, 15); fl.tintColor = Color.white();
    top.addSpacer(3); text(top, days, Font.heavyRoundedSystemFont(17));
    text(col, sub, Font.semiboldRoundedSystemFont(13));
    if (st.kind !== 'done' && st.kind !== 'nodata') { col.addSpacer(4); progressBar(col, st.doneQ / st.goal, 96); }
    row.addSpacer();
    return w;
  }

  const wide = fam === 'medium' || fam === 'large';
  const bg = await image(mood + (wide ? '-largo.png' : '.png'));
  if (bg) w.backgroundImage = bg; else w.backgroundGradient = gradient(MOODS[mood].c);

  if (!wide) {
    w.setPadding(10, 6, 0, 6);
    headline(w, 'flame.fill', st.streak, true);
    w.addSpacer(2);
    text(w, msg, Font.heavyRoundedSystemFont(13), { center: true });
    w.addSpacer();
  } else {
    w.setPadding(16, 18, 14, 18);
    headline(w, 'flame.fill', st.streak, false);
    w.addSpacer(2);
    text(w, msg, Font.heavyRoundedSystemFont(16));
    w.addSpacer(10);
    if (st.kind !== 'nodata') {
      progressBar(w, st.kind === 'done' ? 1 : st.doneQ / st.goal, 140);
      w.addSpacer(6);
      text(w, st.kind === 'done' ? `${st.goal} de ${st.goal} questões ✓` : `${st.doneQ} de ${st.goal} questões`, Font.boldRoundedSystemFont(12), { opacity: 0.95 });
    }
    w.addSpacer();
  }
  return w;
}

/* ---------- widget da prova ---------- */
async function provaWidget(d, fam, param) {
  const parts = param.split('|').map(s => s.trim());
  const exam = parts[1] || (d && d.exam) || '', name = parts[2] || (d && d.examName) || 'a prova';
  const days = exam ? diffDays(dkey(new Date()), exam) : null;
  const big = days == null ? '?' : String(Math.max(0, days));
  const line = days == null ? 'Defina a data da prova' : days > 1 ? `dias para ${name}` : days === 1 ? `dia para ${name}` : days === 0 ? 'É hoje! Boa prova 🍀' : `${name}: prova feita ✓`;
  const w = new ListWidget();

  if (fam === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const im = w.addImage(ringImage(0, 'calendar', big)); im.applyFillingContentMode(); im.centerAlignImage();
    return w;
  }
  if (fam === 'accessoryInline') { text(w, days == null ? '📅 Defina a data da prova' : `📅 ${big} ${line}`, Font.boldRoundedSystemFont(14)); return w; }
  if (fam === 'accessoryRectangular') {
    const row = w.addStack(); row.centerAlignContent();
    const capi = await image('capi-bloqueio.png');
    if (capi) { const ci = row.addImage(capi); ci.imageSize = new Size(40, 40); row.addSpacer(8); }
    const col = row.addStack(); col.layoutVertically();
    text(col, days == null ? 'Sem data' : `${big} ${days === 1 ? 'dia' : 'dias'}`, Font.heavyRoundedSystemFont(17));
    text(col, days == null ? 'Defina no app' : `para ${name}`, Font.semiboldRoundedSystemFont(13));
    row.addSpacer();
    return w;
  }

  const wide = fam === 'medium' || fam === 'large';
  const bg = await image(wide ? 'prova-largo.png' : 'prova.png');
  if (bg) w.backgroundImage = bg; else w.backgroundGradient = gradient(MOODS.prova.c);
  if (!wide) {
    w.setPadding(10, 6, 0, 6);
    headline(w, 'calendar', big, true);
    w.addSpacer(2);
    text(w, line, Font.heavyRoundedSystemFont(13), { center: true });
    w.addSpacer();
  } else {
    w.setPadding(16, 18, 14, 18);
    headline(w, 'calendar', big, false);
    w.addSpacer(2);
    text(w, line, Font.heavyRoundedSystemFont(16));
    w.addSpacer(10);
    if (exam) text(w, brDate(exam), Font.boldRoundedSystemFont(12), { opacity: 0.95 });
    if (days > 0 && d) { w.addSpacer(4); text(w, `≈ ${Math.ceil(days / 7)} semanas · ${days * d.goal} questões na sua meta`, Font.semiboldRoundedSystemFont(11), { opacity: 0.9 }); }
    w.addSpacer();
  }
  return w;
}

/* ---------- lembretes ---------- */
async function scheduleReminders(d) {
  await Notification.removePending(NOTIF_IDS);
  const st = status(d), now = new Date();
  const start = st.kind === 'done' ? 1 : 0;
  let n = 0;
  for (let off = start; off < start + 7; off++) {
    const times = [[d.hour, 0]];
    if (d.hour < 22) times.push([22, 30]);
    for (let ti = 0; ti < times.length; ti++) {
      const [h, m] = times[ti];
      const when = new Date(); when.setDate(when.getDate() + off); when.setHours(h, m, 0, 0);
      if (when <= now || n >= NOTIF_IDS.length) continue;
      let title, body;
      if (off === 0) {
        title = ti === 0 ? (st.streak ? `🔥 Seu foguinho de ${st.streak} ${st.streak === 1 ? 'dia' : 'dias'} está esperando!` : '🔥 Bora acender o foguinho hoje?') : '⏰ Última chamada!';
        body = ti === 0 ? `Faltam ${st.remaining} questões para bater a meta de hoje.`
          : (st.streak ? `Seu foguinho apaga à meia-noite. Só ${st.remaining} questões para salvar ${st.streak} ${st.streak === 1 ? 'dia' : 'dias'}!` : `Ainda dá tempo: ${st.remaining} questões e o foguinho acende.`);
      } else if (off === 1 && st.kind === 'done') {
        title = ti === 0 ? '🔥 Mais um dia rumo à posse!' : '⏰ Seu foguinho ainda não foi aceso hoje';
        body = `Resolva ${d.goal} questões para chegar a ${st.streak + 1} dias seguidos.`;
      } else {
        title = ti === 0 ? 'A Capi está te esperando 🧡' : '⏰ Ainda dá tempo hoje!';
        body = `Sua aprovação se constrói todo dia. Resolva ${d.goal} questões hoje.`;
      }
      const nt = new Notification();
      nt.identifier = NOTIF_IDS[n++]; nt.threadIdentifier = 'gabarito';
      nt.title = title; nt.body = body; nt.sound = 'default';
      nt.setTriggerDate(when);
      await nt.schedule();
    }
  }
}

/* ---------- principal ---------- */
const qp = args.queryParameters || {};
const fromApp = qp.streak !== undefined;
if (fromApp) {
  const num = (v, def) => { const n = parseInt(v, 10); return isNaN(n) ? def : n; };
  save({
    streak: num(qp.streak, 0), last: dec(qp.last || ''), today: dec(qp.today || dkey(new Date())), todayQ: num(qp.todayQ, 0),
    goal: num(qp.goal, 10), freezes: num(qp.freezes, 0), exam: dec(qp.exam || ''), examName: dec(qp.examName || ''),
    hour: num(qp.hour, 20), week: dec(qp.week || ''), xp: num(qp.xp, 0), synced: new Date().toISOString()
  });
}
const data = load();
const param = String(args.widgetParameter || '').trim();
const isProva = param.toLowerCase().startsWith('prova');

if (fromApp && data) { try { await scheduleReminders(data); } catch (e) { console.log('Lembretes: ' + e); } }

if (config.runsInWidget) {
  const fam = config.widgetFamily || 'small';
  const w = isProva ? await provaWidget(data, fam, param) : await fogoWidget(data, fam);
  w.refreshAfterDate = nextChange();
  Script.setWidget(w);
} else if (fromApp) {
  // Mostra como ficou; para voltar, toque em "◀ Gabaritô" no canto superior esquerdo.
  await (await fogoWidget(data, 'small')).presentSmall();
} else {
  const a = new Alert();
  a.title = 'Gabaritô';
  a.message = data ? `Último envio do app: ${brDate(data.today)}.\nMeta: ${data.goal} questões/dia · lembrete às ${pad(data.hour)}:00.` : 'Ainda sem dados. No app Gabaritô, toque em Ajustes → "Atualizar widget agora".';
  ['Ver foguinho (pequeno)', 'Ver foguinho (médio)', 'Ver contagem da prova', 'Ver tela de bloqueio', 'Testar notificação', 'Baixar imagens de novo'].forEach(t => a.addAction(t));
  a.addCancelAction('Fechar');
  const i = await a.presentSheet();
  if (i === 0) await (await fogoWidget(data, 'small')).presentSmall();
  if (i === 1) await (await fogoWidget(data, 'medium')).presentMedium();
  if (i === 2) await (await provaWidget(data, 'small', 'prova')).presentSmall();
  if (i === 3) await (await fogoWidget(data, 'accessoryRectangular')).presentAccessoryRectangular();
  if (i === 4) { const n = new Notification(); n.title = '🔥 Teste do Gabaritô'; n.body = 'As notificações estão funcionando!'; n.sound = 'default'; await n.schedule(); }
  if (i === 5) { fm.listContents(DIR).filter(f => f.startsWith('gab-')).forEach(f => fm.remove(fm.joinPath(DIR, f))); await image('manha.png'); }
}
Script.complete();
