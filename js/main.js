/* Gabaritô · main.js
   Inicialização do app. */
'use strict';

/* ---------- início ---------- */
async function init() {
  const saved = store.get('state', null);
  if (saved) { S = Object.assign(defaultState(), saved); S.settings = Object.assign(defaultState().settings, saved.settings || {}); }
  // Primeira visita: as boas-vindas não precisam do banco, então aparecem antes de ele baixar.
  if (!S.onboarded) { applyTheme(); render(); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); }
  const qs = store.get('questions', null);
  const stale = !S.customQuestions && !S.settings.sheetUrl && (S.bankVersion || 0) < BANK_VERSION;
  if (Array.isArray(qs) && qs.length && !stale) setQuestions(qs); else await loadDefaultQuestions();
  if (stale) { S.bankVersion = BANK_VERSION; save(true); }
  applyTheme();
  if (!S.heartsV3) { S.hearts = MAX_HEARTS; S.heartsAt = Date.now(); S.heartsV3 = true; save(); }
  regenHearts(); applyFreezes(); render();
  if (S.settings.sheetUrl && S.lastSheetSync !== dkey() && navigator.onLine !== false) importFromSheet(S.settings.sheetUrl, true);
  if (cloudOn()) cloudSync(false);
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { navigator.serviceWorker.register('sw.js'); } catch (e) {} }
}
init();
