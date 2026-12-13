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
  speakText(gender === 'female' ? 'Female coach ready.' : 'Male coach ready.');
}

function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const enVoices = voices.filter(v => /en/i.test(v.lang));
  const pool = enVoices.length ? enVoices : voices;
  const maleVoice = pool.find(v => /gbb|rjs|tpd|iom|male|man|daniel|david|arthur|oliver|george|james|ryan|guy/i.test(v.name));
  const femaleVoice = pool.find(v => /gba|sfg|tpf|iol|female|woman|samantha|victoria|zira|fiona|serena|sonia|libby|aria/i.test(v.name));
  if (voiceGender === 'male') {
    if (maleVoice) utter.voice = maleVoice;
    else if (pool.length > 2) utter.voice = pool[2];
    else if (pool.length > 1) utter.voice = pool[1];
    utter.pitch = 0.55;
    utter.rate = 0.94;
  } else {
    if (femaleVoice) utter.voice = femaleVoice;
    else if (pool.length > 0) utter.voice = pool[0];
    utter.pitch = 1.22;
    utter.rate = 1.02;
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
  const chairProp = eq === 'Chair' ? '<rect x="74" y="172" width="92" height="10" rx="3" fill="#334155"/><rect x="80" y="182" width="8" height="96" fill="#1e293b"/><rect x="152" y="182" width="8" height="96" fill="#1e293b"/><rect x="74" y="96" width="10" height="78" rx="3" fill="#334155"/>' : '';
  const bandProp = eq === 'Bands' ? '<path d="M54,164 Q120,295 186,164" fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-dasharray="6,3"/>' : '';
  const handPropL = eq === 'Kettlebell' ? '<circle cx="52" cy="176" r="10" fill="#0f172a" stroke="var(--accent)" stroke-width="2"/><path d="M46,167 C46,160 58,160 58,167" fill="none" stroke="var(--accent)" stroke-width="2.5"/>' : (eq === 'Dumbbell' || eq === 'Barbell') ? '<rect x="38" y="167" width="28" height="5" rx="2" fill="#cbd5e1"/><rect x="35" y="161" width="7" height="17" rx="2" fill="var(--accent)"/><rect x="62" y="161" width="7" height="17" rx="2" fill="var(--accent)"/>' : '';
  const handPropR = eq === 'Kettlebell' ? '<circle cx="188" cy="176" r="10" fill="#0f172a" stroke="var(--accent)" stroke-width="2"/><path d="M182,167 C182,160 194,160 194,167" fill="none" stroke="var(--accent)" stroke-width="2.5"/>' : (eq === 'Dumbbell' || eq === 'Barbell') ? '<rect x="174" y="167" width="28" height="5" rx="2" fill="#cbd5e1"/><rect x="171" y="161" width="7" height="17" rx="2" fill="var(--accent)"/><rect x="198" y="161" width="7" height="17" rx="2" fill="var(--accent)"/>' : '';
  stage.innerHTML = [
    '<div class="hud-row"><span class="hud-chip" id="live-status">▶ ACTIVE MOTION</span><span class="hud-chip">🔥 ' + caloriesBurned + ' KCAL</span><button class="mini-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="toggleSpeed()">' + (isSlowMo ? '0.5x' : '1.0x') + '</button></div>',
    '<div id="anim-box" class="' + modeClass + (isSlowMo ? ' slow-mo' : '') + '" style="width:240px;height:295px;display:flex;justify-content:center;align-items:center;">',
    '<svg id="athlete" viewBox="0 0 240 340" style="width:236px;height:290px;overflow:visible;">',
    '<defs><linearGradient id="chromeBody" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#334155"/><stop offset="28%" stop-color="#94a3b8"/><stop offset="50%" stop-color="#cbd5e1"/><stop offset="72%" stop-color="#64748b"/><stop offset="100%" stop-color="#1e293b"/></linearGradient>',
    '<linearGradient id="neonBlueMuscle" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="35%" stop-color="var(--accent)"/><stop offset="100%" stop-color="#0369a1"/></linearGradient></defs>',
    chairProp + bandProp,
    '<g class="leg-l"><g id="m-quads" class="muscle-base"><path d="M87,164 C96,162 110,165 117,170 L114,234 C106,240 94,240 87,232 C81,208 82,184 87,164 Z"/><path class="fiber-line" d="M96,170 Q94,202 96,230 M105,172 Q104,202 104,232 M111,182 Q112,210 109,232"/></g>',
    '<g class="shin-l" id="m-calves" class="muscle-base"><path d="M88,240 C96,238 106,238 113,242 L108,312 L92,312 C84,288 83,264 88,240 Z"/><path class="fiber-line" d="M95,244 Q92,276 96,306 M104,244 Q107,276 103,306"/></g></g>',
    '<g class="leg-r"><g id="m-quads-r" class="muscle-base"><path d="M153,164 C144,162 130,165 123,170 L126,234 C134,240 146,240 153,232 C159,208 158,184 153,164 Z"/><path class="fiber-line" d="M144,170 Q146,202 144,230 M135,172 Q136,202 136,232 M129,182 Q128,210 131,232"/></g>',
    '<g class="shin-r" id="m-calves-r" class="muscle-base"><path d="M152,240 C144,238 134,238 127,242 L132,312 L148,312 C156,288 157,264 152,240 Z"/><path class="fiber-line" d="M145,244 Q148,276 144,306 M136,244 Q133,276 137,306"/></g></g>',
    '<g class="pelvis-grp"><path d="M85,146 L155,146 L157,176 L122,176 L120,166 L118,176 L83,176 Z" fill="#070b14" stroke="#334155" stroke-width="1.2"/></g>',
    '<g class="torso-grp"><path d="M107,18 C107,8 133,8 133,18 L131,32 C128,40 112,40 109,32 Z" class="muscle-base"/><path d="M109,36 L131,36 L136,52 L104,52 Z" class="muscle-base"/>',
    '<g id="m-traps" class="muscle-base"><path d="M84,56 L108,42 L120,52 L132,42 L156,56 L140,66 L120,60 L100,66 Z"/><path class="fiber-line" d="M96,54 L112,48 M144,54 L128,48"/></g>',
    '<g id="m-shoulders" class="muscle-base"><path d="M84,56 C64,58 57,74 63,92 C72,94 80,90 85,84 Z"/><path class="fiber-line" d="M76,60 C68,68 65,78 68,88 M81,62 C76,70 75,78 77,86"/><path d="M156,56 C176,58 183,74 177,92 C168,94 160,90 155,84 Z"/><path class="fiber-line" d="M164,60 C172,68 175,78 172,88 M159,62 C164,70 165,78 163,86"/></g>',
    '<g id="m-chest" class="muscle-base"><path d="M85,60 L119,64 L119,98 C104,102 87,96 84,84 Z"/><path class="fiber-line" d="M88,68 Q103,71 117,70 M87,77 Q103,81 117,79 M88,86 Q103,90 117,88"/><path d="M155,60 L121,64 L121,98 C136,102 153,96 156,84 Z"/><path class="fiber-line" d="M152,68 Q137,71 123,70 M153,77 Q137,81 123,79 M152,86 Q137,90 123,88"/></g>',
    '<g id="m-abs" class="muscle-base"><path d="M103,101 L118,101 L118,113 L103,112 Z M122,101 L137,101 L137,112 L122,113 Z M103,115 L118,116 L118,128 L103,127 Z M122,116 L137,115 L137,127 L122,128 Z M104,130 L118,131 L118,144 L106,143 Z M122,131 L136,130 L134,143 L122,144 Z"/></g>',
    '<g id="m-sides" class="muscle-base"><path d="M85,88 L101,100 L102,144 L88,139 Z"/><path class="fiber-line" d="M88,98 L99,105 M89,110 L100,117 M90,122 L100,129"/><path d="M155,88 L139,100 L138,144 L152,139 Z"/><path class="fiber-line" d="M152,98 L141,105 M151,110 L140,117 M150,122 L140,129"/></g>',
    '<g class="arm-l" id="m-arms" class="muscle-base"><path d="M62,92 C70,88 79,89 83,93 L79,128 C72,132 63,131 59,125 C57,113 58,101 62,92 Z"/><path class="fiber-line" d="M68,94 Q65,110 68,126 M75,95 Q77,110 74,126"/><g class="forearm-l"><path d="M58,129 C65,127 73,128 78,131 L71,170 L53,167 C51,153 53,140 58,129 Z"/><path class="fiber-line" d="M63,133 L60,164 M70,134 L66,165"/>' + handPropL + '</g></g>',
    '<g class="arm-r" id="m-arms-r" class="muscle-base"><path d="M178,92 C170,88 161,89 157,93 L161,128 C168,132 177,131 181,125 C183,113 182,101 178,92 Z"/><path class="fiber-line" d="M172,94 Q175,110 172,126 M165,95 Q163,110 166,126"/><g class="forearm-r"><path d="M182,129 C175,127 167,128 162,131 L169,170 L187,167 C189,153 187,140 182,129 Z"/><path class="fiber-line" d="M177,133 L180,164 M170,134 L174,165"/>' + handPropR + '</g></g>',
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
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js'); }
