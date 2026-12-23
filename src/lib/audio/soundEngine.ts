'use client';

/**
 * Procedural Web Audio synthesizer for subtle, studio-grade interaction feedback.
 * Always off by default and requires explicit user interaction before starting.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientOscA: OscillatorNode | null = null;
  private ambientOscB: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private enabled = false;
  private duckedForVideo = false;
  private lastTickTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(next: boolean, mode: 'video' | 'uiux' = 'uiux') {
    this.enabled = next;
    if (!next) {
      this.fadeMaster(0);
      this.stopAmbient();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.fadeMaster(this.duckedForVideo ? 0 : 0.22);
    this.startAmbient(mode);
  }

  public setDuckForVideo(duck: boolean) {
    this.duckedForVideo = duck;
    if (!this.enabled) return;
    this.fadeMaster(duck ? 0 : 0.22);
  }

  private fadeMaster(target: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.18);
  }

  public startAmbient(mode: 'video' | 'uiux') {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.stopAmbient();

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mode === 'video' ? 190 : 320;

    const gain = ctx.createGain();
    gain.gain.value = 0.08;

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = mode === 'video' ? 55 : 110;

    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = mode === 'video' ? 82.4 : 164.8;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    oscA.start();
    oscB.start();

    this.ambientOscA = oscA;
    this.ambientOscB = oscB;
    this.ambientGain = gain;
  }

  private stopAmbient() {
    try {
      this.ambientOscA?.stop();
      this.ambientOscB?.stop();
      this.ambientOscA?.disconnect();
      this.ambientOscB?.disconnect();
      this.ambientGain?.disconnect();
    } catch {
      // Ignore already stopped oscillators
    }
    this.ambientOscA = null;
    this.ambientOscB = null;
    this.ambientGain = null;
  }

  public playInteraction(kind: 'glass' | 'film' | 'scatter' | 'transition') {
    if (!this.enabled || this.duckedForVideo) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 75) return;
    this.lastTickTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const t = ctx.currentTime;

    if (kind === 'glass') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, t);
      osc.frequency.exponentialRampToValueAtTime(480, t + 0.09);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.12);
    } else if (kind === 'film') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.06);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.08);
    } else if (kind === 'scatter') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.45);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(550, t);
      filter.frequency.exponentialRampToValueAtTime(180, t + 0.45);
      filter.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      noise.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      noise.start(t);
    } else {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(330, t + 0.16);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.19);
    }
  }
}

export const soundEngine = new SoundEngine();
