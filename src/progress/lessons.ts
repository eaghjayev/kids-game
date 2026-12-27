import type { PictureName } from '../art/pictures.ts';
import { DIGITS, GLYPHS, LETTERS } from '../data/letters.ts';
import { int, pick, shuffle } from '../data/russian.ts';

/** Одно задание. Урок — это несколько разных заданий подряд. */
export type Step =
  | { kind: 'trace'; char: string; faint?: boolean }
  | { kind: 'rain'; char: string; others: string[] }
  | { kind: 'first'; char: string; options: string[] }
  | { kind: 'pairs'; chars: string[] }
  | { kind: 'word'; word: PictureName; holes: number[]; leaves: string[] }
  | { kind: 'jam'; goal: number; jam: number }
  | { kind: 'scales'; left: number; start: number; good: number }
  | { kind: 'crow'; plus: boolean; a: number; b: number; options: number[] };

export type LessonKind = 'letter' | 'math' | 'basket' | 'words' | 'fest';
export type PathNode = { id: string; unit: number; kind: LessonKind; label: string; char?: string };
export type Unit = { index: number; letters: string[]; digit?: string; nodes: PathNode[] };

/** Порядок букв близок к букварю: сначала гласные и звуки, которые легко тянуть, трудные знаки в конце. */
const ORDER = ['АУО', 'МСХ', 'РШЫ', 'ЛНК', 'ТИП', 'ЗЙГ', 'ВДБ', 'ЖЕЬ', 'ЯЮЁ', 'ЧЭЦ', 'ФЩЪ'];

type MathPlan = { max: number; kinds: ('jam' | 'scales' | 'plus' | 'minus')[] };
/** Счёт усложняется от гряды к гряде: сначала считаем предметы, потом складываем и вычитаем. */
const MATH: MathPlan[] = [
  { max: 3, kinds: ['jam'] },
  { max: 5, kinds: ['jam'] },
  { max: 5, kinds: ['jam', 'scales'] },
  { max: 5, kinds: ['scales', 'plus'] },
  { max: 5, kinds: ['plus', 'minus'] },
  { max: 7, kinds: ['jam', 'scales'] },
  { max: 7, kinds: ['plus', 'minus'] },
  { max: 8, kinds: ['jam', 'scales', 'plus'] },
  { max: 9, kinds: ['scales', 'plus', 'minus'] },
  { max: 10, kinds: ['jam', 'plus', 'minus'] },
  { max: 10, kinds: ['scales', 'plus', 'minus'] },
];
const DIGIT_ORDER = '1234567890';

export const UNITS: Unit[] = ORDER.map((row, index) => {
  const letters = row.split('');
  const digit = DIGIT_ORDER[index];
  const node = (n: number, kind: LessonKind, label: string, char?: string): PathNode => ({ id: `${index + 1}-${n}`, unit: index, kind, label, char });
  return {
    index,
    letters,
    digit,
    nodes: [
      node(1, 'letter', letters[0]!, letters[0]),
      node(2, 'letter', letters[1]!, letters[1]),
      node(3, 'math', digit ?? '10', digit),
      node(4, 'basket', ''),
      node(5, 'letter', letters[2]!, letters[2]),
      node(6, 'words', 'Аб'),
      node(7, 'fest', ''),
    ],
  };
});
export const NODES = UNITS.flatMap((u) => u.nodes);

/** Буквы, которые внутри слова, а не в начале */
const INNER = 'ЫЬЪ';
const SHORT = LETTERS.map((l) => l.picture!).filter((w) => w.length >= 3 && w.length <= 5);
const ALL = LETTERS.map((l) => l.char);
/** Похожие буквы — для повторных, более трудных уроков */
const SIMILAR = ['ШЩЦ', 'ИЙН', 'ЕЁЭ', 'ЬЪЫБВ', 'ОСЮ', 'РФЯ', 'ЗЭВ', 'ГТП', 'ЛДА', 'КЖХ', 'УЧ'];

const uniq = <T,>(a: T[]) => [...new Set(a)];

/** Неверные варианты: сначала из знакомых букв, потом из любых */
function decoys(char: string, known: string[], n: number, hard: number, ban: string[] = []): string[] {
  const ok = (c: string) => c !== char && !ban.includes(c);
  const similar = hard ? SIMILAR.filter((g) => g.includes(char)).flatMap((g) => g.split('')) : [];
  return uniq([...shuffle(similar.filter(ok)), ...shuffle(known.filter((c) => ALL.includes(c) && ok(c))), ...shuffle(ALL.filter(ok))]).slice(0, n);
}

export const traceStep = (char: string, hard = 0): Step => ({ kind: 'trace', char, faint: hard > 1 });
export const rainStep = (char: string, known: string[], hard = 0): Step => ({ kind: 'rain', char, others: decoys(char, known, 4, hard) });

export function wordStep(known: string[], hard = 0, must?: string, avoid: string[] = []): Step {
  const knows = (c: string) => (must ? c === must || known.includes(c) : known.includes(c));
  const fits = SHORT.filter((w) => [...w.toUpperCase()].some((c) => (must ? c === must : knows(c))));
  const fresh = fits.filter((w) => !avoid.includes(w));
  const word = pick(fresh.length ? fresh : fits.length ? fits : SHORT);
  const letters = [...word.toUpperCase()];
  const can = letters.map((_, i) => i).filter((i) => knows(letters[i]!));
  const main = must ? letters.indexOf(must) : -1;
  const rest = shuffle(can.filter((i) => i !== main));
  const holes = [...(main >= 0 ? [main] : []), ...rest].slice(0, Math.min(1 + hard, letters.length - 1)).sort((a, b) => a - b);
  if (!holes.length) holes.push(0);
  const need = holes.map((i) => letters[i]!);
  return { kind: 'word', word, holes, leaves: shuffle([...need, ...decoys(need[0]!, known, Math.max(2, 4 - need.length), hard, letters)]) };
}

export function firstStep(char: string, known: string[], hard = 0): Step {
  if (INNER.includes(char)) return wordStep(known, 0, char);
  return { kind: 'first', char, options: shuffle([char, ...decoys(char, known, hard ? 3 : 2, hard)]) };
}

export function pairsStep(pool: string[]): Step | null {
  const chars = uniq(pool).filter((c) => ALL.includes(c) && !INNER.includes(c));
  return chars.length >= 3 ? { kind: 'pairs', chars: chars.slice(0, 3) } : null;
}

export function mathStep(kind: MathPlan['kinds'][number], max: number): Step {
  if (kind === 'jam') return { kind: 'jam', goal: int(max > 5 ? 3 : 1, max), jam: int(0, 4) };
  if (kind === 'scales') {
    const left = int(2, max);
    return { kind: 'scales', left, start: int(Math.max(0, left - 4), left - 1), good: int(0, 4) };
  }
  const plus = kind === 'plus';
  const total = int(2, max);
  const b = int(1, Math.min(5, plus ? total - 1 : total));
  const a = plus ? total - b : total;
  const answer = plus ? total : total - b;
  const near = shuffle([answer - 2, answer - 1, answer + 1, answer + 2].filter((n) => n >= 0)).slice(0, 2);
  return { kind: 'crow', plus, a, b, options: [answer, ...near].sort((x, y) => x - y) };
}

function mathSteps(unit: number, n: number, hard = 0): Step[] {
  const plan = MATH[unit]!;
  const max = Math.min(10, plan.max + hard * 2);
  return Array.from({ length: n }, (_, i) => mathStep(plan.kinds[i % plan.kinds.length]!, max));
}

/**
 * Собирает урок. known — уже знакомые буквы, weak — те, что пора повторить (самые слабые впереди),
 * hard — который раз ребёнок проходит этот урок (0, 1, 2).
 */
export function buildLesson(node: PathNode, known: string[], weak: string[], hard = 0): Step[] {
  const unit = UNITS[node.unit]!;
  const seen = known.filter((c) => ALL.includes(c));
  const old = uniq([...weak.filter((c) => ALL.includes(c)), ...shuffle(seen)]);

  if (node.kind === 'letter') {
    const char = node.char!;
    const with_ = uniq([char, ...seen]);
    const review = old.find((c) => c !== char);
    return [
      traceStep(char, hard),
      firstStep(char, seen, hard),
      ...mathSteps(node.unit, 1, hard),
      rainStep(char, seen, hard),
      review ? firstStep(review, seen, hard) : traceStep(char, hard),
      pairsStep([char, ...old]) ?? wordStep(with_, hard, char),
    ];
  }
  if (node.kind === 'math') {
    const steps = mathSteps(node.unit, 5, hard);
    return node.char ? [traceStep(node.char, hard), ...steps] : [steps[0]!, ...steps];
  }
  if (node.kind === 'words') {
    const used: string[] = [];
    const words = [0, 1, 2].map((i) => {
      const s = wordStep(seen, hard + (i === 2 && node.unit > 1 ? 1 : 0), undefined, used);
      if (s.kind === 'word') used.push(s.word);
      return s;
    });
    const pairs = pairsStep([...shuffle(unit.letters), ...old]);
    const math = mathSteps(node.unit, 1, hard);
    return [words[0]!, ...(pairs ? [pairs] : []), words[1]!, ...math, words[2]!, ...(old[0] ? [rainStep(old[0], seen, hard)] : [])];
  }
  // Праздник урожая: всё, что выросло на гряде
  const [a, b, c] = shuffle(unit.letters) as [string, string, string];
  const pairs = pairsStep(shuffle([...unit.letters, ...old.slice(0, 3)]));
  const [m1, m2] = mathSteps(node.unit, 2, hard) as [Step, Step];
  return [firstStep(a, seen, hard), m1, traceStep(b, hard), ...(pairs ? [pairs] : []), rainStep(c, seen, hard), m2, wordStep(seen, hard + 1), firstStep(b, seen, hard)];
}

/** Полив: короткий урок только из того, что начинает забываться */
export function buildWatering(weak: string[], known: string[]): Step[] {
  const letters = weak.filter((c) => ALL.includes(c));
  const digits = weak.filter((c) => !ALL.includes(c));
  const steps: Step[] = [];
  letters.slice(0, 5).forEach((c, i) => steps.push(i % 3 === 0 ? firstStep(c, known) : i % 3 === 1 ? rainStep(c, known) : traceStep(c)));
  digits.slice(0, 2).forEach((c) => steps.push(traceStep(c)));
  const pairs = pairsStep(letters);
  if (pairs) steps.push(pairs);
  return steps.slice(0, 7);
}

export type GameKind = 'trace' | 'rain' | 'first' | 'word' | 'jam' | 'scales' | 'crow';
/** Свободная игра: одно и то же упражнение пять раз */
export function buildFree(game: GameKind, known: string[], max: number): Step[] {
  const pool = uniq([...shuffle(known.filter((c) => ALL.includes(c))), ...shuffle([...'АОУМСПКН'])]).slice(0, 5);
  const used: string[] = [];
  return pool.map((c, i) => {
    if (game === 'trace') return traceStep([...LETTERS, ...DIGITS].map((g) => g.char).filter((x) => !known.includes(x))[i] ?? c);
    if (game === 'rain') return rainStep(c, known);
    if (game === 'first') return firstStep(c, known);
    if (game === 'word') {
      const s = wordStep(ALL, i < 2 ? 0 : i < 4 ? 1 : 2, undefined, used);
      if (s.kind === 'word') used.push(s.word);
      return s;
    }
    if (game === 'crow') return mathStep(i % 2 ? 'minus' : 'plus', max);
    return mathStep(game, max);
  });
}

/** Какие буквы и цифры проверяет задание */
export function charsOf(step: Step): string[] {
  if (step.kind === 'trace' || step.kind === 'rain' || step.kind === 'first') return [step.char];
  if (step.kind === 'pairs') return step.chars;
  if (step.kind === 'word') return step.holes.map((i) => step.word[i]!.toUpperCase());
  return [];
}

export const isGlyph = (c: string) => GLYPHS.has(c);
