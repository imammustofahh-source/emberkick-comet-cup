// Original synthesized sound: WebAudio bleeps, crowd noise, whistles. No audio files, no network.
"use strict";
const SoundSynth = {
  ctx: null,
  enabled: true,
  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur, type, gain, slideTo) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain || 0.12, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  },
  noiseBurst(dur, gain, filterFreq) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq || 900;
    const amp = ctx.createGain();
    amp.gain.value = gain || 0.15;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start();
  },
  kick() { this.tone(90, 0.12, "sine", 0.25, 45); },
  pass() { this.tone(180, 0.07, "triangle", 0.1, 120); },
  cometCharge() { this.tone(440, 0.35, "sawtooth", 0.06, 1320); },
  cometShot() { this.noiseBurst(0.5, 0.2, 1600); this.tone(220, 0.45, "sawtooth", 0.1, 880); },
  whistle(times) {
    for (let i = 0; i < (times || 1); i++) {
      setTimeout(() => this.tone(2350, 0.18, "square", 0.05, 2250), i * 260);
    }
  },
  crowdCheer(big) {
    this.noiseBurst(big ? 2.4 : 1.1, big ? 0.32 : 0.16, 750);
    if (big) setTimeout(() => this.noiseBurst(1.6, 0.22, 1000), 350);
  },
  crowdGroan() { this.noiseBurst(0.9, 0.14, 420); },
  postClang() { this.tone(1240, 0.4, "triangle", 0.16, 1180); },
  uiClick() { this.tone(660, 0.05, "triangle", 0.07, 880); },
  cardWhistle() { this.whistle(2); },
  saveThump() { this.tone(130, 0.16, "sine", 0.22, 70); this.crowdCheer(false); },
};
