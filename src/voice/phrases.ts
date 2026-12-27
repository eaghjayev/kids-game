import { GLYPHS, LETTERS } from '../data/letters.ts';
import { count, NUMBER_WORDS } from '../data/russian.ts';
import { PLACES, WORDS, wordsWith } from '../data/words.ts';
import { HOME_LETTERS, HOME_MATH } from '../data/home.ts';
import { PUZZLES } from '../data/puzzles.ts';
import { syllablesOf } from '../progress/lessons.ts';
import { TWIN_HINTS } from '../data/twins.ts';

/*
 * Всё, что говорит ёжик. Фраза на экране и фраза в голосе — одна и та же строка: по ней находится запись.
 * После любых правок здесь: npm run voice:list, потом scripts/make-voice.py и npm run check:voice.
 */
const berries = (n: number) => count(n, 'ягода', 'ягоды', 'ягод');
const apples = (n: number) => count(n, 'яблоко', 'яблока', 'яблок');
const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);

export const SAY = {
  trace: (c: string) => (/\d/.test(c) ? `Проведи жука по цифре ${c}` : `Проведи жука по букве ${c}`),
  write: (c: string) => `Напиши букву ${c}. Начни с точки`,
  writeAgain: 'Начни с точки и веди до конца',
  writeHelp: 'Вот дорожка. Веди по ней',
  build: (c: string) => `Собери букву ${c}`,
  built: (c: string) => `Это буква ${c}!`,
  buildWrong: 'Эта деталь не подходит. Посмотри на образец',
  find: (c: string) => `Найди букву ${c}`,
  findAll: (c: string) => `Найди все буквы ${c}`,
  odd: 'Найди в каждом ряду лишнюю букву',
  rain: (c: string) => `Лови букву ${c}`,
  rainSyl: 'Лови слог',
  first: 'С какой буквы начинается слово?',
  firstOf: (w: string) => `С какой буквы начинается слово ${w}?`,
  pairs: 'Соедини букву и картинку',
  pairsWrong: 'Это слово на другую букву',
  spell: 'Собери слово из букв',
  holes: 'Каких букв не хватает?',
  hole: 'Какой буквы не хватает?',
  listen: 'Послушай слово ещё раз',
  train: 'Собери слово из слогов',
  gap: 'Какого слога не хватает?',
  blend: 'Довези первую букву до второй',
  read: 'Прочитай и найди картинку',
  readWrong: 'А тут написано другое слово',
  readAgain: 'Прочитай ещё раз, по порядку',
  itIs: (c: string) => `Это буква ${c}`,
  need: (c: string) => `А нам нужна буква ${c}`,
  jam: (n: number) => `Положи в банку ${count(n, 'ягоду', 'ягоды', 'ягод')}`,
  jamHave: (n: number) => `Тут ${berries(n)}`,
  jamMore: 'Нужно ещё!',
  jamLess: 'Многовато! Убери лишние',
  scales: 'Добавь яблок, чтобы стало поровну',
  scalesOver: 'Ой, перевесило! Убери лишнее',
  even: 'Поровну!',
  iHave: (n: number) => `У меня ${apples(n)}`,
  onGrass: (n: number) => `Ещё ${n} на траве`,
  total: 'Сколько всего?',
  was: (n: number) => `Было ${apples(n)}`,
  crow: (n: number) => `Ворона взяла ${n}`,
  left: 'Сколько осталось?',
  plusWrong: 'Посчитай все яблоки вместе',
  minusWrong: 'Посчитай яблоки, которые остались у ёжика',
  row: 'Какое число пропало?',
  rowWrong: 'Посчитаем по порядку',
  rowFirst: 'Посмотри, какое число идёт раньше',
  road: (n: number) => `Помоги ёжику дойти до ${n}`,
  dice: 'Нажми на кубик',
  steps: (n: number) => count(n, 'шаг', 'шага', 'шагов'),
  roadNext: 'Дальше идёт',
  roadEnd: (n: number) => `По порядку дошли до ${n}`,
  more: 'Где больше ягод?',
  less: 'Где меньше ягод?',
  moreIs: (a: number, b: number) => `${a} больше, чем ${b}`,
  lessIs: (a: number, b: number) => `${a} меньше, чем ${b}`,
  turnIt: 'Фигура верная. Нажми на неё, чтобы повернуть',
  needTriangle: 'Сюда нужен треугольник',
  needSquare: 'Сюда нужен квадрат',
  otherSize: 'Эта фигура другого размера',
  pattern: 'Что будет дальше?',
  patternWrong: 'Послушай узор',
  patternEnd: 'Узор готов: рисунки идут по порядку',
  again: 'Ещё разок то, что было трудно',
  quit: 'Уйти с урока?',
  grown: 'Буква выросла!',
  stage: 'Этап пройден!',
  newDay: 'Ещё один день на огороде!',
  extra: (c: string) => `Поиграем с буквой ${c} ещё чуть-чуть?`,
  basket: 'Постучи по корзинке',
  gift: 'Ух ты! Подарок для ёжика!',
  home: 'Задание от ёжика для дома',
  harvest: 'Смотри, какой урожай!',
  check: (c: string) => `Кажется, ты уже знаешь букву ${c}. Проверим?`,
  // Похвала называет, что получилось. Общих «Молодец!» нет, и по фразе не видно, мальчик играет или девочка
  wrote: (c: string) => `Получилась буква ${c}!`,
  knows: (c: string) => `Ты узнаёшь букву ${c}`,
  starts: (c: string) => `Слово начинается с буквы ${c}`,
  at: { start: (c: string) => `Буква ${c} в начале слова`, middle: (c: string) => `Буква ${c} в середине слова`, end: (c: string) => `Буква ${c} в конце слова` },
  pairsDone: 'Каждая буква нашла своё слово',
  oddDone: 'Ты замечаешь, чем буквы отличаются',
  readDone: 'Прочитано верно',
  rowDone: 'Теперь числа идут по порядку',
  jamDone: 'Столько и нужно',
  evenDone: 'Слева и справа одинаково',
  together: (n: number) => `Вместе ${n}`,
  stay: (n: number) => (n ? `Осталось ${n}` : 'Ничего не осталось'),
  fixed: 'Со второго раза получилось',
  // Итог урока
  sumTrying: (c: string) => `Буква ${c} становится знакомой`,
  sumKnow: (c: string) => `Теперь ты знаешь букву ${c}`,
  sumFind: (c: string) => `Теперь ты находишь букву ${c} в словах`,
  sumWrite: (c: string) => `Теперь ты умеешь писать букву ${c}`,
  sumAll: (c: string) => `Ты умеешь узнавать и писать букву ${c}`,
  sumHard: 'Трудные задания доведены до конца',
  sumWater: 'Знакомые буквы не забыты',
  sumBlend: 'Ты умеешь складывать буквы в слоги',
  sumWord: 'Ты умеешь собирать слово из частей',
  sumRead: 'Ты умеешь читать',
  sumNumbers: 'Ты умеешь считать и сравнивать',
  sumTrace: 'Ты умеешь вести линию по букве',
  sumLetters: 'Ты узнаёшь знакомые буквы',
  sumTwins: 'Ты умеешь различать похожие буквы',
  sumCount: 'Ты умеешь отсчитать сколько нужно',
  sumEven: 'Ты умеешь делать поровну',
  sumAdd: 'Ты умеешь складывать и вычитать',
  sumRoad: 'Ты знаешь, какое число идёт дальше',
  sumMore: 'Ты видишь, где больше, а где меньше',
  sumShape: 'Ты умеешь складывать картинку из фигур',
  sumPattern: 'Ты умеешь продолжать узор',
} as const;

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Полный список фраз для записи */
export function allPhrases(): string[] {
  const out = new Set<string>();
  for (const v of Object.values(SAY)) if (typeof v === 'string') out.add(v);
  const letters = LETTERS.map((l) => l.char);
  for (const f of [SAY.trace, SAY.write, SAY.build, SAY.built, SAY.find, SAY.findAll, SAY.rain, SAY.itIs, SAY.need, SAY.extra, SAY.check, SAY.wrote, SAY.knows, SAY.sumTrying, SAY.sumKnow, SAY.sumFind, SAY.sumWrite, SAY.sumAll]) letters.forEach((c) => out.add(f(c)));
  for (const c of GLYPHS.keys()) if (/\d/.test(c)) out.add(SAY.trace(c));
  for (const c of letters) for (const p of PLACES) if (wordsWith(c, p).length) out.add(SAY.at[p](c));
  for (const c of letters) if (wordsWith(c, 'start').length) out.add(SAY.starts(c));
  for (const w of WORDS) {
    out.add(w.text);
    if (!'ЫЬЪ'.includes(w.upper[0]!)) out.add(SAY.firstOf(w.text));
    if (w.syllables.length > 1) w.syllables.forEach((s) => out.add(s));
  }
  syllablesOf(letters).forEach((s) => out.add(s));
  // Этот слог отдельно от слова звучит неразборчиво, поэтому молчим и сразу говорим слово
  out.delete('ГУРТ');
  range(0, 100).forEach((n) => out.add(String(n)));
  for (const n of range(1, 13)) out.add(SAY.jamHave(n));
  for (const n of range(1, 10)) [SAY.jam, SAY.iHave, SAY.was].forEach((f) => out.add(f(n)));
  for (const n of range(1, 5)) [SAY.onGrass, SAY.crow].forEach((f) => out.add(f(n)));
  for (const n of range(1, 10)) out.add(SAY.road(n * 10)).add(SAY.roadEnd(n * 10));
  for (const n of range(2, 10)) out.add(SAY.together(n));
  for (const n of range(0, 9)) out.add(SAY.stay(n));
  for (const n of [1, 2]) out.add(SAY.steps(n));
  for (const a of range(1, 10)) for (const b of range(1, 10)) if (a > b) out.add(SAY.moreIs(a, b)).add(SAY.lessIs(b, a));
  Object.values(TWIN_HINTS).forEach((t) => out.add(t));
  PUZZLES.forEach((p) => out.add(`Сложи ${p.what}`).add(p.done));
  Object.values(HOME_LETTERS).forEach((t) => out.add(t));
  Object.values(HOME_MATH).flat().forEach((t) => out.add(t));
  return [...out];
}

/** Как называется буква вслух. Е, Ё, Э и Ю записаны так, чтобы диктор не проглатывал их: просто «е» он читал почти как «я» */
const NAMES: Record<string, string> = {
  А: 'а', Б: 'бэ', В: 'вэ', Г: 'гэ', Д: 'дэ', Е: 'йэ', Ё: 'йо\u0301', Ж: 'жэ', З: 'зэ', И: 'и\u0301', Й: 'и краткое', К: 'ка', Л: 'эль', М: 'эм', Н: 'эн', О: 'о', П: 'пэ', Р: 'эр', С: 'эс', Т: 'тэ', У: 'у',
  Ф: 'эф', Х: 'ха', Ц: 'цэ', Ч: 'че', Ш: 'ша', Щ: 'ща', Ъ: 'твёрдый знак', Ы: 'ы', Ь: 'мягкий знак', Э: 'э\u0301', Ю: 'ю\u0301', Я: 'я',
};
/** Гласная посреди фразы проглатывается: «букву о» звучало почти как «букву а». В кавычках диктор делает крошечную паузу и тянет звук. */
const INSIDE: Record<string, string> = { А: '«а»', О: '«о»', У: '«у»', Ы: '«ы»', Э: '«э»', Ю: '«йу»', Я: '«я»' };
/** Ударения: все слова с картинками и те слова из фраз, где диктор может ошибиться */
const ACCENTS = `анана́с арбу́з баклажа́н бельё бу́сы ведро́ ви́шня горо́х дива́н ежеви́ка ёлка жира́ф за́яц змея́ и́рис йо́гурт какаду́ камы́ш капу́ста каранда́ш кольцо́ конфе́та ко́фта ле́йка лы́жи
ма́йка морко́вь носо́к но́та огуре́ц окно́ оре́х очки́ подъе́зд помидо́р реди́с ры́ба самолёт свёкла се́рдце со́лнце трамва́й ты́ква ули́тка утю́г у́хо фона́рь цвето́к часы́ ча́йник ча́шка ша́рфик ши́шка
щётка экра́н эскимо́ ю́бка юла́ я́блоко я́хта я́щик
жука́ ряду́ до́ма по́ровну переве́сило взяла́ про́йден изо́гнута сто́роны муке́ крупе́ ку́хонном слога́м горстки го́рстки со́ли крест-на́крест
сло́ва сле́ва спра́ва знако́мой узо́р одина́ково отсчита́ть получи́лась узнаёшь`;
const STRESS = new Map(ACCENTS.split(/\s+/).filter((w) => w.includes('\u0301')).map((w) => [w.replace('\u0301', ''), w]));
const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const TEENS = ['четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
export function numberWord(n: number): string {
  if (n < 14) return NUMBER_WORDS[n]!;
  if (n < 20) return TEENS[n - 14]!;
  if (n === 100) return 'сто';
  return TENS[Math.floor(n / 10)]! + (n % 10 ? ` ${NUMBER_WORDS[n % 10]}` : '');
}
const UNTIL: Record<number, string> = { 10: 'десяти', 20: 'двадцати', 30: 'тридцати', 40: 'сорока', 50: 'пятидесяти', 60: 'шестидесяти', 70: 'семидесяти', 80: 'восьмидесяти', 90: 'девяноста', 100: 'ста' };

/** Что именно читает диктор: цифры словами, буквы по именам */
export function spoken(phrase: string): string {
  if (/^[А-ЯЁ]+$/.test(phrase)) return cap(phrase.length === 1 ? NAMES[phrase]! : phrase.toLowerCase()) + '.';
  let t = phrase
    .replace(/до (\d+)$/, (_, n) => `до ${UNTIL[Number(n)]}`)
    .replace(/(^|\s)1 (ягоду)/, '$1одну $2').replace(/(^|\s)1 (ягода)/, '$1одна $2').replace(/(^|\s)1 (яблоко)/, '$1одно $2').replace(/(^|\s)2 (ягоды)/, '$1две $2')
    .replace(/взяла 1$/, 'взяла одно').replace(/Осталось 1$/, 'Осталось одно').replace(/Ещё 1 на/, 'Ещё одно на')
    .replace(/\d+/g, (n) => numberWord(Number(n)))
    .replace(/(^|[^А-ЯЁа-яё])([А-ЯЁ])(?![А-ЯЁа-яё])/g, (m, a, c) => (a === '' && phrase.length > 1 ? m : a + (INSIDE[c] ?? NAMES[c])));
  // Знак ударения сам не буква, поэтому слова ищем вместе с дефисами и без него
  t = t.replace(/[а-яё]+(?:-[а-яё]+)*/gi, (w) => STRESS.get(w.toLowerCase()) ?? w);
  t = cap(t);
  return /[.!?]$/.test(t) ? t : `${t}.`;
}
