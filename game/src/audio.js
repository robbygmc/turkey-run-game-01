// Tiny WebAudio synth: gobbles, jumps, hits and a cheerful farmyard loop.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = 0;
    this.noteIndex = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  jump() { this.tone(320, 0.16, 'square', 0.08, 640); }
  flap() { this.tone(520, 0.12, 'triangle', 0.09, 880); }
  duck() { this.tone(220, 0.1, 'triangle', 0.06, 160); }
  corn() { this.tone(880, 0.09, 'sine', 0.12, 1320); }
  golden() { this.tone(660, 0.22, 'sine', 0.14, 1560); }
  hit() { this.tone(180, 0.25, 'sawtooth', 0.14, 70); }
  nearMiss() { this.tone(990, 0.07, 'sine', 0.07, 1240); }
  gobble() {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => this.tone(340 + i * 30, 0.09, 'square', 0.1, 240), i * 90);
    }
  }
  caught() { this.tone(300, 0.7, 'sawtooth', 0.16, 60); }
  escaped() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.13), i * 120));
  }

  // A simple banjo-ish loop while a run is live; dt in seconds.
  music(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.24;
    const scale = [262, 330, 392, 523, 392, 330, 294, 392];
    this.tone(scale[this.noteIndex % scale.length], 0.16, 'triangle', 0.045);
    this.noteIndex++;
  }
}
