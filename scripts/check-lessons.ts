// Собирает уроки тропинки сотни раз, в том числе далеко в бесконечной части, и проверяет, что каждое задание решаемо.
// Запуск: npm run check:lessons
import { DIGITS, GLYPHS, LETTERS } from '../src/data/letters.ts';
import { WORD, WORDS } from '../src/data/words.ts';
import { difference, partAt, partsOf, SAME } from '../src/data/parts.ts';
import { PUZZLES } from '../src/data/puzzles.ts';
import { HOME_LETTERS } from '../src/data/home.ts';
import { checkNode, isBehind, offersCheck, passesCheck } from '../src/progress/check.ts';
import { buildExtra, buildFree, dueFor, FONT_COUNT, LETTER_TASKS, buildLesson, buildWatering, charsOf, ENDLESS_FROM, LETTER_UNITS, ORDER, unitAt, gameReady, type GameKind, type Step } from '../src/progress/lessons.ts';

const errors = new Set<string>();
const need = (ok: boolean, text: string) => ok || errors.add(text);
const ALL = LETTERS.map((l) => l.char);

function check(s: Step, at: string) {
  const id = `${at} ${JSON.stringify(s)}`;
  const distinct = (a: unknown[]) => new Set(a.map(String)).size === a.length;
  if (s.kind === 'trace') need(GLYPHS.has(s.char), id);
  if (s.kind === 'rain') need(s.others.length >= 2 && !s.others.includes(s.char) && distinct(s.others), id);
  if (s.kind === 'first') need(s.options.includes(s.char) && distinct(s.options) && s.options.length >= 3 && WORD.get(s.word)!.upper[0] === s.char, id);
  if (s.kind === 'find') need(WORD.get(s.word)!.upper.includes(s.char) && s.word.length >= 2, id);
  if (s.kind === 'write') need(GLYPHS.has(s.char), id);
  if (s.kind === 'build') {
    // Все детали буквы есть, лишние не подходят ни на одно место
    const own = partsOf(s.char);
    const mine = s.tiles.filter((r) => r.char === s.char && own[r.part]);
    need(own.length >= 2 && own.every((_, i) => s.tiles.some((r) => r.char === s.char && r.part === i)) && s.tiles.length === own.length + 2, id);
    s.tiles.filter((r) => !mine.includes(r)).forEach((r) => need(own.every((p) => difference(p, partAt(r)) >= SAME * 1.5), `лишняя деталь похожа ${id}`));
  }
  if (s.kind === 'fonts') need(s.cells.length === 9 && s.cells.filter((c) => c.char === s.char).length === 4 && s.cells.every((c) => c.font >= 0 && c.font < FONT_COUNT), id);
  if (s.kind === 'odd') need(s.rows.length === 3 && s.rows.every((r) => r.letters.length === 4 && r.letters.filter((l) => l === r.letters[r.odd]).length === 1 && new Set(r.letters).size === 2), id);
  if (s.kind === 'pairs') need(new Set(s.chars).size === 3, id);
  if (s.kind === 'word') {
    const want = s.holes.map((i) => s.word[i]!.toUpperCase());
    need(s.holes.length > 0 && s.leaves.length >= want.length && s.leaves.length <= 7 && s.leaves.length >= 2, id);
    const left = [...s.leaves];
    for (const c of want) { const i = left.indexOf(c); need(i >= 0, id); left.splice(i, 1); }
    need(!left.some((c) => WORD.get(s.word)!.upper.includes(c)), id);
  }
  if (s.kind === 'blend') need(s.a.length === 1 && s.b.length >= 1 && s.b.length <= 2, id);
  if (s.kind === 'syllables') {
    const parts = WORD.get(s.word)!.syllables;
    need(parts.length >= 2 && (s.gaps ?? parts.map((_, i) => i)).every((i) => s.tiles.includes(parts[i]!)) && s.tiles.length > (s.gaps ?? parts).length && s.tiles.length <= 6, id);
  }
  if (s.kind === 'read') need(s.options.length === 3 && s.options.filter((o) => o.join() === s.answer.join()).length === 1 && s.options.every((o) => distinct(o) && o.every((w) => WORD.has(w))) && distinct(s.options), id);
  if (s.kind === 'jam') need(s.goal >= 1 && s.goal <= 10, id);
  if (s.kind === 'scales') need(s.start >= 0 && s.start < s.left && s.left <= 10, id);
  if (s.kind === 'row') need(s.options.length === 3 && distinct(s.options) && s.options.includes(s.numbers[s.hole]!) && s.numbers.every((n) => n > 0 && n <= 100) && s.options.filter((o) => s.numbers.includes(o)).length === 1, id);
  if (s.kind === 'road') need(s.from % 10 === 0 && s.from <= 90 && s.start >= 0 && s.start < 10 && s.rolls.every((r) => r === 1 || r === 2) && s.start + s.rolls.reduce((a, b) => a + b, 0) === 10, id);
  if (s.kind === 'more') need(s.rounds.length === 3 && s.rounds.every(([a, b]) => a !== b && a >= 1 && b >= 1 && a <= 10 && b <= 10), id);
  if (s.kind === 'shape') {
    const p = PUZZLES[s.puzzle];
    need(!!p && s.turns.length === p.pieces.length && s.turns.every((t) => t >= 0 && t < 4), id);
  }
  if (s.kind === 'pattern') {
    const shown = s.items.slice(0, -s.holes);
    // Правило угадывается: одно и то же звено видно хотя бы дважды и каждая пропавшая картинка уже встречалась
    const period = [2, 3, 4].find((n) => s.items.every((x, i) => i < n || x === s.items[i - n]))!;
    need(s.holes >= 1 && s.holes <= 2 && s.items.length <= 8 && !!period && shown.length >= period + 1 && s.items.slice(-s.holes).every((x) => shown.includes(x)), id);
    need(s.options.length === 3 && distinct(s.options) && s.items.slice(-s.holes).every((x) => s.options.includes(x)), id);
  }
  if (s.kind === 'crow') {
    const answer = s.plus ? s.a + s.b : s.a - s.b;
    need(s.a >= 1 && s.b >= 1 && s.b <= 5 && answer >= 0 && (s.plus ? answer : s.a) <= 10 && s.options.includes(answer) && new Set(s.options).size === 3, id);
  }
  need(charsOf(s).every((c) => GLYPHS.has(c)), id);
}

const syl = (s: Step) => (s.kind === 'blend' ? s.a + s.b : s.kind === 'rain' ? s.char : '');
/** Всё, что в задании нужно прочитать, состоит из пройденных букв */
function only(s: Step, passed: string[], at: string) {
  const text = s.kind === 'rain' ? s.char + s.others.join('') : s.kind === 'syllables' ? s.word.toUpperCase() + s.tiles.join('') : s.kind === 'read' ? s.text : syl(s);
  need([...text].every((c) => passed.includes(c)), `непройденная буква: ${at} ${JSON.stringify(s)}`);
}
need([...ORDER.join('')].sort().join() === [...ALL].sort().join(), 'не все буквы на тропинке');
need(WORDS.every((w) => w.syllables.join('') === w.upper && w.syllables.every((x) => (x.match(/[АУОЫИЕЁЯЮЭ]/g) ?? []).length === 1)), 'слоги');
const ids = new Set<string>();
const kinds: Record<string, number> = {};
let total = 0;
for (let run = 0; run < 60; run++) {
  const known: string[] = [];
  // 11 гряд азбуки, 4 гряды слогов и ещё 25 бесконечных
  for (let u = 0; u < 40; u++) {
    const unit = unitAt(u);
    need(unit.nodes.length === (u > 0 && u < LETTER_UNITS ? 19 : 16) && unit.nodes.every((n, i) => n.pos === i), 'число уроков');
    for (const n of unit.nodes) {
      if (!run) { need(!ids.has(n.id), `повтор ${n.id}`); ids.add(n.id); }
      if (n.kind === 'basket') continue;
      const steps = buildLesson(n, known, known.slice(0, 3), run % 3);
      need(steps.length >= 5 && steps.length <= 8, `длина ${n.id}: ${steps.length}`);
      steps.forEach((s) => { check(s, n.id); kinds[s.kind] = (kinds[s.kind] ?? 0) + 1; });
      // В азбуке нет ни слогов, ни чтения: они начинаются после неё
      if (n.station.topic === 'blend') {
        // Станция слогов: ни одной непройденной буквы — ни в заданиях, ни среди неверных вариантов
        need(known.join('') === ORDER.slice(0, u + 1).join(''), `буквы до слогов ${n.id}`);
        steps.forEach((s) => only(s, known, n.id));
        need(steps.filter((s) => ['blend', 'rain', 'syllables', 'read'].includes(s.kind)).length >= 6, `мало слогов ${n.id}`);
        need(!!syl(steps[0]!) && [...syl(steps[0]!)].some((c) => ORDER[u]!.includes(c)), `нет новой буквы ${n.id}`);
      } else if (u < LETTER_UNITS) need(!steps.some((s) => s.kind === 'blend' || s.kind === 'syllables' || s.kind === 'read' || (s.kind === 'rain' && s.char.length > 1)), `слоги в азбуке ${n.id}`);
      if (n.station.topic === 'letter') {
        const c = n.station.char!;
        need(steps.length === LETTER_TASKS, `заданий ${n.id}: ${steps.length}`);
        // На пятой ступеньке возвращаются буквы через 1, 3, 7 и 14 станций
        if (n.level === 5) need(dueFor(c).every((d) => steps.some((s) => charsOf(s).includes(d))), `нет возврата ${n.id}`);
      }
      if (u >= LETTER_UNITS && u < ENDLESS_FROM && run % 3 === 0) need(steps.filter((s) => s.kind === 'blend' || s.kind === 'syllables' || s.kind === 'read' || s.kind === 'rain' || s.kind === 'word').length >= 5, `мало слогов ${n.id}`);
      total += steps.length;
      // Новые буквы не появляются раньше своей станции
      if (n.station.topic === 'letter' && run % 3 === 0) for (const s of steps) if (s.kind === 'trace' || s.kind === 'blend') need(charsOf(s).every((c) => c === n.station.char || known.includes(c) || /\d/.test(c)), `рано: ${n.id} ${JSON.stringify(s)}`);
      if (n.level === 1 && n.station.char) known.push(n.station.char);
    }
  }
  known.filter((c) => ALL.includes(c)).forEach((c) => buildExtra(c, known).forEach((s) => check(s, 'закрепление')));
  buildWatering(known, known).forEach((s) => check(s, 'полив'));
  for (const g of ['trace', 'build', 'odd', 'rain', 'word', 'syllables', 'read', 'jam', 'scales', 'crow', 'road', 'more', 'shape', 'pattern'] as GameKind[]) for (const k of [[], ...[2, 3, 4, 7].map((u) => [...ORDER.slice(0, u).join('')]), known]) {
    if (!gameReady(g, k)) continue;
    if (g === 'syllables' || g === 'read') buildFree(g, k, 5).forEach((s) => only(s, k, `игра ${g}`));
    const f = buildFree(g, k, run % 2 ? 5 : 10);
    need(f.length === (g === 'road' ? 3 : 5), `свободная ${g}`);
    f.forEach((s) => check(s, g));
  }
}
for (const p of PUZZLES) {
  // Детали не выходят за поле и не накрывают друг друга
  const area: Record<string, number> = {};
  for (const x of p.pieces) {
    const n = x.k === 'q' || x.k === 'b' ? 2 : 1;
    need(x.x >= 0 && x.y >= 0 && x.x + n <= p.w && x.y + n <= p.h, `${p.id}: деталь за полем`);
    for (let i = 0; i < n * 10; i++) for (let j = 0; j < n * 10; j++) {
      const [a, b] = [(i + 0.5) / 10 / n, (j + 0.37) / 10 / n];
      const inside = x.k === 's' || x.k === 'q' || [b > a, a + b < 1, a > b, a + b > 1][x.r];
      const key = `${x.x * 10 + i},${x.y * 10 + j}`;
      if (inside) need(!area[key], `${p.id}: детали накрывают друг друга`), (area[key] = 1);
    }
  }
}
for (const c of ALL) need(!!HOME_LETTERS[c], `нет задания для дома: ${c}`);
// «Проверим?»: когда ёжик предлагает проверку и что из этого выходит
for (const u of ORDER.keys()) for (const st of unitAt(u).stations.filter((x) => x.char)) {
  const own = unitAt(u).nodes.filter((n) => n.station === st && n.kind === 'lesson');
  const fresh = { levels: {}, closed: [] as string[] };
  need(own.map((n) => offersCheck(n, 0, fresh)).join() === 'true,true,true,false,false', `когда предлагать проверку ${st.id}`);
  need(!own.some((n) => offersCheck(n, 1, fresh)), `проверка после ошибки ${st.id}`);
  need(!offersCheck(own[0]!, 0, { levels: { [own[4]!.id]: 1 }, closed: [] }) && !offersCheck(own[0]!, 0, { levels: {}, closed: [st.char!] }), `проверка уже пройденной буквы ${st.id}`);
  need(checkNode(own[0]!) === own[4], `ступенька проверки ${st.id}`);
  need(own.every((n) => isBehind({ levels: {}, closed: [st.char!] }, n)) && !own.some((n) => isBehind(fresh, n)), `закрытая буква ${st.id}`);
  const before = [...ORDER.join('')].slice(0, [...ORDER.join('')].indexOf(st.char!) + 1);
  for (let i = 0; i < 40; i++) {
    const steps = buildLesson(own[4]!, before, [], 0, true);
    steps.forEach((s) => check(s, `проверка ${st.id}`));
    need(steps.length === LETTER_TASKS + 1, `заданий в проверке ${st.id}: ${steps.length}`);
    need(steps.some((s) => s.kind === 'write' && s.char === st.char) && steps.some((s) => s.kind === 'find' && s.char === st.char), `проверка без письма или слова ${st.id}`);
    need(dueFor(st.char!).every((d) => steps.some((s) => charsOf(s).includes(d))), `нет возврата в проверке ${st.id}`);
    for (const n of own) need(buildLesson(n, before, [], 0).filter((s) => s.kind === 'trace' && s.char === st.char).length === (n.level === 1 ? 1 : 0), `обводок ${n.id}`);
  }
}
need(passesCheck(0) && passesCheck(1) && !passesCheck(2), 'порог проверки');
need(!unitAt(3).nodes.filter((n) => !n.station.char || n.kind === 'basket').some((n) => offersCheck(n, 0, { levels: {}, closed: [] })), 'проверка только для букв');
need(DIGITS.every((d) => Array.from({ length: LETTER_UNITS }, (_, i) => unitAt(i)).some((u) => u.stations.some((s) => s.digit === d.char))), 'не все цифры');

[...errors].slice(0, 15).forEach((e) => console.log('✗', e));
console.log(errors.size ? `Ошибок: ${errors.size}` : `Проверено заданий: ${total}; слов: ${WORDS.length}; ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ')}`);
if (errors.size) process.exitCode = 1;
