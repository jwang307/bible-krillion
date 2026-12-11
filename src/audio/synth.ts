import type { RarityTier } from "../types/game";

class RetroSynth {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playClick(): void {
    this.playTone(540, 0.06, "square", 0.04, 0, 720);
  }

  playSonarPing(urgent = false): void {
    if (urgent) {
      this.playTone(880, 0.12, "sine", 0.065, 0, 620);
    } else {
      this.playTone(660, 0.16, "sine", 0.04, 0, 520);
    }
  }

  playDescend(): void {
    this.playTone(320, 0.32, "triangle", 0.06, 0, 110);
    this.playTone(480, 0.18, "sine", 0.03, 0.06, 200);
  }

  playTierPass(step: number): void {
    const notes = [330, 440, 554, 659, 880];
    const freq = notes[Math.min(notes.length - 1, Math.max(0, step - 1))] ?? 440;
    this.playTone(freq, 0.12, "triangle", 0.055, 0, freq * 1.12);
  }

  playReject(): void {
    this.playTone(190, 0.14, "sawtooth", 0.05, 0, 130);
    this.playTone(145, 0.14, "sawtooth", 0.045, 0.09, 105);
  }

  playTierReveal(tier: RarityTier): void {
    switch (tier) {
      case "miss":
        this.playTone(170, 0.25, "sawtooth", 0.055, 0, 95);
        break;
      case "plankton":
        this.playTone(330, 0.14, "triangle", 0.05, 0);
        this.playTone(392, 0.18, "triangle", 0.05, 0.1);
        break;
      case "schooler":
        this.playTone(392, 0.12, "triangle", 0.06, 0);
        this.playTone(494, 0.12, "triangle", 0.06, 0.09);
        this.playTone(587, 0.22, "triangle", 0.06, 0.18);
        break;
      case "rare":
        this.playTone(440, 0.11, "triangle", 0.065, 0);
        this.playTone(554, 0.11, "triangle", 0.065, 0.09);
        this.playTone(659, 0.14, "triangle", 0.065, 0.18);
        this.playTone(880, 0.28, "sine", 0.065, 0.27);
        break;
      case "deep_cut":
        this.playTone(392, 0.1, "square", 0.045, 0);
        this.playTone(523, 0.1, "square", 0.045, 0.08);
        this.playTone(659, 0.12, "square", 0.045, 0.16);
        this.playTone(784, 0.14, "triangle", 0.06, 0.24);
        this.playTone(1046, 0.32, "sine", 0.065, 0.33);
        break;
      case "krillion":
        this.playTone(523, 0.09, "square", 0.05, 0);
        this.playTone(659, 0.09, "square", 0.05, 0.08);
        this.playTone(784, 0.09, "square", 0.05, 0.16);
        this.playTone(1046, 0.12, "triangle", 0.07, 0.24);
        this.playTone(1318, 0.42, "sine", 0.075, 0.34);
        break;
      default: {
        const _exhaustive: never = tier;
        return _exhaustive;
      }
    }
  }
}

export const synth = new RetroSynth();
