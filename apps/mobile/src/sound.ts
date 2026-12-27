import type { StickerSoundId } from './stickers';

interface ToneStep {
  freq: number;
  duration: number;
  delay: number;
  type?: OscillatorType;
}

const SOUND_PATTERNS: Record<StickerSoundId, ToneStep[]> = {
  fala_ae: [
    { freq: 523.25, duration: 0.09, delay: 0, type: 'triangle' },
    { freq: 659.25, duration: 0.09, delay: 0.09, type: 'triangle' },
    { freq: 783.99, duration: 0.18, delay: 0.18, type: 'triangle' },
  ],
  latido: [
    { freq: 260, duration: 0.08, delay: 0, type: 'sawtooth' },
    { freq: 180, duration: 0.09, delay: 0.05, type: 'sawtooth' },
    { freq: 280, duration: 0.08, delay: 0.19, type: 'sawtooth' },
    { freq: 190, duration: 0.1, delay: 0.24, type: 'sawtooth' },
  ],
  cafe: [
    { freq: 440, duration: 0.1, delay: 0, type: 'sine' },
    { freq: 554.37, duration: 0.12, delay: 0.1, type: 'sine' },
    { freq: 659.25, duration: 0.18, delay: 0.22, type: 'sine' },
  ],
  samba: [
    { freq: 392, duration: 0.08, delay: 0, type: 'triangle' },
    { freq: 493.88, duration: 0.08, delay: 0.09, type: 'triangle' },
    { freq: 587.33, duration: 0.08, delay: 0.18, type: 'triangle' },
    { freq: 783.99, duration: 0.2, delay: 0.27, type: 'triangle' },
  ],
  aplausos: [
    { freq: 587.33, duration: 0.07, delay: 0, type: 'sine' },
    { freq: 659.25, duration: 0.07, delay: 0.08, type: 'sine' },
    { freq: 783.99, duration: 0.07, delay: 0.16, type: 'sine' },
    { freq: 1046.5, duration: 0.18, delay: 0.24, type: 'sine' },
  ],
  risada: [
    { freq: 500, duration: 0.06, delay: 0, type: 'sine' },
    { freq: 620, duration: 0.06, delay: 0.08, type: 'sine' },
    { freq: 540, duration: 0.06, delay: 0.16, type: 'sine' },
    { freq: 660, duration: 0.08, delay: 0.24, type: 'sine' },
  ],
  gol: [
    { freq: 523.25, duration: 0.1, delay: 0, type: 'triangle' },
    { freq: 659.25, duration: 0.1, delay: 0.1, type: 'triangle' },
    { freq: 783.99, duration: 0.1, delay: 0.2, type: 'triangle' },
    { freq: 1046.5, duration: 0.28, delay: 0.3, type: 'triangle' },
  ],
};

/**
 * Toca o efeito sonoro da figurinha usando Web Audio API quando disponível.
 * Em ambientes sem Web Audio (mobile nativo sem módulo extra), falha silenciosamente.
 */
export function playStickerSound(sound?: StickerSoundId): void {
  if (!sound || typeof globalThis === 'undefined') return;
  const g = globalThis as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctx = g.AudioContext ?? g.webkitAudioContext;
  if (!Ctx) return;

  try {
    const ctx = new Ctx();
    const now = ctx.currentTime;
    for (const step of SOUND_PATTERNS[sound]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = step.type ?? 'sine';
      osc.frequency.setValueAtTime(step.freq, now + step.delay);
      gain.gain.setValueAtTime(0.12, now + step.delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + step.delay + step.duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + step.delay);
      osc.stop(now + step.delay + step.duration);
    }
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch {
    // Silencioso caso o navegador bloqueie áudio automático
  }
}
