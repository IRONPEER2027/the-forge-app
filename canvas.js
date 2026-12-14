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

      fillMuscle(() => { ctx.beginPath(); ctx.arc(-92, 6, 13, 0, Math.PI * 2); }, false, 0);
      fillMuscle(() => {
        ctx.beginPath();
        ctx.moveTo(-78, 2); ctx.quadraticCurveTo(-45, -16, -8, -4);
        ctx.lineTo(12, 2); ctx.lineTo(12, 21); ctx.lineTo(-78, 21); ctx.closePath();
      }, isOn('m-chest') || isOn('m-abs'), w);
      inkLines(new Array(
        new Array(-72, 6, -48, -6, -24, 6), new Array(-66, 12, -45, 2, -22, 12),
        new Array(-20, 6, -6, 6, 8, 6), new Array(-20, 14, -6, 14, 8, 14)
      ), isOn('m-chest') || isOn('m-abs'));

      ctx.fillStyle = '#090c12'; ctx.strokeStyle = '#07090e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.rect(8, 1, 26, 21); ctx.fill(); ctx.stroke();

      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(32, 2); ctx.lineTo(68, 4); ctx.lineTo(68, 22); ctx.lineTo(32, 21); ctx.closePath();
      }, isOn('m-quads'), w);
      inkLines(new Array(new Array(36, 8, 50, 8, 64, 9), new Array(36, 15, 50, 15, 64, 16)), isOn('m-quads'));

      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(56, 22); ctx.lineTo(72, 22); ctx.lineTo(70, 90); ctx.lineTo(58, 90); ctx.closePath();
      }, isOn('m-calves'), w);
      inkLines(new Array(new Array(64, 26, 64, 56, 64, 86)), isOn('m-calves'));

      ctx.fillStyle = '#181e29'; ctx.strokeStyle = '#07090e';
      ctx.beginPath(); ctx.roundRect(56, 89, 26, 11, 3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(57, 98); ctx.lineTo(81, 98); ctx.stroke();

      const pressY = -28 - w * 46;
      fillMuscle(() => { ctx.beginPath(); ctx.arc(-54, 4, 11, 0, Math.PI * 2); }, isOn('m-shoulders'), w);
      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(-60, 2); ctx.lineTo(-46, 2); ctx.lineTo(-47, pressY); ctx.lineTo(-59, pressY); ctx.closePath();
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
      ctx.fillStyle = '#181e29'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4;
      ctx.fillRect(-48, 32, 96, 8); ctx.strokeRect(-48, 32, 96, 8);
      ctx.fillRect(-40, 40, 7, 84); ctx.fillRect(33, 40, 7, 84);
      hipY = 18; thighScale = 0.62; hipAngL = 0.08; hipAngR = -0.08; kneeL = -0.06; kneeR = 0.06;
    }

    if (mode === 'curl') { shL = 0.12; shR = -0.12; elL = 0.15 + w * 2.15; elR = -0.15 - w * 2.15; }
    else if (mode === 'latraise') { shL = 0.14 + w * 1.35; shR = -0.14 - w * 1.35; elL = 0.12; elR = -0.12; }
    else if (mode === 'frontraise') { shL = 0.15 + w * 1.25; shR = -0.15 - w * 1.25; elL = 0.25 + w * 0.45; elR = -0.25 - w * 0.45; }
    else if (mode === 'pullapart') { shL = 0.65 + w * 0.82; shR = -0.65 - w * 0.82; elL = 0.45 - w * 0.35; elR = -0.45 + w * 0.35; }
    else if (mode === 'press') { shL = 0.72 + w * 1.32; shR = -0.72 - w * 1.32; elL = 1.65 - w * 1.12; elR = -1.65 + w * 1.12; }
    else if (mode === 'squat') {
      hipY = (isSeated ? 18 : 0) + w * 28; hipAngL = 0.14 + w * 0.55; hipAngR = -0.14 - w * 0.55;
      kneeL = -0.14 - w * 0.55; kneeR = 0.14 + w * 0.55;
      if (isBarbellEx) { shL = 0.95; shR = -0.95; elL = 2.15; elR = -2.15; }
      else { shL = 0.35 + w * 0.65; shR = -0.35 - w * 0.65; }
    } else if (mode === 'row') { hipY = (isSeated ? 18 : 4) - w * 3; shL = 0.25 + w * 0.42; shR = -0.25 - w * 0.42; elL = 0.25 + w * 1.35; elR = -0.25 - w * 1.35; }
    else if (mode === 'plank') { bodyRot = 1.18; hipY = 12 + w * 16; shL = 1.25 - w * 0.35; shR = -1.25 + w * 0.35; elL = 0.2 + w * 1.25; elR = -0.2 - w * 1.25; }
    else if (mode === 'hipcircle') { hipX = Math.sin(t) * 10; torsoTilt = -Math.sin(t) * 0.15; shL = 0.48; shR = -0.48; elL = 0.75; elR = -0.75; }
    else if (mode === 'armcircle') { shL = t; shR = -t; }
    else if (mode === 'march') {
      const mL = Math.max(0, Math.sin(t)), mR = Math.max(0, -Math.sin(t));
      if (isSeated) { calfScaleL = 1 - mL * 0.42; calfScaleR = 1 - mR * 0.42; }
      else { hipAngL = 0.06 + mL * 0.45; kneeL = -0.06 - mL * 0.45; hipAngR = -0.06 - mR * 0.45; kneeR = 0.06 + mR * 0.45; }
    } else if (mode === 'deadlift') { hipY = (1 - w) * 18; torsoTilt = (1 - w) * 0.35; shL = 0.18; shR = -0.18; }

    ctx.rotate(bodyRot);
    function drawLeg(s, hipA, kneeA, cScale) {
      ctx.save(); ctx.translate(s * 18, 14 + hipY); ctx.rotate(hipA);
      const tLen = 62 * thighScale, cLen = 62 * cScale;
      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(-s * 14, -4);
        ctx.bezierCurveTo(-s * 19, tLen * 0.33, -s * 16, tLen * 0.75, -s * 10, tLen);
        ctx.quadraticCurveTo(0, tLen + 3, s * 10, tLen);
        ctx.bezierCurveTo(s * 15, tLen * 0.72, s * 16, tLen * 0.30, s * 12, -4); ctx.closePath();
      }, isOn('m-quads'), w);
      inkLines(new Array(
        new Array(-s * 11, 4, -s * 14, tLen * 0.48, -s * 8, tLen - 4), new Array(-s * 7, 4, -s * 9, tLen * 0.48, -s * 5, tLen - 3),
        new Array(-s * 3, 4, -s * 4, tLen * 0.48, -s * 2, tLen - 3), new Array(s * 1, 5, s * 2, tLen * 0.50, s * 1, tLen - 3),
        new Array(s * 5, 6, s * 7, tLen * 0.52, s * 4, tLen - 3), new Array(s * 9, 8, s * 11, tLen * 0.55, s * 7, tLen - 4)
      ), isOn('m-quads'));

      ctx.translate(0, tLen - 1); ctx.rotate(kneeA);
      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(-s * 7, -3); ctx.quadraticCurveTo(0, -6, s * 7, -3);
        ctx.lineTo(s * 6, 7); ctx.quadraticCurveTo(0, 9, -s * 6, 7); ctx.closePath();
      }, isOn('m-quads'), w);

      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(-s * 8, 6);
        ctx.bezierCurveTo(-s * 15, cLen * 0.35, -s * 12, cLen * 0.68, -s * 6, cLen);
        ctx.lineTo(s * 6, cLen); ctx.bezierCurveTo(s * 12, cLen * 0.68, s * 14, cLen * 0.35, s * 8, 6); ctx.closePath();
      }, isOn('m-calves'), w);
      inkLines(new Array(
        new Array(0, 8, 0, cLen * 0.52, 0, cLen - 4), new Array(-s * 4, 10, -s * 6, cLen * 0.45, -s * 3, cLen - 10),
        new Array(s * 4, 10, s * 6, cLen * 0.45, s * 3, cLen - 10), new Array(-s * 8, 14, -s * 11, cLen * 0.45, -s * 5, cLen - 14),
        new Array(s * 7, 14, s * 10, cLen * 0.45, s * 4, cLen - 14)
      ), isOn('m-calves'));

      ctx.fillStyle = '#181e29'; ctx.strokeStyle = '#07090e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-s * 6, cLen - 1); ctx.lineTo(s * 6, cLen - 1); ctx.lineTo(s * 13, cLen + 7);
      ctx.quadraticCurveTo(s * 14, cLen + 12, s * 9, cLen + 12); ctx.lineTo(-s * 7, cLen + 12);
      ctx.quadraticCurveTo(-s * 9, cLen + 9, -s * 6, cLen - 1); ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.strokeStyle = accent; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-s * 7, cLen + 10); ctx.lineTo(s * 11, cLen + 10); ctx.stroke();
      ctx.restore();
    }

    drawLeg(-1, hipAngL, kneeL, calfScaleL);
    drawLeg(1, hipAngR, kneeR, calfScaleR);
    ctx.save(); ctx.translate(hipX, hipY);
    ctx.fillStyle = '#090c12'; ctx.strokeStyle = '#07090e'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-31, -6); ctx.lineTo(31, -6); ctx.lineTo(33, 22); ctx.lineTo(3, 22); ctx.lineTo(0, 14); ctx.lineTo(-3, 22); ctx.lineTo(-33, 22);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.rotate(torsoTilt);
    fillMuscle(() => {
      ctx.beginPath(); ctx.moveTo(-12, -134); ctx.bezierCurveTo(-13, -148, 13, -148, 12, -134);
      ctx.lineTo(10, -116); ctx.lineTo(16, -96); ctx.lineTo(-16, -96); ctx.lineTo(-10, -116); ctx.closePath();
    }, false, 0);
    inkLines(new Array(
      new Array(-9, -116, -4, -104, 0, -96), new Array(9, -116, 4, -104, 0, -96),
      new Array(-6, -115, -3, -105, -1, -97), new Array(6, -115, 3, -105, 1, -97),
      new Array(-3, -114, -1, -105, 0, -97), new Array(3, -114, 1, -105, 0, -97)
    ), false);

    new Array(-1, 1).forEach(s => {
      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(s * 10, -114); ctx.quadraticCurveTo(s * 27, -107, s * 41, -95);
        ctx.lineTo(s * 26, -88); ctx.lineTo(0, -96); ctx.closePath();
      }, isOn('m-traps'), w);
      inkLines(new Array(
        new Array(s * 11, -111, s * 20, -105, s * 29, -97), new Array(s * 13, -108, s * 23, -102, s * 33, -95),
        new Array(s * 16, -105, s * 26, -99, s * 37, -93), new Array(s * 19, -102, s * 29, -96, s * 39, -91)
      ), isOn('m-traps'));

      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(s * 34, -64); ctx.lineTo(s * 16, -52); ctx.lineTo(s * 16, -6);
        ctx.lineTo(s * 28, -8); ctx.quadraticCurveTo(s * 36, -34, s * 34, -64); ctx.closePath();
      }, isOn('m-sides'), w);
      inkLines(new Array(
        new Array(s * 33, -60, s * 24, -54, s * 17, -50), new Array(s * 33, -54, s * 24, -48, s * 17, -44),
        new Array(s * 32, -48, s * 24, -42, s * 17, -38), new Array(s * 31, -42, s * 24, -36, s * 17, -32),
        new Array(s * 30, -36, s * 24, -30, s * 17, -26), new Array(s * 30, -30, s * 23, -24, s * 17, -20),
        new Array(s * 29, -24, s * 23, -18, s * 17, -14), new Array(s * 28, -18, s * 22, -12, s * 17, -9)
      ), isOn('m-sides'));

      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(s * 2, -94); ctx.quadraticCurveTo(s * 23, -95, s * 38, -89);
        ctx.bezierCurveTo(s * 41, -73, s * 37, -59, s * 24, -56); ctx.quadraticCurveTo(s * 10, -55, s * 2, -62); ctx.closePath();
      }, isOn('m-chest'), w);
      inkLines(new Array(
        new Array(s * 4, -90, s * 20, -89, s * 35, -90), new Array(s * 4, -86, s * 20, -84, s * 36, -86),
        new Array(s * 4, -82, s * 20, -79, s * 36, -82), new Array(s * 4, -77, s * 20, -74, s * 36, -77),
        new Array(s * 4, -72, s * 19, -69, s * 34, -72), new Array(s * 4, -67, s * 18, -64, s * 32, -67),
        new Array(s * 4, -62, s * 17, -59, s * 28, -62)
      ), isOn('m-chest'));
    });

    new Array(-1, 1).forEach(s => {
      new Array(new Array(-55, -42), new Array(-40, -26), new Array(-24, -6)).forEach(([y1, y2], idx) => {
        fillMuscle(() => {
          ctx.beginPath(); const wBot = idx === 2 ? 12 : 16;
          ctx.moveTo(s * 2, y1); ctx.quadraticCurveTo(s * 10, y1 - 2, s * 16, y1 + 2);
          ctx.lineTo(s * wBot, y2 - 2); ctx.quadraticCurveTo(s * 8, y2 + 2, s * 2, y2); ctx.closePath();
        }, isOn('m-abs'), w);
        inkLines(new Array(
          new Array(s * 4, y1 + 3, s * 9, (y1 + y2) / 2 - 2, s * 14, y2 - 5),
          new Array(s * 4, y1 + 7, s * 8, (y1 + y2) / 2 + 2, s * 12, y2 - 2)
        ), isOn('m-abs'));
      });
    });

    function drawArm(s, shA, elA) {
      ctx.save(); ctx.translate(s * 40, -86); ctx.rotate(shA);
      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(-s * 6, -8); ctx.bezierCurveTo(s * 15, -10, s * 19, 12, s * 9, 26); ctx.lineTo(-s * 5, 22); ctx.closePath();
      }, isOn('m-shoulders'), w);
      inkLines(new Array(
        new Array(s * 8, -5, s * 15, 8, s * 9, 22), new Array(s * 5, -5, s * 11, 8, s * 6, 22),
        new Array(s * 1, -4, s * 7, 9, s * 3, 22), new Array(-s * 2, -2, s * 3, 10, 0, 22), new Array(-s * 4, 0, -s * 1, 10, -s * 3, 22)
      ), isOn('m-shoulders'));

      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(-s * 5, 20); ctx.lineTo(s * 9, 23); ctx.bezierCurveTo(s * 14, 36, s * 12, 50, s * 6, 58);
        ctx.lineTo(-s * 6, 58); ctx.bezierCurveTo(-s * 11, 46, -s * 10, 32, -s * 5, 20); ctx.closePath();
      }, isOn('m-arms'), w);
      inkLines(new Array(
        new Array(s * 5, 23, s * 8, 40, s * 4, 55), new Array(s * 2, 23, s * 4, 40, s * 2, 55),
        new Array(-s * 1, 23, 0, 40, -s * 1, 55), new Array(-s * 4, 24, -s * 6, 40, -s * 3, 55)
      ), isOn('m-arms'));

      ctx.translate(0, 58); ctx.rotate(elA);
      fillMuscle(() => {
        ctx.beginPath(); ctx.moveTo(-s * 6, 0); ctx.lineTo(s * 6, 0); ctx.bezierCurveTo(s * 10, 14, s * 7, 32, s * 4, 48);
        ctx.lineTo(-s * 4, 48); ctx.bezierCurveTo(-s * 8, 32, -s * 9, 14, -s * 6, 0); ctx.closePath();
      }, isOn('m-arms'), w);
      inkLines(new Array(
        new Array(s * 3, 4, s * 5, 24, s * 2, 44), new Array(0, 4, s * 1, 24, 0, 44), new Array(-s * 3, 4, -s * 5, 24, -s * 2, 44)
      ), isOn('m-arms'));

      ctx.translate(0, 52);
      const m = ctx.getTransform();
      handPts.push({ x: (m.e / dpr) - W / 2, y: (m.f / dpr) - 146 });
      ctx.fillStyle = '#2c323d'; ctx.strokeStyle = '#07090e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      if (isDBEx) {
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-13, -2, 26, 4);
        ctx.fillStyle = accent; ctx.fillRect(-15, -7, 5, 14); ctx.fillRect(10, -7, 5, 14);
      } else if (isKBEx) {
        ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 3, 6, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, 12, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (isBandEx) {
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = accent; ctx.lineWidth = 1.6;
        ctx.fillRect(-7, -2.5, 14, 5); ctx.strokeRect(-7, -2.5, 14, 5);
      }
      ctx.restore();
    }

    drawArm(-1, shL, elL);
    drawArm(1, shR, elR);
    ctx.restore();
    ctx.restore();

    if (handPts.length === 2) {
      const [h1, h2] = handPts;
      ctx.save(); ctx.translate(W / 2, 146);
      if (isBarbellEx) {
        const ang = Math.atan2(h2.y - h1.y, h2.x - h1.x);
        const span = Math.max(156, Math.hypot(h2.x - h1.x, h2.y - h1.y) + 46);
        const half = span / 2;
        const cx = (h1.x + h2.x) / 2, cy = (h1.y + h2.y) / 2;
        ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-half, -2.5, span, 5);
        ctx.fillStyle = accent;
        ctx.fillRect(-half + 4, -14, 7, 28); ctx.fillRect(-half + 13, -11, 5, 22);
        ctx.fillRect(half - 11, -14, 7, 28); ctx.fillRect(half - 18, -11, 5, 22);
      } else if (isBandEx) {
        ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.shadowColor = accent; ctx.shadowBlur = 12;
        ctx.beginPath();
        if (mode === 'pullapart' || mode === 'latraise') { ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); }
        else { ctx.moveTo(h1.x, h1.y); ctx.lineTo(-17, 144); ctx.lineTo(17, 144); ctx.lineTo(h2.x, h2.y); }
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  animFrameId = requestAnimationFrame(renderFrame);
}
