<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#050811" />
  <title>THE FORGE — Targeted Home Fitness</title>
  <link rel="manifest" href="manifest.json" />
  <style>
    :root { --bg:#050811; --card:#0c1222; --card-border:#1b2847; --text:#f1f5f9; --muted:#94a3b8; --accent:#00d2ff; --accent-glow:rgba(0,210,255,0.55); --danger:#ff3b5c; --success:#00e676; }
    * { box-sizing:border-box; margin:0; padding:0; font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif; }
    body { background-color:var(--bg); color:var(--text); min-height:100vh; display:flex; justify-content:center; padding:16px; }
    .app-shell { width:100%; max-width:540px; background:var(--card); border:1px solid var(--card-border); border-radius:20px; padding:20px; box-shadow:0 0 35px rgba(0,0,0,0.8), 0 0 20px rgba(0,210,255,0.08); display:flex; flex-direction:column; gap:16px; }
    header { display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--card-border); padding-bottom:12px; }
    .brand { font-size:1.5rem; font-weight:900; letter-spacing:2px; color:var(--accent); text-shadow:0 0 12px var(--accent-glow); }
    .price-badge { background:rgba(0,210,255,0.12); border:1px solid var(--accent); color:var(--accent); padding:5px 10px; border-radius:999px; font-size:0.78rem; font-weight:700; }
    .theme-bar { display:flex; gap:8px; align-items:center; justify-content:flex-end; font-size:0.8rem; color:var(--muted); }
    .swatch { width:20px; height:20px; border-radius:50%; border:2px solid #fff; cursor:pointer; }
    .screen { display:none; flex-direction:column; gap:16px; }
    .screen.active { display:flex; }
    h2 { font-size:1.25rem; color:#fff; }
    p.sub { color:var(--muted); font-size:0.9rem; line-height:1.4; }
    .input-group { background:#080d1a; border:1px solid var(--card-border); border-radius:14px; padding:14px; display:flex; flex-direction:column; gap:8px; }
    .input-group label { display:flex; justify-content:space-between; font-weight:600; font-size:0.95rem; }
    .input-group span.val { color:var(--accent); font-weight:800; }
    input[type="range"] { width:100%; accent-color:var(--accent); cursor:pointer; }
    input[type="text"] { background:#050811; border:1px solid var(--card-border); color:#fff; padding:12px; border-radius:10px; font-size:1rem; text-align:center; letter-spacing:2px; font-weight:800; text-transform:uppercase; width:100%; }
    .btn { background:var(--accent); color:#030712; border:none; border-radius:12px; padding:14px; font-size:1rem; font-weight:800; cursor:pointer; text-transform:uppercase; letter-spacing:1px; box-shadow:0 0 16px var(--accent-glow); text-align:center; text-decoration:none; display:block; width:100%; }
    .btn-outline { background:transparent; color:var(--text); border:1px solid var(--card-border); box-shadow:none; }
    .category-grid { display:grid; grid-template-columns:1fr; gap:10px; max-height:55vh; overflow-y:auto; padding-right:4px; }
    .cat-box { background:#080d1a; border:1px solid var(--card-border); border-radius:14px; padding:14px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; }
    .cat-box:hover { border-color:var(--accent); box-shadow:0 0 15px var(--accent-glow); }
    .cat-title { font-weight:800; font-size:1rem; color:#fff; }
    .cat-desc { font-size:0.8rem; color:var(--muted); margin-top:3px; }
    .paywall-card { background:#080d1a; border:1px solid var(--accent); border-radius:16px; padding:18px; display:flex; flex-direction:column; gap:12px; text-align:center; }
    .safety-box { background:rgba(255,59,92,0.1); border:2px solid var(--danger); border-radius:16px; padding:20px; text-align:center; display:flex; flex-direction:column; gap:12px; }
    .safety-box h3 { color:var(--danger); font-size:1.2rem; text-transform:uppercase; }
    .stage-pill { display:inline-block; padding:4px 12px; border-radius:999px; font-size:0.78rem; font-weight:800; text-transform:uppercase; background:rgba(0,210,255,0.15); color:var(--accent); border:1px solid var(--accent); }
    .visual-stage { background:radial-gradient(circle at center, #111c38 0%, #060a14 100%); border:1px solid var(--card-border); border-radius:16px; padding:14px; display:flex; flex-direction:column; align-items:center; }
    svg#athlete { width:210px; height:295px; overflow:visible; }
    .muscle-base { fill:#1c2742; stroke:#2e3f66; stroke-width:1.2; transition:all 0.3s ease; }
    .striation { stroke:#0b1120; stroke-width:0.9; fill:none; opacity:0.7; }
    .muscle-glow { fill:var(--accent) !important; stroke:#ffffff !important; stroke-width:1.4 !important; filter:drop-shadow(0 0 10px var(--accent)) drop-shadow(0 0 20px var(--accent)); animation:pulseGlow 1.4s infinite alternate; }
    @keyframes pulseGlow { from { opacity:0.85; } to { opacity:1; } }
    .plate-calc { background:#080d1a; border:1px solid var(--card-border); border-radius:14px; padding:12px; display:flex; flex-direction:column; gap:8px; }
    .plate-row { display:flex; justify-content:space-between; align-items:center; }
    .plate-btns { display:flex; gap:6px; flex-wrap:wrap; }
    .mini-btn { background:#131d36; color:#fff; border:1px solid var(--card-border); border-radius:8px; padding:6px 10px; font-weight:700; cursor:pointer; }
    .timer-box { background:#080d1a; border:1px solid var(--accent); border-radius:14px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; }
    .timer-display { font-size:1.55rem; font-weight:900; color:var(--accent); font-variant-numeric:tabular-nums; }
    .stats-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
    .stat-card { background:#080d1a; border:1px solid var(--card-border); border-radius:12px; padding:12px; }
    .stat-val { font-size:1.3rem; font-weight:800; color:var(--accent); }
    footer { text-align:center; font-size:0.75rem; color:var(--muted); padding-top:6px; }
    footer a { color:var(--accent); text-decoration:none; }
  </style>
</head>
<body>
  <div class="app-shell" id="root"></div>
  <script src="data.js"></script>
  <script src="app.js"></script>
  <script src="app2.js"></script>
</body>
</html>
