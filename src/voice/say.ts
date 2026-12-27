import { getState } from '../store';
import { CLIPS } from './clips';
import { initVoice, playClip, stopClip } from './player';

/** Пауза между фразами: в конце каждой записи уже есть немного тишины */
const GAP = 60;
/** Сколько держать шаг, если голоса нет, но на экране что-то подсвечивается по очереди */
const SILENT = 650;

let turn = 0;
let busy = false;
let last: string[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let waiting: (() => void)[] = [];

export { initVoice };

function quiet() {
  busy = false;
  const list = waiting;
  waiting = [];
  list.forEach((f) => f());
}

type Options = { /** Подождать, пока отзвучит эффект */ after?: number; /** Началась фраза с этим номером */ onPart?: (i: number) => void };

/** Говорит фразы одну за другой. Новая речь прерывает старую: ребёнок уже сделал следующий шаг. */
export function say(phrases: string | readonly string[], { after = 0, onPart }: Options = {}) {
  const list = typeof phrases === 'string' ? [phrases] : [...phrases];
  const me = ++turn;
  clearTimeout(timer);
  stopClip();
  busy = true;
  last = list;
  const step = (i: number) => {
    if (me !== turn) return;
    if (i >= list.length) return quiet();
    onPart?.(i);
    const clip = getState().talk ? CLIPS[list[i]!] : undefined;
    if (!clip) {
      timer = setTimeout(() => step(i + 1), onPart ? SILENT : 0);
      return;
    }
    let over = false;
    const next = () => {
      if (over || me !== turn) return;
      over = true;
      clearTimeout(timer);
      timer = setTimeout(() => step(i + 1), GAP);
    };
    playClip(clip[0], next);
    // Если телефон не сообщил об окончании, идём дальше по длине записи, но с запасом
    timer = setTimeout(next, clip[1] + 900);
  };
  timer = setTimeout(() => step(0), after);
}

/** Замолчать: ребёнок листает дальше */
export function hush() {
  turn++;
  clearTimeout(timer);
  stopClip();
  quiet();
}

/** Выполнится, когда ёжик договорит; если он молчит — сразу */
export function whenQuiet(fn: () => void) {
  if (busy) waiting.push(fn);
  else fn();
}

export const repeat = () => say(last);
