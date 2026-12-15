const GUMROAD_PRODUCT_ID = 'ironpeer-30day';
const OWNER_PIN = 'IRON2027';
let isUnlocked = localStorage.getItem('ironpeer_unlocked') === 'true';

function goScreen(id) {
  if (typeof timerInterval !== 'undefined') clearInterval(timerInterval);
  if (typeof repInterval !== 'undefined') clearInterval(repInterval);
  if (typeof animFrameId !== 'undefined') cancelAnimationFrame(animFrameId);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const t = document.getElementById('screen-' + id);
  if (t) t.classList.add('active');
}

function setTheme(c, g) {
  document.documentElement.style.setProperty('--accent', c);
  document.documentElement.style.setProperty('--accent-glow', g);
  const s4 = document.getElementById('screen-4');
  if (s4 && s4.classList.contains('active') && typeof renderStep === 'function') renderStep();
}

document.getElementById('root').innerHTML = `
  <header class="app-header">
    <div><div class="brand-title">IRONPEER</div><div class="brand-sub">TARGETED HOME FITNESS</div></div>
    <span class="badge" id="header-badge">${isUnlocked ? '30-DAY PASS ✓' : 'PREVIEW MODE'}</span>
  </header>
  <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 16px;background:rgba(15,23,42,0.92);border-bottom:1px solid var(--border);">
    <span style="font-size:0.75rem;color:var(--muted);font-weight:700;letter-spacing:1px;">NEON THEME</span>
    <div style="display:flex;gap:12px;">
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#00d2ff;border:2px solid #fff;" onclick="setTheme('#00d2ff','rgba(0,210,255,0.35)')"></button>
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#10b981;border:2px solid #fff;" onclick="setTheme('#10b981','rgba(16,185,129,0.35)')"></button>
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#f59e0b;border:2px solid #fff;" onclick="setTheme('#f59e0b','rgba(245,158,11,0.35)')"></button>
      <button type="button" style="width:22px;height:22px;border-radius:50%;background:#f43f5e;border:2px solid #fff;" onclick="setTheme('#f43f5e','rgba(244,63,94,0.35)')"></button>
    </div>
  </div>
  <section class="screen active" id="screen-1">
    <div class="card">
      <div style="margin-bottom:14px;border-radius:14px;overflow:hidden;border:1px solid var(--border);box-shadow:0 0 22px var(--accent-glow);">
        <img src="Screenshot_20261215_171115_Gallery.jpg" alt="IRONPEER" style="width:100%;display:block;object-fit:cover;" />
      </div>
      <div class="warn-title">⚠️ HEALTH & SAFETY DISCLAIMER</div>
      <p class="sub" style="margin-top:8px;line-height:1.45;">IRONPEER provides general fitness guidance and workout tracking only. Consult a physician before beginning any exercise program. Stop immediately if you experience pain, dizziness, or shortness of breath.</p>
      <button class="btn" style="margin-top:16px;" onclick="goScreen(2)">I Understand & Accept</button>
      <div style="margin-top:12px;text-align:center;"><a href="privacy.html" style="color:var(--muted);font-size:0.78rem;text-decoration:underline;">Privacy Policy & Terms</a></div>
    </div>
  </section>
