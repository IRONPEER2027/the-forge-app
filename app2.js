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

function toggleSpeed() {
  isSlowMo = !isSlowMo;
  renderStep();
}
const GYM_WEIGHT_REPLACEMENTS = new Array(
  { name: 'Flat Barbell Bench Press', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Lie flat on the bench, lower the barbell smoothly to mid-chest, and press up strongly.' },
  { name: 'Incline Barbell Bench Press', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Lie on the bench, lower the barbell smoothly to your upper chest, and press up strongly.' },
  { name: 'Barbell Bent-Over Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Hinge forward with a flat back and pull the barbell straight into your lower ribs, squeezing your back.' },
  { name: 'Seated Overhead Barbell Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Sit upright on the bench with core braced and press the barbell from upper chest directly overhead.' },
  { name: 'Barbell Back Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Rest the barbell across your upper traps, sit back until thighs are parallel, and drive back up.' },
  { name: 'Barbell Romanian Deadlift', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep knees slightly bent, hinge at the hips lowering the bar down your shins, and drive hips forward.' },
  { name: 'Barbell Bicep Curl', muscles: new Array('m-arms'), cue: 'Pin your elbows tightly to your sides and curl the barbell smoothly up to shoulder height.' },
  { name: 'Barbell Skullcrushers', muscles: new Array('m-arms'), cue: 'Lie flat on the bench, keep upper arms vertical, lower the bar toward your forehead, and extend elbows.' }
);

function buildSmartCue(name, rawCue) {
  const n = name.toLowerCase();
  if (rawCue && !/control the barbell/i.test(rawCue)) {
    return rawCue.replace(/stop immediately if form breaks\.?/gi, '').trim();
  }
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

function startSession() {
  const rawSet = EXERCISES_DB[selectedCat.id] || EXERCISES_DB.bodyweight;
  const catEq = getCatEquipMode();
  const isWeightedCat = catEq === 'Barbell' || catEq === 'Dumbbell' || catEq === 'Kettlebell';
  let swapIdx = 0;
  const chosenSet = !isWeightedCat ? rawSet : rawSet.map(m => {
    const isNonWeightMove = /band|push-up|push up|plank|burpee|inchworm|mountain climber|jumping jack|crunch|sit-up|bodyweight/i.test(m.name);
    if (isNonWeightMove) {
      const sub = GYM_WEIGHT_REPLACEMENTS[swapIdx % GYM_WEIGHT_REPLACEMENTS.length];
      swapIdx++;
      return sub;
    }
    return m;
  });

  const isWarmupOnly = Boolean(selectedCat.isWarmupCat);
  const skipWarmup = Boolean(selectedCat.noAutoWarmup) || isWarmupOnly;
  const mainItems = chosenSet.map((m, i) => ({
    ...m,
    cue: buildSmartCue(m.name, m.cue),
    phase: (isWarmupOnly ? 'Warm-Up ' : 'Exercise ') + (i + 1) + ' / ' + chosenSet.length,
    isMain: !isWarmupOnly,
    kcal: isWarmupOnly ? 4 : Math.round((+document.getElementById('weight-input').value || 75) * 0.11)
  }));

  playlist = skipWarmup ? mainItems : new Array(
    ...WARMUPS.map((w, i) => ({ ...w, cue: buildSmartCue(w.name, w.cue), phase: 'Warm-Up ' + (i + 1) + ' / 5', isMain: false, kcal: 4 })),
    ...mainItems,
    ...COOLDOWNS.map((c, i) => ({ ...c, cue: buildSmartCue(c.name, c.cue), phase: 'Cooldown ' + (i + 1) + ' / 5', isMain: false, kcal: 3 }))
  );
  currentIdx = 0;
  totalLoggedKg = 0;
  caloriesBurned = 0;
  completedCount = 0;
  goScreen(4);
  renderStep();
}

function getMotionMode(name) {
  const n = name.toLowerCase();
  if (n.includes('bench press') || n.includes('chest press') || n.includes('floor press') || n.includes('skullcrusher') || n.includes('fly')) return 'bench';
  if (n.includes('pull-apart') || n.includes('face pull') || n.includes('reverse fly')) return 'pullapart';
  if (n.includes('lateral') || n.includes('side raise')) return 'latraise';
  if (n.includes('front raise')) return 'frontraise';
  if (n.includes('hip roll') || n.includes('halo') || n.includes('twist') || n.includes('side bend')) return 'hipcircle';
  if (n.includes('arm circle') || n.includes('roll')) return 'armcircle';
  if (n.includes('march') || n.includes('knee') || n.includes('kick') || n.includes('calf') || n.includes('lunge') || n.includes('walk')) return 'march';
  if (n.includes('swing') || n.includes('good morning') || n.includes('deadlift') || n.includes('rdl')) return 'deadlift';
  if (n.includes('row') || n.includes('pull') || n.includes('shrug')) return 'row';
  if (n.includes('push-up') || n.includes('push up') || n.includes('plank') || n.includes('burpee') || n.includes('inchworm')) return 'plank';
  if (n.includes('squat') || n.includes('extension')) return 'squat';
  if (n.includes('curl')) return 'curl';
  return 'press';
}
function getCatEquipMode() {
  const t = (selectedCat.title || '').toLowerCase();
  const id = (selectedCat.id || '').toLowerCase();
  if (id === 'bands' || t.includes('band')) return 'Bands';
  if (id === 'kettlebell' || t.includes('kettlebell')) return 'Kettlebell';
  if (id === 'dumbbell' || t.includes('dumbbell')) return 'Dumbbell';
  if (id === 'barbell' || id === 'gym' || t.includes('barbell') || t.includes('gym')) return 'Barbell';
  if (id === 'chair' || t.includes('chair')) return 'Chair';
  return 'Bodyweight';
}

function createMuscleTex(isGlow, accentHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isGlow ? accentHex : '#a3adb8';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 3) {
    ctx.fillStyle = (i % 6 === 0) ? (isGlow ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.22)') : 'rgba(15,23,42,0.26)';
    ctx.fillRect(i, 0, 1.2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makeLathe(pts, segs) {
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs || 32);
}

function buildAnatomicalCanvas(wrap, mode, activeMuscles, eq, exName, isMainStep) {
  if (!window.THREE) return;
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#00d2ff';
  const W = wrap.clientWidth || 320, H = 295;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 100);
  if (mode === 'bench') {
    camera.position.set(2.55, 0.72, 2.75);
    camera.lookAt(0, -0.15, 0.25);
  } else {
    camera.position.set(1.75, 0.42, 3.85);
    camera.lookAt(0, -0.06, 0);
  }

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  wrap.innerHTML = '';
  wrap.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(2.5, 4.5, 3.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(accent, 0.9);
  rim.position.set(-2.5, 1.5, -2.5);
  scene.add(rim);

  const baseTex = createMuscleTex(false, accent);
  const glowTex = createMuscleTex(true, accent);
  const baseMat = new THREE.MeshStandardMaterial({ map: baseTex, bumpMap: baseTex, bumpScale: 0.018, roughness: 0.44, metalness: 0.1 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb8c2ce, roughness: 0.52, metalness: 0.06 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.05 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78, metalness: 0.08 });
  const whiteSteelMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });
  const glowMat = new THREE.MeshStandardMaterial({ map: glowTex, bumpMap: glowTex, bumpScale: 0.022, color: accent, emissive: accent, emissiveMap: glowTex, emissiveIntensity: 0.78, roughness: 0.3, metalness: 0.1 });
  const matFor = (id) => activeMuscles.includes(id) ? glowMat : baseMat;

  const realEq = getCatEquipMode();
  const lowerName = (exName || '').toLowerCase();
  const isFloorBodyweight = mode === 'plank' || lowerName.includes('push-up') || lowerName.includes('push up') || lowerName.includes('plank') || lowerName.includes('burpee');
  const isSeated = !isFloorBodyweight && (realEq === 'Chair' || lowerName.includes('seated'));
  const isBandEx = !isFloorBodyweight && isMainStep && (realEq === 'Bands' || lowerName.includes('band'));
  const isDBEx = !isFloorBodyweight && !isBandEx && isMainStep && (realEq === 'Dumbbell' || lowerName.includes('dumbbell'));
  const isKBEx = !isFloorBodyweight && !isBandEx && !isDBEx && isMainStep && (realEq === 'Kettlebell' || lowerName.includes('kettlebell'));
  const isBarbellEx = !isFloorBodyweight && !isBandEx && !isDBEx && !isKBEx && isMainStep && (realEq === 'Barbell' || lowerName.includes('barbell') || lowerName.includes('bench press') || lowerName.includes('deadlift'));

  function mesh(geo, mat, sx, sy, sz, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    return m;
  }
  const sph = new THREE.SphereGeometry(1, 30, 24);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const torsoGeo = makeLathe(new Array(
    new Array(0.21, 0.0), new Array(0.22, 0.14), new Array(0.20, 0.30),
    new Array(0.24, 0.48), new Array(0.30, 0.68), new Array(0.33, 0.82),
    new Array(0.23, 0.92), new Array(0.10, 0.98), new Array(0.09, 1.10)
  ), 32);
  const armGeo = makeLathe(new Array(
    new Array(0.052, -0.45), new Array(0.066, -0.34), new Array(0.082, -0.20),
    new Array(0.086, -0.08), new Array(0.096, 0.02), new Array(0.064, 0.07)
  ), 28);
  const foreGeo = makeLathe(new Array(
    new Array(0.040, -0.42), new Array(0.046, -0.28), new Array(0.066, -0.12),
    new Array(0.070, -0.04), new Array(0.055, 0.02)
  ), 28);
  const thighGeo = makeLathe(new Array(
    new Array(0.074, -0.60), new Array(0.092, -0.45), new Array(0.126, -0.26),
    new Array(0.144, -0.10), new Array(0.146, 0.03)
  ), 28);
  const calfGeo = makeLathe(new Array(
    new Array(0.044, -0.56), new Array(0.052, -0.40), new Array(0.086, -0.22),
    new Array(0.080, -0.08), new Array(0.068, 0.02)
  ), 28);

  const world = new THREE.Group();
  scene.add(world);
  const rig = new THREE.Group();
  world.add(rig);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, -0.05, 0);
  rig.add(pelvis);
  pelvis.add(mesh(makeLathe(new Array(new Array(0.21, -0.21), new Array(0.23, -0.04), new Array(0.22, 0.11))), shortsMat, 1.14, 1, 0.80, 0, 0, 0));

  const spine = new THREE.Group();
  spine.position.set(0, 0.02, 0);
  pelvis.add(spine);
  spine.add(mesh(torsoGeo, skinMat, 1.12, 1.0, 0.72, 0, 0, -0.01));

  const headGrp = new THREE.Group();
  headGrp.position.set(0, 1.24, 0.02);
  spine.add(headGrp);
  headGrp.add(mesh(sph, skinMat, 0.128, 0.178, 0.148, 0, 0, 0));
  headGrp.add(mesh(sph, hairMat, 0.131, 0.155, 0.152, 0, 0.032, -0.012));
  headGrp.add(mesh(sph, skinMat, 0.095, 0.085, 0.112, 0, -0.095, 0.032));
  headGrp.add(mesh(sph, skinMat, 0.022, 0.042, 0.035, 0, -0.015, 0.148, 0.25, 0, 0));
  headGrp.add(mesh(sph, skinMat, 0.018, 0.038, 0.025, -0.128, -0.01, -0.01));
  headGrp.add(mesh(sph, skinMat, 0.018, 0.038, 0.025, 0.128, -0.01, -0.01));

  new Array(-1, 1).forEach(s => {
    spine.add(mesh(sph, matFor('m-traps'), 0.165, 0.088, 0.105, s * 0.145, 0.90, -0.03, 0, 0, -s * 0.42));
    spine.add(mesh(sph, matFor('m-chest'), 0.162, 0.132, 0.082, s * 0.15, 0.72, 0.138, 0.14, s * 0.24, -s * 0.08));
    spine.add(mesh(sph, matFor('m-sides'), 0.105, 0.25, 0.105, s * 0.245, 0.54, -0.03, 0, 0, -s * 0.20));
    spine.add(mesh(sph, matFor('m-sides'), 0.088, 0.18, 0.105, s * 0.205, 0.24, 0.04, 0, 0, s * 0.14));
    for (let r = 0; r < 3; r++) {
      spine.add(mesh(sph, matFor('m-abs'), 0.070, 0.054, 0.040, s * 0.072, 0.49 - r * 0.13, 0.150));
    }
  });

  function makeArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.335, 0.81, 0);
    spine.add(sh);
    sh.add(mesh(sph, matFor('m-shoulders'), 0.122, 0.162, 0.120, side * 0.028, -0.03, 0, 0, 0, -side * 0.18));
    sh.add(mesh(armGeo, matFor('m-arms'), 0.94, 1.0, 1.04, side * 0.034, 0, 0));
    sh.add(mesh(sph, matFor('m-arms'), 0.072, 0.135, 0.082, side * 0.034, -0.22, 0.028));

    const el = new THREE.Group();
    el.position.set(side * 0.034, -0.44, 0);
    sh.add(el);
    el.add(mesh(foreGeo, matFor('m-arms'), 0.94, 1.0, 1.04, 0, 0, 0));
    el.add(mesh(sph, skinMat, 0.048, 0.076, 0.038, 0, -0.44, 0.01));

    if (isDBEx) {
      el.add(mesh(makeLathe(new Array(new Array(0.018, -0.11), new Array(0.018, 0.11))), chromeMat, 1, 1, 1, 0, -0.44, 0.04, 0, 0, Math.PI / 2));
      el.add(mesh(makeLathe(new Array(new Array(0.072, -0.025), new Array(0.072, 0.025))), shortsMat, 1, 1, 1, -0.09, -0.44, 0.04, 0, 0, Math.PI / 2));
      el.add(mesh(makeLathe(new Array(new Array(0.072, -0.025), new Array(0.072, 0.025))), shortsMat, 1, 1, 1, 0.09, -0.44, 0.04, 0, 0, Math.PI / 2));
    } else if (isKBEx) {
      el.add(mesh(sph, shortsMat, 0.082, 0.082, 0.082, 0, -0.52, 0.03));
    }
    return { sh, el };
  }

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, -0.12, 0);
    pelvis.add(hip);
    hip.add(mesh(thighGeo, matFor('m-quads'), 0.95, 1.0, 1.05, 0, 0, 0));
    hip.add(mesh(sph, matFor('m-quads'), 0.066, 0.145, 0.072, -side * 0.03, -0.46, 0.046));

    const knee = new THREE.Group();
    knee.position.set(0, -0.59, 0);
    hip.add(knee);
    knee.add(mesh(sph, skinMat, 0.068, 0.072, 0.075, 0, 0, 0.01));
    knee.add(mesh(calfGeo, matFor('m-calves'), 0.95, 1.0, 1.06, 0, 0, -0.008));
    knee.add(mesh(sph, skinMat, 0.060, 0.042, 0.148, 0, -0.57, 0.062));
    return { hip, knee };
  }

  const armL = makeArm(-1), armR = makeArm(1);
  const legL = makeLeg(-1), legR = makeLeg(1);
  if (mode === 'bench') {
    world.add(mesh(box, shortsMat, 0.48, 0.10, 1.50, 0, -0.25, 0.35));
    world.add(mesh(box, whiteSteelMat, 0.11, 0.58, 0.11, 0, -0.58, -0.22));
    world.add(mesh(box, whiteSteelMat, 0.11, 0.58, 0.11, 0, -0.58, 0.92));
    world.add(mesh(box, whiteSteelMat, 0.46, 0.06, 0.14, 0, -0.86, -0.22));
    world.add(mesh(box, whiteSteelMat, 0.46, 0.06, 0.14, 0, -0.86, 0.92));
  } else if (isSeated) {
    world.add(mesh(box, shortsMat, 0.65, 0.08, 0.65, 0, -0.34, -0.05));
    world.add(mesh(box, whiteSteelMat, 0.07, 0.65, 0.07, -0.25, -0.68, -0.28));
    world.add(mesh(box, whiteSteelMat, 0.07, 0.65, 0.07, 0.25, -0.68, -0.28));
    world.add(mesh(box, whiteSteelMat, 0.07, 0.65, 0.07, -0.25, -0.68, 0.20));
    world.add(mesh(box, whiteSteelMat, 0.07, 0.65, 0.07, 0.25, -0.68, 0.20));
  }

  let barbellGrp = null;
  if (isBarbellEx) {
    barbellGrp = new THREE.Group();
    barbellGrp.add(mesh(makeLathe(new Array(new Array(0.02, -0.84), new Array(0.02, 0.84))), chromeMat, 1, 1, 1, 0, 0, 0, 0, 0, Math.PI / 2));
    barbellGrp.add(mesh(makeLathe(new Array(new Array(0.17, -0.03), new Array(0.17, 0.03))), shortsMat, 1, 1, 1, -0.68, 0, 0, 0, 0, Math.PI / 2));
    barbellGrp.add(mesh(makeLathe(new Array(new Array(0.17, -0.03), new Array(0.17, 0.03))), shortsMat, 1, 1, 1, 0.68, 0, 0, 0, 0, Math.PI / 2));
    world.add(barbellGrp);
  }

  let bandLine = null;
  if (isBandEx) {
    const bandGeo = new THREE.BufferGeometry().setFromPoints(new Array(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()));
    bandLine = new THREE.Line(bandGeo, new THREE.LineBasicMaterial({ color: accent, linewidth: 3 }));
    world.add(bandLine);
  }

  const clock = new THREE.Clock();
  function animate() {
    animFrameId = requestAnimationFrame(animate);
    const speed = isSlowMo ? 1.8 : 3.6;
    const t = isPausedRest ? 0 : clock.getElapsedTime() * speed;
    const w = (Math.sin(t) + 1) * 0.5;
    glowMat.emissiveIntensity = 0.6 + w * 0.45;

    pelvis.position.set(0, -0.05, 0);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    rig.position.set(0, 0, 0);
    armL.sh.rotation.set(0, 0, -0.14); armR.sh.rotation.set(0, 0, 0.14);
    armL.el.rotation.set(-0.15, 0, 0); armR.el.rotation.set(-0.15, 0, 0);
    legL.hip.rotation.set(0, 0, 0); legR.hip.rotation.set(0, 0, 0);
    legL.knee.rotation.set(0, 0, 0); legR.knee.rotation.set(0, 0, 0);

    if (isSeated) {
      pelvis.position.set(0, -0.22, -0.05);
      legL.hip.rotation.x = -1.48; legR.hip.rotation.x = -1.48;
      legL.knee.rotation.x = 1.48; legR.knee.rotation.x = 1.48;
    }

    if (mode === 'bench') {
      rig.rotation.x = -Math.PI / 2;
      rig.position.set(0, -0.14, 0.88);
      legL.hip.rotation.x = -1.45; legR.hip.rotation.x = -1.45;
      legL.knee.rotation.x = 1.55; legR.knee.rotation.x = 1.55;
      armL.sh.rotation.set(-1.35, 0, -0.45 + w * 0.35); armR.sh.rotation.set(-1.35, 0, 0.45 - w * 0.35);
      armL.el.rotation.x = -1.45 + w * 1.35; armR.el.rotation.x = -1.45 + w * 1.35;
    } else if (mode === 'curl') {
      armL.sh.rotation.x = -0.1; armR.sh.rotation.x = -0.1;
      armL.el.rotation.x = -0.2 - w * 2.15; armR.el.rotation.x = -0.2 - w * 2.15;
    } else if (mode === 'latraise') {
      armL.sh.rotation.z = -0.15 - w * 1.35; armR.sh.rotation.z = 0.15 + w * 1.35;
    } else if (mode === 'frontraise') {
      armL.sh.rotation.x = -0.15 - w * 1.35; armR.sh.rotation.x = -0.15 - w * 1.35;
    } else if (mode === 'pullapart') {
      armL.sh.rotation.set(-1.45, -w * 0.85, 0); armR.sh.rotation.set(-1.45, w * 0.85, 0);
    } else if (mode === 'press') {
      armL.sh.rotation.z = -0.45 - w * 2.15; armR.sh.rotation.z = 0.45 + w * 2.15;
      armL.el.rotation.z = 1.55 - w * 1.35; armR.el.rotation.z = -1.55 + w * 1.35;
    } else if (mode === 'squat') {
      pelvis.position.y = -0.05 - w * 0.46;
      pelvis.position.z = -w * 0.18;
      spine.rotation.x = w * 0.30;
      legL.hip.rotation.x = -w * 1.15; legR.hip.rotation.x = -w * 1.15;
      legL.knee.rotation.x = w * 1.95; legR.knee.rotation.x = w * 1.95;
      armL.sh.rotation.x = -w * 1.25; armR.sh.rotation.x = -w * 1.25;
    } else if (mode === 'row') {
      spine.rotation.x = 0.45;
      armL.sh.rotation.x = -0.5 + w * 1.15; armR.sh.rotation.x = -0.5 + w * 1.15;
      armL.el.rotation.x = -0.25 - w * 1.45; armR.el.rotation.x = -0.25 - w * 1.45;
    } else if (mode === 'plank') {
      rig.rotation.x = 1.32;
      rig.position.set(0, -0.28 - w * 0.22, -0.35);
      armL.sh.rotation.x = -1.32 + w * 0.35; armR.sh.rotation.x = -1.32 + w * 0.35;
      armL.el.rotation.x = -0.15 - w * 1.35; armR.el.rotation.x = -0.15 - w * 1.35;
    } else if (mode === 'hipcircle') {
      pelvis.position.x = Math.sin(t) * 0.15;
      spine.rotation.z = -Math.sin(t) * 0.15;
    } else if (mode === 'armcircle') {
      armL.sh.rotation.x = t; armR.sh.rotation.x = t;
    } else if (mode === 'march') {
      const mL = Math.max(0, Math.sin(t)), mR = Math.max(0, -Math.sin(t));
      legL.hip.rotation.x = (isSeated ? -1.48 : 0) - mL * 0.75; legL.knee.rotation.x = (isSeated ? 1.48 : 0) + mL * 0.85;
      legR.hip.rotation.x = (isSeated ? -1.48 : 0) - mR * 0.75; legR.knee.rotation.x = (isSeated ? 1.48 : 0) + mR * 0.85;
    } else if (mode === 'deadlift') {
      spine.rotation.x = (1 - w) * 0.65;
      pelvis.position.z = -(1 - w) * 0.16;
    }

    world.updateMatrixWorld();
    const pL = new THREE.Vector3(0, -0.44, 0.04).applyMatrix4(armL.el.matrixWorld);
    const pR = new THREE.Vector3(0, -0.44, 0.04).applyMatrix4(armR.el.matrixWorld);
    if (barbellGrp) {
      barbellGrp.position.copy(pL).add(pR).multiplyScalar(0.5);
    }
    if (bandLine) {
      const pts = (mode === 'pullapart' || mode === 'latraise') ? new Array(pL, pL, pR, pR) : new Array(pL, new THREE.Vector3(-0.16, -1.28, 0.06), new THREE.Vector3(0.16, -1.28, 0.06), pR);
      bandLine.geometry.setFromPoints(pts);
    }
    renderer.render(scene, camera);
  }
  animate();
}
function renderStep() {
  clearInterval(timerInterval);
  clearInterval(repInterval);
  cancelAnimationFrame(animFrameId);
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
  stage.innerHTML = new Array(
    '<div class="hud-row"><span class="hud-chip" id="live-status">▶ ACTIVE</span><span class="hud-chip">🔥 ' + caloriesBurned + ' KCAL</span><div style="display:flex;gap:5px;"><button class="mini-btn" id="hud-mute-btn" style="padding:3px 8px;font-size:0.76rem;" onclick="toggleVoiceMute()">' + (isVoiceMuted ? '🔇' : '🔊') + '</button><button class="mini-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="toggleSpeed()">' + (isSlowMo ? '0.5x' : '1.0x') + '</button></div></div>',
    '<div id="athlete-3d-wrap"></div>',
    '<button class="btn" style="margin-top:8px;padding:11px;font-size:0.86rem;background:linear-gradient(90deg,#059669,#10b981);color:#fff;" onclick="finishAndSave()">✓ FINISH & SAVE PROGRESS NOW</button>'
  ).join('');

  buildAnatomicalCanvas(document.getElementById('athlete-3d-wrap'), getMotionMode(item.name), item.muscles, realEq, item.name, item.isMain);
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
  isPausedRest = true;
  const item = playlist.at(currentIdx);
  const realEq = getCatEquipMode();
  const showWeights = (realEq === 'Barbell' || realEq === 'Dumbbell' || realEq === 'Kettlebell') && item.isMain;
  secondsLeft = !item.isMain ? 15 : showWeights ? 60 : 30;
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
  cancelAnimationFrame(animFrameId);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  caloriesBurned += (playlist.at(currentIdx).kcal || 6);
  completedCount++;
  const rawSaved = localStorage.getItem('ironpeer_history');
  const savedHistory = rawSaved ? JSON.parse(rawSaved) : new Array();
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
