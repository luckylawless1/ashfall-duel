// Ashfall Duel — keyboard and mouse input. Tracks held keys and one-frame presses
// so a tap is never lost between frames, and maps each player's keys from config.
'use strict';

const Input = {
  held: {},
  pressed: {},
  mouse: { x: 0, y: 0, clicked: false },

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.held[e.code]) this.pressed[e.code] = true;
      this.held[e.code] = true;
      SoundFX.unlock();
    });
    window.addEventListener('keyup', (e) => { this.held[e.code] = false; });
    window.addEventListener('blur', () => { this.held = {}; });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.clicked = true;
      SoundFX.unlock();
    });
  },

  // Call at the end of each frame: presses only live for one frame.
  endFrame() {
    this.pressed = {};
    this.mouse.clicked = false;
  },

  down(code) { return !!this.held[code]; },
  hit(code) { return !!this.pressed[code]; },

  // Reads one player's intent for this frame from the key map in config.js.
  readPlayer(map) {
    return {
      left: this.down(map.left),
      right: this.down(map.right),
      jump: this.hit(map.jump),
      block: this.down(map.block),
      jab: this.hit(map.jab),
      kick: this.hit(map.kick),
      blast: this.hit(map.blast),
    };
  },
};
