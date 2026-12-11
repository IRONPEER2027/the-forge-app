const UNLOCK_PIN = 'FORGE299';
const PAY_URL = 'https://YOUR_GOOGLE_PAY_LINK_HERE';
let isUnlocked = localStorage.getItem('forge_unlocked') === 'true';

const root = document.getElementById('root');
root.innerHTML = [
  '<header><div class="brand">THE FORGE</div><div class="price-badge" id="header-badge">' + (isUnlocked ? 'PRO UNLOCKED ✓' : '£2.99 Pass (No Sub)') + '</div></header>',
  '<div class="theme-bar"><span>Neon Theme:</span>',
  '<div class="swatch" style="background:#00d2ff" onclick="setTheme(\'#00d2ff\',\'rgba(0,210,255,0.55)\')"></div>',
  '<div class="swatch" style="background:#ff2a5f" onclick="setTheme(\'#ff2a5f\',\'rgba(255,42,95,0.55)\')"></div>',
  '<div class="swatch" style="background:#00ff88" onclick="setTheme(\'#00ff88\',\'rgba(0,255,136,0.55)\')"></div>',
  '<div class="swatch" style="background:#b84dff" onclick="setTheme(\'#b84dff\',\'rgba(184,77,255,0.55)\')"></div></div>',

  '<section id="screen-1" class="screen active">',
  '<h2>Step 1: Your Profile</h2><p class="sub">Set your age, weight, and height to personalize your home training session.</p>',
  '<div class="input-group"><label>Age <span class="val" id="age-val">28 yrs</span></label><input type="range" id="age-input" min="16" max="80" value="28" oninput="updateProfile()" /></div>',
  '<div class="input-group"><label>Weight <span class="val" id="weight-val">75 kg</span></label><input type="range" id="weight-input" min="40" max="160" value="75" oninput="updateProfile()" /></div>',
  '<div class="input-group"><label>Height <span class="val" id="height-val">175 cm</span></label><input type="range" id="height-input" min="140" max="215" value="175" oninput="updateProfile()" /></div>',
  '<button class="btn" onclick="goScreen(2)">Next: Choose Workout</button></section>',

  '<section id="screen-2" class="screen">',
  '<h2>Step 2: Choose Targeted Workout</h2><p class="sub">Each workout includes 5 Warm-Ups, 15 Targeted Exercises (8–12 reps), and 5 Cooldowns.</p>',
  '<div class="category-grid" id="category-list"></div>',
  '<button class="btn btn-outline" onclick="goScreen(1)">Back</button></section>',

  '<section id="screen-pay" class="screen"><div class="paywall-card">',
  '<h2>Unlock Full Access — £2.99</h2><p style="color:var(--accent);font-weight:800;">One-Time Payment • No Subscription</p>',
  '<p class="sub">Pay securely with <strong>Google Pay</strong> or debit card to receive your instant unlock code for all 11 targeted workout programs.</p>',
  '<a href="' + PAY_URL + '" target="_blank" class="btn">Pay £2.99 with Google Pay / Card</a>',
  '<p class="sub" style="margin-top:8px;">Already paid? Enter your receipt unlock code below:</p>',
  '<input type="text" id="unlock-input" placeholder="ENTER CODE" />',
  '<button class="btn" onclick="verifyCode()">Unlock Workouts</button>',
  '<p id="code-error" style="color:var(--danger);font-size:0.85rem;display:none;">Invalid code. Check your payment receipt and try again.</p>',
  '</div><button class="btn btn-outline" onclick="goScreen(2)">Back to Workouts</button></section>',

  '<section id="screen-3" class="screen"><h2>Step 3: Safety Check</h2><div class="safety-box">',
  '<h3>Important Injury Prevention</h3>',
  '<p style="font-size:1.05rem;font-weight:700;line-height:1.5;">If you feel like you cannot handle any more, stop instantly to prevent injury.</p>',
  '<p class="sub">Home gym bars are disregarded (0 kg bar). Only load plate weights you control with strict form.</p>',
  '</div><button class="btn" onclick="startSession()">I Understand — Start Workout</button>',
  '<button class="btn btn-outline" onclick="goScreen(2)">Change Workout</button></section>',

  '<section id="screen-4" class="screen">',
  '<div style="display:flex;justify-content:space-between;align-items:center;"><span class="stage-pill" id="phase-badge">Warm-Up 1 / 5</span><span style="font-size:0.85rem;color:var(--muted);font-weight:700;" id="target-reps">8–12 Reps</span></div>',
  '<h2 id="ex-name">Exercise Name</h2><p class="sub" id="ex-cue">Form cue goes here.</p>',
  '<div class="visual-stage"><svg id="athlete" viewBox="0 0 240 340">',
  '<circle cx="120" cy="28" r="18" class="muscle-base" /><path d="M108,45 L132,45 L136,58 L104,58 Z" class="muscle-base" />',
  '<g id="m-traps"><path d="M88,58 L108,48 L108,64 L86,64 Z" class="muscle-base" /><path d="M152,58 L132,48 L132,64 L154,64 Z" class="muscle-base" /></g>',
  '<g id="m-shoulders"><path d="M86,62 C70,64 64,78 68,94 L84,88 Z" class="muscle-base" /><path d="M154,62 C170,64 176,78 172,94 L156,88 Z" class="muscle-base" /><path d="M72,70 L82,82 M70,78 L80,86 M168,70 L158,82 M170,78 L160,86" class="striation" /></g>',
  '<g id="m-chest"><path d="M86,66 L119,68 L119,102 C104,104 88,98 85,86 Z" class="muscle-base" /><path d="M154,66 L121,68 L121,102 C136,104 152,98 155,86 Z" class="muscle-base" /><path d="M90,76 L115,78 M89,84 L115,86 M92,92 L115,94 M150,76 L125,78 M151,84 L125,86 M148,92 L125,94" class="striation" /></g>',
  '<g id="m-arms"><path d="M67,95 L83,90 L80,130 L64,126 Z" class="muscle-base" /><path d="M173,95 L157,90 L160,130 L176,126 Z" class="muscle-base" /><path d="M63,132 L79,133 L74,172 L60,170 Z" class="muscle-base" /><path d="M177,132 L161,133 L166,172 L180,170 Z" class="muscle-base" /><path d="M72,98 L72,124 M168,98 L168,124" class="striation" /></g>',
  '<g id="m-abs"><rect x="103" y="105" width="15" height="13" rx="3" class="muscle-base" /><rect x="122" y="105" width="15" height="13" rx="3" class="muscle-base" /><rect x="103" y="121" width="15" height="13" rx="3" class="muscle-base" /><rect x="122" y="121" width="15" height="13" rx="3" class="muscle-base" /><rect x="104" y="137" width="14" height="14" rx="3" class="muscle-base" /><rect x="122" y="137" width="14" height="14" rx="3" class="muscle-base" /></g>',
  '<g id="m-sides"><path d="M86,96 L101,105 L101,152 L89,148 Z" class="muscle-base" /><path d="M154,96 L139,105 L139,152 L151,148 Z" class="muscle-base" /><path d="M90,114 L99,118 M90,126 L99,130 M150,114 L141,118 M150,126 L141,130" class="striation" /></g>',
  '<g id="m-quads"><path d="M89,156 L118,160 L114,235 L87,230 C83,205 84,180 89,156 Z" class="muscle-base" /><path d="M151,156 L122,160 L126,235 L153,230 C157,205 156,180 151,156 Z" class="muscle-base" /><path d="M98,166 L96,224 M107,168 L106,226 M142,166 L144,224 M133,168 L134,226" class="striation" /></g>',
  '<g id="m-calves"><path d="M88,242 L113,242 L109,308 L92,308 C86,286 85,264 88,242 Z" class="muscle-base" /><path d="M152,242 L127,242 L131,308 L148,308 C154,286 155,264 152,242 Z" class="muscle-base" /><path d="M99,250 L99,296 M141,250 L141,296" class="striation" /></g>',
  '</svg><div style="font-size:0.8rem;color:var(--accent);font-weight:700;margin-top:6px;" id="muscle-label">Glowing Target: Full Body</div></div>',

  '<div class="plate-calc" id="weight-panel"><div class="plate-row"><span style="font-weight:700;font-size:0.9rem;">Plate Load Only (0 kg Bar):</span><span style="color:var(--accent);font-weight:900;" id="total-plate-text">10 kg Total (5 kg / side)</span></div>',
  '<div class="plate-btns"><button class="mini-btn" onclick="adjustPlates(-5)">-5 kg</button><button class="mini-btn" onclick="adjustPlates(-2)">-2 kg</button><button class="mini-btn" onclick="adjustPlates(2)">+2 kg</button><button class="mini-btn" onclick="adjustPlates(5)">+5 kg</button>',
  '<button class="mini-btn" style="margin-left:auto;border-color:var(--success);color:var(--success);" onclick="logSetWeight()">Log Weight</button></div></div>',

  '<div class="timer-box"><div><div style="font-size:0.8rem;color:var(--muted);font-weight:700;">60s Rest Countdown</div><div class="timer-display" id="timer-text">01:00</div></div>',
  '<button class="btn" style="width:auto;padding:10px 16px;font-size:0.85rem;" onclick="startRestTimer()">Start 60s Rest</button></div>',
  '<div style="display:flex;gap:10px;"><button class="btn btn-outline" style="flex:1;" onclick="prevStep()">Previous</button><button class="btn" style="flex:2;" onclick="nextStep()">Next Exercise</button></div></section>',

  '<section id="screen-5" class="screen"><h2>Workout Complete!</h2><p class="sub">Session complete. Here is your home workout volume and daily nutrition target.</p>',
  '<div class="stats-grid"><div class="stat-card"><div style="font-size:0.8rem;color:var(--muted);">Total Movements</div><div class="stat-val">25 Completed</div></div>',
  '<div class="stat-card"><div style="font-size:0.8rem;color:var(--muted);">Total Plate Volume</div><div class="stat-val" id="summary-volume">0 kg</div></div>',
  '<div class="stat-card"><div style="font-size:0.8rem;color:var(--muted);">Daily Calorie Target</div><div class="stat-val" id="summary-cals">2,100 kcal</div></div>',
  '<div class="stat-card"><div style="font-size:0.8rem;color:var(--muted);">Daily Protein Goal</div><div class="stat-val" id="summary-protein">135 g</div></div></div>',
  '<button class="btn" onclick="goScreen(2)">Start Another Workout</button></section>',
  '<footer><a href="privacy.html" target="_blank">Privacy Policy</a> • THE FORGE Home Fitness</footer>'
].join('');

const CATEGORIES = [
  { id: 'bodyweight', title: 'Full Body — No Weights', desc: '15 bodyweight exercises + 5 warm-ups & 5 cooldowns', weighted: false },
  { id: 'dumbbells', title: 'Full Body — Dumbbells', desc: '15 dumbbell exercises (8–12 reps) + warm-up & cooldown', weighted: true },
  { id: 'gym', title: 'Full Body — Home Gym Equipment', desc: '15 bar/bench exercises (8–12 reps) + warm-up & cooldown', weighted: true },
  { id: 'legs_no', title: 'Targeted Legs — No Equipment', desc: '15 lower-body bodyweight exercises', weighted: false },
  { id: 'legs_eq', title: 'Targeted Legs — With Equipment', desc: '15 lower-body weighted exercises (8–12 reps)', weighted: true },
  { id: 'pull_no', title: 'Targeted Pull — No Equipment', desc: '15 bodyweight back & bicep movements', weighted: false },
