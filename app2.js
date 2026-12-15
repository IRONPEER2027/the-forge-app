const PASS_DAYS = 30;
const DAY_MS = 86400000;
let selectedCat = CATEGORIES[0];
let playlist = [];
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
  if ((PASS_DAYS * DAY_MS) - elapsed <= 0) {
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
  if (rawCue && !/control the barbell/i.test(rawCue)) return rawCue.replace(/stop immediately if form breaks\.?/gi, '').trim();
  const n = name.toLowerCase();
  if (n.includes('squat') || n.includes('lunge')) return 'Brace your core, sit hips back with knees tracking over toes, and drive strongly through your heels.';
  if (n.includes('press') || n.includes('push')) return 'Keep shoulder blades packed, lower under full control, and press smoothly to lockout.';
  if (n.includes('row') || n.includes('pull')) return 'Keep spine flat, pull elbows back tightly, and squeeze your shoulder blades together at the top.';
  if (n.includes('curl')) return 'Pin elbows tightly to your sides and curl with controlled tension without swinging your torso.';
  if (n.includes('deadlift') || n.includes('hinge') || n.includes('swing')) return 'Hinge smoothly at the hips with a neutral spine and drive hips forward powerfully.';
  if (n.includes('plank') || n.includes('crunch') || n.includes('twist') || n.includes('abs')) return 'Keep ribs tucked down, brace your core tight, and breathe steadily through every rep.';
  return 'Maintain steady posture, control both directions of the movement, and focus on target muscle tension.';
}

const CAT_BANKS = {
  chair: [
    { name: 'Seated Knee Extensions', muscles: ['m-quads'] }, { name: 'Chair Sit-to-Stand Squats', muscles: ['m-quads', 'm-calves'] },
    { name: 'Seated Overhead Arm Press', muscles: ['m-shoulders', 'm-arms'] }, { name: 'Chair Edge Tricep Dips', muscles: ['m-arms', 'm-chest'] },
    { name: 'Seated Circular Hip & Torso Rolls', muscles: ['m-abs', 'm-sides'] }, { name: 'Seated Marching High Knees', muscles: ['m-quads', 'm-abs'] },
    { name: 'Seated Chest Squeeze Press', muscles: ['m-chest', 'm-arms'] }, { name: 'Seated Calf Heel Raises', muscles: ['m-calves'] },
    { name: 'Seated Scapular Back Rows', muscles: ['m-traps', 'm-sides'] }, { name: 'Seated Flutter Kicks', muscles: ['m-abs', 'm-quads'] },
    { name: 'Seated Lateral Arm Raises', muscles: ['m-shoulders'] }, { name: 'Seated Front Arm Raises', muscles: ['m-shoulders'] },
    { name: 'Seated Bicep Hammer Curls', muscles: ['m-arms'] }, { name: 'Seated Oblique Side Crunches', muscles: ['m-sides', 'm-abs'] },
    { name: 'Chair-Supported Split Squats', muscles: ['m-quads', 'm-calves'] }, { name: 'Seated Hip Abductor Leg Spreads', muscles: ['m-quads', 'm-sides'] },
    { name: 'Seated Straight-Leg Raises', muscles: ['m-quads', 'm-abs'] }, { name: 'Chair Incline Push-Ups', muscles: ['m-chest', 'm-shoulders', 'm-arms'] },
