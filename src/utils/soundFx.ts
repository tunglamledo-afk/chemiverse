let audioCtx: AudioContext | null = null;
let muted = false;

function getAudioContext(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // ignore audio errors
  }
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

export function playClickFx(): void {
  playTone(540, 0.055, 'triangle', 0.045);
}

export function playCorrectFx(combo = 1): void {
  const boost = Math.min(combo - 1, 5) * 35;
  playTone(523.25 + boost, 0.11, 'triangle', 0.07, 0);
  playTone(659.25 + boost, 0.15, 'triangle', 0.075, 0.07);
}

export function playWrongFx(): void {
  playTone(210, 0.14, 'sawtooth', 0.055, 0);
  playTone(155, 0.18, 'sawtooth', 0.055, 0.08);
}

export function playVictoryFx(): void {
  playTone(523.25, 0.12, 'triangle', 0.07, 0);
  playTone(659.25, 0.12, 'triangle', 0.07, 0.09);
  playTone(783.99, 0.16, 'triangle', 0.075, 0.18);
  playTone(1046.5, 0.25, 'triangle', 0.08, 0.28);
}
