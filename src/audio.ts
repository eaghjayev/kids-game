import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { getState } from './store';

const SOURCES = {
  note1: require('../assets/sounds/note1.wav'),
  note2: require('../assets/sounds/note2.wav'),
  note3: require('../assets/sounds/note3.wav'),
  note4: require('../assets/sounds/note4.wav'),
  note5: require('../assets/sounds/note5.wav'),
  note6: require('../assets/sounds/note6.wav'),
  pop: require('../assets/sounds/pop.wav'),
  nope: require('../assets/sounds/nope.wav'),
  drop: require('../assets/sounds/drop.wav'),
  good: require('../assets/sounds/good.wav'),
  win: require('../assets/sounds/win.wav'),
  rustle: require('../assets/sounds/rustle.wav'),
};
export type Sfx = keyof typeof SOURCES;

const players = new Map<Sfx, AudioPlayer>();

/** Загружаем всё заранее, чтобы звук шёл сразу за касанием. */
export function initAudio() {
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  for (const name of Object.keys(SOURCES) as Sfx[]) {
    try {
      const player = createAudioPlayer(SOURCES[name]);
      player.volume = 0.6;
      // Перематываем сразу после окончания — следующее касание не ждёт перемотки
      player.addListener('playbackStatusUpdate', (s) => {
        if (s.didJustFinish) {
          player.pause();
          player.seekTo(0).catch(() => {});
        }
      });
      players.set(name, player);
    } catch {
      // Без звука игра тоже работает
    }
  }
}

export function sfx(name: Sfx) {
  if (!getState().sound) return;
  const player = players.get(name);
  if (!player) return;
  try {
    if (player.currentTime > 0.02) {
      player.seekTo(0).then(() => player.play(), () => {});
    } else {
      player.play();
    }
  } catch {
    // Не мешаем игре
  }
}

const NOTES: Sfx[] = ['note1', 'note2', 'note3', 'note4', 'note5', 'note6'];
/** Гамма: каждый следующий шаг звучит выше */
export const note = (i: number) => sfx(NOTES[((i % 6) + 6) % 6]!);

export function buzz(kind: 'light' | 'success' = 'light') {
  if (Platform.OS === 'web') return;
  (kind === 'light' ? Haptics.selectionAsync() : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
}

export function say(text: string) {
  if (!getState().voice) return;
  try {
    Speech.stop();
    Speech.speak(text, { language: 'ru-RU', rate: Platform.OS === 'ios' ? 0.9 : 0.85, pitch: 1.12, useApplicationAudioSession: true });
  } catch {
    // Нет голоса — на экране всё равно есть текст
  }
}

export function hush() {
  try {
    Speech.stop();
  } catch {
    // уже тихо
  }
}

/** Есть ли на устройстве русский голос; null — узнать не удалось */
export async function hasRussianVoice(): Promise<boolean | null> {
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    return voices.length ? voices.some((v) => v.language.toLowerCase().startsWith('ru')) : null;
  } catch {
    return null;
  }
}
