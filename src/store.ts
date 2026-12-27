import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { GIFTS, type Gift, type Slot } from './art/outfits';
import { dayKey, gap } from './progress/days';
import { NODES, UNITS, type PathNode } from './progress/lessons';

/** Сила буквы: чем больше, тем реже её нужно повторять */
type Strength = { s: number; day: string };

export type State = {
  /** Посаженные буквы и цифры */
  planted: string[];
  /** Подсолнухи за свободные игры */
  flowers: number;
  sound: boolean;
  voice: boolean;
  /** До скольки считаем в свободных играх */
  max: 5 | 10;
  /** Сколько раз пройден каждый урок тропинки (до 3) */
  levels: Record<string, number>;
  /** С какой гряды начинать — ставят взрослые */
  startUnit: number;
  suns: number;
  /** Дни, когда играли */
  days: string[];
  /** Уроки за сегодня */
  today: { day: string; lessons: number };
  goal: 1 | 2 | 3;
  strength: Record<string, Strength>;
  gifts: string[];
  wear: Partial<Record<Slot, string>>;
};

const KEY = 'azbuka-na-gryadke/v1';
const EMPTY = { planted: [], flowers: 0, levels: {}, startUnit: 0, suns: 0, days: [], today: { day: '', lessons: 0 }, strength: {}, gifts: [], wear: {} };
const INITIAL: State = { ...EMPTY, sound: true, voice: true, max: 5, goal: 2 };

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
    // Сохранения первой версии подходят: новых полей в них нет, они берутся из INITIAL
    if (saved) state = { ...INITIAL, ...JSON.parse(saved) };
  } catch {
    // Не прочиталось — начинаем с пустого огорода
  }
  listeners.forEach((l) => l());
}

export const resetProgress = () => setState(EMPTY);

export function plant(char: string) {
  if (!state.planted.includes(char)) setState({ planted: [...state.planted, char] });
}

/** Через сколько дней грядка захочет пить: по силе буквы */
const WAIT = [1, 1, 2, 4, 8, 16];

export function practise(chars: string[], ok: boolean) {
  const day = dayKey();
  const strength = { ...state.strength };
  for (const c of new Set(chars)) {
    const old = strength[c];
    // Верные ответы в один и тот же день поднимают силу только один раз
    const s = ok ? (old?.day === day && old.s > 0 ? old.s : Math.min(5, (old?.s ?? 0) + 1)) : Math.max(0, (old?.s ?? 1) - 1);
    strength[c] = { s, day };
  }
  setState({ strength });
}

/** Посаженные буквы, которые пора полить, самые забытые впереди */
export function thirsty(s: State = state): string[] {
  const now = dayKey();
  const left = (c: string) => {
    const x = s.strength[c];
    return x ? WAIT[x.s]! - gap(x.day, now) : 0;
  };
  return s.planted.filter((c) => left(c) <= 0).sort((a, b) => left(a) - left(b));
}

export const levelOf = (s: State, node: PathNode) => s.levels[node.id] ?? 0;
/** Первый непройденный узел; null — тропинка пройдена целиком */
export const currentNode = (s: State): PathNode | null => NODES.find((n) => n.unit >= s.startUnit && !levelOf(s, n)) ?? null;
export const isOpen = (s: State, node: PathNode) => {
  const cur = currentNode(s);
  return !cur || node.unit < s.startUnit || NODES.indexOf(node) <= NODES.indexOf(cur);
};

/** Знакомые буквы: посаженные и все с пройденных гряд */
export const knownChars = (s: State = state) => [...new Set([...UNITS.slice(0, s.startUnit).flatMap((u) => u.letters), ...s.planted])];

export const lessonsToday = (s: State = state) => (s.today.day === dayKey() ? s.today.lessons : 0);

export type Reward = { suns: number; perfect: boolean; newDay: boolean; goalReached: boolean };

/** Итог урока: солнышки, день в календаре, цель на сегодня */
export function finishLesson(opts: { node?: PathNode; mistakes: number; free?: boolean }): Reward {
  const day = dayKey();
  const lessons = lessonsToday() + 1;
  const perfect = opts.mistakes === 0;
  const suns = (opts.free ? 5 : 10) + (perfect ? 5 : 0);
  const newDay = !state.days.includes(day);
  setState({
    suns: state.suns + suns,
    flowers: state.flowers + (opts.free ? 1 : 0),
    days: newDay ? [...state.days, day].slice(-400) : state.days,
    today: { day, lessons },
    levels: opts.node ? { ...state.levels, [opts.node.id]: Math.min(3, levelOf(state, opts.node) + 1) } : state.levels,
  });
  return { suns, perfect, newDay, goalReached: lessons === state.goal };
}

export const giftOf = (node: PathNode): Gift => GIFTS[node.unit]!;
export function openBasket(node: PathNode): Gift {
  const gift = giftOf(node);
  setState({
    levels: { ...state.levels, [node.id]: 3 },
    gifts: state.gifts.includes(gift.id) ? state.gifts : [...state.gifts, gift.id],
    wear: { ...state.wear, [gift.slot]: gift.id },
  });
  return gift;
}

export const RANKS = [
  { from: 0, name: 'Новичок' },
  { from: 50, name: 'Помощник' },
  { from: 150, name: 'Садовник' },
  { from: 350, name: 'Огородник' },
  { from: 650, name: 'Знаток грядок' },
  { from: 1000, name: 'Мастер урожая' },
];
export function rankOf(suns: number) {
  const i = RANKS.filter((r) => suns >= r.from).length - 1;
  return { index: i, name: RANKS[i]!.name, from: RANKS[i]!.from, next: RANKS[i + 1] };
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
