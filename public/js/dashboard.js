// Табло: зарежда данните от REST API и ги рисува. Използва общия код от stride.js.
const TYPE = { EASY: 'Лек бяг', LONG_RUN: 'Дълго бягане', TEMPO: 'Темпо', INTERVAL: 'Интервали', RECOVERY: 'Възстановяване', RACE: 'Състезание' };
const FOCUS = { BASE: 'База', BUILD: 'Развитие', PEAK: 'Връх', RECOVERY: 'Възстановяване', TAPER: 'Намаляване', RACE: 'Състезание', OFF_SEASON: 'Почивка' };
const DONE = ['COMPLETED', 'CANCELLED', 'REPLACED'];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toDate = v => Array.isArray(v) ? new Date(v[0], v[1] - 1, v[2]) : new Date(v + 'T00:00:00');
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const fmtDate = (v, o = { day: 'numeric', month: 'short' }) => toDate(v).toLocaleDateString('bg-BG', o);
const hms = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60); };
const km = n => Number(n).toFixed(1).replace(/\.0$/, '');
const pill = t => `<span class="pill t-${esc(t)}">${TYPE[t] || esc(t)}</span>`;

let S = { goal: null, plan: null, weeks: [], workouts: [], runs: [] };
let sel = null;

function toast(text) {
  const t = $('toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), 3200);
}

async function load() {
  const me = await loadMe();
  if (!me) return (location.href = 'login.html');
  if (!me.hasRunnerProfile) return (location.href = 'profile.html');
  $('who').textContent = me.firstName || '';
  const [g, r] = await Promise.all([api('/api/goals'), api('/api/runs')]);
  S.runs = r.ok ? r.data : [];
  S.goal = (g.ok ? g.data : []).find(x => x.status === 'ACTIVE') || null;
  S.plan = null; S.weeks = []; S.workouts = []; S.planError = '';
  if (S.goal) {
    const [p, w, wk] = await Promise.all([api('/api/training'), api('/api/training/training-weeks'), api('/api/training/workouts')]);
    S.plan = p.ok ? p.data : null;
    S.planError = p.ok ? '' : errorText(p);
    S.weeks = w.ok ? w.data : [];
    S.workouts = (wk.ok ? wk.data : []).sort((a, b) => toDate(a.date) - toDate(b.date));
  }
  sel = null;
  render();
}

function curWeekIdx() {
  const t = today(), w = S.weeks;
  if (!w.length) return 0;
  const i = w.findIndex(x => t >= toDate(x.startDate) && t <= toDate(x.endDate));
  return i >= 0 ? i : (t < toDate(w[0].startDate) ? 0 : w.length - 1);
}

function render() { renderHero(); renderWeek(); renderNext(); renderPlan(); renderRuns(); }

function renderHero() {
  const g = S.goal;
  if (!g) {
    $('hero').innerHTML = `<div class="hero-in"><div><h1 class="big text">Какво искаш да постигнеш?</h1>
      <p class="lead">Постави цел за дистанция и време. STRIDE ще разпредели километрите по седмици.</p></div>
      <div class="acts"><button class="btn" data-act="goal">Постави цел</button></div></div>`;
    return;
  }
  const total = S.plan ? S.plan.weeks : S.weeks.length, wk = curWeekIdx();
  const end = g.targetDate || (S.plan && S.plan.endDate);
  $('hero').innerHTML = `<div class="hero-in"><div>
    <p class="lead">${g.event ? 'Твоята цел: ' + esc(g.event) : 'Твоята цел'}</p>
    <h1 class="big"><span class="num">${km(g.targetDistance)}</span><span class="unit">км за</span><span class="num">${hms(g.targetTimeSeconds)}</span></h1>
    <p class="lead">Нужно темпо ${hms(g.targetTimeSeconds / g.targetDistance)} на км.${end ? ' Краен срок: ' + fmtDate(end, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '') + '.' : ''}</p></div>
    <div class="side">${total ? `<div class="prog">Седмица ${wk + 1} от ${total}<i style="width:${Math.min(100, Math.round((wk + 1) / total * 100))}%"></i></div>` : ''}
    <div class="acts"><button class="btn" data-act="run">Добави бягане</button>
    <button class="ghost light" data-act="goal">Смени целта</button>
    <button class="ghost light" data-act="complete">Целта е постигната</button></div></div></div>`;
}

function renderWeek() {
  const t = today(), mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const names = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
  let planned = 0, ran = 0;
  const cells = names.map((n, i) => {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    const k = iso(d), w = S.workouts.find(x => iso(toDate(x.date)) === k);
    const rs = S.runs.filter(r => iso(toDate(r.date)) === k);
    if (w) planned += w.distance;
    rs.forEach(r => (ran += r.distance));
    return `<div class="day${k === iso(t) ? ' today' : ''}"><b>${n}</b><small>${d.getDate()}</small>
      ${w ? pill(w.type) + `<em>${km(w.distance)} км</em>` : '<span class="rest">—</span>'}
      ${rs.length ? '<i class="ok" title="Има записано бягане">✓</i>' : ''}</div>`;
  }).join('');
  $('weekCard').innerHTML = `<header><h2>Тази седмица</h2></header><div class="days">${cells}</div>
    <p class="mut">Пробягано: <b>${km(ran)}</b>${planned ? ' от ' + km(planned) : ''} км.</p>`;
}

function renderNext() {
  const t = today();
  const i = S.workouts.findIndex(x => toDate(x.date) >= t && !DONE.includes(x.status));
  if (i < 0) {
    $('nextCard').innerHTML = `<h2>Следваща тренировка</h2><p class="mut">${S.goal ? 'Няма предстоящи тренировки в текущия прозорец на плана.' : 'Постави цел, за да получиш тренировки.'}</p>`;
    return;
  }
  const w = S.workouts[i];
  $('nextCard').innerHTML = `<h2>Следваща тренировка</h2>
    <p class="when">${fmtDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <div class="nx">${pill(w.type)}<span class="num">${km(w.distance)}</span><span class="unit">км</span></div>
    <p>${esc(w.description)}</p>
    <p class="mut">Около ${hms(w.durationSeconds)}, усилие ${w.intensity} от 10.</p>
    <div class="acts"><button class="btn" data-act="run" data-w="${i}">Запиши бягането</button></div>`;
}

function renderPlan() {
  const el = $('planCard');
  if (!S.weeks.length) {
    el.innerHTML = `<h2>План</h2><p class="mut">${S.goal ? (S.planError || 'Планът още се подготвя.') : 'Планът се появява, след като поставиш цел.'}</p>`;
    return;
  }
  const cur = curWeekIdx(); if (sel === null) sel = cur;
  const max = Math.max(...S.weeks.map(w => w.targetWeeklyDistance), 1);
  const bars = S.weeks.map((w, i) => `<button class="bar f-${esc(w.focus)}${i === sel ? ' sel' : ''}${i === cur ? ' cur' : ''}" data-sel="${i}"
    title="Седмица ${w.weekNumber}: ${km(w.targetWeeklyDistance)} км, ${FOCUS[w.focus] || ''}"><i style="height:${Math.max(6, w.targetWeeklyDistance / max * 100)}%"></i><span>${w.weekNumber}</span></button>`).join('');
  const legend = [...new Set(S.weeks.map(w => w.focus))].map(f => `<span class="f-${esc(f)}">${FOCUS[f] || esc(f)}</span>`).join('');
  const w = S.weeks[sel], a = toDate(w.startDate), b = toDate(w.endDate);
  const list = S.workouts.filter(x => { const d = toDate(x.date); return d >= a && d <= b; });
  const rows = list.length ? list.map(x => `<div class="wrow"><span>${fmtDate(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>${pill(x.type)}<b>${km(x.distance)} км</b><span>${esc(x.description)}</span><span class="mut">${x.status === 'COMPLETED' ? 'Изпълнена' : ''}</span></div>`).join('')
    : '<p class="mut">Подробните тренировки се създават за следващите 14 дни и се обновяват с напредването на плана.</p>';
  el.innerHTML = `<header><h2>План по седмици</h2></header><div class="bars">${bars}</div><div class="legend">${legend}</div>
    <div class="wk"><h3>Седмица ${w.weekNumber}: ${FOCUS[w.focus] || ''}, цел ${km(w.targetWeeklyDistance)} км (${fmtDate(w.startDate)} – ${fmtDate(w.endDate)})</h3>${rows}</div>`;
}

function renderRuns() {
  const rs = [...S.runs].sort((a, b) => toDate(b.date) - toDate(a.date) || b.id - a.id);
  const totKm = rs.reduce((s, r) => s + r.distance, 0), totSec = rs.reduce((s, r) => s + r.duration, 0);
  const eff = rs.length ? rs.reduce((s, r) => s + r.perceivedEffort, 0) / rs.length : 0;
  const stats = rs.length ? `<div class="stats"><div><b>${rs.length}</b><span>бягания</span></div><div><b>${km(totKm)}</b><span>км общо</span></div>
    <div><b>${totKm ? hms(totSec / totKm) : '–'}</b><span>средно темпо на км</span></div><div><b>${eff.toFixed(1)}</b><span>средно усилие</span></div></div>` : '';
  const list = rs.length ? `<ul class="runs">${rs.map(r => `<li><span>${fmtDate(r.date)}</span>${pill(r.runType)}<b>${km(r.distance)} км</b><span>${hms(r.duration)}</span>
    <span>${hms(r.duration / r.distance)} /км</span><span class="mut">усилие ${r.perceivedEffort}/10</span>
    <button class="x" data-del="${r.id}" aria-label="Изтрий бягането от ${fmtDate(r.date)}">✕</button>${r.notes ? `<p class="notes">${esc(r.notes)}</p>` : ''}</li>`).join('')}</ul>`
    : '<p class="mut">Още нямаш записани бягания. Добави първото и планът ще започне да се нагажда към теб.</p>';
  $('runsCard').innerHTML = `<header><h2>Бягания</h2><button class="btn" data-act="run">Добави бягане</button></header>${stats}${list}`;
}

// ---- Диалози ----
function showErr(id, text) { const m = $(id); m.textContent = text; m.className = 'msg show'; }

function openRun(w) {
  $('runForm').reset();
  $('r_msg').className = 'msg'; $('r_eff_o').textContent = '5';
  $('r_date').value = iso(today()); $('r_date').max = iso(today());
  $('r_workout').value = ''; $('r_link').hidden = true;
  if (w) {
    $('r_type').value = w.type; $('r_dist').value = w.distance;
    if (w.id) { $('r_workout').value = w.id; $('r_link').hidden = false; }
  }
  $('runDlg').showModal();
}

function openGoal() {
  $('goalForm').reset(); $('g_msg').className = 'msg';
  $('g_title').textContent = S.goal ? 'Смяна на целта' : 'Нова цел';
  $('g_note').hidden = !S.goal;
  const tm = new Date(); tm.setDate(tm.getDate() + 1); $('g_date').min = iso(tm);
  $('goalDlg').showModal();
}

$('runForm').addEventListener('submit', async e => {
  e.preventDefault();
  const dur = (+$('r_h').value || 0) * 3600 + (+$('r_m').value || 0) * 60 + (+$('r_s').value || 0);
  if (dur <= 0) return showErr('r_msg', 'Въведи времето на бягането.');
  const body = { date: $('r_date').value, distance: +$('r_dist').value, duration: dur, runType: $('r_type').value, perceivedEffort: +$('r_eff').value };
  if ($('r_workout').value) body.workoutId = +$('r_workout').value;
  if ($('r_hr').value) body.averageHeartRate = +$('r_hr').value;
  if ($('r_el').value) body.elevationGain = +$('r_el').value;
  if ($('r_notes').value.trim()) body.notes = $('r_notes').value.trim();
  const res = await api('/api/runs', 'POST', body);
  if (!res.ok) return showErr('r_msg', errorText(res));
  $('runDlg').close(); toast('Бягането е записано.'); load();
});

$('goalForm').addEventListener('submit', async e => {
  e.preventDefault();
  const body = { targetDistance: +$('g_dist').value, targetHours: +$('g_h').value || 0, targetMinutes: +$('g_m').value || 0, targetSeconds: +$('g_s').value || 0 };
  if (body.targetHours * 3600 + body.targetMinutes * 60 + body.targetSeconds <= 0) return showErr('g_msg', 'Въведи целевото време.');
  if ($('g_date').value) body.targetDate = $('g_date').value;
  if ($('g_event').value.trim()) body.event = $('g_event').value.trim();
  const res = await api(S.goal ? '/api/goals/replace' : '/api/goals', 'POST', body);
  if (!res.ok) return showErr('g_msg', errorText(res));
  $('goalDlg').close(); toast('Целта е запазена.'); load();
});

async function completeGoal() {
  if (!confirm('Да отбележа ли целта като постигната?')) return;
  const res = await api('/api/goals/active/complete', 'PATCH');
  toast(res.ok ? 'Браво! Целта е отбелязана като постигната.' : errorText(res)); load();
}

async function deleteRun(id) {
  if (!confirm('Да изтрия ли това бягане?')) return;
  const res = await api('/api/runs/' + id, 'DELETE');
  toast(res.ok ? 'Бягането е изтрито.' : errorText(res)); load();
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-del],[data-sel],[data-close]');
  if (!t) return;
  if (t.dataset.close !== undefined) return t.closest('dialog').close();
  if (t.dataset.sel !== undefined) { sel = +t.dataset.sel; return renderPlan(); }
  if (t.dataset.del) return deleteRun(+t.dataset.del);
  const a = t.dataset.act;
  if (a === 'run') openRun(t.dataset.w !== undefined ? S.workouts[+t.dataset.w] : null);
  else if (a === 'goal') openGoal();
  else if (a === 'complete') completeGoal();
});
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('r_eff').addEventListener('input', () => ($('r_eff_o').textContent = $('r_eff').value));
$('logoutBtn').addEventListener('click', logout);

load();