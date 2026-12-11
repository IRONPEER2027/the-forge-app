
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
  document.getElementById('ex-cue').textContent = '"' + item.cue + '"';
  document.getElementById('weight-panel').style.display = (selectedCat.weighted && item.isMain) ? 'flex' : 'none';

  const isBack = selectedCat.id.startsWith('pull') || (item.muscles.includes('m-traps') && !item.muscles.includes('m-chest'));
  const animClass = selectedCat.id.startsWith('legs') ? 'anim-squat' : selectedCat.id.startsWith('pull') ? 'anim-pull' : selectedCat.id.startsWith('core') ? 'anim-core' : 'anim-press';
  const stage = document.querySelector('.visual-stage');

  stage.innerHTML = [
    '<div style="font-size:0.72rem;letter-spacing:1.5px;color:var(--muted);margin-bottom:4px;font-weight:800;">VIEW: ' + (isBack ? 'POSTERIOR (BACK)' : 'ANTERIOR (FRONT)') + ' • LIVE MOTION</div>',
    '<div class="anatomy-wrap ' + animClass + '">',
    '<svg id="athlete" viewBox="0 0 260 340" style="width:235px;height:305px;overflow:visible;">',
    '<defs><linearGradient id="neonGrad" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="var(--accent)"/></linearGradient></defs>',
    '<path d="M106,18 C106,6 134,6 134,18 L131,38 L109,38 Z" class="muscle-fiber"/>',
    '<path d="M107,38 L133,38 L138,54 L102,54 Z" class="muscle-fiber"/>',
    '<g id="m-traps"><path d="M82,58 L106,44 L120,56 L134,44 L158,58 L142,74 L120,66 L98,74 Z" class="muscle-fiber"/><path d="M120,48 L120,72" class="fiber-line"/></g>',
    '<g id="m-shoulders"><path d="M82,58 C62,62 56,80 62,98 L82,90 C84,78 86,68 82,58 Z" class="muscle-fiber"/><path d="M158,58 C178,62 184,80 178,98 L158,90 C156,78 154,68 158,58 Z" class="muscle-fiber"/><path d="M66,70 L80,82 M64,80 L78,88 M174,70 L160,82 M176,80 L162,88" class="fiber-line"/></g>',
    isBack
      ? '<g id="m-sides"><path d="M84,74 L118,86 L114,146 L90,136 C82,116 80,94 84,74 Z" class="muscle-fiber"/><path d="M156,74 L122,86 L126,146 L150,136 C158,116 160,94 156,74 Z" class="muscle-fiber"/><path d="M88,92 L114,102 M88,108 L113,118 M92,124 L112,132 M152,92 L126,102 M152,108 L127,118 M148,124 L128,132" class="fiber-line"/></g>'
      : '<g id="m-chest"><path d="M84,64 L119,68 L119,104 C102,107 85,100 82,86 Z" class="muscle-fiber"/><path d="M156,64 L121,68 L121,104 C138,107 155,100 158,86 Z" class="muscle-fiber"/><path d="M87,74 L116,77 M86,83 L116,86 M89,92 L116,95 M153,74 L124,77 M154,83 L124,86 M151,92 L124,95" class="fiber-line"/></g>',
    '<g id="m-arms"><path d="M61,98 L81,92 L77,134 L58,129 Z" class="muscle-fiber"/><path d="M179,98 L159,92 L163,134 L182,129 Z" class="muscle-fiber"/><path d="M57,136 L76,137 L70,178 L53,175 Z" class="muscle-fiber"/><path d="M183,136 L164,137 L170,178 L187,175 Z" class="muscle-fiber"/><path d="M69,98 L68,128 M171,98 L172,128 M65,140 L63,172 M175,140 L177,172" class="fiber-line"/></g>',
    '<g id="m-abs"><path d="M102,106 L118,106 L118,120 L101,120 Z" class="muscle-fiber"/><path d="M122,106 L138,106 L139,120 L122,120 Z" class="muscle-fiber"/><path d="M101,123 L118,123 L118,137 L102,137 Z" class="muscle-fiber"/><path d="M122,123 L139,123 L138,137 L122,137 Z" class="muscle-fiber"/><path d="M103,140 L118,140 L118,158 L106,154 Z" class="muscle-fiber"/><path d="M122,140 L137,140 L134,154 L122,158 Z" class="muscle-fiber"/></g>',
    isBack ? '' : '<g id="m-sides"><path d="M84,96 L99,106 L100,152 L87,146 Z" class="muscle-fiber"/><path d="M156,96 L141,106 L140,152 L153,146 Z" class="muscle-fiber"/><path d="M87,114 L98,119 M88,128 L98,133 M153,114 L142,119 M152,128 L142,133" class="fiber-line"/></g>',
    '<g id="m-quads"><path d="M86,156 L118,162 L114,238 L85,232 C80,206 81,180 86,156 Z" class="muscle-fiber"/><path d="M154,156 L122,162 L126,238 L155,232 C160,206 159,180 154,156 Z" class="muscle-fiber"/><path d="M96,166 L93,228 M106,168 L105,230 M144,166 L147,228 M134,168 L135,230" class="fiber-line"/></g>',
    '<g id="m-calves"><path d="M86,244 L113,244 L108,312 L90,312 C83,288 82,266 86,244 Z" class="muscle-fiber"/><path d="M154,244 L127,244 L132,312 L150,312 C157,288 158,266 154,244 Z" class="muscle-fiber"/><path d="M98,252 L98,302 M142,252 L142,302" class="fiber-line"/></g>',
    selectedCat.weighted && item.isMain ? '<rect x="34" y="88" width="172" height="5" rx="2" fill="#94a3b8"/><rect x="26" y="76" width="8" height="29" rx="2" fill="var(--accent)"/><rect x="206" y="76" width="8" height="29" rx="2" fill="var(--accent)"/>' : '',
    '</svg></div>',
    '<div style="font-size:0.82rem;color:var(--accent);font-weight:800;margin-top:6px;" id="muscle-label">TARGET: ' + item.muscles.map(m => m.replace('m-', '').toUpperCase()).join(' + ') + '</div>',
    '<button class="btn" style="margin-top:10px;padding:11px;font-size:0.88rem;background:linear-gradient(90deg,#0284c7,var(--accent));color:#fff;" onclick="startRestTimer()">HIT FAILURE LOCK (START 60S REST)</button>'
  ].join('');

  item.muscles.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('muscle-glow');
  });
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
