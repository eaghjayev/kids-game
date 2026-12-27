import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type State = {
  /** Посаженные буквы и цифры */
  planted: string[];
  /** Подсолнухи — по одному за каждую доигранную игру */
  flowers: number;
  sound: boolean;
  voice: boolean;
  /** До скольки считаем */
  max: 5 | 10;
};

const KEY = 'azbuka-na-gryadke/v1';
const INITIAL: State = { planted: [], flowers: 0, sound: true, voice: true, max: 5 };

let state = INITIAL;
const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

export async function loadState() {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) state = { ...INITIAL, ...JSON.parse(saved) };
  } catch {
    // Не прочиталось — начинаем с пустого огорода
  }
  listeners.forEach((l) => l());
}

export const resetProgress = () => setState({ planted: [], flowers: 0 });

export function plant(char: string) {
  if (!state.planted.includes(char)) setState({ planted: [...state.planted, char] });
}

export const useStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getState,
    getState,
  );
