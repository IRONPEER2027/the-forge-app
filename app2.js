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

function buildAnatomicalCanvas(wrap, mode, activeMuscles, eq) {
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#00d2ff';
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = 280, H = 300;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  wrap.innerHTML = '';
  wrap.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const isOn = (id) => activeMuscles.includes(id);

  function fillMuscle(drawFn, active, pulse) {
    ctx.save();
    drawFn();
    if (active) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14 + pulse * 10;
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.28 + pulse * 0.14) + ')';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(-45, 0, 45, 0);
      g.addColorStop(0, '#1e2430');
      g.addColorStop(0.5, '#3b4354');
      g.addColorStop(1, '#1e2430');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  function inkLines(lines, active) {
    ctx.save();
    ctx.strokeStyle = active ? 'rgba(7, 25, 48, 0.72)' : 'rgba(7, 10, 18, 0.72)';
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    lines.forEach(([x1, y1, cx, cy, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
    });
    ctx.restore();
  }
  const startTime = performance.now();
  function renderFrame(now) {
    animFrameId = requestAnimationFrame(renderFrame);
    const speed = isSlowMo ? 0.0022 : 0.0044;
    const t = isPausedRest ? 0 : (now - startTime) * speed;
    const w = (Math.sin(t) + 1) * 0.5;

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, 148);

    let hipY = 0, hipX = 0, torsoTilt = 0, bodyRot = 0;
    let shL = 0.22, shR = -0.22, elL = 0.18, elR = -0.18;
    let hipAngL = 0.05, hipAngR = -0.05, kneeL = -0.05, kneeR = 0.05;

    if (eq === 'Chair') {
      ctx.fillStyle = '#151c2c';
      ctx.fillRect(-46, 16, 92, 8);
      ctx.fillRect(-40, 24, 7, 92);
      ctx.fillRect(33, 24, 7, 92);
      hipAngL = -1.35; hipAngR = 1.35; kneeL = 1.35; kneeR = -1.35;
    }

    if (mode === 'curl') {
      shL = 0.16; shR = -0.16;
      elL = 0.15 + w * 2.15; elR = -0.15 - w * 2.15;
    } else if (mode === 'press') {
      shL = 0.55 + w * 1.95; shR = -0.55 - w * 1.95;
      elL = 1.65 - w * 1.45; elR = -1.65 + w * 1.45;
    } else if (mode === 'squat') {
      hipY = w * 32;
      hipAngL = 0.12 + w * 0.72; hipAngR = -0.12 - w * 0.72;
      kneeL = -0.12 - w * 0.72; kneeR = 0.12 + w * 0.72;
      shL = 0.35 + w * 0.65; shR = -0.35 - w * 0.65;
    } else if (mode === 'row') {
      hipY = 4 - w * 4;
      shL = 0.38 + w * 0.48; shR = -0.38 - w * 0.48;
      elL = 0.25 + w * 1.15; elR = -0.25 - w * 1.15;
    } else if (mode === 'plank') {
      bodyRot = 1.18; hipY = 12 + w * 16;
      shL = 1.25 - w * 0.35; shR = -1.25 + w * 0.35;
      elL = 0.2 + w * 1.25; elR = -0.2 - w * 1.25;
    } else if (mode === 'hipcircle') {
      hipX = Math.sin(t) * 9;
      torsoTilt = -Math.sin(t) * 0.14;
      shL = 0.48; shR = -0.48; elL = 0.75; elR = -0.75;
    } else if (mode === 'armcircle') {
      shL = t; shR = -t;
    } else if (mode === 'march') {
      const mL = Math.max(0, Math.sin(t)), mR = Math.max(0, -Math.sin(t));
      hipAngL = 0.06 + mL * 0.75; kneeL = -0.06 - mL * 0.85;
      hipAngR = -0.06 - mR * 0.75; kneeR = 0.06 + mR * 0.85;
    } else if (mode === 'swing') {
      hipY = (1 - w) * 10;
      shL = 0.22 + w * 1.35; shR = -0.22 - w * 1.35;
    }

    ctx.rotate(bodyRot);

    function drawLeg(s, hipA, kneeA) {
      ctx.save();
      ctx.translate(s * 17, 12 + hipY);
      ctx.rotate(hipA);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-s * 14, -4);
        ctx.bezierCurveTo(-s * 18, 22, -s * 15, 48, -s * 10, 64);
        ctx.lineTo(s * 10, 64);
        ctx.bezierCurveTo(s * 14, 46, s * 15, 20, s * 12, -4);
        ctx.closePath();
      }, isOn('m-quads'), w);
      inkLines([[-s * 4, 4, -s * 6, 32, -s * 3, 60], [s * 4, 8, s * 6, 36, s * 3, 60], [-s * 10, 38, -s * 4, 48, -s * 2, 60]], isOn('m-quads'));

      ctx.translate(0, 62);
      ctx.rotate(kneeA);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-s * 9, 0);
        ctx.bezierCurveTo(-s * 14, 18, -s * 11, 38, -s * 6, 62);
        ctx.lineTo(s * 6, 62);
        ctx.bezierCurveTo(s * 11, 38, s * 13, 18, s * 9, 0);
        ctx.closePath();
      }, isOn('m-calves'), w);
      inkLines([[0, 6, 0, 28, 0, 54], [-s * 6, 12, -s * 8, 26, -s * 4, 42]], isOn('m-calves'));
      ctx.fillStyle = '#090d16';
      ctx.beginPath(); ctx.ellipse(s * 2, 64, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    drawLeg(-1, hipAngL, kneeL);
    drawLeg(1, hipAngR, kneeR);

    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.fillStyle = '#090d16';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-31, -6); ctx.lineTo(31, -6); ctx.lineTo(33, 22); ctx.lineTo(3, 22); ctx.lineTo(0, 14); ctx.lineTo(-3, 22); ctx.lineTo(-33, 22);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.rotate(torsoTilt);

    fillMuscle(() => {
      ctx.beginPath();
      ctx.moveTo(-12, -134); ctx.bezierCurveTo(-13, -148, 13, -148, 12, -134);
      ctx.lineTo(10, -116); ctx.lineTo(15, -98); ctx.lineTo(-15, -98); ctx.lineTo(-10, -116);
      ctx.closePath();
    }, false, 0);
    inkLines([[-7, -116, -3, -104, 0, -98], [7, -116, 3, -104, 0, -98]], false);

    [-1, 1].forEach(s => {
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(s * 10, -114);
        ctx.quadraticCurveTo(s * 26, -106, s * 40, -95);
        ctx.lineTo(s * 26, -88);
        ctx.lineTo(0, -96);
        ctx.closePath();
      }, isOn('m-traps'), w);
      inkLines([[s * 14, -108, s * 24, -101, s * 34, -95]], isOn('m-traps'));

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(s * 34, -64);
        ctx.lineTo(s * 16, -52);
        ctx.lineTo(s * 16, -6);
        ctx.lineTo(s * 28, -8);
        ctx.quadraticCurveTo(s * 35, -34, s * 34, -64);
        ctx.closePath();
      }, isOn('m-sides'), w);
      inkLines([[s * 32, -56, s * 24, -50, s * 18, -46], [s * 31, -44, s * 24, -38, s * 18, -34], [s * 30, -32, s * 24, -26, s * 18, -22]], isOn('m-sides'));

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(s * 2, -93);
        ctx.quadraticCurveTo(s * 22, -94, s * 37, -89);
        ctx.bezierCurveTo(s * 40, -74, s * 36, -60, s * 24, -57);
        ctx.quadraticCurveTo(s * 10, -56, s * 2, -62);
        ctx.closePath();
      }, isOn('m-chest'), w);
      inkLines([[s * 4, -84, s * 20, -82, s * 35, -84], [s * 4, -75, s * 20, -72, s * 34, -75], [s * 4, -66, s * 18, -63, s * 30, -66]], isOn('m-chest'));
    });

    [-1, 1].forEach(s => {
      [[-55, -41], [-39, -24], [-22, -6]].forEach(([y1, y2], idx) => {
        fillMuscle(() => {
          ctx.beginPath();
          const wBot = idx === 2 ? 12 : 15;
          ctx.moveTo(s * 2, y1);
          ctx.quadraticCurveTo(s * 10, y1 - 2, s * 16, y1 + 2);
          ctx.lineTo(s * wBot, y2 - 2);
          ctx.quadraticCurveTo(s * 8, y2 + 2, s * 2, y2);
          ctx.closePath();
        }, isOn('m-abs'), w);
      });
    });

    function drawArm(s, shA, elA) {
      ctx.save();
      ctx.translate(s * 40, -86);
      ctx.rotate(shA);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-s * 6, -8);
        ctx.bezierCurveTo(s * 14, -10, s * 18, 12, s * 9, 26);
        ctx.lineTo(-s * 5, 22);
        ctx.closePath();
      }, isOn('m-shoulders'), w);
      inkLines([[s * 4, -4, s * 11, 8, s * 6, 22], [-s * 1, -2, s * 4, 10, s * 1, 22]], isOn('m-shoulders'));

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-s * 5, 20);
        ctx.lineTo(s * 9, 23);
        ctx.bezierCurveTo(s * 14, 36, s * 12, 50, s * 6, 58);
        ctx.lineTo(-s * 6, 58);
        ctx.bezierCurveTo(-s * 11, 46, -s * 10, 32, -s * 5, 20);
        ctx.closePath();
      }, isOn('m-arms'), w);
      inkLines([[s * 1, 24, s * 3, 40, s * 1, 55]], isOn('m-arms'));

      ctx.translate(0, 58);
      ctx.rotate(elA);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-s * 6, 0);
        ctx.lineTo(s * 6, 0);
        ctx.bezierCurveTo(s * 10, 14, s * 7, 32, s * 4, 48);
        ctx.lineTo(-s * 4, 48);
        ctx.bezierCurveTo(-s * 8, 32, -s * 9, 14, -s * 6, 0);
        ctx.closePath();
      }, isOn('m-arms'), w);
      inkLines([[0, 4, s * 1, 24, 0, 44]], isOn('m-arms'));

      ctx.fillStyle = '#2d3545';
      ctx.beginPath(); ctx.arc(0, 52, 5.5, 0, Math.PI * 2); ctx.fill();
      if (eq === 'Dumbbell' || eq === 'Barbell' || eq === 'Kettlebell') {
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-13, 50, 26, 4);
        ctx.fillStyle = accent; ctx.fillRect(-15, 45, 5, 14); ctx.fillRect(10, 45, 5, 14);
      }
      ctx.restore();
    }

    drawArm(-1, shL, elL);
    drawArm(1, shR, elR);
    ctx.restore();
    ctx.restore();
  }
  animFrameId = requestAnimationFrame(renderFrame);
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

  buildAnatomicalCanvas(document.getElementById('athlete-3d-wrap'), getMotionMode(item.name), item.muscles, selectedCat.equip);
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
