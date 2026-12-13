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
  if (n.includes('hip roll') || n.includes('halo') || n.includes('twist') || n.includes('side bend')) return 'hipcircle';
  if (n.includes('arm circle') || n.includes('roll')) return 'armcircle';
  if (n.includes('march') || n.includes('knee') || n.includes('kick') || n.includes('calf') || n.includes('lunge') || n.includes('walk')) return 'march';
  if (n.includes('swing') || n.includes('good morning') || n.includes('deadlift')) return 'swing';
  if (n.includes('row') || n.includes('pull') || n.includes('shrug')) return 'row';
  if (n.includes('push-up') || n.includes('plank') || n.includes('burpee') || n.includes('inchworm')) return 'plank';
  if (n.includes('squat') || n.includes('extension')) return 'squat';
  if (n.includes('curl') || n.includes('fly') || n.includes('raise')) return 'curl';
  return 'press';
}

function createFiberTexture(isGlow, accentHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isGlow ? accentHex : '#7c8ba1';
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = (x % 8 === 0) ? (isGlow ? 'rgba(255,255,255,0.34)' : 'rgba(241,245,249,0.22)') : 'rgba(15,23,42,0.32)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function build3DAthlete(wrap, mode, activeMuscles, eq) {
  if (!window.THREE) return;
  const accentHex = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#00d2ff';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, wrap.clientWidth / 295, 0.1, 100);
  camera.position.set(0.42, 0.22, 4.35);
  camera.lookAt(0, -0.05, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(wrap.clientWidth, 295);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  wrap.innerHTML = '';
  wrap.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x8899bb, 0.85));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(2.5, 4, 3.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(accentHex, 1.1);
  rimLight.position.set(-2.5, 1.5, -2.5);
  scene.add(rimLight);

  const baseTex = createFiberTexture(false, accentHex);
  const glowTex = createFiberTexture(true, accentHex);
  const baseMat = new THREE.MeshStandardMaterial({ map: baseTex, bumpMap: baseTex, bumpScale: 0.035, roughness: 0.42, metalness: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.2 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.75, metalness: 0.1 });
  const glowMat = new THREE.MeshStandardMaterial({ map: glowTex, bumpMap: glowTex, bumpScale: 0.045, color: accentHex, emissive: accentHex, emissiveMap: glowTex, emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.15 });
  const matFor = (id) => activeMuscles.includes(id) ? glowMat : baseMat;

  function sculpt(geo, sx, sy, sz, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(geo, baseMat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    return m;
  }
  const sph = new THREE.SphereGeometry(1, 24, 20);
  const cyl = new THREE.CylinderGeometry(0.88, 1, 1, 20);
  const rig = new THREE.Group();
  scene.add(rig);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, -0.05, 0);
  rig.add(pelvis);
  const shorts = sculpt(cyl, 0.28, 0.26, 0.19, 0, -0.06, 0);
  shorts.material = darkMat;
  pelvis.add(shorts);

  const spine = new THREE.Group();
  spine.position.set(0, 0.05, 0);
  pelvis.add(spine);

  const ribcage = sculpt(cyl, 0.27, 0.76, 0.17, 0, 0.48, -0.02);
  ribcage.material = skinMat;
  const neck = sculpt(cyl, 0.088, 0.20, 0.095, 0, 0.96, 0.01);
  neck.material = skinMat;
  const head = sculpt(sph, 0.145, 0.195, 0.165, 0, 1.18, 0.02);
  head.material = skinMat;
  spine.add(ribcage, neck, head);

  [-1, 1].forEach(s => {
    const trap = sculpt(cyl, 0.06, 0.26, 0.09, s * 0.14, 0.87, -0.03, 0, 0, s * 1.12);
    trap.material = matFor('m-traps');
    const pecUpper = sculpt(sph, 0.155, 0.095, 0.065, s * 0.15, 0.74, 0.14, 0.12, s * 0.22, -s * 0.15);
    pecUpper.material = matFor('m-chest');
    const pecLower = sculpt(sph, 0.165, 0.105, 0.075, s * 0.155, 0.65, 0.155, 0.18, s * 0.2, 0);
    pecLower.material = matFor('m-chest');
    const lat = sculpt(cyl, 0.075, 0.44, 0.10, s * 0.24, 0.52, -0.04, 0, 0, -s * 0.22);
    lat.material = matFor('m-sides');
    const obliq = sculpt(cyl, 0.065, 0.30, 0.10, s * 0.21, 0.24, 0.03, 0, 0, s * 0.14);
    obliq.material = matFor('m-sides');
    spine.add(trap, pecUpper, pecLower, lat, obliq);
    for (let r = 0; r < 3; r++) {
      const ab = sculpt(sph, 0.068, 0.052, 0.038, s * 0.072, 0.47 - r * 0.13, 0.155);
      ab.material = matFor('m-abs');
      spine.add(ab);
    }
  });

  function makeArm(side) {
    const shPivot = new THREE.Group();
    shPivot.position.set(side * 0.35, 0.78, 0);
    spine.add(shPivot);
    const deltFront = sculpt(sph, 0.085, 0.14, 0.085, side * 0.02, -0.03, 0.035, 0.15, 0, -side * 0.18);
    deltFront.material = matFor('m-shoulders');
    const deltSide = sculpt(sph, 0.095, 0.15, 0.09, side * 0.045, -0.03, -0.01, 0, 0, -side * 0.22);
    deltSide.material = matFor('m-shoulders');
    const bicep = sculpt(cyl, 0.068, 0.34, 0.075, side * 0.035, -0.24, 0.022);
    bicep.material = matFor('m-arms');
    const tricep = sculpt(cyl, 0.065, 0.32, 0.072, side * 0.035, -0.23, -0.025);
    tricep.material = matFor('m-arms');
    shPivot.add(deltFront, deltSide, bicep, tricep);

    const elPivot = new THREE.Group();
    elPivot.position.set(side * 0.035, -0.44, 0);
    shPivot.add(elPivot);
    const forearm = sculpt(cyl, 0.056, 0.40, 0.062, 0, -0.20, 0);
    forearm.material = matFor('m-arms');
    const hand = sculpt(sph, 0.052, 0.075, 0.045, 0, -0.43, 0);
    hand.material = skinMat;
    elPivot.add(forearm, hand);

    if (eq === 'Dumbbell' || eq === 'Barbell' || eq === 'Kettlebell') {
      const db = sculpt(cyl, 0.025, 0.22, 0.025, 0, -0.44, 0.04, 0, 0, Math.PI / 2);
      const w1 = sculpt(cyl, 0.075, 0.045, 0.075, -0.10, -0.44, 0.04, 0, 0, Math.PI / 2);
      const w2 = sculpt(cyl, 0.075, 0.045, 0.075, 0.10, -0.44, 0.04, 0, 0, Math.PI / 2);
      w1.material = glowMat; w2.material = glowMat;
      elPivot.add(db, w1, w2);
    }
    return { sh: shPivot, el: elPivot };
  }

  function makeLeg(side) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.16, -0.14, 0);
    pelvis.add(hipPivot);
    const quadOuter = sculpt(cyl, 0.088, 0.52, 0.105, side * 0.02, -0.30, 0.01, 0, 0, side * 0.05);
    quadOuter.material = matFor('m-quads');
    const quadRectus = sculpt(cyl, 0.072, 0.50, 0.09, -side * 0.01, -0.29, 0.035);
    quadRectus.material = matFor('m-quads');
    const vmo = sculpt(sph, 0.062, 0.14, 0.072, -side * 0.035, -0.46, 0.05);
    vmo.material = matFor('m-quads');
    hipPivot.add(quadOuter, quadRectus, vmo);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.60, 0);
    hipPivot.add(kneePivot);
    const calf = sculpt(cyl, 0.072, 0.42, 0.082, 0, -0.24, -0.022);
    calf.material = matFor('m-calves');
    const shin = sculpt(cyl, 0.052, 0.54, 0.062, 0, -0.28, 0.012);
    shin.material = skinMat;
    const foot = sculpt(sph, 0.065, 0.048, 0.15, 0, -0.57, 0.065);
    foot.material = darkMat;
    kneePivot.add(calf, shin, foot);
    return { hip: hipPivot, knee: kneePivot };
  }

  const armL = makeArm(-1), armR = makeArm(1);
  const legL = makeLeg(-1), legR = makeLeg(1);

  if (eq === 'Chair') {
    const seat = sculpt(cyl, 0.42, 0.045, 0.42, 0, -0.22, -0.08);
    seat.material = darkMat;
    rig.add(seat);
  }
  const clock = new THREE.Clock();
  function animate() {
    animFrameId = requestAnimationFrame(animate);
    const speed = isSlowMo ? 1.8 : 3.6;
    const t = isPausedRest ? 0 : clock.getElapsedTime() * speed;
    const w = (Math.sin(t) + 1) * 0.5;
    glowMat.emissiveIntensity = 0.65 + w * 0.45;

    pelvis.position.set(0, -0.05, 0);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    rig.position.set(0, 0, 0);
    armL.sh.rotation.set(0, 0, -0.14); armR.sh.rotation.set(0, 0, 0.14);
    armL.el.rotation.set(-0.15, 0, 0); armR.el.rotation.set(-0.15, 0, 0);
    legL.hip.rotation.set(0, 0, 0); legR.hip.rotation.set(0, 0, 0);
    legL.knee.rotation.set(0, 0, 0); legR.knee.rotation.set(0, 0, 0);

    if (eq === 'Chair') {
      legL.hip.rotation.x = -1.45; legR.hip.rotation.x = -1.45;
      legL.knee.rotation.x = 1.45; legR.knee.rotation.x = 1.45;
    }

    if (mode === 'curl') {
      armL.sh.rotation.x = -0.12 * w; armR.sh.rotation.x = -0.12 * w;
      armL.el.rotation.x = -0.2 - w * 2.15; armR.el.rotation.x = -0.2 - w * 2.15;
    } else if (mode === 'press') {
      armL.sh.rotation.z = -0.45 - w * 2.15; armR.sh.rotation.z = 0.45 + w * 2.15;
      armL.el.rotation.z = 1.55 - w * 1.35; armR.el.rotation.z = -1.55 + w * 1.35;
    } else if (mode === 'squat') {
      pelvis.position.y = -0.05 - w * 0.48;
      pelvis.position.z = -w * 0.18;
      spine.rotation.x = w * 0.32;
      legL.hip.rotation.x = -w * 1.15; legR.hip.rotation.x = -w * 1.15;
      legL.knee.rotation.x = w * 1.95; legR.knee.rotation.x = w * 1.95;
      armL.sh.rotation.x = -w * 1.25; armR.sh.rotation.x = -w * 1.25;
    } else if (mode === 'row') {
      spine.rotation.x = 0.45;
      armL.sh.rotation.x = -0.5 + w * 1.15; armR.sh.rotation.x = -0.5 + w * 1.15;
      armL.el.rotation.x = -0.25 - w * 1.45; armR.el.rotation.x = -0.25 - w * 1.45;
    } else if (mode === 'plank') {
      rig.rotation.x = 1.28;
      rig.position.y = -0.25 - w * 0.22;
      armL.sh.rotation.x = -1.25 + w * 0.35; armR.sh.rotation.x = -1.25 + w * 0.35;
      armL.el.rotation.x = -0.15 - w * 1.35; armR.el.rotation.x = -0.15 - w * 1.35;
    } else if (mode === 'hipcircle') {
      pelvis.position.x = Math.sin(t) * 0.16;
      pelvis.position.z = Math.cos(t) * 0.10;
      spine.rotation.z = -Math.sin(t) * 0.16;
      armL.sh.rotation.z = -0.45; armR.sh.rotation.z = 0.45;
      armL.el.rotation.z = 0.75; armR.el.rotation.z = -0.75;
    } else if (mode === 'armcircle') {
      armL.sh.rotation.x = t; armR.sh.rotation.x = t;
      armL.sh.rotation.z = -0.25; armR.sh.rotation.z = 0.25;
    } else if (mode === 'march') {
      const mL = Math.max(0, Math.sin(t)), mR = Math.max(0, -Math.sin(t));
      legL.hip.rotation.x = -mL * 1.15; legL.knee.rotation.x = mL * 1.45;
      legR.hip.rotation.x = -mR * 1.15; legR.knee.rotation.x = mR * 1.45;
      armL.sh.rotation.x = mR * 0.65; armR.sh.rotation.x = mL * 0.65;
    } else if (mode === 'swing') {
      spine.rotation.x = (1 - w) * 0.65;
      pelvis.position.z = -(1 - w) * 0.16;
      armL.sh.rotation.x = -w * 1.55; armR.sh.rotation.x = -w * 1.55;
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
  const restDuration = !item.isMain ? 15 : selectedCat.weighted ? 60 : 30;
  secondsLeft = restDuration;

  document.getElementById('phase-badge').textContent = item.phase;
  document.getElementById('target-reps').textContent = item.isMain ? 'Rep 1 / 12' : 'Warmup 1 / 10';
  document.getElementById('ex-name').textContent = item.name;
  document.getElementById('ex-cue').textContent = '"' + item.cue + '"';
  document.getElementById('weight-panel').style.display = (selectedCat.weighted && item.isMain) ? 'flex' : 'none';

  speakText(item.name + '. ' + item.cue);

  const stage = document.querySelector('.visual-stage');
  stage.innerHTML = [
    '<div class="hud-row"><span class="hud-chip" id="live-status">▶ ACTIVE MOTION</span><span class="hud-chip">🔥 ' + caloriesBurned + ' KCAL</span><button class="mini-btn" style="padding:3px 8px;font-size:0.72rem;" onclick="toggleSpeed()">' + (isSlowMo ? '0.5x' : '1.0x') + '</button></div>',
    '<div id="athlete-3d-wrap"></div>',
    '<button class="btn" style="margin-top:8px;padding:11px;font-size:0.86rem;background:linear-gradient(90deg,#059669,#10b981);color:#fff;" onclick="finishAndSave()">✓ FINISH & SAVE PROGRESS NOW</button>'
  ].join('');

  build3DAthlete(document.getElementById('athlete-3d-wrap'), getMotionMode(item.name), item.muscles, selectedCat.equip);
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
  cancelAnimationFrame(animFrameId);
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
