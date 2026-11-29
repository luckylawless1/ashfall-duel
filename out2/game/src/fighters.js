// Ashfall Duel — the fighters. A Fighter is a state machine: idle, walk, jump,
// crouch-block, attack (jab / kick / air kick / blast), hitstun and KO. It owns
// its health, meter, position and facing, and reports the hitbox of its active move.
'use strict';

const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', KO: 'ko', WIN: 'win',
};

class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = ARENA.groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.move = null; // active move key from MOVES
    this.moveFrame = 0;
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.onGround = true;
    this.walkCycle = 0;
    this.flash = 0; // white hit-flash frames
    this.hasHit = false; // this swing already landed
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }

  reset(x, facing) {
    this.x = x; this.y = ARENA.groundY;
    this.vx = 0; this.vy = 0; this.facing = facing;
    this.state = STATE.IDLE; this.stateFrame = 0;
    this.move = null; this.moveFrame = 0;
    this.health = 100; this.meter = 0;
    this.onGround = true; this.flash = 0; this.hasHit = false;
  }

  isBusy() {
    return this.state === STATE.ATTACK || this.state === STATE.HIT || this.state === STATE.KO || this.state === STATE.WIN;
  }

  startMove(key) {
    if (this.state === STATE.KO || this.state === STATE.WIN) return false;
    if (key === 'blast' && this.meter < 50) return false;
    if (key === 'blast') this.meter -= 50;
    this.move = key;
    this.moveFrame = 0;
    this.hasHit = false;
    this.state = STATE.ATTACK;
    this.stateFrame = 0;
    return true;
  }

  takeHit(move, fromX) {
    if (this.state === STATE.KO) return 0;
    const blocking = this.state === STATE.BLOCK && this.onGround;
    const dmg = blocking ? 1 : move.damage;
    this.health = Math.max(0, this.health - dmg);
    this.meter = Math.min(100, this.meter + 6);
    this.flash = blocking ? 2 : 6;
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.stateFrame = 0;
      this.vx = (this.x < fromX ? -1 : 1) * 6;
      this.vy = -7;
      this.onGround = false;
      return dmg;
    }
    if (!blocking) {
      this.state = STATE.HIT;
      this.stateFrame = 0;
      this.vx = (this.x < fromX ? -1 : 1) * move.knock;
    }
    return dmg;
  }

  // The strike's hitbox while its active frames run, else null.
  strikeBox() {
    if (this.state !== STATE.ATTACK || !this.move) return null;
    const m = MOVES[this.move];
    if (this.moveFrame < m.startup || this.moveFrame >= m.startup + m.active) return null;
    if (this.move === 'blast') return null; // the projectile is its own object
    const reach = m.reach;
    const front = this.x + this.facing * (this.width / 2);
    const x0 = this.facing === 1 ? front : front - reach;
    const y0 = this.move === 'airKick' ? this.y - this.height - 10 : this.y - this.height + 26;
    return { x: x0, y: y0, w: reach, h: 52 };
  }

  bodyBox() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  update(input, foe) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    if (this.state === STATE.KO || this.state === STATE.WIN) {
      this.applyPhysics();
      return;
    }
    // Face the foe whenever free.
    if (!this.isBusy()) this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === STATE.ATTACK) {
      this.moveFrame++;
      const m = MOVES[this.move];
      if (this.move === 'blast' && this.moveFrame === m.startup) {
        this.spawnBlast = true; // main.js turns this into a projectile
      }
      if (this.moveFrame >= m.startup + m.active + m.recovery) {
        this.move = null;
        this.state = STATE.IDLE;
        this.stateFrame = 0;
      }
      this.applyPhysics();
      return;
    }

    if (this.state === STATE.HIT) {
      if (this.stateFrame >= 12) { this.state = STATE.IDLE; this.stateFrame = 0; }
      this.applyPhysics();
      return;
    }

    // Free states: walk, jump, block, attacks.
    if (this.onGround && input.block) {
      this.state = STATE.BLOCK;
      this.vx = 0;
    } else if (this.onGround && input.jump) {
      this.vy = this.def.jump;
      this.onGround = false;
      this.state = STATE.JUMP;
      SoundFX.jump();
    } else if (this.onGround && input.jab) {
      if (this.startMove('jab')) SoundFX.swing();
    } else if (this.onGround && input.kick) {
      if (this.startMove('kick')) SoundFX.swing();
    } else if (input.blast) {
      if (this.startMove('blast')) SoundFX.blast();
    } else if (!this.onGround && input.kick) {
      if (this.startMove('airKick')) SoundFX.swing();
    } else if (this.onGround && (input.left || input.right)) {
      this.state = STATE.WALK;
      this.walkCycle += 1;
      const dir = input.left ? -1 : 1;
      this.vx = dir * this.def.speed;
    } else if (this.onGround) {
      this.state = STATE.IDLE;
      this.vx = 0;
    } else {
      this.state = STATE.JUMP;
    }
    this.applyPhysics();
  }

  applyPhysics() {
    if (!this.onGround) this.vy += ARENA.gravity;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= ARENA.groundY) {
      this.y = ARENA.groundY;
      this.vy = 0;
      this.onGround = true;
      if (this.state === STATE.JUMP) { this.state = STATE.IDLE; this.stateFrame = 0; }
    }
    const half = this.width / 2;
    if (this.x < ARENA.leftWall + half) this.x = ARENA.leftWall + half;
    if (this.x > ARENA.rightWall - half) this.x = ARENA.rightWall - half;
    // Friction on the ground when not walking.
    if (this.onGround && this.state !== STATE.WALK) this.vx *= 0.6;
    if (Math.abs(this.vx) < 0.1) this.vx = 0;
  }
}

// A fireball from the blast move: flies straight, dies on a hit or a wall.
class Blast {
  constructor(x, y, dir, owner) {
    this.x = x; this.y = y; this.dir = dir; this.owner = owner;
    this.speed = 9;
    this.r = 16;
    this.alive = true;
    this.trail = [];
  }

  box() { return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 }; }

  update() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();
    this.x += this.dir * this.speed;
    if (this.x < ARENA.leftWall - 20 || this.x > ARENA.rightWall + 20) this.alive = false;
  }
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
