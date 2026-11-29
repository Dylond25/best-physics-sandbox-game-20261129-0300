// Tumbleworks audio: tiny synthesized blips, no sound files.
// One job: place, snap, boom and win sounds through WebAudio, created
// lazily on the first user gesture so browsers allow it.
export class SoundBank {
  constructor() {
    this.ctx = null;
    // Browsers only allow audio after a gesture; stay silent until one.
    this.unlocked = false;
    const unlock = () => { this.unlocked = true; };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }
  ensure() {
    if (!this.unlocked) return null;
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (err) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, dur, type, vol) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  }
  place() { this.tone(420, 0.09, 'triangle', 0.10); }
  snap() { this.tone(140, 0.18, 'sawtooth', 0.14); }
  boom() {
    this.tone(70, 0.5, 'sawtooth', 0.22);
    this.tone(50, 0.6, 'square', 0.12);
  }
  win() {
    this.tone(523, 0.16, 'triangle', 0.14);
    setTimeout(() => this.tone(659, 0.16, 'triangle', 0.14), 140);
    setTimeout(() => this.tone(784, 0.3, 'triangle', 0.16), 280);
  }
  thud(strength) {
    this.tone(90 + Math.min(60, strength * 4), 0.12, 'sine', 0.08);
  }
}
