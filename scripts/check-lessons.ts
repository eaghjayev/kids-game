// Собирает уроки тропинки сотни раз, в том числе далеко в бесконечной части, и проверяет, что каждое задание решаемо.
// Запуск: npm run check:lessons
import { DIGITS, GLYPHS, LETTERS } from '../src/data/letters.ts';
import { WORD, WORDS } from '../src/data/words.ts';
import { difference, partAt, partsOf, SAME } from '../src/data/parts.ts';
import { streakOf } from '../src/progress/days.ts';
import { buildExtra, buildFree, dueFor, FONT_COUNT, LETTER_TASKS, buildLesson, buildWatering, charsOf, ENDLESS_FROM, LETTER_UNITS, ORDER, unitAt, UNIT_NODES, type GameKind, type Step } from '../src/progress/lessons.ts';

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
  if (s.kind === 'crow') {
    const answer = s.plus ? s.a + s.b : s.a - s.b;
    need(s.a >= 1 && s.b >= 1 && s.b <= 5 && answer >= 0 && (s.plus ? answer : s.a) <= 10 && s.options.includes(answer) && new Set(s.options).size === 3, id);
  }
  need(charsOf(s).every((c) => GLYPHS.has(c)), id);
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
    need(unit.nodes.length === UNIT_NODES, 'число уроков');
    for (const n of unit.nodes) {
      if (!run) { need(!ids.has(n.id), `повтор ${n.id}`); ids.add(n.id); }
      if (n.kind === 'basket') continue;
      const steps = buildLesson(n, known, known.slice(0, 3), run % 3);
      need(steps.length >= 5 && steps.length <= 8, `длина ${n.id}: ${steps.length}`);
      steps.forEach((s) => { check(s, n.id); kinds[s.kind] = (kinds[s.kind] ?? 0) + 1; });
      // В азбуке нет ни слогов, ни чтения: они начинаются после неё
      if (u < LETTER_UNITS) need(!steps.some((s) => s.kind === 'blend' || s.kind === 'syllables' || s.kind === 'read' || (s.kind === 'rain' && s.char.length > 1)), `слоги в азбуке ${n.id}`);
      if (u < LETTER_UNITS) {
        const c = n.station.char!;
        need(steps.length === LETTER_TASKS, `заданий ${n.id}: ${steps.length}`);
        // На пятой ступеньке возвращаются буквы через 1, 3, 7 и 14 станций
        if (n.level === 5) need(dueFor(c).every((d) => steps.some((s) => charsOf(s).includes(d))), `нет возврата ${n.id}`);
      }
      if (u >= LETTER_UNITS && u < ENDLESS_FROM && run % 3 === 0) need(steps.filter((s) => s.kind === 'blend' || s.kind === 'syllables' || s.kind === 'read' || s.kind === 'rain' || s.kind === 'word').length >= 5, `мало слогов ${n.id}`);
      total += steps.length;
      // Новые буквы не появляются раньше своей станции
      if (u < LETTER_UNITS && run % 3 === 0) for (const s of steps) if (s.kind === 'trace' || s.kind === 'blend') need(charsOf(s).every((c) => c === n.station.char || known.includes(c) || /\d/.test(c)), `рано: ${n.id} ${JSON.stringify(s)}`);
      if (n.level === 1 && n.station.char) known.push(n.station.char);
    }
  }
  known.filter((c) => ALL.includes(c)).forEach((c) => buildExtra(c, known).forEach((s) => check(s, 'закрепление')));
  buildWatering(known, known).forEach((s) => check(s, 'полив'));
  for (const g of ['trace', 'build', 'odd', 'rain', 'word', 'syllables', 'read', 'jam', 'scales', 'crow'] as GameKind[]) for (const k of [[], known]) {
    const f = buildFree(g, k, run % 2 ? 5 : 10);
    need(f.length === 5, `свободная ${g}`);
    f.forEach((s) => check(s, g));
  }
}
need(DIGITS.every((d) => Array.from({ length: LETTER_UNITS }, (_, i) => unitAt(i)).some((u) => u.stations.some((s) => s.digit === d.char))), 'не все цифры');
need(streakOf(['2026-12-25', '2026-12-26', '2026-12-27'], '2026-12-27') === 3, 'серия');
need(streakOf(['2026-12-24', '2026-12-26'], '2026-12-27') === 2, 'пропуск одного дня прощается');
need(streakOf(['2026-12-20', '2026-12-26'], '2026-12-27') === 1, 'длинный перерыв');
need(streakOf(['2026-12-24'], '2026-12-27') === 0, 'серия кончилась');
need(streakOf(['2026-12-31', '2027-01-01'], '2027-01-01') === 2, 'через Новый год');

[...errors].slice(0, 15).forEach((e) => console.log('✗', e));
console.log(errors.size ? `Ошибок: ${errors.size}` : `Проверено заданий: ${total}; слов: ${WORDS.length}; ${Object.entries(kinds).map(([k, n]) => `${k} ${n}`).join(', ')}`);
if (errors.size) process.exitCode = 1;
