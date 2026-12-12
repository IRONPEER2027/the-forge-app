const PASS_DAYS = 30;
const DAY_MS = 86400000;
let selectedCat = CATEGORIES.at(0);
let playlist = new Array();
let currentIdx = 0;
let plateTotalKg = 10;
let totalLoggedKg = 0;
let caloriesBurned = 0;
let completedCount = 0;
let isSlowMo = false;
let voiceGender = 'female';
let timerInterval = null;
let repInterval = null;
let secondsLeft = 30;

if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

function checkPassStatus() {
  const unlockedAt = Number(localStorage.getItem('ironpeer_unlocked_at') || 0);
  if (!unlockedAt) return;
  const elapsed = Date.now() - unlockedAt;
  const remainingMs = (PASS_DAYS * DAY_MS) - elapsed;
  if (remainingMs <= 0) {
    isUnlocked = false;
    localStorage.removeItem('ironpeer_unlocked');
    localStorage.removeItem('ironpeer_unlocked_at');
    const badge = document.getElementById('header-badge');
    if (badge) badge.textContent = 'PASS EXPIRED — RENEW';
  } else if (remainingMs <= DAY_MS) {
    const shell = document.getElementById('root');
    if (shell && !document.getElementById('renew-alert')) {
      const bar = document.createElement('div');
      bar.id = 'renew-alert';
      bar.className = 'renew-banner';
      bar.innerHTML = '<span>⏳ Pass expires in &lt;24h! Renew to keep progress.</span><button class="mini-btn" style="border-color:var(--accent);color:var(--accent);" onclick="goScreen(\'pay\')">Renew £2.99</button>';
      shell.insertBefore(bar, shell.children[1]);
    }
  }
}

document.addEventListener('visibilitychange', () => {
  const shield = document.getElementById('privacy-shield');
  if (shield) shield.classList.toggle('active', document.hidden);
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'PrintScreen') {
    const shield = document.getElementById('privacy-shield');
    if (shield) { shield.classList.add('active'); setTimeout(() => shield.classList.remove('active'), 2500); }
  }
});
function init() {
  checkPassStatus();
  const list = document.getElementById('category-list');
  CATEGORIES.forEach(cat => {
    const div = document.createElement('div');
    div.className = 'cat-box';
    div.innerHTML = '<div><div class="cat-title">' + cat.title + '</div><div class="cat-desc">' + cat.desc + '</div></div><span style="color:var(--accent);font-weight:900;">→</span>';
    div.onclick = () => {
      checkPassStatus();
      selectedCat = cat;
      isUnlocked ? goScreen(3) : goScreen('pay');
    };
    list.appendChild(div);
  });
  updateProfile();
}

function setVoiceGender(gender) {
  voiceGender = gender;
  const fBtn = document.getElementById('v-female');
  const mBtn = document.getElementById('v-male');
  if (fBtn) fBtn.classList.toggle('active', gender === 'female');
  if (mBtn) mBtn.classList.toggle('active', gender === 'male');
  speakText(gender === 'female' ? 'Female coach selected.' : 'Male coach selected.');
}

function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const enVoices = voices.filter(v => /en/i.test(v.lang));
  const pool = enVoices.length ? enVoices : voices;
  const maleVoice = pool.find(v => /gbb|rjs|tpd|iom|male|man|daniel|david|arthur|oliver|george/i.test(v.name));
  const femaleVoice = pool.find(v => /gba|sfg|tpf|iol|female|woman|samantha|victoria|zira|fiona|serena/i.test(v.name));
  if (voiceGender === 'male') {
    if (maleVoice) utter.voice = maleVoice;
    else if (pool.length > 1) utter.voice = pool[pool.length - 1];
    utter.pitch = 0.72;
    utter.rate = 0.96;
  } else {
    if (femaleVoice) utter.voice = femaleVoice;
    utter.pitch = 1.18;
    utter.rate = 1.0;
  }
  window.speechSynthesis.speak(utter);
}

async function verifyCode() {
  const entered = document.getElementById('unlock-input').value.trim();
  const errEl = document.getElementById('code-error');
  if (!entered) { errEl.style.display = 'block'; return; }

  if (entered.toUpperCase() === OWNER_PIN || entered.toUpperCase() === 'FORGE299') {
    isUnlocked = true;
    localStorage.setItem('ironpeer_unlocked', 'true');
    localStorage.setItem('ironpeer_unlocked_at', String(Date.now()));
    document.getElementById('header-badge').textContent = '30-DAY PASS ✓';
    const oldBar = document.getElementById('renew-alert');
    if (oldBar) oldBar.remove();
    errEl.style.display = 'none';
    goScreen(3);
    return;
  }

  try {
    const res = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'product_id=' + encodeURIComponent(GUMROAD_PRODUCT_ID) + '&license_key=' + encodeURIComponent(entered)
    });
    const data = await res.json();
    if (data.success && data.uses <= 1) {
      isUnlocked = true;
      localStorage.setItem('ironpeer_unlocked', 'true');
      localStorage.setItem('ironpeer_unlocked_at', String(Date.now()));
      document.getElementById('header-badge').textContent = '30-DAY PASS ✓';
      const oldBar = document.getElementById('renew-alert');
      if (oldBar) oldBar.remove();
      errEl.style.display = 'none';
      goScreen(3);
    } else {
      errEl.textContent = data.uses > 1 ? 'Key already used on another device.' : 'Invalid license key.';
      errEl.style.display = 'block';
    }
  } catch (e) {
    errEl.textContent = 'Connection error. Check internet and try again.';
    errEl.style.display = 'block';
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
  clearInterval(timerInterval);
  clearInterval(repInterval);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');
}

function toggleSpeed() {
  isSlowMo = !isSlowMo;
  renderStep();
}

function startSession() {
  const chosenSet = EXERCISES_DB[selectedCat.id] || EXERCISES_DB.bodyweight;
  const isWarmupOnly = Boolean(selectedCat.isWarmupCat);
  const skipWarmup = Boolean(selectedCat.noAutoWarmup) || isWarmupOnly;
  const mainItems = chosenSet.map((m, i) => ({
    ...m,
    cue: m.cue || (selectedCat.weighted ? 'Control the ' + selectedCat.equip.toLowerCase() + ' for 12 reps. Stop immediately if form breaks.' : 'Perform 12 controlled reps with strict form and constant tension.'),
    phase: (isWarmupOnly ? 'Warm-Up ' : 'Exercise ') + (i + 1) + ' / ' + chosenSet.length,
    isMain: !isWarmupOnly,
    kcal: isWarmupOnly ? 4 : Math.round((+document.getElementById('weight-input').value || 75) * 0.11)
  }));

  playlist = skipWarmup ? mainItems : [
    ...WARMUPS.map((w, i) => ({ ...w, phase: 'Warm-Up ' + (i + 1) + ' / 5', isMain: false, kcal: 4 })),
    ...mainItems,
    ...COOLDOWNS.map((c, i) => ({ ...c, phase: 'Cooldown ' + (i + 1) + ' / 5', isMain: false, kcal: 3 }))
  ];
  currentIdx = 0;
  totalLoggedKg = 0;
  caloriesBurned = 0;
  completedCount = 0;
  renderStep();
  goScreen(4);
}

function getMotionMode(name) {
  const n = name.toLowerCase();
  if (n.includes('hip roll') || n.includes('halo') || n.includes('twist') || n.includes('side bend')) return 'mode-hipcircle';
  if (n.includes('arm circle') || n.includes('roll')) return 'mode-armcircle';
  if (n.includes('march') || n.includes('knee') || n.includes('kick') || n.includes('calf') || n.includes('lunge') || n.includes('walk')) return 'mode-march';
  if (n.includes('swing') || n.includes('good morning') || n.includes('deadlift')) return 'mode-swing';
  if (n.includes('row') || n.includes('pull') || n.includes('shrug')) return 'mode-row';
  if (n.includes('push-up') || n.includes('plank') || n.includes('burpee') || n.includes('inchworm')) return 'mode-plank';
  if (n.includes('squat') || n.includes('extension')) return 'mode-squat';
  if (n.includes('curl') || n.includes('fly') || n.includes('raise')) return 'mode-curl';
  return 'mode-press';
}
function renderStep() {
  clearInterval(timerInterval);
  clearInterval(repInterval);
  const item = playlist.at(currentIdx);
  const restDuration = !item.isMain ? 15 : selectedCat.weighted ? 60 : 30;
  secondsLeft = restDuration;

  document.getElementById('phase-badge').textContent = item.phase;
  document.getElementById('target-reps').textContent = item.isMain ? 'Rep 1 / 12' : 'Warmup 1 / 10';
  document.getElementById('ex-name').textContent = item.name;
  document.getElementById('ex-cue').textContent = '"' + item.cue + '"';
  document.getElementById('weight-panel').style.display = (selectedCat.weighted && item.isMain) ? 'flex' : 'none';

  speakText(item.name + '. ' + item.cue);

  const modeClass = getMotionMode(item.name);
  const stage = document.querySelector('.visual-stage');
  const eq = selectedCat.equip;
  const chairProp = eq === 'Chair' ? '<rect x="76" y="168" width="88" height="10" rx="3" fill="#334155"/><rect x="82" y="178" width="8" height="92" fill="#1e293b"/><rect x="150" y="178" width="8" height="92" fill="#1e293b"/><rect x="76" y="96" width="10" height="74" rx="3" fill="#334155"/>' : '';
  const bandProp = eq === 'Bands' ? '<path d="M58,162 Q120,285 182,162" fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-dasharray="6,3"/>' : '';
  const handPropL = eq === 'Kettlebell' ? '<circle cx="58" cy="176" r="9" fill="#0f172a" stroke="var(--accent)" stroke-width="2"/><path d="M52,168 C52,161 64,161 64,168" fill="none" stroke="var(--accent)" stroke-width="2.5"/>' : (eq === 'Dumbbell' || eq === 'Barbell') ? '<rect x="44" y="168" width="28" height="5" rx="2" fill="#94a3b8"/><rect x="42" y="163" width="6" height="15" rx="2" fill="var(--accent)"/><rect x="68" y="163" width="6" height="15" rx="2" fill="var(--accent)"/>' : '';
  const handPropR = eq === 'Kettlebell' ? '<circle cx="182" cy="176" r="9" fill="#0f172a" stroke="var(--accent)" stroke-width="2"/><path d="M176,168 C176,161 188,161 188,168" fill="none" stroke="var(--accent)" stroke-width="2.5"/>' : (eq === 'Dumbbell' || eq === 'Barbell') ? '<rect x="168" y="168" width="28" height="5" rx="2" fill="#94a3b8"/><rect x="166" y="163" width="6" height="15" rx="2" fill="var(--accent)"/><rect x="192" y="163" width="6" height="15" rx="2" fill="var(--accent)"/>' : '';

  stage.innerHTML = [
    '<div class="hud-row"><span class="hud-chip" id="live-status">▶ ACTIVE MOTION</span><span class="hud-chip">🔥 ' + caloriesBurned + ' KCAL</span><button class="mini-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="toggleSpeed()">' + (isSlowMo ? '0.5x' : '1.0x') + '</button></div>',
    '<div id="anim-box" class="' + modeClass + (isSlowMo ? ' slow-mo' : '') + '" style="width:240px;height:285px;display:flex;justify-content:center;align-items:center;">',
    '<svg id="athlete" viewBox="0 0 240 330" style="width:230px;height:280px;overflow:visible;">',
    '<defs><linearGradient id="body3d" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#334155"/><stop offset="50%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>',
    '<linearGradient id="neonGlow3d" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="50%" stop-color="var(--accent)"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs>',
    chairProp + bandProp,
    '<g class="leg-l"><g id="m-quads"><path d="M88,162 L117,166 L113,236 L87,230 C82,206 83,182 88,162 Z" class="muscle-3d"/></g><g id="m-calves"><path d="M88,240 L112,240 L108,304 L91,304 C85,282 84,262 88,240 Z" class="muscle-3d"/></g></g>',
    '<g class="leg-r"><g id="m-quads-r"><path d="M152,162 L123,166 L127,236 L153,230 C158,206 157,182 152,162 Z" class="muscle-3d"/></g><g id="m-calves-r"><path d="M152,240 L128,240 L132,304 L149,304 C155,282 156,262 152,240 Z" class="muscle-3d"/></g></g>',
    '<g class="pelvis-grp"><path d="M86,144 L154,144 L156,174 L122,174 L120,164 L118,174 L84,174 Z" fill="#090d16" stroke="#1e293b" stroke-width="1.2"/></g>',
    '<g class="torso-grp"><ellipse cx="120" cy="24" rx="14" ry="17" class="muscle-3d"/><path d="M108,39 L132,39 L136,54 L104,54 Z" class="muscle-3d"/>',
    '<g id="m-traps"><path d="M84,56 L108,44 L120,54 L132,44 L156,56 L140,68 L120,62 L100,68 Z" class="muscle-3d"/></g>',
    '<g id="m-shoulders"><path d="M84,56 C66,60 60,76 66,92 L84,86 Z" class="muscle-3d"/><path d="M156,56 C174,60 180,76 174,92 L156,86 Z" class="muscle-3d"/></g>',
    '<g id="m-chest"><path d="M85,62 L119,66 L119,100 C102,102 86,96 84,84 Z" class="muscle-3d"/><path d="M155,62 L121,66 L121,100 C138,102 154,96 156,84 Z" class="muscle-3d"/></g>',
    '<g id="m-abs"><rect x="103" y="102" width="15" height="12" rx="3" class="muscle-3d"/><rect x="122" y="102" width="15" height="12" rx="3" class="muscle-3d"/><rect x="103" y="116" width="15" height="12" rx="3" class="muscle-3d"/><rect x="122" y="116" width="15" height="12" rx="3" class="muscle-3d"/><rect x="104" y="130" width="14" height="12" rx="3" class="muscle-3d"/><rect x="122" y="130" width="14" height="12" rx="3" class="muscle-3d"/></g>',
    '<g id="m-sides"><path d="M85,92 L100,102 L101,142 L88,138 Z" class="muscle-3d"/><path d="M155,92 L140,102 L139,142 L152,138 Z" class="muscle-3d"/></g>',
    '<g class="arm-l" id="m-arms"><path d="M64,92 L82,88 L79,128 L61,124 Z" class="muscle-3d"/><g class="forearm-l"><path d="M60,128 L78,129 L72,168 L55,165 Z" class="muscle-3d"/>' + handPropL + '</g></g>',
    '<g class="arm-r" id="m-arms-r"><path d="M176,92 L158,88 L161,128 L179,124 Z" class="muscle-3d"/><g class="forearm-r"><path d="M180,128 L162,129 L168,168 L185,165 Z" class="muscle-3d"/>' + handPropR + '</g></g>',
    '</g></svg></div>',
    '<button class="btn" style="margin-top:8px;padding:11px;font-size:0.86rem;background:linear-gradient(90deg,#059669,#10b981);color:#fff;" onclick="finishAndSave()">✓ FINISH & SAVE PROGRESS NOW</button>'
  ].join('');

  item.muscles.forEach(id => {
    const el = document.getElementById(id);
    const elR = document.getElementById(id + '-r');
    if (el) el.classList.add('muscle-glow');
    if (elR) elR.classList.add('muscle-glow');
  });

  document.getElementById('timer-text').textContent = '00:' + String(restDuration).padStart(2, '0');

  let repCount = 1;
  const maxReps = item.isMain ? 12 : 10;
  const stepMs = isSlowMo ? 3200 : 1600;
  repInterval = setInterval(() => {
    repCount++;
    if (repCount <= maxReps) {
      document.getElementById('target-reps').textContent = item.isMain ? ('Rep ' + repCount + ' / 12') : ('Warmup ' + repCount + ' / 10');
    } else {
      clearInterval(repInterval);
      document.getElementById('anim-box').className = '';
      document.getElementById('live-status').textContent = '⏸ REST (' + restDuration + 'S)';
      playBeep();
      startRestTimer();
    }
  }, stepMs);
}

function adjustPlates(delta) {
  plateTotalKg = Math.max(0, plateTotalKg + delta);
  const perSide = (plateTotalKg / 2).toFixed(1).replace('.0', '');
  document.getElementById('total-plate-text').textContent = plateTotalKg + ' kg Total (' + perSide + ' kg / side)';
}

function logSetWeight() {
  totalLoggedKg += plateTotalKg * 12;
  alert('Logged ' + plateTotalKg + ' kg × 12 reps!');
}

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(300);
}

function startRestTimer() {
  clearInterval(repInterval);
  clearInterval(timerInterval);
  const item = playlist.at(currentIdx);
  secondsLeft = !item.isMain ? 15 : selectedCat.weighted ? 60 : 30;
  document.getElementById('timer-text').textContent = '00:' + String(secondsLeft).padStart(2, '0');
  timerInterval = setInterval(() => {
    secondsLeft--;
    document.getElementById('timer-text').textContent = '00:' + String(secondsLeft).padStart(2, '0');
    if (secondsLeft === 3 || secondsLeft === 2 || secondsLeft === 1) {
      speakText(String(secondsLeft));
    }
    if (secondsLeft <= 0) {
      clearInterval(timerInterval);
      playBeep();
      nextStep();
    }
  }, 1000);
}

function nextStep() {
  caloriesBurned += (playlist.at(currentIdx).kcal || 6);
  completedCount++;
  if (currentIdx < playlist.length - 1) { currentIdx++; renderStep(); }
  else { finishAndSave(); }
}

function finishAndSave() {
  clearInterval(timerInterval);
  clearInterval(repInterval);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  caloriesBurned += (playlist.at(currentIdx).kcal || 6);
  completedCount++;
  const savedHistory = JSON.parse(localStorage.getItem('ironpeer_history') || '[]');
  savedHistory.push({ date: new Date().toLocaleDateString(), workout: selectedCat.title, done: completedCount, kcal: caloriesBurned, vol: totalLoggedKg });
  localStorage.setItem('ironpeer_history', JSON.stringify(savedHistory));

  const s5 = document.getElementById('screen-5');
  s5.innerHTML = '';
  const h2 = document.createElement('h2');
  h2.textContent = 'Progress Saved ✓';
  const sub = document.createElement('p');
  sub.className = 'sub';
  sub.textContent = 'Session saved! Burned: ' + caloriesBurned + ' kcal | Completed: ' + completedCount + ' / ' + playlist.length + ' | Volume: ' + totalLoggedKg + ' kg | Saved Sessions: ' + savedHistory.length;
  const btn = document.createElement('button');
  btn.className = 'btn';
  btn.textContent = 'Start Another Workout';
  btn.onclick = () => goScreen(2);
  s5.append(h2, sub, btn);
  goScreen(5);
}

function prevStep() {
  if (currentIdx > 0) { currentIdx--; renderStep(); }
}

init();
