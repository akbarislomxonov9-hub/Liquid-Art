// Procedural Web Audio API synthesizer for optional liquid soundscapes.
// Disabled by default and strictly initialized only after user interaction.

export class LiquidAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private enabled = false;
  private volume = 0.35;
  private lastMoveTime = 0;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
      this.resume();
      this.applyMasterVolume();
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyMasterVolume();
  }

  private applyMasterVolume() {
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setTargetAtTime(
      this.enabled ? this.volume * 0.45 : 0,
      this.ctx.currentTime,
      0.08
    );
  }

  private ensureContext() {
    if (this.ctx) return;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Soft ambient harmonic bed
      const ambGain = ctx.createGain();
      ambGain.gain.value = 0.075;
      const ambFilter = ctx.createBiquadFilter();
      ambFilter.type = 'lowpass';
      ambFilter.frequency.value = 340;
      ambFilter.Q.value = 1.2;
      ambGain.connect(ambFilter);
      ambFilter.connect(master);
      this.ambientGain = ambGain;

      const freqs = [110, 164.81, 220]; // A2, E3, A3
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 1 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        osc.connect(ambGain);
        osc.start();
        this.ambientOscs.push(osc);
      });

      // Continuous filtered noise buffer modulated by fluid movement speed
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.05) * 0.5;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuffer;
      noiseSrc.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.8;

      const nGain = ctx.createGain();
      nGain.gain.value = 0;

      noiseSrc.connect(filter);
      filter.connect(nGain);
      nGain.connect(master);
      noiseSrc.start();

      this.noiseFilter = filter;
      this.noiseGain = nGain;
    } catch {
      // Audio unavailable in restricted environments
    }
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public playFlow(speedNormalized: number) {
    if (!this.enabled || !this.ctx || !this.noiseGain || !this.noiseFilter) return;
    this.resume();
    const now = this.ctx.currentTime;
    if (now - this.lastMoveTime < 0.03) return;
    this.lastMoveTime = now;

    const clamped = Math.max(0, Math.min(1, speedNormalized));
    const targetFreq = 260 + clamped * 1100;
    const targetGain = clamped * 0.22;
    this.noiseFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);
    this.noiseGain.gain.setTargetAtTime(targetGain, now, 0.04);
    this.noiseGain.gain.setTargetAtTime(0, now + 0.14, 0.16);
  }

  public playSplash(intensity = 1) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this.resume();
    const now = this.ctx.currentTime;

    // Harmonic liquid droplet chime
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = 240 + Math.random() * 280;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.9, now + 0.34);

    const peak = Math.min(0.28, 0.12 * intensity);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playUiTick() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this.resume();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.045);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playTearLock() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this.resume();
    const now = this.ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.14);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playRip(intensity = 1) {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this.resume();
    const now = this.ctx.currentTime;
    if (now - this.lastMoveTime < 0.045) return;
    this.lastMoveTime = now;

    const len = Math.floor(this.ctx.sampleRate * 0.07);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600 + Math.random() * 1400, now);
    bp.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.min(0.24, 0.09 * intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playSupernova() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    this.resume();
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.65);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.75);

    const len = Math.floor(this.ctx.sampleRate * 0.45);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.45);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  public dispose() {
    this.ambientOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // noop
      }
    });
    this.ambientOscs = [];
    this.ambientGain = null;
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const audioEngine = new LiquidAudioEngine();
