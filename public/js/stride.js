// Общи помощници за STRIDE (зареждат се във всички страници).
// Заявките към /api минават през Vite proxy (виж vite.config.js), затова адресът е относителен.
const API_BASE = '';
async function csrfHeaders() {
  const t = await (await fetch(API_BASE + '/api/csrf', { credentials: 'include' })).json();
  return { [t.headerName]: t.token };
}

// api('/api/runs','POST',{...}) -> { ok, status, data }
async function api(url, method = 'GET', body, asForm = false) {
  let headers = {};
  if (method !== 'GET') {
    try { headers = await csrfHeaders(); }
    catch { return { ok: false, status: 0, data: { message: 'Няма връзка със сървъра. Провери дали бекендът работи на порт 8080.' } }; }
  }
  const opts = { method, credentials: 'include', headers };
  if (body) {
    if (asForm) { opts.body = new URLSearchParams(body); }
    else { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  }
  let r;
  try { r = await fetch(API_BASE + url, opts); }
  catch { return { ok: false, status: 0, data: { message: 'Няма връзка със сървъра. Провери дали бекендът работи на порт 8080.' } }; }
  let data = null;
  if ((r.headers.get('content-type') || '').includes('json')) { try { data = await r.json(); } catch {} }
  return { ok: r.ok && !r.redirected, status: r.status, data };
}

async function loadMe() {
  try { const r = await api('/api/users/me'); return r.ok ? r.data : null; }
  catch { return null; }
}

// Показва само елементите с data-state, съдържащ текущото състояние
function applyState(state) {
  document.querySelectorAll('[data-state]').forEach(el => {
    el.hidden = !el.dataset.state.split(' ').includes(state);
  });
  document.documentElement.classList.add('state-ready');
}

async function initState() {
  const me = await loadMe();
  applyState(!me ? 'guest' : me.hasRunnerProfile ? 'ready' : 'noprofile');
  return me;
}

async function logout() {
  await api('/api/auth/logout', 'POST');
  location.href = 'index.html';
}

// Грешка от бекенда -> четим текст
function errorText(res) {
  const d = res.data;
  if (d && d.message) return d.message;
  if (d && typeof d === 'object') {
    const v = Object.values(d).flat().filter(x => typeof x === 'string');
    if (v.length) return v.join(' ');
  }
  return res.status === 401 || res.status === 403 ? 'Нямаш достъп. Влез отново.' : 'Нещо се обърка. Опитай пак.';
}

function showMsg(el, text, ok = false) {
  el.textContent = text;
  el.className = 'msg show' + (ok ? ' ok' : '');
}

// Целта от Split Lab на началната страница -> POST /api/goals след профила
async function sendPendingGoal() {
  const raw = sessionStorage.getItem('pendingGoal');
  if (!raw) return;
  const r = await api('/api/goals', 'POST', JSON.parse(raw));
  if (r.ok || r.status === 409) sessionStorage.removeItem('pendingGoal');
}