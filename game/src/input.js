// Keyboard, mouse and touch input, polled by the game loop each frame.
export class Input {
  constructor(target) {
    this.jumpQueued = false;
    this.duckHeld = false;
    this.pauseQueued = false;
    this.confirmQueued = false;
    this.muteQueued = false;
    this.pointer = { x: 0, y: 0, down: false, clicked: false };

    target.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const key = event.code;
      if (key === 'Space' || key === 'ArrowUp' || key === 'KeyW') {
        this.jumpQueued = true;
        event.preventDefault();
      } else if (key === 'ArrowDown' || key === 'KeyS') {
        this.duckHeld = true;
        event.preventDefault();
      } else if (key === 'KeyP' || key === 'Escape') {
        this.pauseQueued = true;
      } else if (key === 'Enter' || key === 'KeyR') {
        this.confirmQueued = true;
      } else if (key === 'KeyM') {
        this.muteQueued = true;
      }
    });
    target.addEventListener('keyup', (event) => {
      if (event.code === 'ArrowDown' || event.code === 'KeyS') this.duckHeld = false;
    });
    target.addEventListener('pointerdown', (event) => {
      this.pointer.down = true;
      this.pointer.clicked = true;
      this.jumpQueued = true;
      this.setPointer(event, target);
    });
    target.addEventListener('pointerup', () => { this.pointer.down = false; });
    target.addEventListener('pointermove', (event) => this.setPointer(event, target));
  }

  setPointer(event, target) {
    const rect = target.getBoundingClientRect();
    this.pointer.x = (event.clientX - rect.left) * (target.width / rect.width);
    this.pointer.y = (event.clientY - rect.top) * (target.height / rect.height);
  }

  // Reads and clears the one-frame queues; duck stays level-triggered.
  poll() {
    const frame = {
      jump: this.jumpQueued,
      duck: this.duckHeld,
      pause: this.pauseQueued,
      confirm: this.confirmQueued,
      mute: this.muteQueued,
      clicked: this.pointer.clicked,
      pointerX: this.pointer.x,
      pointerY: this.pointer.y,
    };
    this.jumpQueued = false;
    this.pauseQueued = false;
    this.confirmQueued = false;
    this.muteQueued = false;
    this.pointer.clicked = false;
    return frame;
  }
}
