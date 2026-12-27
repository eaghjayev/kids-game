import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { GIFTS, type Gift, type Slot } from './art/outfits';
import { dayKey, gap } from './progress/days';
import { isBehind } from './progress/check';
import { LEVELS, ORDER, STATIONS, orderOf, unitAt, type PathNode } from './progress/lessons';

/** Сила буквы: чем больше, тем реже её нужно повторять */
type Strength = { s: number; day: string };

export type State = {
  /** Посаженные буквы и цифры */
  planted: string[];
  /** Подсолнухи за свободные игры */
  flowers: number;
  sound: boolean;
  /** Говорит ли ёжик */
  talk: boolean;
  /** День, когда показывали задание для дома, и само задание */
  home: { day: string; text: string };
  /** До скольки считаем в свободных играх */
  max: 5 | 10;
  /** Сколько раз пройден каждый урок тропинки (до 3) */
  levels: Record<string, number>;
  /** С какой гряды начинать — ставят взрослые */
  startUnit: number;
  /** Буквы, сданные проверкой: пропущенные ступеньки больше не обязательны */
  closed: string[];
  /** Дни, когда играли */
  days: string[];
  /** Уроки за сегодня */
  today: { day: string; lessons: number };
  goal: 1 | 2 | 3;
  strength: Record<string, Strength>;
  gifts: string[];
  wear: Partial<Record<Slot, string>>;
  /** Виды заданий, которые ребёнок уже освоил: сколько раз показывали руку-подсказку */
  taught: Record<string, number>;
  /** Задания на букву, пока идут её пять ступенек: сколько всего и сколько с ошибкой */
  tally: Record<string, { n: number; bad: number }>;
  /** Буквы, которым нужно короткое закрепление */
  shaky: string[];
};

const KEY = 'azbuka-na-gryadke/v1';
const EMPTY = { planted: [], flowers: 0, levels: {}, startUnit: 0, closed: [], days: [], today: { day: '', lessons: 0 }, strength: {}, gifts: [], wear: {}, taught: {}, tally: {}, shaky: [], home: { day: '', text: '' } };
const INITIAL: State = { ...EMPTY, sound: true, talk: true, max: 5, goal: 2 };

let state = INITIAL;
const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

/**
 * В прошлой версии на букву был один урок («1-1», «1-2», «1-5»), теперь их пять («А1»…«А5»).
 * Пройденные буквы засчитываем целиком: ребёнок остаётся там же, где был, а новые ступеньки может открыть сам.
 */
function upgradeLevels(levels: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(levels)) {
    const m = /^(\d+)-(\d)$/.exec(id);
    if (!m) {
      out[id] = n;
      continue;
    }
    const unit = Number(m[1]) - 1;
    const letter = { 1: 0, 2: 1, 5: 2 }[m[2]!];
    if (letter !== undefined) for (let k = 1; k <= LEVELS; k++) out[`${ORDER[unit]![letter]}${k}`] = k === 1 ? n : 1;
    if (m[2] === '4') out[`B${unit}`] = n;
  }
  return out;
}

export async function loadState() {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    // Новых полей в старых сохранениях нет, они берутся из INITIAL
    if (saved) {
      // Голоса из первой версии, солнышек и званий больше нет
      const { voice: _, suns: __, ...old } = JSON.parse(saved);
      state = { ...INITIAL, ...old };
      state.levels = upgradeLevels(state.levels);
    }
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

/** Больше двух ошибок на десять заданий — букву стоит закрепить ещё раз */
const SHAKY = 0.2;
export function tallyLetter(char: string, ok: boolean) {
  const old = state.tally[char] ?? { n: 0, bad: 0 };
  setState({ tally: { ...state.tally, [char]: { n: old.n + 1, bad: old.bad + (ok ? 0 : 1) } } });
}
/** Пятая ступенька пройдена: решаем, нужна ли букве помощь */
export function closeLetter(char: string) {
  const { [char]: t, ...tally } = state.tally;
  const weak = !!t && t.bad / t.n > SHAKY;
  setState({ tally, shaky: weak && !state.shaky.includes(char) ? [...state.shaky, char] : state.shaky });
}
export const settleLetter = (char: string) => setState({ shaky: state.shaky.filter((c) => c !== char) });

/** Посаженные буквы, которые пора полить, самые забытые впереди */
export function thirsty(s: State = state): string[] {
  const now = dayKey();
  const left = (c: string) => {
    const x = s.strength[c];
    return x ? WAIT[x.s]! - gap(x.day, now) : 0;
  };
  // Трудные буквы просят воды первыми
  const first = (c: string) => (s.shaky.includes(c) ? -100 : left(c));
  return s.planted.filter((c) => first(c) <= 0).sort((a, b) => first(a) - first(b));
}

/** Буква сдана проверкой */
export const closeByCheck = (char: string) => setState({ closed: [...new Set([...state.closed, char])] });

export const levelOf = (s: State, node: PathNode) => s.levels[node.id] ?? 0;
/** Первый непройденный урок. Он есть всегда: тропинка бесконечная. */
export function currentNode(s: State): PathNode {
  for (let u = s.startUnit; ; u++) {
    const n = unitAt(u).nodes.find((x) => !isBehind(s, x));
    if (n) return n;
  }
}
export const isOpen = (s: State, node: PathNode, cur = currentNode(s)) => node.unit < s.startUnit || orderOf(node) <= orderOf(cur) || levelOf(s, node) > 0;

/** Знакомые буквы: посаженные и все с пройденных гряд */
export const knownChars = (s: State = state) => [...new Set([...ORDER.slice(0, s.startUnit).join(''), ...s.planted])];

/** Буквы, пройденные до конца: все пять ступенек или проверка. Ряды, которые взрослый отметил знакомыми, тоже считаются. */
export const passedLetters = (s: State = state) =>
  [...ORDER.join('')].filter((c, i) => i < s.startUnit * STATIONS || s.closed.includes(c) || Array.from({ length: LEVELS }, (_, k) => s.levels[`${c}${k + 1}`]).every(Boolean));

export const lessonsToday = (s: State = state) => (s.today.day === dayKey() ? s.today.lessons : 0);

export type Reward = { newDay: boolean };

/** Итог урока: день в календаре, цель на сегодня */
export function finishLesson(opts: { node?: PathNode; free?: boolean }): Reward {
  const day = dayKey();
  const lessons = lessonsToday() + 1;
  const newDay = !state.days.includes(day);
  setState({
    flowers: state.flowers + (opts.free ? 1 : 0),
    days: newDay ? [...state.days, day].slice(-400) : state.days,
    today: { day, lessons },
    levels: opts.node ? { ...state.levels, [opts.node.id]: Math.min(3, levelOf(state, opts.node) + 1) } : state.levels,
  });
  return { newDay };
}

/** Наряды лежат в корзинках азбуки, дальше в корзинках урожай */
export const giftOf = (node: PathNode): Gift | null => GIFTS[node.unit] ?? null;
export function openBasket(node: PathNode) {
  const gift = giftOf(node);
  setState({
    levels: { ...state.levels, [node.id]: 3 },
    ...(gift
      ? { gifts: state.gifts.includes(gift.id) ? state.gifts : [...state.gifts, gift.id], wear: { ...state.wear, [gift.slot]: gift.id } }
      : {}),
  });
}

/** Первые разы показываем рукой, что делать */
export const needsTeaching = (kind: string) => (state.taught[kind] ?? 0) < 2;
export const taught = (kind: string) => setState({ taught: { ...state.taught, [kind]: (state.taught[kind] ?? 0) + 1 } });

export const useStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getState,
    getState,
  );
