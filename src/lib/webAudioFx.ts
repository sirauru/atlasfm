class WebAudioFxEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;

  constructor() {
    if (typeof document === 'undefined') return;

    const unlock = () => {
      if (this.ctx && this.ctx.state !== 'running') {
        void this.ctx.resume().catch(() => {});
      }
    };
    document.addEventListener('pointerup', unlock);
    document.addEventListener('click', unlock);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 1;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;

      master.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.analyser = analyser;
      this.freqBuffer = new Uint8Array(analyser.frequencyBinCount);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  /*
   * DOCU: Scales the whole web audio output, used for the sleep timer fade
   * @param {number} scale - Volume factor from 0 to 1
   *
   */
  public setMasterScale(scale: number): void {
    if (!this.ctx || !this.masterGain) return;
    const clamped = Math.max(0, Math.min(1, scale));
    this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.08);
  }

  /*
   * DOCU: Sets the rain and street ambience level, building the noise loop on first use
   * @param {number} level - Volume from 0 to 1
   *
   */
  public setStreetAmbience(level: number): void {
    const clamped = Math.max(0, Math.min(1, level));

    if (clamped <= 0.005) {
      if (this.ctx && this.ambienceGain) {
        this.ambienceGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (!this.ambienceSource) {
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 4;
      const buffer = ctx.createBuffer(2, length, sampleRate);

      for (let ch = 0; ch < 2; ch += 1) {
        const data = buffer.getChannelData(ch);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;

        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          let sample = (b0 + b1 + b2 + white * 0.1848) * 0.06;

          if (Math.random() < 0.0008) {
            sample += (Math.random() * 2 - 1) * 0.14;
          }
          data[i] = sample;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 1850;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 180;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(this.masterGain);
      source.start();

      this.ambienceSource = source;
      this.ambienceGain = gain;
    }

    if (this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(clamped * 0.8, ctx.currentTime, 0.12);
    }
  }

  /*
   * DOCU: Reads the current frequency data and shrinks it to a fixed number of bars
   * @param {number} count - Number of bars wanted
   * @returns {number[]} - Bar levels from 0 to 1, all zero when no audio context exists
   *
   */
  public sampleAnalyserBins(count: number): number[] {
    if (!this.analyser || !this.freqBuffer) {
      return new Array(count).fill(0);
    }

    this.analyser.getByteFrequencyData(this.freqBuffer);
    const out: number[] = [];
    const usable = Math.min(this.freqBuffer.length, count);

    for (let i = 0; i < count; i += 1) {
      const idx = Math.floor((i / count) * usable);
      out.push((this.freqBuffer[idx] || 0) / 255);
    }
    return out;
  }
}

export const webAudioFx = new WebAudioFxEngine();