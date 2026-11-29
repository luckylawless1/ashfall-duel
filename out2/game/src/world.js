// Ashfall Duel — the arena's life: drifting embers, hit sparks, floating dust and
// the screen shake that sells a heavy blow. Pure visuals; no gameplay state.
'use strict';

class EmberField {
  constructor(count, seed) {
    this.parts = [];
    const rng = mulberry32(seed);
    for (let i = 0; i < count; i++) {
      this.parts.push({
        x: rng() * ARENA.width,
        y: rng() * ARENA.height,
        s: 1 + rng() * 3,
        vy: 0.25 + rng() * 0.8,
        vx: (rng() - 0.5) * 0.4,
        hue: rng() < 0.7 ? '255,140,50' : '255,200,90',
        a: 0.35 + rng() * 0.5,
        tw: rng() * Math.PI * 2,
      });
    }
  }

  update() {
    for (const p of this.parts) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(p.tw += 0.02) * 0.15;
      if (p.y > ARENA.height + 4) { p.y = -4; p.x = Math.random() * ARENA.width; }
    }
  }

  draw(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = p.a * (0.7 + 0.3 * Math.sin(p.tw * 3));
      ctx.fillStyle = `rgb(${p.hue})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

class Sparks {
  constructor() { this.list = []; }

  burst(x, y, kind, color) {
    const n = kind === 'big' ? 16 : kind === 'blast' ? 22 : 9;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * (kind === 'blast' ? 7 : 5);
      this.list.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 14 + Math.random() * 10,
        max: 24,
        size: 2 + Math.random() * 3.5,
        color: color || (kind === 'blast' ? '#ff9d2e' : '#ffe066'),
      });
    }
  }

  update() {
    for (const s of this.list) {
      s.x += s.vx; s.y += s.vy; s.vy += 0.25; s.vx *= 0.94;
      s.life--;
    }
    this.list = this.list.filter((s) => s.life > 0);
  }

  draw(ctx) {
    for (const s of this.list) {
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

const Shake = {
  mag: 0,
  add(m) { this.mag = Math.min(14, this.mag + m); },
  offset() {
    if (this.mag <= 0.2) return { x: 0, y: 0 };
    const ox = (Math.random() * 2 - 1) * this.mag;
    const oy = (Math.random() * 2 - 1) * this.mag * 0.6;
    this.mag *= 0.82;
    return { x: ox, y: oy };
  },
};
