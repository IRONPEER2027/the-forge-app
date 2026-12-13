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

function createOrganicTexture(isGlow, accentHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  if (isGlow) {
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, accentHex);
    grad.addColorStop(1, '#0284c7');
  } else {
    grad.addColorStop(0, '#64748b');
    grad.addColorStop(0.5, '#cbd5e1');
    grad.addColorStop(1, '#64748b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = isGlow ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.14)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 256; i += 5) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.bezierCurveTo(i + 4, 85, i - 4, 170, i, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeLimbGeo(pts, segs) {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(vecs, segs || 24);
}

function build3DAthlete(wrap, mode, activeMuscles, eq) {
  if (!window.THREE) return;
  const accentHex = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#00d2ff';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, wrap.clientWidth / 295, 0.1, 100);
  camera.position.set(0.38, 0.18, 4.35);
  camera.lookAt(0, -0.06, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(wrap.clientWidth, 295);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  wrap.innerHTML = '';
  wrap.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.05));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
  keyLight.position.set(2.2, 4.2, 3.8);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(accentHex, 1.15);
  rimLight.position.set(-2.5, 1.2, -2.5);
  scene.add(rimLight);

  const baseTex = createOrganicTexture(false, accentHex);
  const glowTex = createOrganicTexture(true, accentHex);
  const baseMat = new THREE.MeshStandardMaterial({ map: baseTex, bumpMap: baseTex, bumpScale: 0.014, roughness: 0.48, metalness: 0.12 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8, metalness: 0.05 });
  const glowMat = new THREE.MeshStandardMaterial({ map: glowTex, bumpMap: glowTex, bumpScale: 0.018, color: accentHex, emissive: accentHex, emissiveMap: glowTex, emissiveIntensity: 0.78, roughness: 0.35, metalness: 0.1 });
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
  const sph = new THREE.SphereGeometry(1, 26, 22);
  const torsoGeo = makeLimbGeo([[0.21, 0.0], [0.22, 0.12], [0.20, 0.28], [0.23, 0.45], [0.29, 0.65], [0.32, 0.80], [0.24, 0.90], [0.11, 0.96], [0.095, 1.08]], 28);
  const upperArmGeo = makeLimbGeo([[0.055, -0.46], [0.068, -0.36], [0.082, -0.22], [0.086, -0.10], [0.095, 0.0], [0.065, 0.06]], 24);
  const forearmGeo = makeLimbGeo([[0.042, -0.42], [0.048, -0.30], [0.066, -0.14], [0.072, -0.05], [0.058, 0.02]], 24);
  const thighGeo = makeLimbGeo([[0.078, -0.62], [0.092, -0.48], [0.125, -0.30], [0.145, -0.12], [0.148, 0.02]], 24);
  const calfGeo = makeLimbGeo([[0.048, -0.56], [0.055, -0.40], [0.086, -0.22], [0.082, -0.08], [0.072, 0.02]], 24);

  const rig = new THREE.Group();
  scene.add(rig);

  const pelvis = new THREE.Group();
  pelvis.position.set(0, -0.04, 0);
  rig.add(pelvis);
  const shorts = sculpt(makeLimbGeo([[0.22, -0.20], [0.24, -0.05], [0.23, 0.10]]), 1.15, 1, 0.82, 0, 0, 0);
  shorts.material = darkMat;
  pelvis.add(shorts);

  const spine = new THREE.Group();
  spine.position.set(0, 0.02, 0);
  pelvis.add(spine);

  const coreTorso = sculpt(torsoGeo, 1.12, 1.0, 0.72, 0, 0.0, -0.01);
  coreTorso.material = skinMat;
  const head = sculpt(sph, 0.135, 0.185, 0.155, 0, 1.22, 0.02);
  head.material = skinMat;
  const jaw = sculpt(sph, 0.105, 0.09, 0.12, 0, 1.12, 0.045);
  jaw.material = skinMat;
  spine.add(coreTorso, head, jaw);

  [-1, 1].forEach(s => {
    const trap = sculpt(sph, 0.17, 0.09, 0.11, s * 0.15, 0.89, -0.03, 0, 0, -s * 0.42);
    trap.material = matFor('m-traps');
    const pec = sculpt(sph, 0.165, 0.135, 0.085, s * 0.155, 0.71, 0.135, 0.14, s * 0.24, -s * 0.08);
    pec.material = matFor('m-chest');
    const lat = sculpt(sph, 0.11, 0.26, 0.11, s * 0.25, 0.54, -0.03, 0, 0, -s * 0.20);
    lat.material = matFor('m-sides');
    const obliq = sculpt(sph, 0.09, 0.18, 0.11, s * 0.21, 0.24, 0.04, 0, 0, s * 0.14);
    obliq.material = matFor('m-sides');
    spine.add(trap, pec, lat, obliq);
    for (let r = 0; r < 3; r++) {
      const ab = sculpt(sph, 0.072, 0.056, 0.042, s * 0.074, 0.49 - r * 0.13, 0.148);
      ab.material = matFor('m-abs');
      spine.add(ab);
    }
  });

  function makeArm(side) {
    const shPivot = new THREE.Group();
    shPivot.position.set(side * 0.34, 0.80, 0);
    spine.add(shPivot);
    const delt = sculpt(sph, 0.125, 0.165, 0.12, side * 0.03, -0.03, 0, 0, 0, -side * 0.18);
    delt.material = matFor('m-shoulders');
    const armMesh = sculpt(upperArmGeo, 0.95, 1.0, 1.05, side * 0.035, 0, 0);
    armMesh.material = matFor('m-arms');
    const bicepPeak = sculpt(sph, 0.072, 0.14, 0.082, side * 0.035, -0.22, 0.028);
    bicepPeak.material = matFor('m-arms');
    shPivot.add(delt, armMesh, bicepPeak);

    const elPivot = new THREE.Group();
    elPivot.position.set(side * 0.035, -0.44, 0);
    shPivot.add(elPivot);
    const forearmMesh = sculpt(forearmGeo, 0.95, 1.0, 1.05, 0, 0, 0);
    forearmMesh.material = matFor('m-arms');
    const hand = sculpt(sph, 0.052, 0.078, 0.042, 0, -0.44, 0.01);
    hand.material = skinMat;
    elPivot.add(forearmMesh, hand);

    if (eq === 'Dumbbell' || eq === 'Barbell' || eq === 'Kettlebell') {
      const db = sculpt(makeLimbGeo([[0.022, -0.11], [0.022, 0.11]]), 1, 1, 1, 0, -0.44, 0.04, 0, 0, Math.PI / 2);
      const w1 = sculpt(makeLimbGeo([[0.075, -0.022], [0.075, 0.022]]), 1, 1, 1, -0.10, -0.44, 0.04, 0, 0, Math.PI / 2);
      const w2 = sculpt(makeLimbGeo([[0.075, -0.022], [0.075, 0.022]]), 1, 1, 1, 0.10, -0.44, 0.04, 0, 0, Math.PI / 2);
      w1.material = glowMat; w2.material = glowMat;
      elPivot.add(db, w1, w2);
    }
    return { sh: shPivot, el: elPivot };
  }

  function makeLeg(side) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.155, -0.12, 0);
    pelvis.add(hipPivot);
    const thighMesh = sculpt(thighGeo, 0.96, 1.0, 1.06, 0, 0, 0);
    thighMesh.material = matFor('m-quads');
    const vmo = sculpt(sph, 0.068, 0.15, 0.075, -side * 0.032, -0.46, 0.048);
    vmo.material = matFor('m-quads');
    hipPivot.add(thighMesh, vmo);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.59, 0);
    hipPivot.add(kneePivot);
    const kneeCap = sculpt(sph, 0.072, 0.075, 0.078, 0, 0, 0.01);
    kneeCap.material = skinMat;
    const calfMesh = sculpt(calfGeo, 0.96, 1.0, 1.08, 0, 0, -0.008);
    calfMesh.material = matFor('m-calves');
    const foot = sculpt(sph, 0.064, 0.046, 0.15, 0, -0.57, 0.065);
    foot.material = darkMat;
    kneePivot.add(kneeCap, calfMesh, foot);
    return { hip: hipPivot, knee: kneePivot };
  }

  const armL = makeArm(-1), armR = makeArm(1);
  const legL = makeLeg(-1), legR = makeLeg(1);

  if (eq === 'Chair') {
    const seat = sculpt(makeLimbGeo([[0.42, -0.02], [0.42, 0.02]]), 1, 1, 1, 0, -0.22, -0.08);
    seat.material = darkMat;
    rig.add(seat);
  }
