let selectedCat = CATEGORIES.at(0);
let playlist = new Array();
let currentIdx = 0;
let plateTotalKg = 10;
let totalLoggedKg = 0;
let caloriesBurned = 0;
let completedCount = 0;
let voiceGender = 'female';
let isVoiceMuted = localStorage.getItem('ironpeer_muted') === 'true';
let timerInterval = null;
let repInterval = null;
let animFrameId = null;
let isPausedRest = false;
let isSlowMo = false;
let secondsLeft = 30;

if ('speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

function init() {
  const list = document.getElementById('category-list');
  if (!list || typeof CATEGORIES === 'undefined') return;
  list.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const div = document.createElement('div');
    div.className = 'cat-box';
    const wrap = document.createElement('div');
    const titleEl = document.createElement('div');
    titleEl.className = 'cat-title';
    titleEl.textContent = cat.title;
    const descEl = document.createElement('div');
    descEl.className = 'cat-desc';
    descEl.textContent = (cat.desc || '').replace(/exercises/gi, 'workouts').replace(/exercise/gi, 'workout');
    wrap.append(titleEl, descEl);
    const arrow = document.createElement('span');
    arrow.style.cssText = 'color:var(--accent);font-weight:900;';
    arrow.textContent = '→';
    div.append(wrap, arrow);
    div.onclick = () => { selectedCat = cat; isUnlocked ? goScreen(3) : goScreen('pay'); };
    list.appendChild(div);
  });
  updateProfile();
}

function setVoiceGender(g) {
  isVoiceMuted = false;
  localStorage.setItem('ironpeer_muted', 'false');
  voiceGender = g;
  document.getElementById('v-female').classList.toggle('active', g === 'female');
  document.getElementById('v-male').classList.toggle('active', g === 'male');
  const m1 = document.getElementById('v-mute'); if (m1) m1.textContent = '🔊 Voice';
  const m2 = document.getElementById('hud-mute-btn'); if (m2) m2.textContent = '🔊';
  speakText(g === 'female' ? 'Female coach ready.' : 'Male coach ready.');
}

function toggleVoiceMute() {
  isVoiceMuted = !isVoiceMuted;
  localStorage.setItem('ironpeer_muted', String(isVoiceMuted));
  const m1 = document.getElementById('v-mute'); if (m1) m1.textContent = isVoiceMuted ? '🔇 Muted' : '🔊 Voice';
  const m2 = document.getElementById('hud-mute-btn'); if (m2) m2.textContent = isVoiceMuted ? '🔇' : '🔊';
  if (isVoiceMuted && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

function speakText(t) {
  if (isVoiceMuted || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/kettlebells?/gi, 'kettle bell'));
    const voices = window.speechSynthesis.getVoices().filter(v => /en/i.test(v.lang));
    const maleV = voices.find(v => /gbb|rjs|tpd|male|man|daniel|david|arthur|oliver|george|james|ryan|guy/i.test(v.name));
    const femV = voices.find(v => /gba|sfg|tpf|female|woman|samantha|victoria|zira|fiona|serena|sonia|libby|aria/i.test(v.name));
    if (voiceGender === 'male') {
      if (maleV) u.voice = maleV; else if (voices.length > 1) u.voice = voices.at(1);
      u.pitch = 0.58; u.rate = 0.94;
    } else {
      if (femV) u.voice = femV; else if (voices.length > 0) u.voice = voices.at(0);
      u.pitch = 1.22; u.rate = 1.02;
    }
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

async function verifyCode() {
  const entered = document.getElementById('unlock-input').value.trim();
  const errEl = document.getElementById('code-error');
  if (!entered) { errEl.style.display = 'block'; return; }
  if (entered.toUpperCase() === OWNER_PIN) {
    isUnlocked = true;
    localStorage.setItem('ironpeer_unlocked', 'true');
    localStorage.setItem('ironpeer_unlocked_at', String(Date.now()));
    document.getElementById('header-badge').textContent = '30-DAY PASS ✓';
    errEl.style.display = 'none';
    goScreen(3);
    return;
  }
  try {
    const res = await fetch('https://gumroad.com', {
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
function toggleSpeed() {
  isSlowMo = !isSlowMo;
  const btn = document.getElementById('speed-btn');
  if (btn) btn.textContent = isSlowMo ? '0.5x' : '1.0x';
}

function updateProfile() {
  const w = +document.getElementById('weight-input').value;
  document.getElementById('age-val').textContent = document.getElementById('age-input').value + ' yrs';
  document.getElementById('weight-val').textContent = w + ' kg';
  document.getElementById('height-val').textContent = document.getElementById('height-input').value + ' cm';
  document.getElementById('summary-cals').textContent = Math.max(1500, Math.round(w * 28)).toLocaleString() + ' kcal';
  document.getElementById('summary-protein').textContent = Math.max(90, Math.round(w * 1.8)) + ' g';
}

function buildUnique40(cat) {
  if (cat.id === 'warmups_only') return BASE_DB.warmups_only.slice(0, 15);
  let raw = new Array();
  if (cat.id === 'gym') raw = FULL_GYM_POOL.concat(FULL_GYM_POOL_2);
  else if (BASE_DB[cat.id]) raw = BASE_DB[cat.id].slice();
  else raw = FULL_GYM_POOL.concat(FULL_GYM_POOL_2, BASE_DB.bodyweight, BASE_DB.kettlebell, BASE_DB.bands);

  if (cat.id.startsWith('legs')) raw = raw.filter(e => e.muscles.includes('m-quads') || e.muscles.includes('m-calves'));
  else if (cat.id.startsWith('pull')) raw = raw.filter(e => e.muscles.includes('m-sides') || e.muscles.includes('m-traps') || e.name.toLowerCase().includes('curl'));
  else if (cat.id.startsWith('core')) raw = raw.filter(e => e.muscles.includes('m-abs') || e.muscles.includes('m-sides'));
  else if (cat.id.startsWith('push')) raw = raw.filter(e => e.muscles.includes('m-chest') || e.muscles.includes('m-shoulders') || e.muscles.includes('m-arms'));

  const seen = new Set();
  const unique = new Array();
  raw.forEach(item => {
    const k = item.name.toLowerCase().trim();
    if (!seen.has(k) && unique.length < 40) { seen.add(k); unique.push(item); }
  });
  const mods = new Array('Tempo Control', '1.5 Rep', 'Pause Hold', 'Strict Form', 'Power Drive');
  let m = 0, i = 0;
  while (unique.length < 40 && unique.length > 0) {
    const src = unique.at(i % unique.length);
    const name = src.name + ' (' + mods.at(m % mods.length) + ')';
    if (!seen.has(name.toLowerCase())) { seen.add(name.toLowerCase()); unique.push(Object.assign({}, src, { name })); }
    i++; if (i % unique.length === 0) m++;
  }
  return unique.slice(0, 40);
}

function startSession() {
  if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance('')); }
  const main = buildUnique40(selectedCat).map(w => Object.assign({}, w, { phase: selectedCat.isWarmupCat ? 'WARM-UP' : 'MAIN WORKOUT', isMain: !selectedCat.isWarmupCat }));
  playlist = (selectedCat.isWarmupCat || selectedCat.noAutoWarmup) ? main : WARMUPS.map(w => Object.assign({}, w, { phase: 'WARM-UP', isMain: false })).concat(main, COOLDOWNS.map(c => Object.assign({}, c, { phase: 'COOLDOWN', isMain: false })));
  currentIdx = 0; caloriesBurned = 0; completedCount = 0; totalLoggedKg = 0;
  goScreen(4); renderStep();
}

function getAnimMode(name) {
  const n = name.toLowerCase();
  if (n.includes('bench') || n.includes('floor press') || n.includes('skullcrusher') || n.includes('fly')) return 'bench';
  if (n.includes('plank') || n.includes('push-up') || n.includes('push up') || n.includes('burpee') || n.includes('climber') || n.includes('crunch') || n.includes('sit-up') || n.includes('flutter') || n.includes('leg raise') || n.includes('dead bug') || n.includes('bridge')) return 'plank';
  if (n.includes('curl')) return 'curl';
  if (n.includes('lateral') || n.includes('circle') || n.includes('halo')) return 'latraise';
  if (n.includes('front raise') || n.includes('swing')) return 'frontraise';
  if (n.includes('pull-apart') || n.includes('face pull') || n.includes('row')) return 'pullapart';
  if (n.includes('press') || n.includes('overhead') || n.includes('thruster') || n.includes('tricep')) return 'press';
  return 'curl';
}

function startRestCountdown() {
  isPausedRest = true;
  secondsLeft = selectedCat.isWarmupCat ? 15 : 20;
  speakText('Set complete. Rest ' + secondsLeft + ' seconds.');
  document.getElementById('timer-text').textContent = 'REST ' + secondsLeft + 's';
  timerInterval = setInterval(() => {
    secondsLeft--;
    document.getElementById('timer-text').textContent = 'REST ' + secondsLeft + 's';
    if (secondsLeft === 3 || secondsLeft === 2 || secondsLeft === 1) speakText(String(secondsLeft));
    if (secondsLeft <= 0) { clearInterval(timerInterval); nextStep(); }
  }, 1000);
}

function renderStep() {
  clearInterval(timerInterval); clearInterval(repInterval); cancelAnimationFrame(animFrameId);
  isPausedRest = false;
  const item = playlist.at(currentIdx);
  if (!item) { finishWorkoutEarly(); return; }
  const totalMain = playlist.filter(x => x.isMain).length || playlist.length;
  const mainNum = item.isMain ? playlist.slice(0, currentIdx + 1).filter(x => x.isMain).length : currentIdx + 1;
  document.getElementById('phase-badge').textContent = item.isMain ? `Workout ${mainNum} / ${totalMain}` : `${item.phase} (${currentIdx + 1}/${playlist.length})`;
  document.getElementById('cal-badge').textContent = `🔥 ${Math.round(caloriesBurned)} kcal`;
  document.getElementById('ex-name').textContent = item.name;
  const cue = item.cue || 'Maintain steady posture, control both directions, and focus on target muscle tension.';
  document.getElementById('ex-cue').textContent = `"${cue}"`;
  document.getElementById('weight-panel').style.display = (selectedCat.weighted && item.isMain) ? 'block' : 'none';
  const stage = document.querySelector('.visual-stage');
  if (stage && typeof buildAnatomicalCanvas === 'function') buildAnatomicalCanvas(stage, getAnimMode(item.name), item.muscles || new Array('m-chest'), selectedCat.equip || 'Bodyweight', item.name, item.isMain);
  speakText(`${item.name}. ${cue}`);

  let rep = 1, maxReps = item.isMain ? 12 : 10;
  document.getElementById('target-reps').textContent = `Rep ${rep} / ${maxReps}`;
  document.getElementById('timer-text').textContent = `REP ${rep}/${maxReps}`;
  repInterval = setInterval(() => {
    caloriesBurned += 0.7;
    document.getElementById('cal-badge').textContent = `🔥 ${Math.round(caloriesBurned)} kcal`;
    if (rep < maxReps) {
      rep++;
      document.getElementById('target-reps').textContent = `Rep ${rep} / ${maxReps}`;
      document.getElementById('timer-text').textContent = `REP ${rep}/${maxReps}`;
      if (rep === 6 || rep === maxReps) speakText(rep === maxReps ? 'Last rep!' : 'Halfway, 6 reps.');
    } else {
      clearInterval(repInterval);
      completedCount++;
      startRestCountdown();
    }
  }, isSlowMo ? 3200 : 2100);
}

function finishWorkoutEarly() {
  clearInterval(timerInterval); clearInterval(repInterval); cancelAnimationFrame(animFrameId);
  const sum = document.getElementById('finish-summary');
  if (sum) sum.textContent = `Completed ${completedCount} workouts • Burned ~${Math.round(caloriesBurned)} kcal` + (totalLoggedKg > 0 ? ` • Volume: ${totalLoggedKg} kg` : '');
  speakText('Workout complete. Great job.');
  goScreen(5);
}

function prevStep() { if (currentIdx > 0) { currentIdx--; renderStep(); } else goScreen(3); }
function nextStep() { if (currentIdx < playlist.length - 1) { completedCount++; caloriesBurned += 6; currentIdx++; renderStep(); } else finishWorkoutEarly(); }
function adjustPlates(d) { plateTotalKg = Math.max(5, plateTotalKg + d); document.getElementById('total-plate-text').textContent = `${plateTotalKg} kg Total (${(plateTotalKg / 2).toFixed(1).replace(/\.0$/, '')} kg / side)`; }
function logSetWeight() { totalLoggedKg += plateTotalKg * 12; speakText(`${plateTotalKg} kilograms logged.`); }

init();
