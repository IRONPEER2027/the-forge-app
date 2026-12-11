let selectedCat = CATEGORIES.at(0);
let playlist = new Array();
let currentIdx = 0;
let plateTotalKg = 10;
let totalLoggedKg = 0;
let timerInterval = null;
let secondsLeft = 60;

function init() {
  const list = document.getElementById('category-list');
  CATEGORIES.forEach(cat => {
    const div = document.createElement('div');
    div.className = 'cat-box';
    div.innerHTML = '<div><div class="cat-title">' + cat.title + '</div><div class="cat-desc">' + cat.desc + '</div></div><span style="color:var(--accent);font-weight:900;">→</span>';
    div.onclick = () => { selectedCat = cat; isUnlocked ? goScreen(3) : goScreen('pay'); };
    list.appendChild(div);
  });
  updateProfile();
}
function verifyCode() {
  const entered = document.getElementById('unlock-input').value.trim().toUpperCase();
  if (entered === UNLOCK_PIN) {
    isUnlocked = true;
    localStorage.setItem('forge_unlocked', 'true');
    document.getElementById('header-badge').textContent = 'PRO UNLOCKED ✓';
    document.getElementById('code-error').style.display = 'none';
    goScreen(3);
  } else {
    document.getElementById('code-error').style.display = 'block';
  }
}

function setTheme(color, glow) {
  document.documentElement.style.setProperty('--accent', color);
  document.documentElement.style.setProperty('--accent-glow', glow);
}

function updateProfile() {
  const age = +document.getElementById('age-input').value;
  const weight = +document.getElementById('weight-input').value;
  const height = +document.getElementById('height-input').value;
  document.getElementById('age-val').textContent = age + ' yrs';
  document.getElementById('weight-val').textContent = weight + ' kg';
  document.getElementById('height-val').textContent = height + ' cm';
  document.getElementById('summary-cals').textContent = Math.max(1500, Math.round(weight * 28)).toLocaleString() + ' kcal';
  document.getElementById('summary-protein').textContent = Math.max(90, Math.round(weight * 1.8)) + ' g';
}

function goScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');
}
function startSession() {
  const chosenSet = EXERCISES_DB[selectedCat.id] || EXERCISES_DB.bodyweight;
  playlist = [
    ...WARMUPS.map((w, i) => ({ ...w, phase: 'Warm-Up ' + (i + 1) + ' / 5', reps: '30 Seconds', isMain: false })),
    ...chosenSet.map((m, i) => ({
      ...m,
      cue: selectedCat.weighted ? 'Control the weight for 8 to 12 reps. Stop immediately if form breaks.' : 'Perform 8 to 12 controlled reps with full muscle tension.',
      phase: 'Exercise ' + (i + 1) + ' / 15',
      reps: '8–12 Reps',
      isMain: true
    })),
    ...COOLDOWNS.map((c, i) => ({ ...c, phase: 'Cooldown ' + (i + 1) + ' / 5', reps: '30s Hold', isMain: false }))
  ];
  currentIdx = 0;
  totalLoggedKg = 0;
  renderStep();
  goScreen(4);
}

function renderStep() {
  clearInterval(timerInterval);
  secondsLeft = 60;
  document.getElementById('timer-text').textContent = '01:00';
  const item = playlist.at(currentIdx);
  document.getElementById('phase-badge').textContent = item.phase;
  document.getElementById('target-reps').textContent = item.reps;
  document.getElementById('ex-name').textContent = item.name;
  document.getElementById('ex-cue').textContent = item.cue;
  document.getElementById('weight-panel').style.display = (selectedCat.weighted && item.isMain) ? 'flex' : 'none';
  document.querySelectorAll('#athlete g').forEach(el => el.classList.remove('muscle-glow'));
  item.muscles.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('muscle-glow'); });
  document.getElementById('muscle-label').textContent = 'Glowing Target: ' + item.muscles.map(m => m.replace('m-', '').toUpperCase()).join(' + ');
}

function adjustPlates(delta) {
  plateTotalKg = Math.max(0, plateTotalKg + delta);
  const perSide = (plateTotalKg / 2).toFixed(1).replace('.0', '');
  document.getElementById('total-plate-text').textContent = plateTotalKg + ' kg Total (' + perSide + ' kg / side)';
}

function logSetWeight() {
  totalLoggedKg += plateTotalKg * 10;
  alert('Logged ' + plateTotalKg + ' kg plate load!');
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(250);
}

function startRestTimer() {
  clearInterval(timerInterval);
  secondsLeft = 60;
  timerInterval = setInterval(() => {
    secondsLeft--;
    document.getElementById('timer-text').textContent = String(Math.floor(secondsLeft / 60)).padStart(2, '0') + ':' + String(secondsLeft % 60).padStart(2, '0');
    if (secondsLeft <= 0) { clearInterval(timerInterval); playBeep(); nextStep(); }
  }, 1000);
}

function nextStep() {
  if (currentIdx < playlist.length - 1) { currentIdx++; renderStep(); }
  else { document.getElementById('summary-volume').textContent = totalLoggedKg + ' kg'; goScreen(5); }
}

function prevStep() {
  if (currentIdx > 0) { currentIdx--; renderStep(); }
}

init();
