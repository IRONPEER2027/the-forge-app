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
let isVoiceMuted = localStorage.getItem('ironpeer_muted') === 'true';
let timerInterval = null;
let repInterval = null;
let animFrameId = null;
let isPausedRest = false;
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
function syncVoiceButtons() {
  const fBtn = document.getElementById('v-female');
  const mBtn = document.getElementById('v-male');
  const muteBtn = document.getElementById('v-mute');
  if (fBtn) fBtn.classList.toggle('active', !isVoiceMuted && voiceGender === 'female');
  if (mBtn) mBtn.classList.toggle('active', !isVoiceMuted && voiceGender === 'male');
  if (muteBtn) {
    muteBtn.classList.toggle('active', isVoiceMuted);
    muteBtn.textContent = isVoiceMuted ? '🔇 Muted' : '🔊 Voice';
  }
  const hudMute = document.getElementById('hud-mute-btn');
  if (hudMute) hudMute.textContent = isVoiceMuted ? '🔇' : '🔊';
}

function init() {
  checkPassStatus();
  const list = document.getElementById('category-list');
  if (!list || typeof CATEGORIES === 'undefined') return;
  list.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const cleanDesc = (cat.desc || '').replace(/exercises/gi, 'workouts').replace(/exercise/gi, 'workout');
    const div = document.createElement('div');
    div.className = 'cat-box';
    const wrap = document.createElement('div');
    const titleEl = document.createElement('div');
    titleEl.className = 'cat-title';
    titleEl.textContent = cat.title;
    const descEl = document.createElement('div');
    descEl.className = 'cat-desc';
    descEl.textContent = cleanDesc;
    wrap.append(titleEl, descEl);
    const arrow = document.createElement('span');
    arrow.style.cssText = 'color:var(--accent);font-weight:900;';
    arrow.textContent = '→';
    div.append(wrap, arrow);
    div.onclick = () => { checkPassStatus(); selectedCat = cat; isUnlocked ? goScreen(3) : goScreen('pay'); };
    list.appendChild(div);
  });
  document.querySelectorAll('p, span, h2, h3, label').forEach(el => {
    if (el.children.length === 0 && /exercises/i.test(el.textContent)) {
      el.textContent = el.textContent.replace(/Exercises/g, 'Workouts').replace(/exercises/g, 'workouts');
    }
  });
  syncVoiceButtons();
  updateProfile();
}
function setVoiceGender(gender) {
  isVoiceMuted = false;
  localStorage.setItem('ironpeer_muted', 'false');
  voiceGender = gender;
  syncVoiceButtons();
  speakText(gender === 'female' ? 'Female coach ready.' : 'Male coach ready.');
}

function toggleVoiceMute() {
  isVoiceMuted = !isVoiceMuted;
  localStorage.setItem('ironpeer_muted', String(isVoiceMuted));
  if (isVoiceMuted && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  syncVoiceButtons();
}

function speakText(text) {
  if (isVoiceMuted || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const cleanSpeech = text.replace(/kettlebells?/gi, 'kettle bell');
  const utter = new SpeechSynthesisUtterance(cleanSpeech);
  const voices = window.speechSynthesis.getVoices();
  const enVoices = voices.filter(v => /en/i.test(v.lang));
  const pool = enVoices.length ? enVoices : voices;
  const maleVoice = pool.find(v => /gbb|rjs|tpd|iom|male|man|daniel|david|arthur|oliver|george|james|ryan|guy/i.test(v.name));
  const femaleVoice = pool.find(v => /gba|sfg|tpf|iol|female|woman|samantha|victoria|zira|fiona|serena|sonia|libby|aria/i.test(v.name));
  if (voiceGender === 'male') {
    if (maleVoice) utter.voice = maleVoice;
    else if (pool.length > 2) utter.voice = pool[2];
    else if (pool.length > 1) utter.voice = pool[1];
    utter.pitch = 0.55; utter.rate = 0.94;
  } else {
    if (femaleVoice) utter.voice = femaleVoice;
    else if (pool.length > 0) utter.voice = pool[0];
    utter.pitch = 1.22; utter.rate = 1.02;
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
  if (document.getElementById('screen-4').classList.contains('active')) renderStep();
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
  cancelAnimationFrame(animFrameId);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');
}

function toggleSpeed() { isSlowMo = !isSlowMo; renderStep(); }

function buildSmartCue(name, rawCue) {
  const n = name.toLowerCase();
  if (rawCue && !/control the barbell/i.test(rawCue)) return rawCue.replace(/stop immediately if form breaks\.?/gi, '').trim();
  if (n.includes('tripod')) return 'Brace one hand firmly on a bench in a tripod stance, keep spine flat, and pull dumbbell into your hip pocket.';
  if (n.includes('pec deck') || n.includes('chest fly')) return 'Keep slight elbow bend, sweep arms wide for a deep chest stretch, and squeeze pecs together.';
  if (n.includes('bench press') || n.includes('chest press') || n.includes('floor press')) return 'Lie flat on the bench, grip slightly wider than shoulders, lower the bar to mid-chest, and press up strongly.';
  if (n.includes('pull-apart') || n.includes('face pull')) return 'Hold the band handles at shoulder height and pull wide apart, squeezing your upper back and rear delts.';
  if (n.includes('lateral') || n.includes('side raise')) return 'Keep a slight bend in your elbows and raise your arms out to the sides until level with your shoulders.';
  if (n.includes('front raise')) return 'Keep your core tight and raise straight forward to shoulder height with steady control.';
  if (n.includes('curl')) return 'Pin your elbows tightly to your sides and curl up smoothly, squeezing your biceps at the top.';
  if (n.includes('row') || n.includes('pulldown')) return 'Keep your chest proud, pull your elbows back toward your ribs, and squeeze your shoulder blades together.';
  if (n.includes('squat')) return 'Keep your chest up, push your hips back, bend your knees until thighs are parallel, and drive back up.';
  if (n.includes('deadlift') || n.includes('good morning')) return 'Keep your spine flat, hinge at the hips with soft knees, lower with control, and drive your hips forward.';
  if (n.includes('push-up') || n.includes('plank')) return 'Keep your body in a rigid straight line from head to heels, brace your core, and control every inch.';
  if (n.includes('tricep') || n.includes('pushdown') || n.includes('skullcrusher')) return 'Keep your upper arms locked in place and extend your elbows fully to contract the triceps.';
  return 'Perform 12 smooth, controlled reps focusing on full range of motion and steady breathing.';
}

function adaptNameForEquip(name, catEq) {
  if (/tripod/i.test(name)) return 'Dumbbell Tripod Row';
  if (/pec deck/i.test(name)) return 'Pec Deck Chest Fly';
  if (catEq === 'Dumbbell') return name.replace(/Barbell/gi, 'Dumbbell');
  if (catEq === 'Kettlebell') return name.replace(/Barbell/gi, 'Kettlebell');
  return name;
}
function startSession() {
  const rawSet = EXERCISES_DB[selectedCat.id] || EXERCISES_DB.bodyweight;
  const catEq = getCatEquipMode();
  const catTitle = (selectedCat.title || '').toLowerCase();
  const catId = (selectedCat.id || '').toLowerCase();
  const isPushCat = catId.includes('push') || catTitle.includes('push');
  const isPullCat = catId.includes('pull') || catTitle.includes('pull');
  const isLegsCat = catId.includes('leg') || catTitle.includes('leg');
  const isNonWeightRegex = /band|push-up|push up|plank|burpee|inchworm|mountain climber|jumping jack|crunch|sit-up|bodyweight/i;
  const COMBINED_GYM = FULL_GYM_POOL.concat(FULL_GYM_POOL_2);
  const usedNames = new Set();
  const chosenSet = new Array();

  function pickUnique(pool, eqLabel) {
    if (!pool) return null;
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i];
      const adaptedName = adaptNameForEquip(candidate.name, eqLabel);
      const key = adaptedName.toLowerCase().trim();
      if (!usedNames.has(key)) {
        usedNames.add(key);
        return { ...candidate, name: adaptedName };
      }
    }
    return null;
  }

  if (isPullCat) {
    const tripod = pickUnique(PULL_ONLY_POOL, catEq);
    if (tripod) chosenSet.push(tripod);
  }
  if (isPushCat || catEq === 'Barbell' || catEq === 'Dumbbell') {
    const pecDeck = pickUnique(PUSH_ONLY_POOL, catEq);
    if (pecDeck && (isPushCat || pecDeck.name === 'Pec Deck Chest Fly')) chosenSet.push(pecDeck);
  }

  rawSet.forEach(m => {
    const n = m.name.toLowerCase();
    let item = m;
    if (isPushCat && /squat|lunge|calf|calves|deadlift|rdl|good morning|row|pull|curl|shrug|hamstring|glute|step-up|bridge/i.test(n)) {
      item = pickUnique(PUSH_ONLY_POOL, catEq);
    } else if (isPullCat && /push-up|push up|bench press|chest press|floor press|dip|squat|lunge|calf|overhead press|shoulder press|skullcrusher|tricep|front raise|lateral/i.test(n)) {
      item = pickUnique(PULL_ONLY_POOL, catEq);
    } else if (isLegsCat && /curl|press|push-up|push up|row|pull|dip|fly|raise|shrug|tricep|bicep|skullcrusher|plank|crunch/i.test(n)) {
      item = pickUnique(LEGS_ONLY_POOL, catEq);
    } else if ((catEq === 'Dumbbell' || catEq === 'Kettlebell' || catEq === 'Barbell') && (isNonWeightRegex.test(n) || (catEq === 'Barbell' && /dumbbell|kettlebell/i.test(n)) || (catEq === 'Dumbbell' && /barbell|kettlebell/i.test(n)) || (catEq === 'Kettlebell' && /barbell|dumbbell/i.test(n)))) {
      item = pickUnique(COMBINED_GYM, catEq);
    }
    if (!item) return;
    const key = item.name.toLowerCase().trim();
    if (usedNames.has(key)) {
      const backupPool = isPushCat ? PUSH_ONLY_POOL : isPullCat ? PULL_ONLY_POOL : isLegsCat ? LEGS_ONLY_POOL : COMBINED_GYM;
      item = pickUnique(backupPool, catEq);
    }
    if (item && !usedNames.has(item.name.toLowerCase().trim())) {
      usedNames.add(item.name.toLowerCase().trim());
      chosenSet.push(item);
    }
  });

  const isWarmupOnly = Boolean(selectedCat.isWarmupCat);
  const skipWarmup = Boolean(selectedCat.noAutoWarmup) || isWarmupOnly;
  const mainItems = chosenSet.map((m, i) => ({
    ...m,
    cue: buildSmartCue(m.name, m.cue),
    phase: (isWarmupOnly ? 'Warm-Up ' : 'Workout ') + (i + 1) + ' / ' + chosenSet.length,
    isMain: !isWarmupOnly,
    kcal: isWarmupOnly ? 4 : Math.round((+document.getElementById('weight-input').value || 75) * 0.11)
  }));

  playlist = skipWarmup ? mainItems : new Array(
    ...WARMUPS.map((w, i) => ({ ...w, cue: buildSmartCue(w.name, w.cue), phase: 'Warm-Up ' + (i + 1) + ' / 5', isMain: false, kcal: 4 })),
    ...mainItems,
    ...COOLDOWNS.map((c, i) => ({ ...c, cue: buildSmartCue(c.name, c.cue), phase: 'Cooldown ' + (i + 1) + ' / 5', isMain: false, kcal: 3 }))
  );
  currentIdx = 0; totalLoggedKg = 0; caloriesBurned = 0; completedCount = 0;
  goScreen(4);
  renderStep();
}
function getMotionMode(name) {
  const n = name.toLowerCase();
  if (n.includes('bench press') || n.includes('chest press') || n.includes('floor press') || n.includes('skullcrusher')) return 'bench';
  if (n.includes('pec deck') || n.includes('pull-apart') || n.includes('face pull') || n.includes('reverse fly') || n.includes('chest fly')) return 'pullapart';
  if (n.includes('lateral') || n.includes('side raise')) return 'latraise';
  if (n.includes('front raise')) return 'frontraise';
  if (n.includes('hip roll') || n.includes('halo') || n.includes('twist') || n.includes('side bend')) return 'hipcircle';
  if (n.includes('arm circle') || n.includes('roll')) return 'armcircle';
  if (n.includes('march') || n.includes('knee') || n.includes('kick') || n.includes('calf') || n.includes('lunge') || n.includes('walk')) return 'march';
  if (n.includes('swing') || n.includes('good morning') || n.includes('deadlift') || n.includes('rdl')) return 'deadlift';
  if (n.includes('row') || n.includes('pull') || n.includes('shrug') || n.includes('tripod')) return 'row';
  if (n.includes('push-up') || n.includes('push up') || n.includes('plank') || n.includes('burpee') || n.includes('inchworm')) return 'plank';
  if (n.includes('squat') || n.includes('extension')) return 'squat';
  if (n.includes('curl')) return 'curl';
  return 'press';
}

function renderStep() {
  clearInterval(timerInterval); clearInterval(repInterval); cancelAnimationFrame(animFrameId);
  isPausedRest = false;
  const item = playlist.at(currentIdx);
  const realEq = getCatEquipMode();
  const showWeights = (realEq === 'Barbell' || realEq === 'Dumbbell' || realEq === 'Kettlebell') && item.isMain;
  const restDuration = !item.isMain ? 15 : showWeights ? 60 : 30;
  secondsLeft = restDuration;

  document.getElementById('phase-badge').textContent = item.phase;
  document.getElementById('target-reps').textContent = item.isMain ? 'Rep 1 / 12' : 'Warmup 1 / 10';
  document.getElementById('ex-name').textContent = item.name;
  document.getElementById('ex-cue').textContent = '"' + item.cue + '"';
  document.getElementById('weight-panel').style.display = showWeights ? 'flex' : 'none';
  speakText(item.name + '. ' + item.cue);

  const stage = document.querySelector('.visual-stage');
  stage.innerHTML = '';

  const hud = document.createElement('div');
  hud.className = 'hud-row';
  const liveChip = document.createElement('span');
  liveChip.className = 'hud-chip';
  liveChip.id = 'live-status';
  liveChip.textContent = '▶ ACTIVE';
  const kcalChip = document.createElement('span');
  kcalChip.className = 'hud-chip';
  kcalChip.textContent = '🔥 ' + caloriesBurned + ' KCAL';
  const btnWrap = document.createElement('div');
  btnWrap.style.cssText = 'display:flex;gap:5px;';
  const muteBtn = document.createElement('button');
  muteBtn.className = 'mini-btn';
  muteBtn.id = 'hud-mute-btn';
  muteBtn.style.cssText = 'padding:3px 8px;font-size:0.76rem;';
  muteBtn.textContent = isVoiceMuted ? '🔇' : '🔊';
  muteBtn.onclick = toggleVoiceMute;
  const spdBtn = document.createElement('button');
  spdBtn.className = 'mini-btn';
  spdBtn.style.cssText = 'padding:3px 8px;font-size:0.72rem;';
  spdBtn.textContent = isSlowMo ? '0.5x' : '1.0x';
  spdBtn.onclick = toggleSpeed;
  btnWrap.append(muteBtn, spdBtn);
  hud.append(liveChip, kcalChip, btnWrap);

  const canvasWrap = document.createElement('div');
  canvasWrap.id = 'athlete-3d-wrap';

  const finBtn = document.createElement('button');
  finBtn.className = 'btn';
  finBtn.style.cssText = 'margin-top:8px;padding:11px;font-size:0.86rem;background:linear-gradient(90deg,#059669,#10b981);color:#fff;';
  finBtn.textContent = '✓ FINISH & SAVE PROGRESS NOW';
  finBtn.onclick = finishAndSave;

  stage.append(hud, canvasWrap, finBtn);

  buildAnatomicalCanvas(canvasWrap, getMotionMode(item.name), item.muscles, realEq, item.name, item.isMain);
  document.getElementById('timer-text').textContent = '00:' + String(restDuration).padStart(2, '0');

  let repCount = 1;
  const maxReps = item.isMain ? 12 : 10;
  const stepMs = isSlowMo ? 3400 : 1750;
  repInterval = setInterval(() => {
    repCount++;
    if (repCount <= maxReps) {
      document.getElementById('target-reps').textContent = item.isMain ? ('Rep ' + repCount + ' / 12') : ('Warmup ' + repCount + ' / 10');
    } else {
      clearInterval(repInterval);
      isPausedRest = true;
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

function logSetWeight() { totalLoggedKg += plateTotalKg * 12; alert('Logged ' + plateTotalKg + ' kg × 12 reps!'); }

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.4);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate(300);
}
function startRestTimer() {
  clearInterval(repInterval); clearInterval(timerInterval);
  isPausedRest = true;
  const item = playlist.at(currentIdx);
  const realEq = getCatEquipMode();
  const showWeights = (realEq === 'Barbell' || realEq === 'Dumbbell' || realEq === 'Kettlebell') && item.isMain;
  secondsLeft = !item.isMain ? 15 : showWeights ? 60 : 30;
  document.getElementById('timer-text').textContent = '00:' + String(secondsLeft).padStart(2, '0');
  timerInterval = setInterval(() => {
    secondsLeft--;
    document.getElementById('timer-text').textContent = '00:' + String(secondsLeft).padStart(2, '0');
    if (secondsLeft === 3 || secondsLeft === 2 || secondsLeft === 1) speakText(String(secondsLeft));
    if (secondsLeft <= 0) { clearInterval(timerInterval); playBeep(); nextStep(); }
  }, 1000);
}

function nextStep() {
  caloriesBurned += (playlist.at(currentIdx).kcal || 6);
  completedCount++;
  if (currentIdx < playlist.length - 1) { currentIdx++; renderStep(); }
  else { finishAndSave(); }
}
function finishAndSave() {
  clearInterval(timerInterval); clearInterval(repInterval); cancelAnimationFrame(animFrameId);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  caloriesBurned += (playlist.at(currentIdx).kcal || 6);
  completedCount++;
  const rawSaved = localStorage.getItem('ironpeer_history');
  const savedHistory = rawSaved ? JSON.parse(rawSaved) : new Array();
  savedHistory.push({ date: new Date().toLocaleDateString(), workout: selectedCat.title, done: completedCount, kcal: caloriesBurned, vol: totalLoggedKg });
  localStorage.setItem('ironpeer_history', JSON.stringify(savedHistory));

  const s5 = document.getElementById('screen-5');
  s5.innerHTML = '';
  const h2 = document.createElement('h2'); h2.textContent = 'Progress Saved ✓';
  const sub = document.createElement('p'); sub.className = 'sub';
  sub.textContent = 'Session saved! Burned: ' + caloriesBurned + ' kcal | Completed: ' + completedCount + ' / ' + playlist.length + ' | Volume: ' + totalLoggedKg + ' kg | Saved Sessions: ' + savedHistory.length;
  const btn = document.createElement('button'); btn.className = 'btn'; btn.textContent = 'Start Another Workout';
  btn.onclick = () => goScreen(2);
  s5.append(h2, sub, btn);
  goScreen(5);
}

function prevStep() { if (currentIdx > 0) { currentIdx--; renderStep(); } }

init();
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js'); }
