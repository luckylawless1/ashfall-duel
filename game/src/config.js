// Ashfall Duel — tuning and fighter definitions. One file, one job: numbers only.
'use strict';

const ARENA = {
  width: 1280,
  height: 720,
  groundY: 588,
  leftWall: 70,
  rightWall: 1210,
  gravity: 0.85,
  roundTime: 60,
  roundsToWin: 2,
};

// Seeded random so staged screenshots are stable frame to frame.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Moves: startup / active / recovery in frames (60fps), reach in px, damage, knockback.
const MOVES = {
  jab:     { startup: 4,  active: 3,  recovery: 9,  reach: 88,  damage: 6,  knock: 3,  meter: 8,  spark: 'small' },
  kick:    { startup: 8,  active: 4,  recovery: 16, reach: 118, damage: 11, knock: 7,  meter: 12, spark: 'big' },
  airKick: { startup: 5,  active: 6,  recovery: 10, reach: 108, damage: 9,  knock: 6,  meter: 10, spark: 'big' },
  blast:   { startup: 14, active: 2,  recovery: 22, reach: 0,   damage: 13, knock: 9,  meter: -50, spark: 'blast' },
};

const FIGHTERS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'the Ember Dancer',
    skin: '#e8572a',
    skinDark: '#a83216',
    cloth: '#ffd166',
    hair: '#ff7b2f',
    accent: '#ffcf3f',
    height: 205,
    width: 62,
    speed: 4.6,
    jump: -15.5,
    jabColor: '#ffb347',
    desc: 'Fast fists, quick feet. Her jab is the fastest in the arena.',
  },
  terra: {
    id: 'terra',
    name: 'TERRA',
    title: 'the Ashen Boulder',
    skin: '#7d8c6f',
    skinDark: '#4c5a44',
    cloth: '#c9b458',
    hair: '#5a6b52',
    accent: '#9fe870',
    height: 222,
    width: 76,
    speed: 3.7,
    jump: -14,
    jabColor: '#cfe8a0',
    desc: 'Slow, heavy, unmovable. His kick reaches further than anyone.',
  },
};

const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', blast: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', blast: 'Slash' },
};
