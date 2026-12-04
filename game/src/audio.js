// Tiny synthesized sound effects (WebAudio, no audio files, no network).
// Everything is optional: the game is fully playable muted.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  blip(freq, dur = 0.12, type = 'sine', vol = 0.08) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  pickup() { this.blip(880, 0.1, 'sine', 0.07); setTimeout(() => this.blip(1320, 0.12, 'sine', 0.06), 70); }
  core() { this.blip(660, 0.1, 'triangle', 0.08); setTimeout(() => this.blip(990, 0.14, 'triangle', 0.07), 80); }
  scanTick() { this.blip(520, 0.05, 'square', 0.025); }
  scanDone() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.blip(f, 0.16, 'sine', 0.08), i * 90)); }
  alarm() { this.blip(180, 0.2, 'sawtooth', 0.06); }
  dock() { this.blip(440, 0.15, 'sine', 0.07); setTimeout(() => this.blip(587, 0.2, 'sine', 0.07), 120); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.blip(f, 0.25, 'sine', 0.09), i * 130)); }
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => this.blip(f, 0.3, 'triangle', 0.08), i * 160)); }
}
