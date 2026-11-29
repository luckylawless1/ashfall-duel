// Ashfall Duel — the match itself: the frame loop, hit resolution, rounds and timer,
// the title / fight / round-end flow, and the ?shot= staging used for screenshots.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const PHASE = { TITLE: 'title', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd' };

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot') || '';
const seed = Number(params.get('seed') || '7');

const p1 = new Fighter(FIGHTERS.pyra, 420, 1);
const p2 = new Fighter(FIGHTERS.terra, 860, -1);
const embers = new EmberField(70, seed);
const sparks = new Sparks();
let blasts = [];

let phase = PHASE.TITLE;
let phaseFrame = 0;
let frame = 0;
let timer = ARENA.roundTime;
let timerAcc = 0;
let round = 1;
let hitStop = 0;
let bannerText = { big: '', small: '' };
let winner = null;
let demoAI = false;
let stageSpark = null; // staged shots re-burst their sparks every frame so the capture catches them

function resetPositions() {
  p1.reset(420, 1);
  p2.reset(860, -1);
  blasts = [];
  timer = ARENA.roundTime;
  timerAcc = 0;
}

function startMatch() {
  p1.roundsWon = 0;
  p2.roundsWon = 0;
  round = 1;
  resetPositions();
  phase = PHASE.FIGHT;
  phaseFrame = 0;
  SoundFX.roundStart();
}

function startRound() {
  resetPositions();
  phase = PHASE.FIGHT;
  phaseFrame = 0;
  SoundFX.roundStart();
}

function endRound(w) {
  winner = w;
  if (w) {
    w.roundsWon++;
    w.state = STATE.WIN;
    w.stateFrame = 0;
    SoundFX.win();
  } else {
    SoundFX.ko();
  }
  const matchOver = (w && w.roundsWon >= ARENA.roundsToWin) || !w;
  bannerText = {
    big: w ? w.def.name + ' WINS!' : 'DRAW!',
    small: matchOver ? 'Press R for a rematch' : 'Round ' + (round + 1) + ' begins…',
  };
  phase = matchOver ? PHASE.MATCH_END : PHASE.ROUND_END;
  phaseFrame = 0;
  hitStop = 18;
  Shake.add(10);
}

function resolveHits() {
  for (const [att, def] of [[p1, p2], [p2, p1]]) {
    const box = att.strikeBox();
    if (!box || att.hasHit) continue;
    if (boxesOverlap(box, def.bodyBox())) {
      att.hasHit = true;
      const wasBlocking = def.state === STATE.BLOCK && def.onGround;
      const dmg = def.takeHit(MOVES[att.move], att.x);
      sparks.burst(def.x + (att.facing * -20), def.y - def.height * 0.6, MOVES[att.move].spark, att.def.jabColor);
      att.meter = Math.min(100, att.meter + MOVES[att.move].meter);
      hitStop = wasBlocking ? 3 : (att.move === 'kick' ? 6 : 4);
      Shake.add(wasBlocking ? 2 : (att.move === 'kick' ? 7 : 4));
      if (wasBlocking) SoundFX.block();
      else if (att.move === 'kick') SoundFX.heavyHit();
      else SoundFX.hit();
      if (def.health <= 0) endRound(att);
    }
  }
  // Projectiles.
  for (const b of blasts) {
    if (!b.alive) continue;
    const foe = b.owner === p1 ? p2 : p1;
    if (foe.state !== STATE.KO && boxesOverlap(b.box(), foe.bodyBox())) {
      b.alive = false;
      const wasBlocking = foe.state === STATE.BLOCK && foe.onGround;
      foe.takeHit(MOVES.blast, b.x);
      sparks.burst(b.x, b.y, 'blast');
      hitStop = wasBlocking ? 3 : 7;
      Shake.add(8);
      if (wasBlocking) SoundFX.block(); else SoundFX.heavyHit();
      if (foe.health <= 0) endRound(b.owner);
    }
  }
  blasts = blasts.filter((b) => b.alive);
}

function stepAI(f, foe) {
  // Simple demo driver: walk in, strike when close, block sometimes, jump rarely.
  const r = Math.random();
  const dist = Math.abs(foe.x - f.x);
  const input = { left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false };
  const dir = foe.x > f.x ? 'right' : 'left';
  if (f.state === STATE.HIT || f.isBusy()) return input;
  if (dist > 110) {
    input[dir] = true;
    if (r < 0.02) input.jump = true;
  } else if (dist > 70) {
    if (r < 0.10) input.kick = true;
    else if (r < 0.25) input.jab = true;
    else input[dir] = true;
  } else {
    if (r < 0.30) input.jab = true;
    else if (r < 0.45) input.kick = true;
    else if (r < 0.55) input.block = true;
    else if (r < 0.60 && f.meter >= 50) input.blast = true;
    else input[dir] = true;
  }
  return input;
}

function update() {
  frame++;
  // Staged screenshots freeze their clock so the banner and pose hold for the capture.
  if (shotMode !== 'clash' && shotMode !== 'ko') phaseFrame++;
  embers.update();
  sparks.update();
  if (stageSpark) sparks.burst(stageSpark.x, stageSpark.y, stageSpark.kind, stageSpark.color);

  if (phase === PHASE.TITLE) {
    // Fighters idle on the ring behind the title.
    p1.update({ left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false }, p2);
    p2.update({ left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false }, p1);
    if (Input.hit('Enter') || Input.mouse.clicked) startMatch();
    return;
  }

  if (phase === PHASE.ROUND_END || phase === PHASE.MATCH_END) {
    p1.update({ left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false }, p2);
    p2.update({ left: false, right: false, jump: false, block: false, jab: false, kick: false, blast: false }, p1);
    if (hitStop > 0) { hitStop--; return; }
    if (phase === PHASE.ROUND_END && phaseFrame > 150) { round++; startRound(); }
    if (phase === PHASE.MATCH_END && (Input.hit('KeyR') || Input.mouse.clicked) && phaseFrame > 60) startMatch();
    return;
  }

  // FIGHT phase.
  if (hitStop > 0) { hitStop--; return; }
  timerAcc++;
  if (timerAcc >= 60) { timerAcc = 0; timer--; }
  if (timer <= 0) {
    endRound(p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2));
    return;
  }

  const in1 = demoAI ? stepAI(p1, p2) : Input.readPlayer(CONTROLS.p1);
  const in2 = demoAI ? stepAI(p2, p1) : Input.readPlayer(CONTROLS.p2);
  p1.update(in1, p2);
  p2.update(in2, p1);

  // Keep the fighters from walking through each other.
  const minGap = (p1.width + p2.width) / 2 - 6;
  if (p1.onGround && p2.onGround && Math.abs(p1.x - p2.x) < minGap && p1.y === p2.y) {
    const mid = (p1.x + p2.x) / 2;
    const dir = p1.x < p2.x ? -1 : 1;
    p1.x = mid + dir * minGap / 2;
    p2.x = mid - dir * minGap / 2;
  }

  for (const f of [p1, p2]) {
    if (f.spawnBlast) {
      f.spawnBlast = false;
      blasts.push(new Blast(f.x + f.facing * 60, f.y - f.height * 0.62, f.facing, f));
    }
  }
  for (const b of blasts) b.update();
  resolveHits();
}

function draw() {
  ctx.save();
  const off = Shake.offset();
  ctx.translate(off.x, off.y);
  drawStage(ctx, frame);
  embers.draw(ctx);
  drawFighter(ctx, p2, frame);
  drawFighter(ctx, p1, frame);
  for (const b of blasts) drawBlast(ctx, b);
  sparks.draw(ctx);
  ctx.restore();
  drawHUD(ctx, p1, p2, timer, round);
  if (phase === PHASE.TITLE) drawTitle(ctx, frame);
  if ((phase === PHASE.ROUND_END || phase === PHASE.MATCH_END) && phaseFrame < 150) {
    banner(ctx, bannerText.big, bannerText.small);
  }
  if (phase === PHASE.FIGHT && phaseFrame < 90) {
    banner(ctx, 'ROUND ' + round, 'FIGHT!', '#fff');
  }
}

function loop() {
  update();
  draw();
  Input.endFrame();
  requestAnimationFrame(loop);
}

// Staged scenes for screenshots: real renders of this same code, frozen in a pose.
function stageShot(kind) {
  if (kind === 'start') {
    phase = PHASE.TITLE;
    p1.reset(420, 1); p2.reset(860, -1);
  } else if (kind === 'clash') {
    startMatch();
    p1.health = 62; p2.health = 78;
    p1.meter = 64; p2.meter = 38;
    timer = 43;
    p1.x = 530; p2.x = 715;
    p1.startMove('kick');
    p1.moveFrame = MOVES.kick.startup + 1;
    p2.state = STATE.HIT;
    p2.stateFrame = 3;
    phaseFrame = 100; // past the ROUND banner, so the fighters stay the subject
    stageSpark = { x: 685, y: 425, kind: 'big', color: p1.def.jabColor };
    hitStop = 9999; // freeze the frame for the capture
  } else if (kind === 'ko') {
    startMatch();
    round = 2;
    p1.roundsWon = 1;
    p2.health = 0;
    p2.state = STATE.KO;
    p2.stateFrame = 40;
    p2.x = 820;
    p1.x = 560;
    p1.state = STATE.WIN;
    p1.meter = 80;
    timer = 21;
    bannerText = { big: 'PYRA WINS!', small: 'Press R for a rematch' };
    phase = PHASE.MATCH_END;
    phaseFrame = 30;
    stageSpark = { x: 820, y: 480, kind: 'big', color: '#ffe066' };
    hitStop = 9999;
  } else if (kind === 'fight') {
    demoAI = true;
    startMatch();
  }
}

Input.init(canvas);
if (shotMode) stageShot(shotMode);
// Small read-only hook for local playtests; the game never reads it back.
window.__ashfall = { get phase() { return phase; }, get round() { return round; }, p1, p2 };
requestAnimationFrame(loop);
