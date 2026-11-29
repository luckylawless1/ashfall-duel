// Ashfall Duel — everything the eye sees: the volcanic stage, the two fighters
// drawn pose by pose from canvas shapes, the health bars, meter, timer and banners.
'use strict';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, frame) {
  // Dusk sky over a volcano: gradient, distant cone, sun glow, arena floor.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#1b0f2a');
  sky.addColorStop(0.45, '#3d1730');
  sky.addColorStop(0.75, '#7a2e22');
  sky.addColorStop(1, '#2a1210');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Low sun and drifting smoke.
  const glow = ctx.createRadialGradient(640, 300, 10, 640, 300, 260);
  glow.addColorStop(0, 'rgba(255,170,80,0.55)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(380, 40, 520, 520);
  ctx.fillStyle = '#ffb35c';
  ctx.beginPath();
  ctx.arc(640, 300, 46, 0, Math.PI * 2);
  ctx.fill();

  // Volcano silhouette and torii gate posts framing the ring.
  ctx.fillStyle = '#241028';
  ctx.beginPath();
  ctx.moveTo(60, 470); ctx.lineTo(330, 210); ctx.lineTo(430, 210);
  ctx.lineTo(520, 330); ctx.lineTo(640, 330); ctx.lineTo(760, 470);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7b2f';
  ctx.beginPath();
  ctx.moveTo(330, 210); ctx.lineTo(430, 210); ctx.lineTo(410, 250); ctx.lineTo(350, 250);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#160a20';
  ctx.fillRect(0, 430, ARENA.width, 40);

  // Stone ring floor with cracks and a glowing lava seam.
  const floor = ctx.createLinearGradient(0, ARENA.groundY, 0, ARENA.height);
  floor.addColorStop(0, '#4a3a4d');
  floor.addColorStop(0.12, '#33273a');
  floor.addColorStop(1, '#1c121f');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
  ctx.strokeStyle = 'rgba(255,120,40,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.groundY + 2);
  ctx.lineTo(ARENA.width, ARENA.groundY + 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (const [x0, y0, x1, y1] of [[180, 620, 260, 660], [900, 615, 990, 668], [520, 640, 600, 700], [1080, 625, 1140, 690]]) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  // Braziers at the ring's corners.
  for (const bx of [110, 1170]) {
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(bx - 16, ARENA.groundY - 58, 32, 58);
    ctx.fillStyle = '#ff8c2e';
    ctx.beginPath();
    ctx.arc(bx, ARENA.groundY - 62, 12 + Math.sin(frame * 0.15 + bx) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(bx, ARENA.groundY - 62, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Draws one fighter facing right; the caller mirrors with scale(-1, 1) when needed.
function drawFighter(ctx, f, frame) {
  const d = f.def;
  const bob = f.state === STATE.IDLE ? Math.sin(frame * 0.09 + (d.id === 'pyra' ? 0 : 2)) * 2 : 0;
  const lean = f.state === STATE.HIT ? -0.22 : f.state === STATE.BLOCK ? 0.08 : 0;
  const flash = f.flash > 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  const figScale = d.height / 170;
  ctx.scale(f.facing * figScale, figScale);
  ctx.rotate(lean);

  if (f.state === STATE.KO) {
    // Lying flat, stars circling.
    ctx.rotate(-Math.PI / 2 * 0.96);
    ctx.translate(0, 6);
  } else {
    ctx.translate(0, bob);
  }

  const skin = flash ? '#ffffff' : d.skin;
  const dark = flash ? '#e8e8e8' : d.skinDark;
  const h = d.height;
  const crouch = f.state === STATE.BLOCK ? 10 : 0;
  const hipY = -h * 0.52 + crouch;
  const shoulderY = -h * 0.82 + crouch;
  const headY = -h * 0.94 + crouch;

  // Legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = d.id === 'terra' ? 15 : 11;
  ctx.lineCap = 'round';
  if (f.state === STATE.WALK) {
    const sw = Math.sin(f.walkCycle * 0.35) * 16;
    ctx.beginPath(); ctx.moveTo(-4, hipY); ctx.lineTo(-14 + sw, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, hipY); ctx.lineTo(16 - sw, 0); ctx.stroke();
  } else if (f.state === STATE.JUMP || f.state === STATE.ATTACK && f.move === 'airKick') {
    ctx.beginPath(); ctx.moveTo(-4, hipY); ctx.lineTo(-18, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, hipY); ctx.lineTo(14, -30); ctx.stroke();
  } else if (f.state === STATE.ATTACK && f.move === 'kick') {
    // Standing leg + extended kick leg.
    ctx.beginPath(); ctx.moveTo(-6, hipY); ctx.lineTo(-10, 0); ctx.stroke();
    ctx.strokeStyle = skin;
    ctx.lineWidth = d.id === 'terra' ? 16 : 12;
    ctx.beginPath(); ctx.moveTo(4, hipY + 4); ctx.lineTo(96, hipY - 18); ctx.stroke();
    // Foot.
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(100, hipY - 18, 9, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(-6, hipY); ctx.lineTo(-12, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, hipY); ctx.lineTo(14, 0); ctx.stroke();
  }

  // Torso.
  ctx.fillStyle = skin;
  if (d.id === 'terra') {
    roundRect(ctx, -30, shoulderY - 6, 62, hipY - shoulderY + 12, 12);
  } else {
    roundRect(ctx, -24, shoulderY - 6, 48, hipY - shoulderY + 12, 10);
  }
  ctx.fill();
  // Sash / belt.
  ctx.fillStyle = d.cloth;
  ctx.fillRect(-30, hipY - 8, 62, 9);
  if (d.id === 'pyra') {
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.moveTo(30, hipY - 8); ctx.lineTo(52, hipY + 16); ctx.lineTo(38, hipY + 20); ctx.closePath(); ctx.fill();
  }

  // Terra's rocky shoulder plates.
  if (d.id === 'terra') {
    ctx.fillStyle = '#8fa07f';
    ctx.beginPath(); ctx.arc(-20, shoulderY + 2, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(22, shoulderY + 2, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a6b52';
    ctx.beginPath(); ctx.arc(-20, shoulderY - 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(22, shoulderY - 2, 7, 0, Math.PI * 2); ctx.fill();
  }

  // Arms.
  ctx.strokeStyle = skin;
  ctx.lineWidth = d.id === 'terra' ? 13 : 10;
  const armY = shoulderY + 12;
  if (f.state === STATE.ATTACK && f.move === 'jab') {
    ctx.beginPath(); ctx.moveTo(10, armY); ctx.lineTo(72, armY - 4); ctx.stroke();
    ctx.fillStyle = d.jabColor;
    ctx.beginPath(); ctx.arc(76, armY - 4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, armY); ctx.lineTo(-20, armY + 16); ctx.stroke();
  } else if (f.state === STATE.ATTACK && f.move === 'blast') {
    ctx.beginPath(); ctx.moveTo(8, armY); ctx.lineTo(58, armY - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, armY + 12); ctx.lineTo(56, armY + 2); ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.arc(62, armY - 4, 10 + Math.sin(frame * 0.4) * 3, 0, Math.PI * 2); ctx.fill();
  } else if (f.state === STATE.BLOCK) {
    ctx.beginPath(); ctx.moveTo(6, armY); ctx.lineTo(30, armY - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, armY + 12); ctx.lineTo(30, armY + 8); ctx.stroke();
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(34, armY + 4, 20, -1.2, 1.2); ctx.stroke();
  } else if (f.state === STATE.WIN) {
    ctx.beginPath(); ctx.moveTo(10, armY); ctx.lineTo(26, armY - 52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, armY); ctx.lineTo(-22, armY + 14); ctx.stroke();
  } else {
    const guard = Math.sin(frame * 0.09) * 2;
    ctx.beginPath(); ctx.moveTo(8, armY); ctx.lineTo(26, armY - 6 + guard); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, armY + 12); ctx.lineTo(24, armY + 20 - guard); ctx.stroke();
  }

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(8, headY, 17, 0, Math.PI * 2); ctx.fill();
  // Eyes.
  ctx.fillStyle = '#1a1216';
  ctx.beginPath(); ctx.arc(16, headY - 2, 2.6, 0, Math.PI * 2); ctx.fill();
  if (f.state === STATE.KO) {
    ctx.strokeStyle = '#1a1216';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, headY - 6); ctx.lineTo(20, headY + 2); ctx.moveTo(20, headY - 6); ctx.lineTo(12, headY + 2); ctx.stroke();
  }
  // Pyra's flame hair; Terra's stone brow.
  if (d.id === 'pyra') {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(-8, headY - 10);
    ctx.quadraticCurveTo(-2, headY - 38, 12, headY - 30);
    ctx.quadraticCurveTo(20, headY - 18, 24, headY - 8);
    ctx.quadraticCurveTo(10, headY - 14, -8, headY - 10);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath(); ctx.moveTo(-8, headY - 8); ctx.lineTo(26, headY - 6); ctx.lineTo(26, headY - 1); ctx.lineTo(-8, headY - 3); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(4, headY - 12, 13, Math.PI, 0); ctx.fill();
    ctx.fillRect(-9, headY - 14, 26, 5);
    ctx.fillStyle = d.accent;
    ctx.fillRect(6, headY - 5, 18, 4);
  }

  ctx.restore();

  // KO stars.
  if (f.state === STATE.KO) {
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i++) {
      const a = frame * 0.06 + i * 2.1;
      const sx = f.x + Math.cos(a) * 46;
      const sy = f.y - f.height - 6 + Math.sin(a) * 10;
      ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawBlast(ctx, b) {
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    ctx.globalAlpha = (i / b.trail.length) * 0.5;
    ctx.fillStyle = '#ff7b2f';
    ctx.beginPath(); ctx.arc(t.x, t.y, 10, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 22);
  g.addColorStop(0, '#fff3c4');
  g.addColorStop(0.5, '#ff9d2e');
  g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(b.x, b.y, 22, 0, Math.PI * 2); ctx.fill();
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe066');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 5);
  ctx.stroke();
}

function drawHUD(ctx, p1, p2, timer, round) {
  ctx.textBaseline = 'alphabetic';
  // Names + health.
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'left';
  ctx.fillText('PYRA', 40, 48);
  ctx.fillStyle = '#9fe870';
  ctx.textAlign = 'right';
  ctx.fillText('TERRA', 1240, 48);
  bar(ctx, 40, 58, 480, 22, p1.health / 100, '#e8572a', false);
  bar(ctx, 760, 58, 480, 22, p2.health / 100, '#7d8c6f', true);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 100, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#9fe870' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 100, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#0c0a10';
  roundRect(ctx, 600, 30, 80, 62, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  roundRect(ctx, 600, 30, 80, 62, 8);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 76);
  // Meters.
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('EMBER ' + (p1.meter >= 50 ? '● READY (H)' : Math.floor(p1.meter) + '%'), 40, 126);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cfe8a0';
  ctx.fillText('EMBER ' + (p2.meter >= 50 ? '● READY (/)' : Math.floor(p2.meter) + '%'), 1240, 126);
  bar(ctx, 40, 132, 220, 10, p1.meter / 100, '#ff9d2e', false);
  bar(ctx, 1020, 132, 220, 10, p2.meter / 100, '#9fe870', true);
  // Round label.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROUND ' + round, 640, 116);
}

function banner(ctx, big, small, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,16,0.55)';
  ctx.fillRect(0, 250, ARENA.width, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = color || '#ffd166';
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillText(big, 640, 330);
  ctx.shadowBlur = 0;
  if (small) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(small, 640, 392);
  }
  ctx.restore();
}

function drawTitle(ctx, frame) {
  ctx.fillStyle = 'rgba(10,6,16,0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7b2f';
  ctx.font = 'bold 96px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(255,110,20,0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('ASHFALL', 640, 190);
  ctx.fillStyle = '#ffd166';
  ctx.fillText('DUEL', 640, 288);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff';
  ctx.font = '28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Two fighters. One ring of ash. Best of three rounds.', 640, 350);
  const blink = Math.sin(frame * 0.08) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 32px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 440);
  }
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G kick · H ember blast', 640, 510);
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . kick · / ember blast', 640, 544);
  ctx.fillStyle = '#b9a8c9';
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Jab is fast and short · Kick is slow and long · Blast costs 50 ember · Block stops all but 1 chip damage', 640, 592);
}
