export interface AudioReactiveFrame {
  bass: number; // 0..1
  mid: number; // 0..1
  treble: number; // 0..1
  energy: number; // 0..1
  beat: boolean;
}

export class MicReactiveEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private bins: Uint8Array<ArrayBuffer> | null = null;
  private active = false;
  private bassAvg = 0;
  private lastBeatTime = 0;

  public async start(): Promise<void> {
    if (this.active) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone API unavailable');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);

    this.stream = stream;
    this.ctx = ctx;
    this.analyser = analyser;
    this.bins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.bassAvg = 0;
    this.lastBeatTime = 0;
    this.active = true;
  }

  public sample(): AudioReactiveFrame | null {
    if (!this.active || !this.analyser || !this.bins) return null;
    this.analyser.getByteFrequencyData(this.bins);
    const n = this.bins.length;

    let bassSum = 0;
    const bassEnd = Math.min(n, 8);
    for (let i = 0; i < bassEnd; i++) bassSum += this.bins[i];
    const bass = bassSum / Math.max(1, bassEnd * 255);

    let midSum = 0;
    const midEnd = Math.min(n, 36);
    for (let i = bassEnd; i < midEnd; i++) midSum += this.bins[i];
    const mid = midSum / Math.max(1, (midEnd - bassEnd) * 255);

    let trebleSum = 0;
    for (let i = midEnd; i < n; i++) trebleSum += this.bins[i];
    const treble = trebleSum / Math.max(1, (n - midEnd) * 255);

    const energy = Math.min(1, bass * 0.55 + mid * 0.3 + treble * 0.15);

    this.bassAvg = this.bassAvg * 0.92 + bass * 0.08;
    const now = performance.now();
    const beat = bass > 0.24 && bass > this.bassAvg * 1.38 && now - this.lastBeatTime > 210;
    if (beat) this.lastBeatTime = now;

    return { bass, mid, treble, energy, beat };
  }

  public isActive(): boolean {
    return this.active;
  }

  public stop(): void {
    this.active = false;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.analyser = null;
    this.bins = null;
  }
}
