const msg = document.getElementById('msg');
(async () => { const me = await loadMe(); if (!me) location.href = 'login.html'; else if (me.hasRunnerProfile) location.href = 'dashboard.html'; })();

const chosen = () => [...document.querySelectorAll('input[name=d]:checked')].map(c => c.value);
document.querySelectorAll('input[name=d]').forEach(c => c.addEventListener('change', () => {
  document.getElementById('cnt').textContent = 'Бягания на седмица: ' + chosen().length;
}));

document.getElementById('f').addEventListener('submit', async e => {
  e.preventDefault();
  const days = chosen();
  if (!days.length) return showMsg(msg, 'Избери поне един ден за бягане.');
  const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Създавам плана…';
  const res = await api('/api/runner-profile', 'POST', {
    experienceLevel: experienceLevel.value,
    runsPerWeek: days.length,               // сървърът изисква броят да е равен на избраните дни
    averageWeeklyDistance: +averageWeeklyDistance.value,
    longestRecentRun: +longestRecentRun.value,
    averagePace: averagePace.value.padStart(5, '0'),
    preferredRunningDays: days
  });
  if (!res.ok) { btn.disabled = false; btn.textContent = 'Създай плана ми'; return showMsg(msg, errorText(res)); }
  await sendPendingGoal();
  location.href = 'dashboard.html';
});