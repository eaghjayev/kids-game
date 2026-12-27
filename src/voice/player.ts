import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

let player: AudioPlayer | null = null;
let ended: (() => void) | null = null;

/** Один плеер на весь голос: ёжик не может говорить две фразы сразу */
export function initVoice() {
  try {
    player = createAudioPlayer(null, { updateInterval: 100 });
    player.volume = 1;
    player.addListener('playbackStatusUpdate', (s) => {
      if (s.didJustFinish) ended?.();
    });
  } catch {
    // Без голоса игра тоже работает
  }
}

export function playClip(clip: number, onEnd: () => void) {
  if (!player) return;
  ended = onEnd;
  player.replace(clip);
  player.play();
}

export function stopClip() {
  ended = null;
  player?.pause();
}
