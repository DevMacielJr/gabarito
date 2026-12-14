/* Gabaritô · widget.js
   Integração com o widget (Scriptable) e backup em arquivo. */
'use strict';

/* ---------- widget (Scriptable) ---------- */
function widgetURL() {
  const st = streakInfo(), t = dkey();
  let week = ''; for (let i = 6; i >= 0; i--) { const k = addDays(t, -i), d = S.days[k]; week += d && d.goal ? '1' : d && d.frozen ? 'f' : '0'; }
  const p = { streak: st.streak, last: st.last, today: t, todayQ: today().q, goal: S.settings.goal, freezes: S.freezes, exam: S.settings.exam, examName: S.settings.examName, hour: S.settings.hour, week, xp: S.xp };
  return `scriptable:///run/${SCRIPT_NAME}?` + Object.entries(p).map(([k, v]) => k + '=' + encodeURIComponent(v == null ? '' : v)).join('&');
}
function syncWidget() { location.href = widgetURL(); }

/* ---------- backup ---------- */
async function exportBackup() {
  const data = JSON.stringify({ app: 'gabarito', v: 1, at: new Date().toISOString(), state: S, questions: Q });
  const name = `gabarito-backup-${dkey()}.json`;
  try {
    const file = new File([data], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Backup Gabaritô' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); toast('Backup gerado');
  } catch (e) { toast('Não foi possível exportar aqui.'); }
}
function importBackup(text) {
  try {
    const d = JSON.parse(text);
    if (d.app !== 'gabarito' || !d.state) throw 0;
    S = Object.assign(defaultState(), d.state); S.settings = Object.assign(defaultState().settings, d.state.settings || {});
    if (Array.isArray(d.questions) && d.questions.length) { setQuestions(d.questions); S.customQuestions = true; }
    save(); applyTheme();
    closeOverlay(); render(); toast('Backup restaurado');
  } catch (e) { toast('Arquivo de backup inválido'); }
}
