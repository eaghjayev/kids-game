import { Asset } from 'expo-asset';

/** В браузере элемент один на все фразы: телефоны разрешают звук только тому, который включили касанием. */
let media: HTMLAudioElement | null = null;
let ended: (() => void) | null = null;

export function initVoice() {
  if (typeof Audio === 'undefined') return;
  media = new Audio();
  media.onended = () => ended?.();
}

export function playClip(clip: number, onEnd: () => void) {
  if (!media) return;
  ended = onEnd;
  media.src = Asset.fromModule(clip).uri;
  media.play().catch(() => {});
}

export function stopClip() {
  ended = null;
  media?.pause();
}
