// Собирает все уроки тропинки сотни раз и проверяет, что каждое задание решаемо.
// Запуск: npm run check:lessons
import { DIGITS, GLYPHS, LETTERS } from '../src/data/letters.ts';
import { streakOf } from '../src/progress/days.ts';
import { buildFree, buildLesson, buildWatering, charsOf, NODES, UNITS, type GameKind, type Step } from '../src/progress/lessons.ts';

const errors = new Set<string>();
const need = (ok: boolean, text: string) => ok || errors.add(text);
const ALL = LETTERS.map((l) => l.char);

function check(s: Step, at: string) {
  const id = `${at} ${JSON.stringify(s)}`;
  if (s.kind === 'trace') need(GLYPHS.has(s.char), id);
  if (s.kind === 'rain') need(s.others.length >= 3 && !s.others.includes(s.char), id);
  if (s.kind === 'first') need(s.options.includes(s.char) && new Set(s.options).size === s.options.length && s.options.length >= 3 && GLYPHS.get(s.char)!.word[0]!.toUpperCase() === s.char, id);
  if (s.kind === 'pairs') need(new Set(s.chars).size === 3, id);
  if (s.kind === 'word') {
    const need_ = s.holes.map((i) => s.word[i]!.toUpperCase());
    need(s.holes.length > 0 && s.holes.length < s.word.length && s.leaves.length >= need_.length + 2 && s.leaves.length <= 6, id);
    const left = [...s.leaves];
    for (const c of need_) { const i = left.indexOf(c); need(i >= 0, id); left.splice(i, 1); }
    need(!left.some((c) => need_.includes(c)), id);
  }
  if (s.kind === 'jam') need(s.goal >= 1 && s.goal <= 10, id);
  if (s.kind === 'scales') need(s.start >= 0 && s.start < s.left && s.left <= 10, id);
  if (s.kind === 'crow') {
    const answer = s.plus ? s.a + s.b : s.a - s.b;
    need(s.a >= 1 && s.b >= 1 && s.b <= 5 && answer >= 0 && (s.plus ? answer : s.a) <= 10 && s.options.includes(answer) && new Set(s.options).size === 3, id);
  }
  need(charsOf(s).every((c) => GLYPHS.has(c)), id);
}

need([...UNITS.flatMap((u) => u.letters)].sort().join() === [...ALL].sort().join(), 'не все буквы на тропинке');
need(new Set(NODES.map((n) => n.id)).size === NODES.length, 'повтор id');
need(DIGITS.every((d) => UNITS.some((u) => u.digit === d.char)), 'не все цифры на тропинке');

let total = 0;
for (let run = 0; run < 300; run++) {
  const known: string[] = [];
  for (const n of NODES) {
    if (n.kind === 'basket') continue;
    const hard = run % 3;
    const steps = buildLesson(n, known, known.slice(0, 3), hard);
    need(steps.length >= 5 && steps.length <= 8, `длина ${n.id}: ${steps.length}`);
    // Новые буквы не должны появляться раньше своего урока
    if (!hard) for (const s of steps) if (s.kind === 'trace' || s.kind === 'first' || s.kind === 'rain') need(s.char === n.char || known.includes(s.char) || n.kind === 'fest', `рано: ${n.id} ${s.char}`);
    steps.forEach((s) => check(s, n.id));
    total += steps.length;
    if (n.char) known.push(n.char);
  }
  buildWatering(known, known).forEach((s) => check(s, 'полив'));
  for (const g of ['trace', 'rain', 'first', 'word', 'jam', 'scales', 'crow'] as GameKind[]) for (const k of [[], known]) {
    const f = buildFree(g, k, run % 2 ? 5 : 10);
    need(f.length === 5, `свободная ${g}`);
    f.forEach((s) => check(s, g));
  }
}
need(streakOf(['2026-12-25', '2026-12-26', '2026-12-27'], '2026-12-27') === 3, 'серия');
need(streakOf(['2026-12-24', '2026-12-26'], '2026-12-27') === 2, 'пропуск одного дня прощается');
need(streakOf(['2026-12-20', '2026-12-26'], '2026-12-27') === 1, 'длинный перерыв');
need(streakOf(['2026-12-24'], '2026-12-27') === 0, 'серия кончилась');
need(streakOf(['2026-12-31', '2027-01-01'], '2027-01-01') === 2, 'через Новый год');

[...errors].slice(0, 15).forEach((e) => console.log('✗', e));
console.log(errors.size ? `Ошибок: ${errors.size}` : `Проверено заданий: ${total}, уроков на тропинке: ${NODES.filter((n) => n.kind !== 'basket').length}`);
if (errors.size) process.exitCode = 1;
