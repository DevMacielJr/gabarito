// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: fire;

/*
  Gabaritô: widget do foguinho, widget da contagem da prova e lembretes diários.

  Como usar (passo a passo completo no COMO-INSTALAR):
  1. No app Scriptable, crie um script chamado exatamente "Gabarito" e cole este código.
  2. Na tela de início, adicione um widget do Scriptable e escolha o script "Gabarito".
     - Parâmetro vazio      → widget do FOGUINHO (dias seguidos)
     - Parâmetro "prova"    → widget da CONTAGEM REGRESSIVA da prova
       (também aceita "prova|2027-03-14|INSS" para fixar data e nome)
  3. No app Gabaritô, toque em Ajustes → "Atualizar widget agora".
     Isso abre o Scriptable, salva seus dados e agenda os lembretes.
*/

const fm = FileManager.local();
const PATH = fm.joinPath(fm.documentsDirectory(), 'gabarito.json');
const NOTIF_IDS = Array.from({ length: 20 }, (_, i) => 'gabarito-' + i);

const pad = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const diffDays = (a, b) => { const A = parseKey(a), B = parseKey(b); return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) - Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 864e5); };
const brDate = k => k.split('-').reverse().join('/');
const dec = v => { try { return decodeURIComponent(String(v).replace(/\+/g, ' ')); } catch (e) { return String(v); } };
const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function load() { try { if (fm.fileExists(PATH)) return JSON.parse(fm.readString(PATH)); } catch (e) {} return null; }
function save(d) { fm.writeString(PATH, JSON.stringify(d)); }

/* Situação do foguinho calculada para HOJE (o widget se atualiza sozinho à meia-noite) */
function status(d) {
  const today = dkey(new Date());
  if (!d) return { kind: 'nodata', streak: 0, remaining: 0 };
  const todayQ = d.today === today ? d.todayQ : 0;
  const remaining = Math.max(0, d.goal - todayQ);
  if (!d.last || !d.streak) return { kind: 'zero', streak: 0, remaining };
  const gap = diffDays(d.last, today);
  if (gap <= 0) return { kind: 'done', streak: d.streak, remaining: 0 };
  if (gap === 1) return { kind: 'pending', streak: d.streak, remaining };
  if (gap - 1 <= d.freezes) return { kind: 'pending', streak: d.streak + gap - 1, remaining, frozen: true };
  return { kind: 'lost', streak: 0, remaining };
}

/* Últimos 7 dias, terminando hoje: '1' meta, 'f' protetor, '0' nada */
function weekString(d) {
  const today = dkey(new Date());
  if (!d || !d.week) return '0000000';
  const gap = Math.max(0, diffDays(d.today, today));
  return (d.week + '0'.repeat(Math.min(gap, 7))).slice(-7);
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
        title = ti === 0 ? (st.streak ? `🔥 Seu foguinho de ${st.streak} ${st.streak === 1 ? 'dia' : 'dias'} está esperando!` : '🔥 Bora acender o foguinho hoje?')
                         : '⏰ Última chamada!';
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
      nt.identifier = NOTIF_IDS[n++];
      nt.threadIdentifier = 'gabarito';
      nt.title = title; nt.body = body; nt.sound = 'default';
      nt.setTriggerDate(when);
      await nt.schedule();
    }
  }
}

/* ---------- visual ---------- */
function gradient(a, b) {
  const g = new LinearGradient();
  g.colors = [new Color(a), new Color(b)]; g.locations = [0, 1];
  g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1);
  return g;
}
function txt(stack, s, font, color, opacity) {
  const t = stack.addText(s); t.font = font; t.textColor = color || Color.white();
  if (opacity != null) t.textOpacity = opacity;
  t.minimumScaleFactor = 0.6; t.lineLimit = 2;
  return t;
}
const F = {
  tiny: Font.heavyRoundedSystemFont(11), small: Font.semiboldRoundedSystemFont(12),
  label: Font.boldRoundedSystemFont(14), big: Font.heavyRoundedSystemFont(42), emoji: Font.systemFont(32)
};

function fogoMessage(st) {
  if (st.kind === 'done') return '✅ Meta de hoje feita!';
  if (st.kind === 'pending') return st.frozen ? `🧊 Protetor ativo · faltam ${st.remaining}` : `⚠️ Faltam ${st.remaining} questões hoje`;
  if (st.kind === 'lost') return '💔 Recomece hoje!';
  if (st.kind === 'zero') return 'Acenda seu foguinho hoje!';
  return 'Abra o Gabaritô → Ajustes → Atualizar widget';
}

function fogoWidget(d, fam) {
  const st = status(d), w = new ListWidget();
  const plural = st.streak === 1 ? 'dia seguido' : 'dias seguidos';
  if (fam === 'accessoryCircular') {
    w.addSpacer(); const s = w.addStack(); s.addSpacer(); txt(s, '🔥', Font.systemFont(16)); s.addSpacer();
    const r = w.addStack(); r.addSpacer(); txt(r, String(st.streak), Font.heavyRoundedSystemFont(20)); r.addSpacer(); w.addSpacer();
    return w;
  }
  if (fam === 'accessoryInline') { txt(w, `🔥 ${st.streak} ${plural}${st.kind === 'pending' ? ' · faltam ' + st.remaining : ''}`, Font.boldRoundedSystemFont(14)); return w; }
  if (fam === 'accessoryRectangular') {
    txt(w, `🔥 ${st.streak} ${plural}`, Font.heavyRoundedSystemFont(16));
    txt(w, fogoMessage(st), Font.semiboldRoundedSystemFont(13));
    return w;
  }
  const bg = st.kind === 'done' ? ['#FFB020', '#FF6A00'] : st.kind === 'pending' ? ['#3A4556', '#1E2633'] : ['#36C97F', '#178A52'];
  w.backgroundGradient = gradient(bg[0], bg[1]);
  w.setPadding(14, 14, 14, 14);

  const left = fam === 'medium' ? w.addStack() : null;
  let col = w;
  if (left) { left.layoutHorizontally(); col = left.addStack(); col.layoutVertically(); }

  txt(col, 'GABARITÔ', F.tiny, Color.white(), 0.75);
  col.addSpacer(2);
  const row = col.addStack(); row.centerAlignContent();
  const fire = txt(row, '🔥', F.emoji); if (st.kind !== 'done') fire.textOpacity = 0.55;
  row.addSpacer(4);
  txt(row, String(st.streak), F.big);
  txt(col, plural, F.label);
  col.addSpacer();
  txt(col, fogoMessage(st), F.small);

  if (left) {
    left.addSpacer(16);
    const right = left.addStack(); right.layoutVertically();
    right.addSpacer();
    txt(right, 'ÚLTIMOS 7 DIAS', F.tiny, Color.white(), 0.75);
    right.addSpacer(6);
    const days = right.addStack(); days.spacing = 5;
    const wk = weekString(d), t = new Date();
    for (let i = 0; i < 7; i++) {
      const dt = new Date(t); dt.setDate(t.getDate() - (6 - i));
      const c = days.addStack(); c.layoutVertically(); c.centerAlignContent();
      const l = c.addStack(); l.addSpacer(); txt(l, WD[dt.getDay()], F.tiny, Color.white(), i === 6 ? 1 : 0.7); l.addSpacer();
      c.addSpacer(3);
      const dot = c.addStack(); dot.size = new Size(22, 22); dot.cornerRadius = 11; dot.centerAlignContent();
      const v = wk[i];
      dot.backgroundColor = v === '1' ? new Color('#FFFFFF', 0.95) : v === 'f' ? new Color('#7CC8FF') : new Color('#FFFFFF', 0.18);
      if (i === 6) { dot.borderColor = Color.white(); dot.borderWidth = 2; }
      const mark = dot.addText(v === '1' ? '🔥' : v === 'f' ? '❄️' : ''); mark.font = Font.systemFont(11);
    }
    right.addSpacer(8);
    txt(right, d ? `Meta: ${d.goal} questões/dia` : '', F.small, Color.white(), 0.85);
    right.addSpacer();
  }
  return w;
}

function provaWidget(d, fam, param) {
  const parts = param.split('|').map(s => s.trim());
  const exam = parts[1] || (d && d.exam) || '', name = parts[2] || (d && d.examName) || 'a prova';
  const w = new ListWidget();
  const days = exam ? diffDays(dkey(new Date()), exam) : null;
  const big = days == null ? '?' : String(Math.max(0, days));
  const line = days == null ? 'Defina a data da prova' : days > 1 ? `dias para ${name}` : days === 1 ? `dia para ${name}` : days === 0 ? `É HOJE! Boa prova 🍀` : `${name} já passou ✅`;
  if (fam === 'accessoryCircular') {
    w.addSpacer(); const s = w.addStack(); s.addSpacer(); txt(s, '📅', Font.systemFont(14)); s.addSpacer();
    const r = w.addStack(); r.addSpacer(); txt(r, big, Font.heavyRoundedSystemFont(18)); r.addSpacer(); w.addSpacer();
    return w;
  }
  if (fam === 'accessoryInline') { txt(w, `📅 ${big} ${line}`, Font.boldRoundedSystemFont(14)); return w; }
  if (fam === 'accessoryRectangular') { txt(w, `📅 ${big} dias`, Font.heavyRoundedSystemFont(16)); txt(w, String(name), Font.semiboldRoundedSystemFont(13)); return w; }

  w.backgroundGradient = gradient('#5B7CFF', '#7B4DFF');
  w.setPadding(14, 14, 14, 14);
  txt(w, 'CONTAGEM REGRESSIVA', F.tiny, Color.white(), 0.75);
  w.addSpacer(2);
  const row = w.addStack(); row.centerAlignContent();
  txt(row, '📅', Font.systemFont(26)); row.addSpacer(6); txt(row, big, F.big);
  txt(w, line, F.label);
  w.addSpacer();
  if (fam === 'medium' && days != null && days > 0 && d) txt(w, `≈ ${Math.ceil(days / 7)} semanas · ${days * d.goal} questões até lá na sua meta`, F.small, Color.white(), 0.9);
  else txt(w, exam ? brDate(exam) : 'No app: Ajustes → Data da prova', F.small, Color.white(), 0.9);
  return w;
}

function nextMidnight() { const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(0, 1, 0, 0); return t; }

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
const fam = config.widgetFamily || 'medium';

if (fromApp && data) {
  try { await scheduleReminders(data); } catch (e) { console.log('Lembretes: ' + e); }
}

if (config.runsInWidget) {
  const w = isProva ? provaWidget(data, fam, param) : fogoWidget(data, fam);
  w.refreshAfterDate = nextMidnight();
  Script.setWidget(w);
} else if (fromApp) {
  // Mostra como ficou; depois é só voltar ao Gabaritô (toque em "◀ Gabaritô" no canto superior esquerdo).
  await fogoWidget(data, 'medium').presentMedium();
} else {
  const a = new Alert();
  a.title = 'Gabaritô';
  a.message = data ? `Último envio do app: ${brDate(data.today)}.\nMeta: ${data.goal} questões/dia · lembrete às ${pad(data.hour)}:00.` : 'Ainda sem dados. No app Gabaritô, toque em Ajustes → "Atualizar widget agora".';
  a.addAction('Ver widget do foguinho');
  a.addAction('Ver widget da prova');
  a.addAction('Testar notificação');
  a.addCancelAction('Fechar');
  const i = await a.presentSheet();
  if (i === 0) await fogoWidget(data, 'medium').presentMedium();
  if (i === 1) await provaWidget(data, 'medium', 'prova').presentMedium();
  if (i === 2) { const n = new Notification(); n.title = '🔥 Teste do Gabaritô'; n.body = 'As notificações estão funcionando!'; n.sound = 'default'; await n.schedule(); }
}
Script.complete();
