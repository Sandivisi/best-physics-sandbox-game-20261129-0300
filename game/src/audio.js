// Tiny synthesised sound effects, made with the Web Audio API only — no
// audio files, no network. Created lazily on the first user gesture.
export class SandboxAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastTick = 0;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    } catch {
      this.ctx = null;
    }
  }

  unlock() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, gainValue, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  noise(dur, gainValue, lowpass) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  /** A soft tick while painting, throttled so it never chatters. */
  paintTick() {
    const now = performance.now();
    if (now - this.lastTick < 70) return;
    this.lastTick = now;
    this.tone(320 + Math.random() * 120, 0.05, 'sine', 0.03);
  }

  explosion() {
    this.noise(0.5, 0.5, 900);
    this.tone(90, 0.45, 'sine', 0.4, 32);
  }

  missionDone() {
    this.tone(523, 0.14, 'triangle', 0.16);
    setTimeout(() => this.tone(659, 0.14, 'triangle', 0.16), 130);
    setTimeout(() => this.tone(784, 0.24, 'triangle', 0.18), 260);
  }

  click() {
    this.tone(660, 0.06, 'square', 0.04);
  }
}
