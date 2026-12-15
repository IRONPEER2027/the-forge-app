const GUMROAD_PRODUCT_ID = 'ironpeer-30day';
const OWNER_PIN = 'IRON2027';
const PASS_DAYS = 30;
const DAY_MS = 86400000;
let isUnlocked = localStorage.getItem('ironpeer_unlocked') === 'true';
let selectedCat = null;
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

function goScreen(id) {
  clearInterval(timerInterval);
  clearInterval(repInterval);
  cancelAnimationFrame(animFrameId);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('screen-' + id);
  if (target) target.classList.add('active');
}

function setTheme(color, glow) {
  document.documentElement.style.setProperty('--accent', color);
  document.documentElement.style.setProperty('--accent-glow', glow);
  const s4 = document.getElementById('screen-4');
  if (s4 && s4.classList.contains('active')) renderStep();
}

document.getElementById('root').innerHTML = `
  <header class="app-header">
    <div>
      <div class="brand-title">IRONPEER</div>
      <div class="brand-sub">TARGETED HOME FITNESS</div>
    </div>
    <span class="badge" id="header-badge">${isUnlocked ? '30-DAY PASS ✓' : 'PREVIEW MODE'}</span>
  </header>

  <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 16px;background:rgba(15,23,42,0.92);border-bottom:1px solid var(--border);">
    <span style="font-size:0.75rem;color:var(--muted);font-weight:700;letter-spacing:1px;">NEON THEME</span>
    <div style="display:flex;gap:12px;">
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#00d2ff;border:2px solid #ffffff;cursor:pointer;" onclick="setTheme('#00d2ff','rgba(0,210,255,0.35)')"></button>
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#10b981;border:2px solid #ffffff;cursor:pointer;" onclick="setTheme('#10b981','rgba(16,185,129,0.35)')"></button>
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#f59e0b;border:2px solid #ffffff;cursor:pointer;" onclick="setTheme('#f59e0b','rgba(245,158,11,0.35)')"></button>
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#f43f5e;border:2px solid #ffffff;cursor:pointer;" onclick="setTheme('#f43f5e','rgba(244,63,94,0.35)')"></button>
    </div>
  </div>

  <section class="screen active" id="screen-1">
    <div class="card">
      <div style="margin-bottom:14px;border-radius:14px;overflow:hidden;border:1px solid var(--border);box-shadow:0 0 22px var(--accent-glow);">
        <img src="Screenshot_20261215_171115_Gallery.jpg" alt="IRONPEER Muscle Anatomy" style="width:100%;display:block;object-fit:cover;" />
      </div>
      <div class="warn-title">⚠️ HEALTH & SAFETY DISCLAIMER</div>
      <p class="sub" style="margin-top:8px;line-height:1.45;">
        IRONPEER provides general fitness guidance and workout tracking only. Consult a physician before beginning any exercise program. Stop immediately if you experience pain, dizziness, or shortness of breath.
      </p>
      <button class="btn" style="margin-top:16px;" onclick="goScreen(2)">I Understand & Accept</button>
      <div style="margin-top:12px;text-align:center;">
        <a href="privacy.html" style="color:var(--muted);font-size:0.78rem;text-decoration:underline;">Privacy Policy & Terms</a>
      </div>
    </div>
  </section>

  <section class="screen" id="screen-2">
    <div class="card">
      <h2 style="font-size:1.1rem;margin-bottom:4px;">Select Training Focus</h2>
      <p class="sub">Over 500 targeted workouts with live anatomical guidance.</p>
      <div id="category-list" class="cat-grid"></div>
    </div>
  </section>

  <section class="screen" id="screen-pay">
    <div class="card">
      <h2 style="color:var(--accent);">Unlock 30-Day Full Access</h2>
      <p class="sub" style="margin-top:6px;">Get unlimited access to all 500+ workouts, anatomical muscle animations, voice coaching, and weight tracking for £2.99.</p>
      <a href="https://gumroad.com" target="_blank" class="btn" style="display:block;text-align:center;text-decoration:none;margin-top:14px;">Get 30-Day Pass — £2.99</a>
      <div style="margin-top:16px;border-top:1px solid var(--border);padding-top:14px;">
        <label class="sub" style="display:block;margin-bottom:6px;">Already have a License Key or PIN?</label>
        <input id="unlock-input" class="input-box" type="text" placeholder="Enter License Key..." />
        <p id="code-error" style="color:#f43f5e;font-size:0.8rem;margin-top:6px;display:none;">Invalid license key.</p>
        <button class="btn" style="margin-top:10px;" onclick="verifyCode()">Activate Pass</button>
      </div>
      <button class="mini-btn" style="margin-top:12px;width:100%;" onclick="goScreen(2)">← Back to Categories</button>
    </div>
  </section>

  <section class="screen" id="screen-3">
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h2>Session Setup</h2>
        <button class="mini-btn" onclick="goScreen(2)">← Back</button>
      </div>
      <div class="voice-bar" style="margin-top:12px;">
        <button class="mini-btn active" id="v-female" onclick="setVoiceGender('female')">👩 Female Coach</button>
        <button class="mini-btn" id="v-male" onclick="setVoiceGender('male')">👨 Male Coach</button>
        <button class="mini-btn" id="v-mute" onclick="toggleVoiceMute()">🔊 Voice</button>
      </div>
      <div class="slider-group" style="margin-top:14px;">
        <div class="slider-head"><span>Age</span><strong id="age-val">32 yrs</strong></div>
        <input type="range" id="age-input" min="16" max="80" value="32" oninput="updateProfile()" />
      </div>
      <div class="slider-group">
        <div class="slider-head"><span>Body Weight</span><strong id="weight-val">75 kg</strong></div>
        <input type="range" id="weight-input" min="40" max="160" value="75" oninput="updateProfile()" />
      </div>
      <div class="slider-group">
        <div class="slider-head"><span>Height</span><strong id="height-val">175 cm</strong></div>
        <input type="range" id="height-input" min="140" max="215" value="175" oninput="updateProfile()" />
      </div>
      <div class="macro-row">
        <div class="macro-box"><span>Daily Target</span><strong id="summary-cals">2,100 kcal</strong></div>
        <div class="macro-box"><span>Daily Protein</span><strong id="summary-protein">135 g</strong></div>
      </div>
      <button class="btn" style="margin-top:14px;" onclick="startSession()">Start Workout Session →</button>
    </div>
  </section>

  <section class="screen" id="screen-4">
    <div class="card" style="padding-bottom:84px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="badge" id="phase-badge">Workout 1 / 40</span>
        <span class="badge" id="target-reps">Rep 1 / 12</span>
      </div>
      <h2 id="ex-name" style="margin-top:8px;font-size:1.15rem;">Workout Name</h2>
      <p id="ex-cue" class="sub" style="margin-top:4px;font-style:italic;">"Form cue..."</p>
      <div class="visual-stage"></div>
      <div id="weight-panel" class="weight-panel" style="display:none;">
        <div style="font-size:0.8rem;font-weight:700;" id="total-plate-text">10 kg Total (5 kg / side)</div>
        <div style="display:flex;gap:6px;margin-top:6px;justify-content:center;flex-wrap:wrap;">
          <button class="mini-btn" onclick="adjustPlates(-5)">-5kg</button>
          <button class="mini-btn" onclick="adjustPlates(5)">+5kg</button>
          <button class="mini-btn" onclick="adjustPlates(10)">+10kg</button>
          <button class="mini-btn" style="border-color:var(--accent);color:var(--accent);" onclick="logSetWeight()">Log Set</button>
        </div>
      </div>
    </div>
    <div class="timer-bar" style="position:fixed;bottom:0;left:0;right:0;z-index:50;background:rgba(10,14,23,0.96);border-top:1px solid var(--border);padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;backdrop-filter:blur(8px);">
      <button class="mini-btn" style="flex:1;padding:12px;font-size:0.95rem;font-weight:700;" onclick="prevStep()">◀ Prev</button>
      <div class="timer-val" id="timer-text" style="min-width:74px;text-align:center;">00:30</div>
      <button class="mini-btn" style="flex:1;padding:12px;font-size:0.95rem;font-weight:700;border-color:var(--accent);color:var(--accent);" onclick="nextStep()">Next ▶</button>
    </div>
  </section>

  <section class="screen" id="screen-5">
    <div class="card">
      <h2>Progress Saved ✓</h2>
      <p class="sub">Great work!</p>
      <button class="btn" onclick="goScreen(2)">Start Another Workout</button>
    </div>
  </section>
`;

const APP_CATS = new Array(
  { id: 'warmups_only', title: 'Warm-Ups & Joint Mobility (Standalone)', desc: '15 full-body warm-ups & circular hip/shoulder drills (15s rest)', weighted: false, equip: 'Bodyweight', isWarmupCat: true },
  { id: 'chair', title: 'Chair Workouts (Seated & Supported)', desc: '40 dedicated chair movements (no warm-up bundled)', weighted: false, equip: 'Chair', noAutoWarmup: true },
  { id: 'kettlebell', title: 'Kettlebell Workouts', desc: '40 ballistic & strength kettlebell workouts (12 auto reps)', weighted: true, equip: 'Kettlebell' },
  { id: 'bands', title: 'Resistance Band Workouts', desc: '40 constant-tension band workouts (12 auto reps)', weighted: false, equip: 'Bands' },
