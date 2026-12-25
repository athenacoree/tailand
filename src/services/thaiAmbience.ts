/**
 * Lightweight zero-asset Web Audio tropical soundscape synthesizer.
 * Generates soft rain patter when raining, subtle coastal waves in Phuket, or calm breeze.
 */
class ThaiAmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private lfo: OscillatorNode | null = null;
  private active = false;

  public start(mode: 'rain' | 'sea' | 'breeze') {
    if (this.active) {
      this.updateMode(mode);
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = out[i];
        out[i] *= 2.2;
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuf;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      const master = ctx.createGain();
      master.gain.value = 0.001;

      // Gentle slow swell LFO for realistic wind/waves
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = mode === 'sea' ? 0.14 : 0.08;
      lfoGain.gain.value = mode === 'sea' ? 180 : 90;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      source.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);

      source.start();
      lfo.start();

      this.ctx = ctx;
      this.source = source;
      this.filter = filter;
      this.masterGain = master;
      this.lfo = lfo;
      this.active = true;
      this.updateMode(mode);
    } catch {
      this.stop();
    }
  }

  public updateMode(mode: 'rain' | 'sea' | 'breeze') {
    if (!this.ctx || !this.filter || !this.masterGain || !this.lfo) return;
    const now = this.ctx.currentTime;
    if (mode === 'rain') {
      this.filter.type = 'bandpass';
      this.filter.frequency.setTargetAtTime(1650, now, 0.3);
      this.filter.Q.setTargetAtTime(0.55, now, 0.3);
      this.masterGain.gain.setTargetAtTime(0.085, now, 0.35);
      this.lfo.frequency.setTargetAtTime(0.11, now, 0.3);
    } else if (mode === 'sea') {
      this.filter.type = 'lowpass';
      this.filter.frequency.setTargetAtTime(420, now, 0.3);
      this.filter.Q.setTargetAtTime(0.8, now, 0.3);
      this.masterGain.gain.setTargetAtTime(0.065, now, 0.35);
      this.lfo.frequency.setTargetAtTime(0.14, now, 0.3);
    } else {
      this.filter.type = 'lowpass';
      this.filter.frequency.setTargetAtTime(340, now, 0.3);
      this.filter.Q.setTargetAtTime(0.7, now, 0.3);
      this.masterGain.gain.setTargetAtTime(0.028, now, 0.35);
      this.lfo.frequency.setTargetAtTime(0.07, now, 0.3);
    }
  }

  public stop() {
    this.active = false;
    try {
      this.source?.stop();
      this.lfo?.stop();
      this.ctx?.close().catch(() => {});
    } catch {
      // ignore
    }
    this.ctx = null;
    this.source = null;
    this.filter = null;
    this.masterGain = null;
    this.lfo = null;
  }
}

export const thaiAmbience = new ThaiAmbienceEngine();
