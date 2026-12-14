function getAudioContext() {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  return new AudioCtx();
}

function playTone(frequency, duration, delay = 0, type = 'square', volume = 0.08) {
  try {
    const ctx = getAudioContext();
    if (!ctx) {
      return;
    }

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + delay);

    gainNode.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime + delay);
    oscillator.stop(ctx.currentTime + delay + duration);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, (delay + duration + 0.1) * 1000);
  } catch {}
}

export function playSelectSound() {
  playTone(520, 0.09, 0, 'square', 0.07);
}

export function playRevealSound(points) {
  if (points > 0) {
    playTone(523.25, 0.11, 0, 'square', 0.08);
    playTone(659.25, 0.16, 0.1, 'square', 0.08);
  } else {
    playTone(349.23, 0.12, 0, 'sawtooth', 0.07);
    playTone(261.63, 0.18, 0.11, 'sawtooth', 0.07);
  }
}

export function playGameOverSound(isWinner) {
  if (isWinner) {
    playTone(523.25, 0.12, 0, 'square', 0.09);
    playTone(659.25, 0.12, 0.11, 'square', 0.09);
    playTone(783.99, 0.26, 0.22, 'square', 0.09);
  } else {
    playTone(329.63, 0.16, 0, 'sawtooth', 0.08);
    playTone(246.94, 0.28, 0.15, 'sawtooth', 0.08);
  }
}