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
    const cleanDesc = (cat.desc || '').replace(/exercises/gi, 'workouts').replace(/exercise/gi, 'workout');
    const div = document.createElement('div');
    div.className = 'cat-box';
    div.innerHTML = '<div><div class="cat-title">' + cat.title + '</div><div class="cat-desc">' + cleanDesc + '</div></div><span style="color:var(--accent);font-weight:900;">→</span>';
    div.onclick = () => {
      checkPassStatus();
      selectedCat = cat;
      isUnlocked ? goScreen(3) : goScreen('pay');
    };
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
  { name: 'Pec Deck Chest Fly', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Keep slight elbow bend, sweep arms wide for a deep chest stretch, and squeeze pecs together.' },
  { name: 'Incline Barbell Bench Press', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Lie on the bench, lower the barbell smoothly to your upper chest, and press up strongly.' },
  { name: 'Decline Barbell Bench Press', muscles: new Array('m-chest', 'm-arms'), cue: 'Lower the barbell to your lower chest with elbows tucked and press back up strongly.' },
  { name: 'Close-Grip Barbell Bench Press', muscles: new Array('m-arms', 'm-chest'), cue: 'Grip barbell shoulder-width apart, lower to lower chest, and drive up locking out triceps.' },
  { name: 'Barbell Floor Press', muscles: new Array('m-chest', 'm-arms'), cue: 'Pause upper arms lightly on the pad/floor and press the barbell straight overhead.' },
  { name: 'Barbell Bent-Over Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Hinge forward with a flat back and pull the barbell straight into your lower ribs.' },
  { name: 'Underhand Yates Barbell Row', muscles: new Array('m-sides', 'm-arms'), cue: 'Use a supinated underhand grip and pull the barbell into your lower abdomen.' },
  { name: 'Pendlay Strict Barbell Row', muscles: new Array('m-sides', 'm-traps'), cue: 'Keep torso parallel to floor and row the barbell explosively into your mid-torso.' },
  { name: 'Dumbbell Tripod Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Brace one hand firmly on the bench in a tripod stance and row the dumbbell into your hip pocket.' },
  { name: 'Chest-Supported Seal Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Keep chest braced and pull elbows high squeezing shoulder blades together cleanly.' },
  { name: 'Seated Overhead Barbell Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Sit upright on the bench with core braced and press the barbell directly overhead.' },
  { name: 'Standing Military Barbell Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Brace glutes and abs tightly and press the barbell straight overhead without leaning back.' },
  { name: 'Barbell Push Press', muscles: new Array('m-shoulders', 'm-quads', 'm-arms'), cue: 'Dip knees slightly and drive through heels to press the barbell powerfully overhead.' },
  { name: 'Barbell Front Raise', muscles: new Array('m-shoulders'), cue: 'Stand tall with overhand grip and raise the barbell smoothly to shoulder height.' },
  { name: 'Barbell Upright Row', muscles: new Array('m-traps', 'm-shoulders'), cue: 'Pull the barbell straight up along torso leading with elbows to upper chest height.' },
  { name: 'Heavy Barbell Trap Shrug', muscles: new Array('m-traps'), cue: 'Elevate shoulders straight toward your ears, squeeze traps hard, and lower slowly.' },
  { name: 'Barbell High Back Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Rest the barbell across upper traps, sit back until thighs are parallel, and drive up.' },
  { name: 'Barbell Front Squat', muscles: new Array('m-quads', 'm-abs'), cue: 'Rack barbell across front deltoids with high elbows and squat deep with upright torso.' },
  { name: 'Barbell Sumo Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Take a wide stance with toes angled out, sink deep, and drive knees outward.' }
);

const GYM_WEIGHT_REPLACEMENTS_2 = new Array(
  { name: 'Barbell Pause Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Pause for 2 full seconds at the bottom of the squat before driving up strongly.' },
  { name: 'Barbell Box Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Sit hips back onto the bench under control and drive explosively back to standing.' },
  { name: 'Barbell Reverse Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step backward into a deep 90-degree lunge with barbell across traps and drive up.' },
  { name: 'Barbell Forward Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step forward with control, lower back knee near floor, and push back to start.' },
  { name: 'Barbell Split Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Maintain a split stance and drop hips straight down before pressing through front heel.' },
  { name: 'Barbell Romanian Deadlift', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep knees softly bent, hinge at hips lowering bar down shins, and drive hips forward.' },
  { name: 'Barbell Conventional Deadlift', muscles: new Array('m-quads', 'm-sides', 'm-traps'), cue: 'Keep spine flat, push floor away with legs, and lock hips out smoothly at the top.' },
  { name: 'Barbell Stiff-Leg Deadlift', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep legs nearly straight and hinge deeply at the hips for maximum hamstring tension.' },
  { name: 'Barbell Good Morning', muscles: new Array('m-quads', 'm-sides'), cue: 'With barbell across upper traps, hinge hips straight back keeping spine neutral.' },
  { name: 'Barbell Bicep Curl', muscles: new Array('m-arms'), cue: 'Pin elbows tightly to your sides and curl the barbell smoothly up to shoulder height.' },
  { name: 'Wide-Grip Barbell Curl', muscles: new Array('m-arms'), cue: 'Grip barbell wider than shoulders to target the inner short head of the biceps.' },
  { name: 'Close-Grip Barbell Curl', muscles: new Array('m-arms'), cue: 'Grip barbell inside shoulder width to emphasize the outer long head of the biceps.' },
  { name: 'Reverse-Grip Barbell Curl', muscles: new Array('m-arms'), cue: 'Use an overhand pronated grip to target brachialis and upper forearms.' },
  { name: 'Barbell Drag Curl', muscles: new Array('m-arms'), cue: 'Drive elbows straight backward dragging the barbell up along your torso.' },
  { name: 'Barbell Skullcrushers', muscles: new Array('m-arms'), cue: 'Lie flat on the bench, keep upper arms vertical, lower bar toward forehead, and extend.' },
  { name: 'Seated Overhead Barbell Extension', muscles: new Array('m-arms'), cue: 'Sit upright on the bench and lower the barbell behind head before extending elbows.' },
  { name: 'Barbell Standing Calf Raise', muscles: new Array('m-calves'), cue: 'Press high onto the balls of your feet with barbell on traps and pause at the top.' },
  { name: 'Seated Barbell Calf Raise', muscles: new Array('m-calves'), cue: 'Rest barbell across lower thighs while seated and press onto toes for peak squeeze.' },
  { name: 'Barbell Wrist Curl', muscles: new Array('m-arms'), cue: 'Rest forearms on bench/thighs and curl wrists upward for dense forearm strength.' },
  { name: 'Barbell Zottman Curl', muscles: new Array('m-arms'), cue: 'Curl palms up, rotate palms downward at the top, and lower slowly for full arm growth.' },
  { name: 'Barbell Meadow Landmine Row', muscles: new Array('m-sides', 'm-traps'), cue: 'Stand perpendicular and pull elbow high into your upper back with strict control.' },
  { name: 'Barbell Spider Curl', muscles: new Array('m-arms'), cue: 'Keep upper arms perpendicular to floor and curl smoothly for intense bicep isolation.' },
  { name: 'Barbell Guillotine Press', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Lower barbell with wide elbows toward upper chest and press back up under control.' },
  { name: 'Barbell Hack Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Hold barbell behind legs, keep chest upright, and drive through heels to stand.' },
  { name: 'Barbell Jefferson Deadlift', muscles: new Array('m-quads', 'm-abs'), cue: 'Straddle the bar with staggered stance, keep torso upright, and stand tall.' }
);
const PUSH_ONLY_POOL = new Array(
  { name: 'Pec Deck Chest Fly', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Keep slight elbow bend, sweep arms wide for a deep chest stretch, and squeeze pecs together.' },
  { name: 'Wide-Grip Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Place hands wider than shoulders, lower chest to floor with tight core, and press up.' },
  { name: 'Diamond Tricep Push-Up', muscles: new Array('m-arms', 'm-chest'), cue: 'Form a diamond under chest, lower smoothly, and press up locking out triceps.' },
  { name: 'Pike Shoulder Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Hike hips high into an inverted V, lower head toward floor, and press back up.' },
  { name: 'Incline Bench Push-Up', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Place hands on an elevated bench, lower chest to edge, and drive back to lockout.' },
  { name: 'Decline Feet-Elevated Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Elevate feet on a bench, lower upper chest toward floor, and press up explosively.' },
  { name: 'Bench Tricep Dips', muscles: new Array('m-arms', 'm-shoulders'), cue: 'Grip bench edge behind hips, lower elbows to 90 degrees, and press back up strongly.' },
  { name: 'Close-Grip Chest Press', muscles: new Array('m-chest', 'm-arms'), cue: 'Keep elbows tucked close to ribs and press straight up focusing on inner chest.' },
  { name: 'Lateral Shoulder Raise', muscles: new Array('m-shoulders'), cue: 'Keep slight elbow bend and raise arms out to sides until level with shoulders.' },
  { name: 'Front Deltoid Raise', muscles: new Array('m-shoulders'), cue: 'Raise arms straight forward to shoulder height with steady control.' },
  { name: 'Overhead Tricep Extension', muscles: new Array('m-arms'), cue: 'Keep elbows pointed forward near ears and extend forearms fully overhead.' },
  { name: 'Tempo Slow Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Lower chest for a full 3-second count and drive explosively back to the top.' },
  { name: 'Staggered-Hand Push-Up', muscles: new Array('m-chest', 'm-arms'), cue: 'Place one hand slightly forward and one back, pressing evenly through both sides.' },
  { name: 'Archer Wide Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Shift weight toward one pressing arm while keeping the opposite arm extended.' },
  { name: 'Hindu Dive-Bomber Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Swoop chest low along the floor into an upward press and reverse smoothly.' },
  { name: 'Sphinx Tricep Press-Up', muscles: new Array('m-arms', 'm-abs'), cue: 'From forearm plank, press through palms to full elbow extension and lower slowly.' },
  { name: 'Arnold Shoulder Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Start with palms facing chest and rotate wrists outward as you press overhead.' },
  { name: 'Pseudo Planche Lean Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-arms'), cue: 'Lean shoulders slightly forward over wrists and press up with strict control.' },
  { name: 'Knuckle Neutral Push-Up', muscles: new Array('m-chest', 'm-arms'), cue: 'Keep wrists straight on fists, lower chest smoothly, and press up strongly.' },
  { name: '1.5-Rep Bottom Push-Up', muscles: new Array('m-chest', 'm-arms'), cue: 'Lower chest to floor, press halfway up, drop back down, and lock out fully.' },
  { name: 'Hand-Release Dead-Stop Push-Up', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Lower chest completely to floor, lift hands briefly, and press up explosively.' },
  { name: 'Wall Handstand Shoulder Press', muscles: new Array('m-shoulders', 'm-traps', 'm-arms'), cue: 'Brace core tightly and press vertically through shoulders to full extension.' },
  { name: 'T-Rotation Side Plank Push-Up', muscles: new Array('m-chest', 'm-shoulders', 'm-abs'), cue: 'Perform a crisp push-up then rotate one arm straight toward the ceiling.' },
  { name: 'Spiderman Knee-Drive Push-Up', muscles: new Array('m-chest', 'm-abs', 'm-arms'), cue: 'Bring knee toward elbow at the bottom of each push-up and press back up.' },
  { name: 'Scapular Serratus Push-Up', muscles: new Array('m-chest', 'm-shoulders'), cue: 'Keep elbows straight and protract shoulder blades apart at the top of each rep.' }
);

const PULL_ONLY_POOL = new Array(
  { name: 'Dumbbell Tripod Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Brace one hand firmly on a bench in a tripod stance, keep spine flat, and pull dumbbell into your hip pocket.' },
  { name: 'Bent-Over Back Row', muscles: new Array('m-sides', 'm-traps', 'm-arms'), cue: 'Hinge forward with flat spine and pull elbows back toward ribs squeezing shoulder blades.' },
  { name: 'Wide-Grip Rear Delt Row', muscles: new Array('m-shoulders', 'm-traps', 'm-sides'), cue: 'Pull elbows wide at shoulder height to target upper back and rear deltoids.' },
  { name: 'Underhand Supinated Row', muscles: new Array('m-sides', 'm-arms'), cue: 'Use an underhand grip and drive elbows past your torso to engage lats and biceps.' },
  { name: 'Standing Bicep Curl', muscles: new Array('m-arms'), cue: 'Pin elbows to sides and curl smoothly up, squeezing biceps hard at the top.' },
  { name: 'Hammer Neutral Curl', muscles: new Array('m-arms'), cue: 'Keep palms facing inward and curl up with control to target brachialis and forearms.' },
  { name: 'High Trap Upright Row', muscles: new Array('m-traps', 'm-shoulders'), cue: 'Lead with your elbows and pull straight up along torso to upper chest height.' },
  { name: 'Heavy Trap Shrug Hold', muscles: new Array('m-traps'), cue: 'Elevate shoulders straight toward ears, hold for a 2-second squeeze, and lower slowly.' },
  { name: 'Reverse Rear-Delt Fly', muscles: new Array('m-shoulders', 'm-traps'), cue: 'Hinge at hips with soft knees and sweep arms wide apart squeezing upper back.' },
  { name: 'Face Pull External Rotation', muscles: new Array('m-shoulders', 'm-traps'), cue: 'Pull toward forehead while driving thumbs backward to strengthen rear delts and traps.' },
  { name: 'Single-Arm Lat Row', muscles: new Array('m-sides', 'm-arms'), cue: 'Brace core and pull elbow tight along your side into your hip pocket.' },
  { name: 'Concentration Peak Curl', muscles: new Array('m-arms'), cue: 'Keep upper arm locked still and curl smoothly for maximum bicep peak contraction.' },
  { name: 'Reverse Forearm Curl', muscles: new Array('m-arms'), cue: 'Curl with palms facing downward to build dense brachioradialis and forearm strength.' },
  { name: 'Chest-Supported Seal Row', muscles: new Array('m-sides', 'm-traps'), cue: 'Keep torso supported and row elbows high squeezing mid-back muscles.' },
  { name: 'Zottman Rotation Curl', muscles: new Array('m-arms'), cue: 'Curl palms up, rotate palms down at peak contraction, and lower slowly.' },
  { name: 'Meadows High-Elbow Row', muscles: new Array('m-sides', 'm-shoulders', 'm-traps'), cue: 'Pull elbow wide and high to target upper lats, rhomboids, and rear delts.' },
  { name: 'Prone Floor W-Raise Pull', muscles: new Array('m-traps', 'm-shoulders'), cue: 'Squeeze shoulder blades together pulling elbows into a tight W position.' },
  { name: 'Towel Isometric Doorway Row', muscles: new Array('m-sides', 'm-arms'), cue: 'Lean back with straight spine and row chest toward hands with peak back squeeze.' },
  { name: 'Cross-Body Hammer Curl', muscles: new Array('m-arms'), cue: 'Curl across torso toward opposite shoulder to build thick brachialis peak.' },
  { name: 'Drag Back-Sliding Curl', muscles: new Array('m-arms'), cue: 'Pull elbows behind ribs keeping hands tight to torso for pure bicep tension.' },
  { name: 'Incline Bench Spider Curl', muscles: new Array('m-arms'), cue: 'Hang arms vertically and curl smoothly without swinging shoulders.' },
  { name: '21s Partial-to-Full Curl', muscles: new Array('m-arms'), cue: 'Perform bottom-half, top-half, and full-range curls with strict elbow control.' },
  { name: 'Prone Y-T-I Rear Delt Raise', muscles: new Array('m-traps', 'm-shoulders'), cue: 'Lift arms with thumbs up squeezing lower traps and posterior deltoids.' },
  { name: 'Renegade Plank Alternating Row', muscles: new Array('m-sides', 'm-abs', 'm-arms'), cue: 'Brace hips square to floor and row one elbow high into ribs each rep.' },
  { name: 'Kayak Straight-Arm Lat Sweep', muscles: new Array('m-sides', 'm-abs'), cue: 'Keep arms long and sweep downward toward hips engaging lats deeply.' }
);
const LEGS_ONLY_POOL = new Array(
  { name: 'Deep Bodyweight Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Sit hips back and down until thighs are parallel, keep chest proud, and drive through heels.' },
  { name: 'Sumo Wide-Stance Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Take a wide stance with toes angled out, sink deep, and drive knees outward as you stand.' },
  { name: 'Alternating Forward Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step forward, lower back knee toward floor with upright torso, and push back to start.' },
  { name: 'Reverse Step-Back Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step backward into a deep 90-degree lunge and drive through your front heel to stand.' },
  { name: 'Bulgarian Split Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Rest rear foot on bench behind you, drop hips straight down, and press through front leg.' },
  { name: 'Romanian Hip-Hinge Deadlift', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep knees softly bent, push hips straight back feeling hamstring stretch, and stand tall.' },
  { name: 'Narrow-Stance Quad Squat', muscles: new Array('m-quads'), cue: 'Keep feet hip-width apart and sit straight down to isolate the front quadriceps.' },
  { name: 'Pulse Squat Hold', muscles: new Array('m-quads', 'm-calves'), cue: 'Lower into bottom squat position, pulse smoothly for 2 seconds, and drive up.' },
  { name: 'Standing Calf Raise', muscles: new Array('m-calves'), cue: 'Press high onto the balls of your feet, pause at peak contraction, and lower heels slowly.' },
  { name: 'Single-Leg Balance Calf Raise', muscles: new Array('m-calves'), cue: 'Press onto the toes of one foot for maximum calf isolation with full range of motion.' },
  { name: 'Tempo 3-Second Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Lower into a deep squat for 3 full seconds and drive powerfully back to standing.' },
  { name: 'Side Lateral Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step wide to the side, sit back into hip keeping trailing leg straight, and push back.' },
  { name: 'Curtsy Crossover Lunge', muscles: new Array('m-quads', 'm-calves'), cue: 'Step one foot diagonally behind the other, drop knee low, and press back up.' },
  { name: 'Box Bench Touch Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Sit hips back to lightly tap the bench surface and drive explosively upward.' },
  { name: '1.5-Rep Bottom Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Squat all the way down, rise halfway, drop back to bottom, and stand all the way up.' },
  { name: 'Seated Calf Raise Squeeze', muscles: new Array('m-calves'), cue: 'Sit tall with knees at 90 degrees and drive heels high for soleus calf isolation.' },
  { name: 'Single-Leg Glute Hip Bridge', muscles: new Array('m-quads', 'm-abs'), cue: 'Drive through planted heel lifting hips high and squeezing glutes and hamstrings.' },
  { name: 'Walk-Out Hamstring Bridge', muscles: new Array('m-quads'), cue: 'Walk heels out in small steps keeping hips elevated for intense hamstring tension.' },
  { name: 'Sissy Heel-Elevated Squat', muscles: new Array('m-quads'), cue: 'Keep knees tracking forward over toes and lower smoothly for deep quad stretch.' },
  { name: 'Step-Up Knee Drive', muscles: new Array('m-quads', 'm-calves'), cue: 'Step firmly onto bench and drive opposite knee high with full hip extension.' },
  { name: 'Cossack Deep Side Squat', muscles: new Array('m-quads', 'm-calves'), cue: 'Shift hips deep onto one heel while keeping the opposite leg straight and toes up.' },
  { name: 'Wall Sit Isometric Hold', muscles: new Array('m-quads'), cue: 'Keep knees bent at 90 degrees with back flat and hold steady tension in quads.' },
  { name: 'Frog Pump Glute Squeeze', muscles: new Array('m-quads'), cue: 'Press soles of feet together and drive hips upward for peak glute activation.' },
  { name: 'Donkey Bent-Over Calf Raise', muscles: new Array('m-calves'), cue: 'Hinge at hips and press high onto toes for maximum gastrocnemius calf stretch.' },
  { name: 'Good Morning Hip Hinge', muscles: new Array('m-quads', 'm-sides'), cue: 'Keep spine neutral and push hips straight back feeling hamstrings load deeply.' }
);

const CORE_ONLY_POOL = new Array(
  { name: 'Forearm Plank Hold', muscles: new Array('m-abs', 'm-sides'), cue: 'Keep elbows under shoulders, body in a rigid straight line, and brace abs tightly.' },
  { name: 'Dead Bug Core Stabilizer', muscles: new Array('m-abs'), cue: 'Press lower back flat into floor while extending opposite arm and leg slowly.' },
  { name: 'Bicycle Oblique Crunch', muscles: new Array('m-abs', 'm-sides'), cue: 'Rotate opposite shoulder toward raised knee with slow, controlled core contraction.' },
  { name: 'Lying Leg Raise', muscles: new Array('m-abs'), cue: 'Keep legs straight and lower heels slowly toward floor without arching lower back.' },
  { name: 'Flutter Kick Lower-Ab Hold', muscles: new Array('m-abs'), cue: 'Keep shoulders lifted slightly and flutter straight legs in tight controlled beats.' },
  { name: 'Hollow Body Rock Hold', muscles: new Array('m-abs'), cue: 'Tuck ribs down, press lower spine into floor, and hold hollow core tension.' },
  { name: 'Slow Mountain Climber', muscles: new Array('m-abs', 'm-shoulders'), cue: 'Drive knees smoothly toward chest while keeping hips level and core locked.' },
  { name: 'Side Plank Hip Dip', muscles: new Array('m-sides', 'm-abs'), cue: 'Stack feet on side forearm, lower hip slightly, and drive back up squeezing obliques.' },
  { name: 'Reverse Crunch Pelvic Tilt', muscles: new Array('m-abs'), cue: 'Curl hips off the floor bringing knees toward chest with pure lower-ab control.' },
  { name: 'Seated Russian Twist', muscles: new Array('m-sides', 'm-abs'), cue: 'Lean back slightly with proud chest and rotate torso smoothly side to side.' },
  { name: 'Bird-Dog Anti-Rotation', muscles: new Array('m-abs', 'm-sides'), cue: 'Extend opposite arm and leg smoothly while keeping hips completely square.' },
  { name: 'V-Up Jackknife Crunch', muscles: new Array('m-abs'), cue: 'Lift torso and straight legs simultaneously reaching hands toward ankles.' },
  { name: 'Plank Shoulder Tap', muscles: new Array('m-abs', 'm-shoulders'), cue: 'Tap opposite shoulder slowly without letting hips sway side to side.' },
  { name: 'Toe-Touch Vertical Crunch', muscles: new Array('m-abs'), cue: 'Keep legs vertical and curl shoulder blades off floor reaching toward toes.' },
  { name: 'Heel-Tap Oblique Reach', muscles: new Array('m-sides', 'm-abs'), cue: 'Crunch upper back slightly and reach side to side tapping each heel.' },
  { name: 'Bear Crawl Hover Hold', muscles: new Array('m-abs', 'm-quads'), cue: 'Hover knees one inch off the floor with flat spine and braced core.' },
  { name: 'Plank Body Saw Glide', muscles: new Array('m-abs', 'm-shoulders'), cue: 'Shift body slightly forward and backward on forearms maintaining tight abs.' },
  { name: 'Scissor Crossover Kicks', muscles: new Array('m-abs'), cue: 'Cross straight legs over and under smoothly while keeping lower back pressed down.' },
  { name: 'Boat Pose Isometric Hold', muscles: new Array('m-abs'), cue: 'Balance on sit-bones with chest lifted and knees bent or extended.' },
  { name: 'Standing Side Oblique Crunch', muscles: new Array('m-sides', 'm-abs'), cue: 'Drive knee up toward elbow crunching side waist cleanly on every rep.' }
);
function buildSmartCue(name, rawCue) {
  const n = name.toLowerCase();
  if (rawCue && !/control the barbell/i.test(rawCue)) {
    return rawCue.replace(/stop immediately if form breaks\.?/gi, '').trim();
  }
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

function adaptNameForEquip(name, catEq, isNoEquip) {
  if (/tripod/i.test(name)) return isNoEquip ? 'Single-Arm Staggered Back Row' : 'Dumbbell Tripod Row';
  if (/pec deck/i.test(name)) return isNoEquip ? 'Wide-Arm Chest Squeeze Fly' : 'Pec Deck Chest Fly';
  if (isNoEquip) return name.replace(/Barbell |Dumbbell |Kettlebell /gi, 'Bodyweight ');
  if (catEq === 'Dumbbell') return name.replace(/Barbell/gi, 'Dumbbell');
  if (catEq === 'Kettlebell') return name.replace(/Barbell/gi, 'Kettlebell');
  return name;
}

function startSession() {
  const rawSet = EXERCISES_DB[selectedCat.id] || EXERCISES_DB.bodyweight;
  const catEq = getCatEquipMode();
  const catTitle = (selectedCat.title || '').toLowerCase();
  const catId = (selectedCat.id || '').toLowerCase();
  const isNoEquip = catId.includes('noeq') || catTitle.includes('no equipment') || catEq === 'Bodyweight';
  const isWithEquip = catId.includes('witheq') || catTitle.includes('with equipment') || catEq === 'Barbell' || catEq === 'Dumbbell' || catEq === 'Kettlebell';
  const isPushCat = catId.includes('push') || catTitle.includes('push');
  const isPullCat = catId.includes('pull') || catTitle.includes('pull');
  const isLegsCat = catId.includes('leg') || catTitle.includes('leg');
  const isCoreCat = catId.includes('core') || catTitle.includes('core') || catTitle.includes('abs');
  const isWarmupOnly = Boolean(selectedCat.isWarmupCat) || catId.includes('warm') || catTitle.includes('warm') || catTitle.includes('mobility');

  const FULL_GYM_POOL = GYM_WEIGHT_REPLACEMENTS.concat(GYM_WEIGHT_REPLACEMENTS_2);
  const BODYWEIGHT_ALL_POOL = PUSH_ONLY_POOL.concat(PULL_ONLY_POOL, LEGS_ONLY_POOL, CORE_ONLY_POOL);
  const usedNames = new Set();
  const chosenSet = new Array();

  function pickUnique(pool) {
    for (let i = 0; i < pool.length; i++) {
      const candidate = pool[i];
      const adaptedName = adaptNameForEquip(candidate.name, catEq, isNoEquip);
      const key = adaptedName.toLowerCase().trim();
      if (!usedNames.has(key)) {
        usedNames.add(key);
        return { ...candidate, name: adaptedName };
      }
    }
    return null;
  }

  function isValidForCategory(name) {
    const n = name.toLowerCase();
    if (isNoEquip && /barbell|dumbbell|kettlebell|band|cable|machine|pec deck/i.test(n)) return false;
    if (isWithEquip && !isPushCat && !isPullCat && !isLegsCat && !isCoreCat && /push-up|push up|plank|burpee|inchworm|mountain climber|jumping jack|bodyweight/i.test(n)) return false;
    if (catEq === 'Dumbbell' && /barbell|kettlebell|band|push-up|plank|burpee/i.test(n)) return false;
    if (catEq === 'Kettlebell' && /barbell|dumbbell|band|push-up|plank|burpee/i.test(n)) return false;
    if (catEq === 'Barbell' && /dumbbell|kettlebell|band|push-up|plank|burpee/i.test(n)) return false;
    if (isPushCat && /squat|lunge|calf|calves|deadlift|rdl|good morning|row|pull|curl|shrug|hamstring|glute|step-up|bridge|twist|crunch/i.test(n)) return false;
    if (isPullCat && /push-up|push up|bench press|chest press|floor press|dip|squat|lunge|calf|overhead press|shoulder press|skullcrusher|tricep|front raise|lateral|twist|crunch/i.test(n)) return false;
    if (isLegsCat && /curl|press|push-up|push up|row|pull|dip|fly|raise|shrug|tricep|bicep|skullcrusher|plank|crunch|twist|halo|windmill/i.test(n)) return false;
    if (isCoreCat && /squat|lunge|calf|deadlift|bench press|curl|row|dip|pull-up|shrug|press/i.test(n)) return false;
    return true;
  }

  function getCategoryPool() {
    if (isCoreCat) return CORE_ONLY_POOL;
    if (isLegsCat) return isNoEquip ? LEGS_ONLY_POOL : FULL_GYM_POOL.filter(x => /squat|lunge|deadlift|calf|good morning/i.test(x.name)).concat(LEGS_ONLY_POOL);
    if (isPushCat) return isNoEquip ? PUSH_ONLY_POOL : PUSH_ONLY_POOL.concat(FULL_GYM_POOL.filter(x => /bench|press|skullcrusher|fly/i.test(x.name)));
    if (isPullCat) return isNoEquip ? PULL_ONLY_POOL : PULL_ONLY_POOL.concat(FULL_GYM_POOL.filter(x => /row|curl|shrug|tripod/i.test(x.name)));
    if (isWithEquip) return FULL_GYM_POOL;
    return BODYWEIGHT_ALL_POOL;
  }

  if (isPullCat) {
    const tripod = pickUnique(PULL_ONLY_POOL);
    if (tripod) chosenSet.push(tripod);
  }
  if (isPushCat || catEq === 'Barbell' || catEq === 'Dumbbell') {
    const pecDeck = pickUnique(PUSH_ONLY_POOL);
    if (pecDeck && (isPushCat || pecDeck.name === 'Pec Deck Chest Fly')) chosenSet.push(pecDeck);
  }

  const catPool = getCategoryPool();
  rawSet.forEach(m => {
    if (chosenSet.length >= 40) return;
    let item = isValidForCategory(m.name) ? { ...m, name: adaptNameForEquip(m.name, catEq, isNoEquip) } : pickUnique(catPool);
    if (!item || usedNames.has(item.name.toLowerCase().trim())) {
      item = pickUnique(catPool) || pickUnique(isNoEquip ? BODYWEIGHT_ALL_POOL : FULL_GYM_POOL);
    }
    if (item && !usedNames.has(item.name.toLowerCase().trim())) {
      usedNames.add(item.name.toLowerCase().trim());
      chosenSet.push(item);
    }
  });

  while (chosenSet.length < 40) {
    const filler = pickUnique(catPool) || pickUnique(isNoEquip ? BODYWEIGHT_ALL_POOL : FULL_GYM_POOL);
    if (!filler) break;
    chosenSet.push(filler);
  }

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
  currentIdx = 0;
  totalLoggedKg = 0;
  caloriesBurned = 0;
  completedCount = 0;
  goScreen(4);
  renderStep();
}

function getMotionMode(name) {
  const n = name.toLowerCase();
  if (n.includes('tripod')) return 'tripod';
  if (n.includes('bench press') || n.includes('chest press') || n.includes('floor press') || n.includes('skullcrusher')) return 'bench';
  if (n.includes('pec deck') || n.includes('pull-apart') || n.includes('face pull') || n.includes('reverse fly') || n.includes('chest fly')) return 'pullapart';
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
  if (id.includes('noeq') || t.includes('no equipment')) return 'Bodyweight';
  if (id === 'bands' || t.includes('band')) return 'Bands';
  if (id === 'kettlebell' || t.includes('kettlebell')) return 'Kettlebell';
  if (id === 'dumbbell' || t.includes('dumbbell')) return 'Dumbbell';
  if (id === 'barbell' || id === 'gym' || t.includes('barbell') || t.includes('gym') || id.includes('witheq') || t.includes('with equipment')) return 'Barbell';
  if (id === 'chair' || t.includes('chair')) return 'Chair';
  return 'Bodyweight';
}

function buildAnatomicalCanvas(wrap, mode, activeMuscles, eq, exName, isMainStep) {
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
  const realEq = getCatEquipMode();
  const lowerName = (exName || '').toLowerCase();
  const isFloorBodyweight = mode === 'plank' || lowerName.includes('push-up') || lowerName.includes('push up') || lowerName.includes('plank') || lowerName.includes('burpee');
  const isSeated = !isFloorBodyweight && (realEq === 'Chair' || lowerName.includes('seated'));
  const isBandEx = !isFloorBodyweight && isMainStep && (realEq === 'Bands' || lowerName.includes('band'));
  const isDBEx = !isFloorBodyweight && !isBandEx && isMainStep && (realEq === 'Dumbbell' || lowerName.includes('dumbbell') || lowerName.includes('tripod'));
  const isKBEx = !isFloorBodyweight && !isBandEx && !isDBEx && isMainStep && (realEq === 'Kettlebell' || lowerName.includes('kettlebell'));
  const isBarbellEx = !isFloorBodyweight && !isBandEx && !isDBEx && !isKBEx && isMainStep && (realEq === 'Barbell' || lowerName.includes('barbell') || lowerName.includes('bench press') || lowerName.includes('deadlift'));

  function fillMuscle(drawFn, active, pulse) {
    ctx.save();
    drawFn();
    if (active) {
      ctx.shadowColor = accent;
      ctx.shadowBlur = 18 + pulse * 12;
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.shadowBlur = 0;
      const hi = ctx.createRadialGradient(0, -30, 3, 0, -30, 75);
      hi.addColorStop(0, 'rgba(255, 255, 255, ' + (0.58 + pulse * 0.18) + ')');
      hi.addColorStop(1, 'rgba(255, 255, 255, 0.08)');
      ctx.fillStyle = hi;
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      const g = ctx.createLinearGradient(-46, 0, 46, 0);
      g.addColorStop(0, '#2c323d');
      g.addColorStop(0.5, '#525b6b');
      g.addColorStop(1, '#2c323d');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = '#07090e';
      ctx.lineWidth = 1.85;
      ctx.stroke();
    }
    ctx.restore();
  }

  function inkLines(lines, active) {
    ctx.save();
    ctx.strokeStyle = active ? 'rgba(6, 24, 52, 0.8)' : 'rgba(7, 9, 14, 0.85)';
    ctx.lineWidth = 1.1;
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
    const handPts = new Array();

    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, 146);

    if (mode === 'tripod') {
      ctx.fillStyle = '#090c12';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-102, 22, 108, 10);
      ctx.strokeRect(-102, 22, 108, 10);
      ctx.fillRect(-90, 32, 9, 68);
      ctx.strokeRect(-90, 32, 9, 68);
      ctx.fillRect(-12, 32, 9, 68);
      ctx.strokeRect(-12, 32, 9, 68);

      fillMuscle(() => {
        ctx.beginPath(); ctx.arc(-48, -42, 12, 0, Math.PI * 2);
      }, false, 0);

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-36, -38);
        ctx.quadraticCurveTo(4, -34, 42, -8);
        ctx.lineTo(36, 12);
        ctx.quadraticCurveTo(-2, -8, -40, -16);
        ctx.closePath();
      }, isOn('m-sides') || isOn('m-traps'), w);
      inkLines(new Array(
        new Array(-30, -30, 0, -24, 34, -4),
        new Array(-32, -22, -2, -16, 32, 4)
      ), isOn('m-sides') || isOn('m-traps'));

      ctx.fillStyle = '#090c12';
      ctx.strokeStyle = '#07090e';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.rect(34, -8, 22, 24); ctx.fill(); ctx.stroke();

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(42, 14); ctx.lineTo(56, 14); ctx.lineTo(66, 54); ctx.lineTo(52, 54); ctx.closePath();
      }, isOn('m-quads'), w);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(52, 54); ctx.lineTo(66, 54); ctx.lineTo(72, 92); ctx.lineTo(58, 92); ctx.closePath();
      }, isOn('m-calves'), w);
      ctx.fillStyle = '#181e29'; ctx.strokeStyle = '#07090e';
      ctx.beginPath(); ctx.roundRect(56, 90, 26, 10, 3); ctx.fill(); ctx.stroke();

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-42, -26); ctx.lineTo(-32, -26); ctx.lineTo(-38, 20); ctx.lineTo(-48, 20); ctx.closePath();
      }, false, 0);

      const pullY = 48 - w * 44;
      fillMuscle(() => {
        ctx.beginPath(); ctx.arc(-18, -24, 11, 0, Math.PI * 2);
      }, isOn('m-shoulders'), w);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-24, -22); ctx.lineTo(-10, -22); ctx.lineTo(-6, pullY); ctx.lineTo(-20, pullY); ctx.closePath();
      }, isOn('m-arms'), w);

      ctx.fillStyle = '#2c323d'; ctx.strokeStyle = '#07090e';
      ctx.beginPath(); ctx.arc(-13, pullY + 2, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-26, pullY, 26, 4);
      ctx.fillStyle = accent; ctx.fillRect(-29, pullY - 6, 5, 16); ctx.fillRect(-2, pullY - 6, 5, 16);

      ctx.restore();
      return;
    }

    if (mode === 'bench') {
      ctx.fillStyle = '#090c12';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-108, 22, 165, 10);
      ctx.strokeRect(-108, 22, 165, 10);
      ctx.fillRect(-90, 32, 10, 68);
      ctx.strokeRect(-90, 32, 10, 68);
      ctx.fillRect(32, 32, 10, 68);
      ctx.strokeRect(32, 32, 10, 68);

      fillMuscle(() => {
        ctx.beginPath(); ctx.arc(-92, 6, 13, 0, Math.PI * 2);
      }, false, 0);

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-78, 2);
        ctx.quadraticCurveTo(-45, -16, -8, -4);
        ctx.lineTo(12, 2);
        ctx.lineTo(12, 21);
        ctx.lineTo(-78, 21);
        ctx.closePath();
      }, isOn('m-chest') || isOn('m-abs'), w);
      inkLines(new Array(
        new Array(-72, 6, -48, -6, -24, 6),
        new Array(-66, 12, -45, 2, -22, 12),
        new Array(-20, 6, -6, 6, 8, 6),
        new Array(-20, 14, -6, 14, 8, 14)
      ), isOn('m-chest') || isOn('m-abs'));

      ctx.fillStyle = '#090c12';
      ctx.strokeStyle = '#07090e';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.rect(8, 1, 26, 21); ctx.fill(); ctx.stroke();

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(32, 2); ctx.lineTo(68, 4); ctx.lineTo(68, 22); ctx.lineTo(32, 21); ctx.closePath();
      }, isOn('m-quads'), w);
      inkLines(new Array(new Array(36, 8, 50, 8, 64, 9), new Array(36, 15, 50, 15, 64, 16)), isOn('m-quads'));

      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(56, 22); ctx.lineTo(72, 22); ctx.lineTo(70, 90); ctx.lineTo(58, 90); ctx.closePath();
      }, isOn('m-calves'), w);
      inkLines(new Array(new Array(64, 26, 64, 56, 64, 86)), isOn('m-calves'));

      ctx.fillStyle = '#181e29';
      ctx.strokeStyle = '#07090e';
      ctx.beginPath(); ctx.roundRect(56, 89, 26, 11, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(57, 98); ctx.lineTo(81, 98); ctx.stroke();

      const pressY = -28 - w * 46;
      fillMuscle(() => {
        ctx.beginPath(); ctx.arc(-54, 4, 11, 0, Math.PI * 2);
      }, isOn('m-shoulders'), w);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-60, 2); ctx.lineTo(-46, 2); ctx.lineTo(-47, pressY); ctx.lineTo(-59, pressY); ctx.closePath();
      }, isOn('m-arms'), w);
      inkLines(new Array(new Array(-53, -2, -53, pressY / 2, -53, pressY + 4)), isOn('m-arms'));

      ctx.fillStyle = '#2c323d'; ctx.strokeStyle = '#07090e';
      ctx.beginPath(); ctx.arc(-53, pressY - 2, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (isDBEx) {
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-66, pressY - 4, 26, 4);
        ctx.fillStyle = accent; ctx.fillRect(-69, pressY - 10, 5, 16); ctx.fillRect(-43, pressY - 10, 5, 16);
      } else if (isKBEx) {
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = accent; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(-53, pressY - 12, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-95, pressY - 4, 84, 5);
        ctx.fillStyle = accent;
        ctx.fillRect(-91, pressY - 17, 7, 30); ctx.fillRect(-82, pressY - 13, 5, 22);
        ctx.fillRect(-22, pressY - 17, 7, 30); ctx.fillRect(-29, pressY - 13, 5, 22);
      }
      ctx.restore();
      return;
    }

    let hipY = 0, hipX = 0, torsoTilt = 0, bodyRot = 0;
    let shL = 0.18, shR = -0.18, elL = 0.15, elR = -0.15;
    let hipAngL = 0.05, hipAngR = -0.05, kneeL = -0.05, kneeR = 0.05;
    let thighScale = 1, calfScaleL = 1, calfScaleR = 1;

    if (isSeated && mode !== 'plank') {
      ctx.fillStyle = '#181e29';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-48, 32, 96, 8);
      ctx.strokeRect(-48, 32, 96, 8);
      ctx.fillRect(-40, 40, 7, 84);
      ctx.fillRect(33, 40, 7, 84);
      hipY = 18;
      thighScale = 0.62;
      hipAngL = 0.08; hipAngR = -0.08;
      kneeL = -0.06; kneeR = 0.06;
    }

    if (mode === 'curl') {
      shL = 0.12; shR = -0.12;
      elL = 0.15 + w * 2.15; elR = -0.15 - w * 2.15;
    } else if (mode === 'latraise') {
      shL = 0.14 + w * 1.35; shR = -0.14 - w * 1.35;
      elL = 0.12; elR = -0.12;
    } else if (mode === 'frontraise') {
      shL = 0.15 + w * 1.25; shR = -0.15 - w * 1.25;
      elL = 0.25 + w * 0.45; elR = -0.25 - w * 0.45;
    } else if (mode === 'pullapart') {
      shL = 0.65 + w * 0.82; shR = -0.65 - w * 0.82;
      elL = 0.45 - w * 0.35; elR = -0.45 + w * 0.35;
    } else if (mode === 'press') {
      shL = 0.72 + w * 1.32; shR = -0.72 - w * 1.32;
      elL = 1.65 - w * 1.12; elR = -1.65 + w * 1.12;
    } else if (mode === 'squat') {
      hipY = (isSeated ? 18 : 0) + w * 28;
      hipAngL = 0.14 + w * 0.55; hipAngR = -0.14 - w * 0.55;
      kneeL = -0.14 - w * 0.55; kneeR = 0.14 + w * 0.55;
      if (isBarbellEx) {
        shL = 0.95; shR = -0.95;
        elL = 2.15; elR = -2.15;
      } else {
        shL = 0.35 + w * 0.65; shR = -0.35 - w * 0.65;
      }
    } else if (mode === 'row') {
      hipY = (isSeated ? 18 : 4) - w * 3;
      shL = 0.25 + w * 0.42; shR = -0.25 - w * 0.42;
      elL = 0.25 + w * 1.35; elR = -0.25 - w * 1.35;
    } else if (mode === 'plank') {
      bodyRot = 1.18; hipY = 12 + w * 16;
      shL = 1.25 - w * 0.35; shR = -1.25 + w * 0.35;
      elL = 0.2 + w * 1.25; elR = -0.2 - w * 1.25;
    } else if (mode === 'hipcircle') {
      hipX = Math.sin(t) * 10;
      torsoTilt = -Math.sin(t) * 0.15;
      shL = 0.48; shR = -0.48; elL = 0.75; elR = -0.75;
    } else if (mode === 'armcircle') {
      shL = t; shR = -t;
    } else if (mode === 'march') {
      const mL = Math.max(0, Math.sin(t)), mR = Math.max(0, -Math.sin(t));
      if (isSeated) {
        calfScaleL = 1 - mL * 0.42;
        calfScaleR = 1 - mR * 0.42;
      } else {
        hipAngL = 0.06 + mL * 0.45; kneeL = -0.06 - mL * 0.45;
        hipAngR = -0.06 - mR * 0.45; kneeR = 0.06 + mR * 0.45;
      }
    } else if (mode === 'deadlift') {
      hipY = (1 - w) * 18;
      torsoTilt = (1 - w) * 0.35;
      shL = 0.18; shR = -0.18;
    }

    ctx.rotate(bodyRot);

    function drawLeg(s, hipA, kneeA, cScale) {
      ctx.save();
      ctx.translate(s * 18, 14 + hipY);
      ctx.rotate(hipA);
      const tLen = 62 * thighScale;
      const cLen = 62 * cScale;
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-s * 14, -4);
        ctx.bezierCurveTo(-s * 19, tLen * 0.33, -s * 16, tLen * 0.75, -s * 10, tLen);
        ctx.quadraticCurveTo(0, tLen + 3, s * 10, tLen);
        ctx.bezierCurveTo(s * 15, tLen * 0.72, s * 16, tLen * 0.30, s * 12, -4);
        ctx.closePath();
      }, isOn('m-quads'), w);
      inkLines(new Array(
        new Array(-s * 11, 4, -s * 14, tLen * 0.48, -s * 8, tLen - 4),
        new Array(-s * 7, 4, -s * 9, tLen * 0.48, -s * 5, tLen - 3),
        new Array(-s * 3, 4, -s * 4, tLen * 0.48, -s * 2, tLen - 3),
        new Array(s * 1, 5, s * 2, tLen * 0.50, s * 1, tLen - 3),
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
