import type { PictureName } from '../art/pictures.ts';
import { DIGITS, LETTERS } from '../data/letters.ts';
import { ALL_PARTS, difference, DIFFERENT, partAt, partsOf, type PartRef } from '../data/parts.ts';
import { PUZZLES } from '../data/puzzles.ts';
import { int, pick, shuffle } from '../data/russian.ts';
import { PLACES, WORDS, wordsWith, type Place, type Word } from '../data/words.ts';

/*
 * guide — в слове есть ещё не изученные буквы: на пустых местах виден бледный образец,
 * и ребёнок подбирает по форме, а не угадывает.
 */
/** Одно задание. Урок — это несколько разных заданий подряд. */
export type Step =
  | { kind: 'trace'; char: string; faint?: boolean }
  /** target — буква или слог */
  | { kind: 'rain'; char: string; others: string[] }
  | { kind: 'first'; char: string; word: PictureName; options: string[] }
  | { kind: 'find'; char: string; word: PictureName }
  | { kind: 'pairs'; chars: string[] }
  /** Написать без дорожки, видна только точка старта */
  | { kind: 'write'; char: string }
  /** Собрать букву из палочек и дуг; среди деталей есть лишние */
  | { kind: 'build'; char: string; tiles: PartRef[] }
  /** Найти одну букву в разных шрифтах; font — номер шрифта */
  | { kind: 'fonts'; char: string; cells: { char: string; font: number }[] }
  /** В каждом ряду одна буква не такая, как остальные */
  | { kind: 'odd'; char: string; rows: { letters: string[]; odd: number }[] }
  | { kind: 'word'; word: PictureName; holes: number[]; leaves: string[]; guide?: boolean }
  | { kind: 'blend'; a: string; b: string }
  | { kind: 'syllables'; word: PictureName; tiles: string[]; guide?: boolean; /** Какие вагоны пустые; если не указано — все */ gaps?: number[] }
  | { kind: 'read'; text: string; answer: PictureName[]; options: PictureName[][] }
  | { kind: 'jam'; goal: number; jam: number }
  | { kind: 'scales'; left: number; start: number; good: number }
  | { kind: 'crow'; plus: boolean; a: number; b: number; options: number[] }
  | { kind: 'row'; numbers: number[]; hole: number; options: number[] }
  /** Тропа чисел: десять ступенек от from + 1 до from + 10, ёжик стоит на start; rolls — что выпадет на кубике */
  | { kind: 'road'; from: number; start: number; rolls: number[] }
  | { kind: 'more'; ask: 'more' | 'less'; rounds: [number, number][] }
  /** turns — на сколько четвертей повёрнута каждая деталь в лотке; lines — видны ли швы на контуре */
  | { kind: 'shape'; puzzle: number; turns: number[]; lines: boolean }
  /** Последние holes рисунков узора пропали */
  | { kind: 'pattern'; items: PictureName[]; holes: number; options: PictureName[] };

/** letter — станция с буквой, family — станция раздела «Слоги», остальные — станции бесконечной части */
export type Topic = 'letter' | 'family' | 'syllables' | 'words' | 'math' | 'phrases' | 'blend';
export type Station = { id: string; unit: number; topic: Topic; label: string; char?: string; digit?: string };
export type PathNode = { id: string; unit: number; pos: number; kind: 'lesson' | 'basket'; level: number; station: Station };
export type Unit = { index: number; stations: Station[]; nodes: PathNode[] };

/** Порядок букв близок к букварю: сначала гласные и звуки, которые легко тянуть, трудные знаки в конце. */
export const ORDER = ['АУО', 'МСХ', 'РШЫ', 'ЛНК', 'ТИП', 'ЗЙГ', 'ВДБ', 'ЖЕЬ', 'ЯЮЁ', 'ЧЭЦ', 'ФЩЪ'];
export const LETTER_UNITS = ORDER.length;
/**
 * Раздел «Слоги» идёт отдельно, когда все буквы уже знакомы. Сначала слоги «согласная + гласная», по одной гласной
 * на станцию, потом обратные и закрытые, и только в конце слова целиком.
 */
type Family = { label: string; fits?: (syl: string) => boolean; words?: 'two' | 'read' | 'three' };
const open = (vowels: string) => (x: string) => x.length === 2 && vowels.includes(x[1]!) && !'АУОЫИЕЁЯЮЭ'.includes(x[0]!);
const FAMILIES: Family[] = [
  { label: 'МА', fits: open('А') },
  { label: 'НО', fits: open('О') },
  { label: 'БУ', fits: open('У') },
  { label: 'РЫ', fits: open('Ы') },
  { label: 'ДИ', fits: open('И') },
  { label: 'ВЕ', fits: open('ЕЁ') },
  { label: 'НЯ', fits: open('ЯЮ') },
  { label: 'АР', fits: (x) => x.length === 2 && 'АУОЫИЕЁЯЮЭ'.includes(x[0]!) && x !== 'АУ' && x !== 'УА' },
  { label: 'АЛЬ', fits: (x) => x.length === 3 },
  { label: 'ЮБ-КА', words: 'two' },
  { label: 'ДОМ', words: 'read' },
  { label: 'А-НА-НАС', words: 'three' },
];
export const SYLLABLE_UNITS = FAMILIES.length / 3;
/** С этой гряды начинается бесконечная часть */
export const ENDLESS_FROM = LETTER_UNITS + SYLLABLE_UNITS;
/** Пять ступенек от буквы до буквы */
export const LEVELS = 5;
export const STATIONS = 3;

const DIGIT_ORDER = '1234567890';
const TOPICS: Topic[] = ['syllables', 'words', 'math', 'phrases'];

export type MathKind = 'jam' | 'scales' | 'plus' | 'minus' | 'row' | 'road' | 'more' | 'shape' | 'pattern';
type MathPlan = { max: number; kinds: MathKind[] };
/**
 * Счёт усложняется от гряды к гряде: сначала считаем предметы, потом складываем и вычитаем.
 * На гряде 12 заданий на счёт, виды идут по очереди. Половина — не счёт предметов, а тропа чисел, сравнение, фигуры и узоры:
 * по исследованиям именно они лучше всего готовят к школьной математике.
 */
const MATH: MathPlan[] = [
  { max: 3, kinds: ['jam', 'pattern', 'more', 'shape', 'road'] },
  { max: 5, kinds: ['road', 'jam', 'more', 'pattern', 'row', 'shape'] },
  { max: 5, kinds: ['more', 'scales', 'road', 'shape', 'jam', 'pattern'] },
  { max: 5, kinds: ['road', 'plus', 'shape', 'scales', 'pattern', 'more'] },
  { max: 5, kinds: ['plus', 'pattern', 'minus', 'road', 'row', 'shape'] },
  { max: 7, kinds: ['more', 'jam', 'road', 'scales', 'shape', 'row', 'pattern'] },
  { max: 7, kinds: ['plus', 'road', 'minus', 'shape', 'more', 'pattern'] },
  { max: 8, kinds: ['road', 'scales', 'pattern', 'plus', 'more', 'row', 'shape'] },
  { max: 9, kinds: ['plus', 'shape', 'minus', 'road', 'scales', 'pattern'] },
  { max: 10, kinds: ['minus', 'more', 'plus', 'pattern', 'row', 'road', 'shape'] },
  { max: 10, kinds: ['plus', 'road', 'minus', 'shape', 'row', 'pattern', 'scales'] },
];
const ENDLESS_MATH: MathPlan = { max: 10, kinds: ['row', 'plus', 'road', 'shape', 'minus', 'pattern', 'scales', 'more'] };

/**
 * Станция слогов в конце каждой гряды азбуки: как только из пройденных букв складываются слоги, ребёнок их и учит.
 * На первой гряде одни гласные, поэтому там её нет. Подпись — слог с одной из новых букв.
 */
const EARLY = ['', 'МА', 'РЫ', 'ЛУ', 'ТИ', 'ЗА', 'ВО', 'ЖЕ', 'ЛЮ', 'ЧА', 'ФО'];
/** На ней три ступеньки */
export const EARLY_LEVELS = 3;
/** Последняя ли это ступенька станции */
export const isLastLevel = (n: PathNode) => n.kind === 'lesson' && n.level === (n.station.topic === 'blend' ? EARLY_LEVELS : LEVELS);

const cache = new Map<number, Unit>();
/** Гряда с любым номером. Сначала азбука, потом раздел «Слоги», дальше гряды не кончаются: слоги, слова, счёт и чтение, каждый раз труднее. */
export function unitAt(index: number): Unit {
  const old = cache.get(index);
  if (old) return old;
  const stations: Station[] = Array.from({ length: STATIONS }, (_, i) => {
    if (index < LETTER_UNITS) {
      const char = ORDER[index]![i]!;
      return { id: char, unit: index, topic: 'letter', label: char, char, digit: DIGIT_ORDER[index * STATIONS + i] };
    }
    if (index < ENDLESS_FROM) {
      const n = (index - LETTER_UNITS) * STATIONS + i;
      return { id: `s${n}-`, unit: index, topic: 'family', label: FAMILIES[n]!.label };
    }
    const n = (index - ENDLESS_FROM) * STATIONS + i;
    const topic = TOPICS[n % TOPICS.length]!;
    return { id: `e${n}-`, unit: index, topic, label: { syllables: 'МА', words: 'Аб', math: '12', phrases: 'и', letter: '', family: '', blend: '' }[topic] };
  });
  const nodes: PathNode[] = stations.flatMap((station, i) =>
    Array.from({ length: LEVELS }, (_, k) => ({ id: `${station.id}${k + 1}`, unit: index, pos: i * LEVELS + k, kind: 'lesson' as const, level: k + 1, station })),
  );
  if (EARLY[index]) {
    const station: Station = { id: `y${index}-`, unit: index, topic: 'blend', label: EARLY[index]! };
    stations.push(station);
    for (let k = 0; k < EARLY_LEVELS; k++) nodes.push({ id: `${station.id}${k + 1}`, unit: index, pos: nodes.length, kind: 'lesson', level: k + 1, station });
  }
  nodes.push({ id: `B${index}`, unit: index, pos: nodes.length, kind: 'basket', level: 0, station: stations[stations.length - 1]! });
  const unit = { index, stations, nodes };
  cache.set(index, unit);
  return unit;
}
export const orderOf = (n: PathNode) => n.unit * 100 + n.pos;

const VOWELS = 'АУОЫИЕЁЯЮЭ';
const ALL = LETTERS.map((l) => l.char);
/** Похожие буквы — для повторных, более трудных уроков */
const SIMILAR = ['ШЩЦ', 'ИЙН', 'ЕЁЭ', 'ЬЪЫБВ', 'ОСЮ', 'РФЯ', 'ЗЭВ', 'ГТП', 'ЛДА', 'КЖХ', 'УЧ'];
const uniq = <T,>(a: T[]) => [...new Set(a)];

/** С чем букву легче всего спутать по виду */
const TWINS: Record<string, string> = {
  А: 'ЛД', У: 'ЧХ', О: 'СЮ', М: 'ЛИ', С: 'ОЭ', Х: 'ЖК', Р: 'ФЬ', Ш: 'ЩЦ', Ы: 'ЬЪ', Л: 'ПА', Н: 'ИП', К: 'ЖХ', Т: 'ГП', И: 'ЙН', П: 'ЛН', З: 'ЭВ', Й: 'ИН',
  Г: 'ТП', В: 'ЗБ', Д: 'ЛЦ', Б: 'ВЬ', Ж: 'ХК', Е: 'ЁЗ', Ь: 'ЪЫ', Я: 'РЛ', Ю: 'ОН', Ё: 'ЕБ', Ч: 'УЦ', Э: 'ЗС', Ц: 'ЩИ', Ф: 'РО', Щ: 'ШЦ', Ъ: 'ЬЫ',
};
/** Сколько шрифтов в задании «найди букву»; сами шрифты — в src/theme.ts */
export const FONT_COUNT = 5;

export const writeStep = (char: string): Step => ({ kind: 'write', char });

export function buildStep(char: string): Step {
  const own = partsOf(char);
  const extra: PartRef[] = [];
  for (const r of shuffle(ALL_PARTS)) {
    if (extra.length === 2) break;
    const p = partAt(r);
    if ([...own, ...extra.map(partAt)].every((x) => difference(x, p) > DIFFERENT)) extra.push(r);
  }
  return { kind: 'build', char, tiles: shuffle([...own.map((_, part) => ({ char, part })), ...extra]) };
}

export function fontsStep(char: string): Step {
  const fonts = shuffle(Array.from({ length: FONT_COUNT }, (_, i) => i));
  const twins = [...TWINS[char]!];
  const others = [...twins, ...twins, ...shuffle(ALL.filter((c) => c !== char && !twins.includes(c)))].slice(0, 5);
  return { kind: 'fonts', char, cells: shuffle([...fonts.slice(0, 4).map((font) => ({ char, font })), ...others.map((c, i) => ({ char: c, font: fonts[i % FONT_COUNT]! }))]) };
}

export function oddStep(char: string): Step {
  const [a, b] = shuffle([...TWINS[char]!]) as [string, string];
  const rows = [{ most: char, one: a }, { most: b, one: char }, { most: char, one: b }].map(({ most, one }) => {
    const odd = int(0, 3);
    return { letters: Array.from({ length: 4 }, (_, i) => (i === odd ? one : most)), odd };
  });
  return { kind: 'odd', char, rows };
}

/** Неверные варианты: сначала из знакомых букв, потом из любых */
function decoys(char: string, known: string[], n: number, hard: number, ban: string[] = []): string[] {
  const ok = (c: string) => c !== char && !ban.includes(c);
  const similar = hard ? SIMILAR.filter((g) => g.includes(char)).flatMap((g) => g.split('')) : [];
  return uniq([...shuffle(similar.filter(ok)), ...shuffle(known.filter((c) => ALL.includes(c) && ok(c))), ...shuffle(ALL.filter(ok))]).slice(0, n);
}

/** Самые посильные слова: чем меньше незнакомых букв, тем раньше. Уже показанные в уроке — в конец. */
function rank(words: Word[], known: string[], used: string[] = []): Word[] {
  const cost = (w: Word) => [...w.upper].filter((c) => !known.includes(c)).length + (used.includes(w.text) ? 50 : 0);
  return shuffle(words).sort((a, b) => cost(a) - cost(b));
}
/** Одно из трёх самых посильных, чтобы уроки не повторялись */
const easy = (words: Word[], known: string[], used: string[], width = 3): Word | undefined => {
  const list = rank(words, known, used);
  const fresh = list.filter((w) => !used.includes(w.text));
  const w = pick((fresh.length ? fresh : list).slice(0, width));
  if (w) used.push(w.text);
  return w;
};

export const traceStep = (char: string, hard = 0): Step => ({ kind: 'trace', char, faint: hard > 1 });
export const rainStep = (char: string, known: string[], hard = 0): Step => ({ kind: 'rain', char, others: decoys(char, known, 4, hard) });

export function findStep(char: string, place: Place, used: string[]): Step | null {
  const list = wordsWith(char, place).filter((w) => w.upper.length > 1);
  const fresh = list.filter((w) => !used.includes(w.text));
  const w = pick(fresh.length ? fresh : list);
  if (!w) return null;
  used.push(w.text);
  return { kind: 'find', char, word: w.text };
}

export function firstStep(char: string, known: string[], hard = 0, used: string[] = []): Step | null {
  const list = wordsWith(char, 'start').filter((w) => w.upper.length <= 8);
  const fresh = list.filter((w) => !used.includes(w.text));
  const w = pick(fresh.length ? fresh : list);
  if (!w) return null;
  used.push(w.text);
  return { kind: 'first', char, word: w.text, options: shuffle([char, ...decoys(char, known, hard ? 3 : 2, hard)]) };
}

/** Слово с пропусками. n — сколько букв пропало; если столько же, сколько в слове, ребёнок собирает его целиком. */
function holesStep(w: Word, main: number[], n: number, known: string[], hard = 0): Step {
  const letters = [...w.upper];
  const rest = letters.map((_, i) => i).filter((i) => !main.includes(i));
  // Лишние пропуски — сначала там, где буквы знакомы
  const more = [...shuffle(rest.filter((i) => known.includes(letters[i]!))), ...shuffle(rest.filter((i) => !known.includes(letters[i]!)))];
  const holes = [...main, ...more].slice(0, Math.max(1, Math.min(n, letters.length))).sort((a, b) => a - b);
  const need = holes.map((i) => letters[i]!);
  const guide = need.length > 1 && need.some((c) => !known.includes(c));
  return { kind: 'word', word: w.text, holes, guide, leaves: shuffle([...need, ...decoys(need[0]!, known, Math.max(need.length > 4 ? 0 : 1, 4 - need.length), hard, letters)]) };
}

/** Буква пропала в начале, в середине или в конце слова */
export function placeStep(char: string, place: Place, known: string[], hard: number, used: string[]): Step | null {
  const w = easy(wordsWith(char, place).filter((x) => x.upper.length >= 2 && x.upper.length <= 7), known, used, 5);
  if (!w) return null;
  const last = w.upper.length - 1;
  const at = place === 'start' ? 0 : place === 'end' ? last : w.upper.indexOf(char, 1);
  return holesStep(w, [at], 1 + hard, known, hard);
}

/** Собери слово целиком из букв */
export function orderStep(known: string[], used: string[], char?: string, max = 5): Step {
  const list = WORDS.filter((w) => w.upper.length >= 2 && w.upper.length <= max && (!char || w.upper.includes(char)));
  const w = easy(list.length ? list : WORDS.filter((x) => x.upper.length <= 4), known, used)!;
  return holesStep(w, [], w.upper.length, known);
}

/** Сочетания, которых в русском нет или которые звучат иначе, чем пишутся */
const BAD = new Set(['ЖЫ', 'ШЫ', 'ЧЯ', 'ЩЯ', 'ЧЮ', 'ЩЮ', 'ЦЯ', 'ЦЮ', 'ЦЁ', 'ЖЯ', 'ЖЮ', 'ШЯ', 'ШЮ', 'ЧЫ', 'ЩЫ', 'КЫ', 'ГЫ', 'ХЫ', 'ГЯ', 'ГЮ', 'КЯ', 'КЮ', 'ХЯ', 'ХЮ', 'ХЁ', 'ГЁ', 'ФЫ', 'ХУ', 'ЩЁ', 'ЦЕ', 'ЦИ', 'УЙ', 'ЧО', 'ЩО', 'КЁ', 'ФЮ', 'ЗЮ']);
/** Эти слоги диктор без слова произносит нечётко, а плохой образец хуже, чем никакого */
['УЛ', 'УТ', 'УЛЬ', 'УСЬ', 'УТЬ'].forEach((x) => BAD.add(x));
const CONSONANTS = 'МСХРШЛНКТПЗГВДБЖЧЦФЩ';

/** Все слоги из знакомых букв; must — буква, которая обязана участвовать */
export function syllablesOf(known: string[], must?: string): string[] {
  const vowels = known.filter((c) => VOWELS.includes(c) && c !== 'Э');
  const cons = known.filter((c) => CONSONANTS.includes(c));
  const out: string[] = [];
  for (const c of cons) for (const v of vowels) out.push(c + v);
  // В конце слога звонкие звучат глухо (ОД читается как ОТ), поэтому их здесь нет
  for (const v of vowels.filter((x) => 'АОУИЕ'.includes(x))) {
    for (const c of cons) if ('МСХРШЛНКТПЧ'.includes(c)) out.push(v + c);
    if (known.includes('Й') && v !== 'И') out.push(`${v}Й`);
  }
  if (known.includes('Ь')) for (const v of vowels.filter((x) => 'АОУЕ'.includes(x))) for (const c of cons.filter((x) => 'ЛНСТР'.includes(x))) out.push(`${v}${c}Ь`);
  if (known.includes('Э')) for (const c of cons.filter((x) => 'ХТМНЛ'.includes(x))) out.push(`Э${c}`);
  if (known.includes('А') && known.includes('У')) out.push('АУ', 'УА');
  return out.filter((x) => !BAD.has(x) && (!must || x.includes(must)));
}

function blendStep(syl: string): Step {
  return { kind: 'blend', a: syl[0]!, b: syl.slice(1) };
}
function sylRain(syl: string, pool: string[]): Step | null {
  const near = pool.filter((x) => x !== syl);
  // Перевёртыш (АМ и МА) — самый полезный неверный вариант
  const flip = [...syl].reverse().join('');
  const others = uniq([...(near.includes(flip) ? [flip] : []), ...shuffle(near)]).slice(0, 4);
  return others.length >= 2 ? { kind: 'rain', char: syl, others } : null;
}
/** Собери слово из слогов */
export function syllablesStep(known: string[], used: string[], char?: string, parts = 2): Step | null {
  const fit = WORDS.filter((w) => w.syllables.length >= 2 && w.syllables.length <= Math.max(parts, 2) && (!char || w.upper.includes(char)));
  const hard = fit.filter((w) => w.syllables.length === parts);
  const w = easy(hard.length > 2 && parts > 2 ? hard : fit, known, used);
  if (!w) return null;
  const extra = shuffle(uniq(WORDS.flatMap((x) => (x.syllables.length > 1 ? x.syllables : [])))).filter((x) => !w.syllables.includes(x) && x.length <= 4);
  return { kind: 'syllables', word: w.text, guide: [...w.upper].some((c) => !known.includes(c)), tiles: shuffle([...w.syllables, ...extra.slice(0, w.syllables.length > 3 ? 1 : 2)]) };
}

/** Прочитай слово и найди картинку */
export function readStep(known: string[], used: string[], char?: string, max = 5): Step {
  const list = WORDS.filter((w) => w.upper.length <= max && (!char || w.upper.includes(char)));
  const w = easy(list.length ? list : WORDS.filter((x) => x.upper.length <= 4), known, used)!;
  return readWord(w);
}

function readWord(w: Word): Step {
  // Картинка на ту же букву не даёт угадать по первой букве
  const same = shuffle(WORDS.filter((x) => x !== w && x.upper[0] === w.upper[0]));
  const rest = shuffle(WORDS.filter((x) => x !== w && x.upper[0] !== w.upper[0]));
  return { kind: 'read', text: w.upper, answer: [w.text], options: shuffle([[w.text], ...[...same.slice(0, 1), ...rest].slice(0, 2).map((x) => [x.text])]) };
}

/** Прочитай «ДОМ И ЛУК» и найди карточку, где есть и то и другое */
export function phraseStep(size: number, max: number): Step {
  const bank = shuffle(WORDS.filter((w) => w.upper.length <= max && w.text !== 'съел'));
  const [a, b, c, d, e] = bank as [Word, Word, Word, Word, Word];
  const answer = size > 2 ? [a, b, c] : [a, b];
  const wrong1 = size > 2 ? [a, b, d] : [a, d];
  const wrong2 = size > 2 ? [a, e, c] : [e, b];
  const text = `${answer.slice(0, -1).map((w) => w.upper).join(', ')} И ${answer[answer.length - 1]!.upper}`;
  const names = (l: Word[]) => l.map((w) => w.text);
  return { kind: 'read', text, answer: names(answer), options: shuffle([names(answer), names(wrong1), names(wrong2)]) };
}

export function pairsStep(pool: string[]): Step | null {
  const chars = uniq(pool).filter((c) => ALL.includes(c) && !'ЫЬЪ'.includes(c));
  return chars.length >= 3 ? { kind: 'pairs', chars: chars.slice(0, 3) } : null;
}

/** Числовой ряд. tier растёт без конца: до 10, до 20, до 50, до 100, потом шагаем через два, пять и десять */
export function rowStep(max: number, tier = 0): Step {
  const top = [max, 20, 50, 100, 100][Math.min(tier, 4)]!;
  const step = tier < 2 ? 1 : pick(tier < 4 ? [1, 2, 10] : [2, 3, 5, 10]);
  const len = top < 4 ? 3 : 4;
  const start = int(step === 10 ? 1 : 1, Math.max(1, Math.floor((top - step * (len - 1)) / (step === 10 ? 10 : 1)))) * (step === 10 ? 10 : 1);
  const numbers = Array.from({ length: len }, (_, i) => start + i * step);
  const hole = tier ? int(0, len - 1) : int(1, len - 1);
  const answer = numbers[hole]!;
  const near = shuffle(uniq([start - step, start - 1, numbers[len - 1]! + 1, numbers[len - 1]! + 2, numbers[len - 1]! + step, answer - 1, answer + 1]).filter((n) => n > 0 && !numbers.includes(n)));
  return { kind: 'row', numbers, hole, options: [answer, ...near.slice(0, 2)].sort((a, b) => a - b) };
}

/** Тропа чисел. В бесконечной части ступеньки идут дальше: 11–20, 21–30 и так до ста */
export function roadStep(max: number, tier = 0): Step {
  const start = int(0, max > 3 ? 4 : 2);
  const rolls: number[] = [];
  for (let left = 10 - start; left > 0; left -= rolls[rolls.length - 1]!) rolls.push(left < 2 ? 1 : int(1, 2));
  return { kind: 'road', from: tier ? int(0, Math.min(9, tier)) * 10 : 0, start, rolls };
}

/** Где больше: сначала разница бросается в глаза, потом числа всё ближе */
export function moreStep(max: number, tier = 0): Step {
  const top = Math.max(5, max);
  const far = tier || max > 7 ? 1 : max > 3 ? 2 : 3;
  const rounds: [number, number][] = [];
  while (rounds.length < 3) {
    const a = int(1, top);
    const b = int(1, top);
    const gap = Math.abs(a - b);
    if (gap < 1 || (far === 1 ? gap > 3 : gap < far) || rounds.some((r) => r.includes(a) && r.includes(b))) continue;
    rounds.push([a, b]);
  }
  return { kind: 'more', ask: max > 5 && Math.random() < 0.4 ? 'less' : 'more', rounds };
}

/** Сложи фигуру: сначала три детали и ничего не нужно поворачивать */
export function shapeStep(max: number, tier = 0): Step {
  const count = tier ? PUZZLES.length : max <= 3 ? 3 : max <= 5 ? 6 : PUZZLES.length;
  const puzzle = int(tier ? 2 : 0, count - 1);
  const turn = max > 3;
  return { kind: 'shape', puzzle, turns: PUZZLES[puzzle]!.pieces.map((p) => (turn && (p.k === 't' || p.k === 'b') ? int(0, 3) : 0)), lines: tier < 3 && max < 10 };
}

/** Рисунки для узора: простые и непохожие друг на друга */
const BEADS: PictureName[] = ['яблоко', 'цветок', 'гриб', 'огурец', 'солнце', 'морковь', 'рыба', 'помидор', 'лук', 'шишка', 'мяч', 'мак'];
export function patternStep(max: number, tier = 0): Step {
  const units = max <= 3 ? ['01'] : max <= 5 ? ['01', '001', '011'] : ['001', '011', '012', '0011', ...(tier ? ['0102', '0012'] : [])];
  const unit = [...pick(units)].map(Number);
  const beads = shuffle(BEADS);
  // Правило видно целиком дважды, и только потом начинаются пропуски
  const holes = max <= 3 ? 1 : int(1, 2);
  const items = Array.from({ length: Math.min(8, Math.max(6, unit.length * 2 + holes - (unit.length > 3 ? 1 : 0))) }, (_, i) => beads[unit[i % unit.length]!]!);
  const used = uniq(items);
  return { kind: 'pattern', items, holes, options: shuffle([...used, ...beads.filter((b) => !used.includes(b)).slice(0, 3 - used.length)]) };
}

export function mathStep(kind: MathKind, max: number, tier = 0): Step {
  if (kind === 'row') return rowStep(max, tier);
  if (kind === 'road') return roadStep(max, tier);
  if (kind === 'more') return moreStep(max, tier);
  if (kind === 'shape') return shapeStep(max, tier);
  if (kind === 'pattern') return patternStep(max, tier);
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

/** at — с какого вида начать; если не указано, со случайного */
function mathSteps(plan: MathPlan, n: number, hard = 0, tier = 0, at?: number): Step[] {
  const max = Math.min(10, plan.max + hard * 2);
  const from = at ?? int(0, plan.kinds.length - 1);
  return Array.from({ length: n }, (_, i) => mathStep(plan.kinds[(from + i) % plan.kinds.length]!, max, tier));
}

const real = (steps: (Step | null)[]) => steps.filter((s): s is Step => s !== null);
const MIN = 6;

/** Уроков буквы в задании: пять на новую, два на старые, одно на счёт */
export const LETTER_TASKS = 8;
/** Через сколько букв пройденная обязательно возвращается */
export const RETURNS = [1, 3, 7, 14];

/** Буквы, чья очередь вернуться, когда ребёнок учит букву char */
export function dueFor(char: string): string[] {
  const row = [...ORDER.join('')];
  const at = row.indexOf(char);
  return RETURNS.map((d) => row[at - d]).filter((c): c is string => !!c);
}

/** Задание на пройденную букву: каждый раз другого вида, чтобы она узнавалась не по привычке */
function recall(char: string, known: string[], kinds: string[]): Step {
  const make: Record<string, () => Step | null> = {
    rain: () => rainStep(char, known, 1),
    fonts: () => fontsStep(char),
    odd: () => oddStep(char),
    write: () => writeStep(char),
    find: () => findStep(char, pick(PLACES.filter((p) => wordsWith(char, p).length)), []),
    build: () => buildStep(char),
  };
  const kind = shuffle(Object.keys(make)).find((k) => !kinds.includes(k)) ?? 'rain';
  kinds.push(kind);
  return make[kind]!()!;
}

/**
 * Собирает урок. known — уже знакомые буквы, weak — те, что пора повторить (самые слабые впереди),
 * hard — который раз ребёнок проходит этот урок (0, 1, 2).
 * check — ребёнок пришёл на пятую ступеньку коротким путём: добавляем букву внутри слова, иначе третья ступенька осталась бы пробелом.
 */
export function buildLesson(node: PathNode, known: string[], weak: string[], hard = 0, check = false): Step[] {
  if (node.station.topic === 'blend') return buildEarly(node, known, hard);
  if (node.station.topic === 'family') return buildSyllables(node, hard);
  if (node.station.topic !== 'letter') return buildEndless(node, hard);
  const char = node.station.char!;
  const seen = uniq([...known.filter((c) => ALL.includes(c)), char]);
  const used: string[] = [];
  const place = (p: Place) => placeStep(char, p, seen, hard, used);
  const find = (p: Place) => findStep(char, p, used);
  const rain = () => rainStep(char, seen, hard);
  // Не каждая буква бывает в начале, в середине и в конце: берём то, что есть
  const spots = PLACES.filter((p) => wordsWith(char, p).length);
  const inside = spots.filter((p) => p !== 'start');
  // Собрать слово по бледному образцу: ребёнок подбирает буквы по форме, читать ещё не нужно
  const copy = () => {
    const step = orderStep(seen, used, char, 5);
    return step.kind === 'word' ? { ...step, guide: true } : step;
  };
  // На каждой ступеньке свой вид счёта, чтобы за гряду встретились все
  const math = mathSteps(MATH[node.unit]!, 1, hard, 0, Math.floor(node.pos / LEVELS) * (LEVELS - 1) + node.level - 1)[0]!;

  // Здесь только буквы. Слоги и чтение — в отдельном разделе после азбуки.
  const byLevel: Record<number, (Step | null)[]> = {
    // Знакомство: один раз обводим, собираем из деталей, ловим, находим в слове
    1: [traceStep(char, hard), buildStep(char), rain(), find(spots[0]!), writeStep(char)],
    // В начале слова
    2: spots.includes('start')
      ? [find('start'), place('start'), fontsStep(char), firstStep(char, seen, hard, used), writeStep(char)]
      : [rain(), copy(), fontsStep(char), find(spots[0]!), writeStep(char)],
    // В середине и в конце слова
    3: spots.some((p) => p !== 'start')
      ? [...spots.filter((p) => p !== 'start').flatMap((p) => [find(p), place(p)]), rain()]
      : [find('start'), copy(), rain(), buildStep(char), place('start')],
    // Пишу сам и отличаю от похожих
    4: [writeStep(char), oddStep(char), buildStep(char), fontsStep(char), writeStep(char)],
    // Вспоминаю: новая буква вперемешку со старыми
    5: [writeStep(char), ...(check ? [find(pick(inside.length ? inside : spots))] : []), fontsStep(char), oddStep(char)],
  };
  const last = node.level === LEVELS;
  const own = real(byLevel[node.level]!);
  const spare = [rain, copy, () => fontsStep(char), () => buildStep(char), () => find(pick(spots))];

  // Возвраты: своя очередь у каждой старой буквы, на пятой ступеньке приходят все сразу
  const due = dueFor(char);
  const shaky = weak.filter((c) => ALL.includes(c) && c !== char && !due.includes(c));
  const back = last ? due : uniq([due[(node.level - 1) % Math.max(1, due.length)], shaky[node.level - 1] ?? due[node.level % Math.max(1, due.length)]].filter((c): c is string => !!c));
  const kinds: string[] = [];
  const old = back.map((c) => recall(c, seen, kinds));

  const want = LETTER_TASKS - 1 - old.length + (check ? 1 : 0);
  for (let i = 0; own.length < want; i++) own.push(...real([spare[i % spare.length]!()]));
  // Чередуем новое со старым; на пятой ступеньке вместо счёта — цифра, если её черёд
  const digit = node.station.digit;
  const steps = own.slice(0, want);
  old.forEach((s, i) => steps.splice(Math.min(steps.length, last ? 1 + i * 2 : 2 + i * 3), 0, s));
  steps.splice(4, 0, last && digit ? traceStep(digit, hard) : math);
  return steps;
}

/** Короткое закрепление, если буква пока даётся трудно */
export function buildExtra(char: string, known: string[]): Step[] {
  const spots = PLACES.filter((p) => wordsWith(char, p).length);
  return real([traceStep(char), rainStep(char, known), findStep(char, spots[0]!, []), buildStep(char), fontsStep(char)]);
}

/** Поезд, в котором не хватает только вагона с нужным слогом; остальные уже стоят на месте */
function gapStep(fits: (syl: string) => boolean, used: string[]): Step | null {
  const at = (w: Word) => w.syllables.findIndex((x, i) => fits(x) || (i >= 0 && x.length === 3 && fits(x.slice(0, 2)) && !'АУОЫИЕЁЯЮЭ'.includes(x[2]!)));
  const list = WORDS.filter((w) => w.syllables.length === 2 || w.syllables.length === 3).filter((w) => at(w) >= 0);
  const fresh = list.filter((w) => !used.includes(w.text));
  const w = pick(fresh.length ? fresh : list);
  if (!w) return null;
  used.push(w.text);
  const gap = at(w);
  const extra = shuffle(uniq(WORDS.flatMap((x) => (x.syllables.length > 1 ? x.syllables : [])))).filter((x) => !w.syllables.includes(x) && x.length <= 3);
  return { kind: 'syllables', word: w.text, gaps: [gap], tiles: shuffle([w.syllables[gap]!, ...extra.slice(0, 2)]) };
}

/** Раздел «Слоги»: одна новая трудность на ступеньку */
function buildSyllables(node: PathNode, hard: number): Step[] {
  const family = FAMILIES[Number(node.station.id.slice(1, -1))]!;
  const { level } = node;
  const used: string[] = [];
  const math = () => mathSteps(MATH[LETTER_UNITS - 1]!, 1, hard)[0]!;
  // Образец на вагонах гаснет к последней ступеньке
  const train = (guide: boolean, parts = 2): Step | null => {
    const step = syllablesStep(ALL, used, undefined, parts);
    return step && step.kind === 'syllables' ? { ...step, guide } : step;
  };

  if (family.words) {
    const parts = family.words === 'three' ? 3 : 2;
    const faint = level < 3 && !hard;
    if (family.words !== 'read') {
      return real([train(faint, parts), gapStep(() => true, used), train(faint, parts), math(), train(faint, parts), level > 3 ? readStep(ALL, used, undefined, 4) : gapStep(() => true, used), train(level < 4 && !hard, parts)]);
    }
    const size = level < 3 ? 3 : 4;
    const spell = (): Step => {
      const step = orderStep(ALL, used, undefined, size);
      return step.kind === 'word' ? { ...step, guide: faint } : step;
    };
    return real([readStep(ALL, used, undefined, size), spell(), readStep(ALL, used, undefined, size), math(), spell(), readStep(ALL, used, undefined, size), level > 3 ? train(false) : spell()]);
  }

  const all = syllablesOf(ALL);
  const pool = shuffle(all.filter(family.fits!));
  const [a, b, c, d] = pool as [string, string, string, string];
  const gap = () => gapStep(family.fits!, used);
  if (level === 1) return real([blendStep(a), blendStep(b), blendStep(c), math(), blendStep(a), blendStep(d)]);
  if (level === 2) return real([blendStep(a), sylRain(a, pool), blendStep(b), sylRain(b, pool), math(), blendStep(c), sylRain(c, pool)]);
  if (level === 3) return real([blendStep(a), gap(), sylRain(a, pool), gap(), math(), blendStep(b), gap()]);
  if (level === 4) return real([gap(), train(true), sylRain(a, all), train(true), math(), gap()]);
  return real([sylRain(a, all), train(true), blendStep(b), gap(), math(), train(!hard)]);
}

/** Бесконечная часть: темы чередуются, а сложность растёт с каждой новой грядой и ступенькой */
function buildEndless(node: PathNode, hard: number): Step[] {
  const tier = node.unit - ENDLESS_FROM + hard;
  const level = node.level;
  const used: string[] = [];
  const size = Math.min(8, 4 + Math.floor((tier + level) / 3));
  const parts = Math.min(4, 2 + Math.floor((tier + level) / 4));
  const read = () => readStep(ALL, used, undefined, size);
  const order = () => orderStep(ALL, used, undefined, Math.min(6, size));
  const syl = () => syllablesStep(ALL, used, undefined, parts);
  const phrase = () => phraseStep(tier + level > 5 ? 3 : 2, size);
  const [m1, m2, m3, m4, m5] = mathSteps(ENDLESS_MATH, 5, 0, Math.floor((tier * LEVELS + level) / 4) + 1);
  const pool = shuffle(syllablesOf(ALL));
  const gaps = () => holesStep(easy(WORDS.filter((w) => w.upper.length >= 3 && w.upper.length <= 7), ALL, used, 20)!, [], Math.min(4, 2 + Math.floor(tier / 2)), ALL, 1);
  const rare = pick(shuffle(ALL));
  switch (node.station.topic) {
    case 'syllables': return real([blendStep(pool[0]!), sylRain(pool[1]!, pool), syl(), m1!, syl(), sylRain(pool[2]!, pool), syl()]);
    case 'words': return real([read(), order(), gaps(), m1!, order(), read(), gaps()]);
    case 'math': return real([m1!, m2!, m3!, read(), m4!, m5!, rowStep(10, Math.floor((tier * LEVELS + level) / 4) + 1)]);
    default: return real([phrase(), order(), phrase(), m1!, rainStep(rare, ALL, 1), phrase(), syl()]);
  }
}

/** Полив: короткий урок только из того, что начинает забываться */
export function buildWatering(weak: string[], known: string[]): Step[] {
  const letters = weak.filter((c) => ALL.includes(c));
  const used: string[] = [];
  const steps = letters.slice(0, 5).map((c, i) => (i % 3 === 0 ? findStep(c, pick(PLACES.filter((p) => wordsWith(c, p).length)), used)! : i % 3 === 1 ? rainStep(c, known) : writeStep(c)));
  weak.filter((c) => !ALL.includes(c)).slice(0, 2).forEach((c) => steps.push(traceStep(c)));
  const pairs = pairsStep(letters);
  if (pairs) steps.push(pairs);
  return steps.slice(0, 7);
}

/** Слова, которые целиком сложены из пройденных букв */
export const wordsOf = (passed: string[]) => WORDS.filter((w) => w.upper.length > 1 && [...w.upper].every((c) => passed.includes(c)));
/** Паровоз только из пройденных букв: и само слово, и лишние вагоны */
function passedTrain(passed: string[], used: string[], guide: boolean): Step | null {
  const list = wordsOf(passed).filter((w) => w.syllables.length === 2 && !used.includes(w.text));
  if (!list.length) return null;
  const w = pick(list);
  used.push(w.text);
  const extra = shuffle(syllablesOf(passed)).filter((x) => !w.syllables.includes(x)).slice(0, 2);
  return { kind: 'syllables', word: w.text, guide, tiles: shuffle([...w.syllables, ...extra]) };
}
/**
 * Слоги посреди азбуки. passed — только пройденные до конца буквы: ни в слогах, ни в словах, ни среди неверных
 * вариантов других букв быть не может. fresh — новые буквы этой гряды, слоги с ними идут первыми.
 */
function earlySteps(passed: string[], fresh: string[], level: number, hard: number): Step[] {
  const all = shuffle(syllablesOf(passed));
  const direct = (x: string) => x.length === 2 && !VOWELS.includes(x[0]!);
  const isNew = (x: string) => [...x].some((c) => fresh.includes(c));
  // На первой ступеньке только прямые слоги (МА), они легче; дальше и обратные (АМ), и закрытые
  const rank = (x: string) => (isNew(x) ? 0 : 2) + (level === 1 && !direct(x) ? 1 : 0) + (x.length > 2 ? 4 : 0);
  const pool = [...all].sort((x, y) => rank(x) - rank(y));
  const [a, b, c, d] = pool as [string, string, string, string];
  const used: string[] = [];
  const read = () => {
    const w = pick(wordsOf(passed).filter((x) => x.upper.length <= 5 && !used.includes(x.text)));
    if (w) used.push(w.text);
    return w ? readWord(w) : null;
  };
  const train = (guide: boolean) => passedTrain(passed, used, guide);
  if (level === 1) return real([blendStep(a), blendStep(b), sylRain(a, all), blendStep(c), sylRain(b, all), blendStep(d)]);
  // Слов из первых букв почти нет, поэтому вместо недостающих — ещё слоги
  if (level === 2) return real([blendStep(a), sylRain(a, all), train(!hard) ?? blendStep(b), sylRain(b, all), read() ?? blendStep(c), sylRain(c, all)]);
  return real([sylRain(a, all), read() ?? blendStep(a), train(!hard) ?? blendStep(b), sylRain(b, all), read() ?? sylRain(c, all), train(false) ?? blendStep(d)]);
}
function buildEarly(node: PathNode, passed: string[], hard: number): Step[] {
  const steps = earlySteps(passed.filter((c) => ALL.includes(c)), [...ORDER[node.unit]!], node.level, hard);
  steps.splice(3, 0, mathSteps(MATH[node.unit]!, 1, hard)[0]!);
  return steps;
}
/** Можно ли уже открыть свободную игру: слоги и чтение ждут, пока наберётся достаточно пройденных букв */
export const gameReady = (game: GameKind, passed: string[]) => (game === 'syllables' ? passed.length >= 2 * STATIONS : game === 'read' ? wordsOf(passed).length >= 5 : true);

export type GameKind = 'trace' | 'build' | 'odd' | 'rain' | 'word' | 'syllables' | 'read' | 'jam' | 'scales' | 'crow' | 'road' | 'more' | 'shape' | 'pattern';
/** Свободная игра: пять заданий одного вида. Для слогов и чтения known — только пройденные буквы. */
export function buildFree(game: GameKind, known: string[], max: number): Step[] {
  const letters = known.filter((c) => ALL.includes(c));
  if (game === 'syllables' || game === 'read') {
    const seen: string[] = [];
    if (game === 'read') return shuffle(wordsOf(letters)).slice(0, 5).map(readWord);
    const trains = real(Array.from({ length: 5 }, () => passedTrain(letters, seen, false)));
    return trains.length === 5 ? trains : earlySteps(letters, letters, 2, 1).slice(0, 5);
  }
  const pool = uniq([...shuffle(letters), ...shuffle([...'АОУМСПКН'])]).slice(0, 5);
  const used: string[] = [];
  // Дорожка длиннее других заданий, поэтому прогулок три
  if (game === 'road') return [0, 1, 2].map(() => roadStep(max));
  return pool.map((c, i) => {
    if (game === 'trace') return traceStep([...LETTERS, ...DIGITS].map((g) => g.char).filter((x) => !known.includes(x))[i] ?? c);
    if (game === 'build') return buildStep(c);
    if (game === 'odd') return i % 2 ? fontsStep(c) : oddStep(c);
    if (game === 'rain') return rainStep(c, known);
    if (game === 'word') return holesStep(easy(WORDS.filter((w) => w.upper.length >= 3 && w.upper.length <= 6), letters, used, 12)!, [], i < 2 ? 1 : i < 4 ? 2 : 3, letters);
    if (game === 'crow') return mathStep(i % 2 ? 'minus' : 'plus', max);
    return mathStep(game, max);
  });
}

/** Какие буквы и цифры проверяет задание */
export function charsOf(step: Step): string[] {
  if (step.kind === 'trace' || step.kind === 'first' || step.kind === 'find' || step.kind === 'write' || step.kind === 'build' || step.kind === 'fonts' || step.kind === 'odd') return [step.char];
  if (step.kind === 'rain') return [...step.char];
  if (step.kind === 'pairs') return step.chars;
  if (step.kind === 'blend') return [...step.a, ...step.b];
  if (step.kind === 'word') return uniq(step.holes.map((i) => step.word[i]!.toUpperCase()));
  return [];
}

