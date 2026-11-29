// audio.js — every sound in Tumbleworks is synthesised with WebAudio at
// run time. No audio files, no network: thuds, clicks, pops, booms and the
// little win arpeggio are all oscillators and filtered noise.

export function createAudio() {
  const audio = {
    ctx: null,
    enabled: true,
    muted: false,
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
      return this.ctx;
    },
    tone(freq, dur, type, gain, slideTo) {
      if (this.muted || !this.ensure()) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, gain, cutoff) {
      if (this.muted || !this.ensure()) return;
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(g).connect(this.ctx.destination);
      src.start(t0);
    },
    click() { this.tone(660, 0.06, 'triangle', 0.12, 440); },
    place() { this.tone(330, 0.09, 'square', 0.08, 220); },
    thud(strength) {
      const s = Math.min(1, strength / 500);
      if (s < 0.08) return;
      this.noise(0.12, 0.25 * s, 300 + 500 * s);
      this.tone(90, 0.12, 'sine', 0.3 * s, 45);
    },
    pop() { this.tone(520, 0.1, 'sine', 0.18, 940); },
    boom() {
      this.noise(0.5, 0.5, 900);
      this.tone(70, 0.45, 'sine', 0.5, 28);
    },
    chime() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => this.tone(f, 0.35, 'triangle', 0.16), i * 90);
      });
    },
    lose() { this.tone(220, 0.4, 'sawtooth', 0.1, 110); },
  };
  return audio;
}
