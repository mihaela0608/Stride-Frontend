// ---- Връзка с бекенда: какво да покажем според това кой е логнат ----
const CTA = {
  guest:     { href: 'register.html',  keep: true },
  noprofile: { href: 'profile.html',   text: 'Finish Your Profile →' },
  ready:     { href: 'dashboard.html', text: 'Open Your Dashboard →' }
};
document.getElementById('logoutLink').addEventListener('click', e => { e.preventDefault(); logout(); });

initState().then(me => {
  const state = !me ? 'guest' : me.hasRunnerProfile ? 'ready' : 'noprofile';
  document.querySelectorAll('a.cta').forEach(a => {
    a.setAttribute('href', CTA[state].href);
    if (CTA[state].text) a.textContent = CTA[state].text;
  });
});

// ---- Scroll лента + хедлайн ----
window.addEventListener('scroll', () => {
  const top = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
  document.getElementById('scrollProgress').style.width = (h > 0 ? top / h * 100 : 0) + '%';
  const hl = document.getElementById('kineticHeadline');
  if (hl && top < 600) hl.style.transform = `skewX(-${Math.min(top * .015, 6)}deg)`;
});

// ---- Цитати ----
const quotes = [
  '“YOUR LUNGS WILL BURN AT KILOMETER FOUR. <span>THAT IS WHERE</span> THE REAL WORK BEGINS.”',
  '“NOBODY CARES ABOUT YOUR SPLIT TIMES IN BED. <span>STEP ONTO THE ASPHALT</span> AND PROVE IT.”',
  '“FATIGUE IS DATA, NOT DEFEAT. <span>WE ADJUST THE LOAD</span> SO YOU NEVER BREAK.”',
  '“COMFORTABLE MILES BUILD HABITS. <span>THRESHOLD MILES</span> BUILD CHAMPIONS.”'
];
let qi = 0;
document.getElementById('cycleBtn').addEventListener('click', () => {
  qi = (qi + 1) % quotes.length;
  document.getElementById('dynamicQuote').innerHTML = quotes[qi];
});

// ---- Split Lab (Riegel) ----
let selectedKm = 10;
const paceInput = document.getElementById('paceInput'), distInput = document.getElementById('distInput');
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

document.querySelectorAll('.d-tab').forEach(btn => btn.addEventListener('click', () => {
  selectedKm = Number(btn.dataset.km);
  document.querySelectorAll('.d-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  runTelemetry();
}));

function runTelemetry() {
  const paceSec = Number(paceInput.value), baseKm = Number(distInput.value);
  document.getElementById('paceVal').textContent = mmss(paceSec) + ' /km';
  document.getElementById('distVal').textContent = baseKm.toFixed(1) + ' km';
  const t2 = Math.round(paceSec * baseKm * Math.pow(selectedKm / baseKm, selectedKm > 42 ? 1.15 : 1.06));
  const hh = String(Math.floor(t2 / 3600)).padStart(2, '0'), mm = String(Math.floor(t2 % 3600 / 60)).padStart(2, '0'), ss = String(t2 % 60).padStart(2, '0');
  document.getElementById('swResult').textContent = `${hh}:${mm}:${ss}`;
  document.getElementById('swPaceSub').textContent = `REQUIRED RACE SPLIT: ${mmss(Math.round(t2 / selectedKm))} /KM`;
  const v = document.getElementById('verdictText');
  if (selectedKm > baseKm * 2.5) v.textContent = `Aggressive jump from ${baseKm} km to ${selectedKm} km. STRIDE will build a 14+ week injury-shield progression to get you across the line intact.`;
  else if (selectedKm <= baseKm) v.textContent = 'You already own this distance. Now we sharpen the blade with 800m intervals and threshold tempo runs to shatter your PR.';
  else v.textContent = 'Calculated stretch. A disciplined mix of aerobic base runs and tempo blocks puts this finish time well within reach.';
  // запомняме целта, за да я изпратим към /api/goals след профила
  const [h, m, s] = [t2 / 3600 | 0, (t2 % 3600) / 60 | 0, t2 % 60];
  window.labGoal = { targetDistance: selectedKm, targetHours: h, targetMinutes: m, targetSeconds: s };
}
paceInput.addEventListener('input', runTelemetry);
distInput.addEventListener('input', runTelemetry);
runTelemetry();

document.getElementById('lockBtn').addEventListener('click', () => {
  if (window.labGoal) sessionStorage.setItem('pendingGoal', JSON.stringify(window.labGoal));
});