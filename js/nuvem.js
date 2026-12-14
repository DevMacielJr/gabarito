/* Gabaritô · nuvem.js
   Sincronização opcional com o Supabase e tema claro/escuro. */
'use strict';

/* ---------- nuvem (Supabase, grátis) ---------- */
let CL = Object.assign({ url: '', key: '', code: '', last: '', err: '' }, store.get('cloud', {}) || {});
const cloudOn = () => !!(CL.url && CL.key && CL.code);
function cloudHTML() {
  return `<div class="group"><h3>${I('cloud')} Nuvem e vários aparelhos</h3>
    <p>Guarda seu progresso online (grátis, no Supabase) para usar no iPhone e no computador. O passo a passo está no guia do GitHub.</p>
    <input class="field" id="cl-url" inputmode="url" autocapitalize="off" placeholder="URL do projeto (https://xxxx.supabase.co)" value="${esc(CL.url)}">
    <input class="field" id="cl-key" autocapitalize="off" placeholder="Chave pública (anon public key)" value="${esc(CL.key)}">
    <div class="cl-code"><input class="field" id="cl-code" autocapitalize="off" placeholder="Código de sincronização" value="${esc(CL.code)}"><button class="btn small ghost" data-act="cl-gen">GERAR</button></div>
    <p style="font-size:13px!important">Use o mesmo código em todos os seus aparelhos e guarde-o como uma senha.</p>
    <button class="btn small blue" data-act="cl-save">${I('cloud')} ${cloudOn() ? 'SINCRONIZAR AGORA' : 'CONECTAR'}</button>
    ${CL.code ? `<button class="btn small ghost" data-act="cl-copy">${I('copy')} COPIAR CÓDIGO</button>` : ''}
    ${cloudOn() ? `<p class="cl-status ${CL.err ? 'err' : ''}">${CL.err ? 'Erro: ' + esc(CL.err) : CL.last ? 'Última sincronização: ' + esc(CL.last) : 'Conectado.'}</p><button class="link" style="color:var(--red)" data-act="cl-off">Desconectar deste aparelho</button>` : ''}</div>`;
}
async function cloudRPC(fn, body) {
  const r = await fetch(`${CL.url}/rest/v1/rpc/${fn}`, { method: 'POST', cache: 'no-store', headers: Object.assign({ apikey: CL.key, 'Content-Type': 'application/json' }, CL.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + CL.key } : {}), body: JSON.stringify(body) });
  if (!r.ok) { let m = 'HTTP ' + r.status; try { const j = await r.json(); if (j.message) m += ' · ' + j.message; } catch (e) {} throw new Error(m); }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const cloudPull = () => cloudRPC('get_progresso', { p_code: CL.code });
const cloudPush = () => cloudRPC('set_progresso', { p_code: CL.code, p_data: { state: S, questions: Q } });
function applyRemote(remote) {
  S = Object.assign(defaultState(), remote.state); S.settings = Object.assign(defaultState().settings, remote.state.settings || {});
  store.set('state', S);
  if (Array.isArray(remote.questions) && remote.questions.length) setQuestions(remote.questions);
  applyTheme();
}
function cloudDone(err) {
  CL.err = err ? String(err.message || err).slice(0, 140) : '';
  if (!err) CL.last = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  store.set('cloud', CL);
}
async function cloudSync(loud) {
  if (!cloudOn() || cloudBusy || SIM) return;
  cloudBusy = true;
  try {
    const remote = await cloudPull(), rt = remote && remote.state ? remote.state.updatedAt || 0 : 0;
    if (rt > (S.updatedAt || 0) + 1000) { applyRemote(remote); if (!LS) render(); if (loud) toast('Progresso baixado da nuvem'); }
    else if (!remote || (S.updatedAt || 0) > rt) { await cloudPush(); if (loud) toast('Progresso enviado para a nuvem'); }
    else if (loud) toast('Tudo sincronizado');
    cloudDone();
  } catch (e) { cloudDone(e); if (loud) toast('Não consegui sincronizar. Veja o erro em Ajustes.'); }
  cloudBusy = false;
  if (loud && tab === 'ajustes' && !LS && !SIM) render();
}
let cloudT;
function cloudSoon() { if (!cloudOn()) return; clearTimeout(cloudT); cloudT = setTimeout(() => cloudSync(false), 4000); }
async function cloudConnect() {
  const url = $('#cl-url').value.trim().replace(/\/+$/, ''), key = $('#cl-key').value.trim(), code = $('#cl-code').value.trim();
  if (!/^https:\/\/.+/.test(url)) return toast('A URL precisa começar com https://');
  if (key.length < 20) return toast('Cole a chave pública (anon key) do Supabase');
  if (code.length < 16) return toast('O código precisa ter pelo menos 16 caracteres. Toque em GERAR.');
  const first = CL.code !== code || CL.url !== url;
  CL = Object.assign(CL, { url, key, code }); store.set('cloud', CL);
  if (!first) return cloudSync(true);
  toast('Conectando…');
  try {
    const remote = await cloudPull();
    if (remote && remote.state) {
      cloudPending = remote;
      modal(`${capi(80)}<h3>Achei progresso na nuvem</h3><p>Esse código já tem um progresso salvo (${remote.state.xp || 0} XP). Qual você quer manter?</p>
        <button class="btn" data-act="cl-use-remote">USAR O DA NUVEM</button><button class="btn ghost" data-act="cl-use-local">USAR O DESTE APARELHO</button>`);
      return;
    }
    await cloudPush(); cloudDone(); toast('Conectado! Progresso enviado para a nuvem.');
  } catch (e) { cloudDone(e); toast('Não consegui conectar. Veja o erro em Ajustes.'); }
  render();
}

/* ---------- tema ---------- */
function applyTheme() {
  const t = S.settings.theme || 'auto';
  const dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#11161F' : '#ffffff';
}
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}
