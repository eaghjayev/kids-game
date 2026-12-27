// Проверяет, что каждую букву и цифру можно провести пальцем до конца, даже дрожащей рукой.
// Запуск: npm run check:glyphs
import { DIGITS, LETTERS } from '../src/data/letters.ts';
import { advance, isDot, sampleStroke } from '../src/data/strokes.ts';

let bad = 0;
for (const g of [...LETTERS, ...DIGITS]) {
  g.strokes.forEach((d, s) => {
    const pts = sampleStroke(d);
    const out = pts.some((p) => p.x < 0 || p.x > 100 || p.y < 0 || p.y > 130 || Number.isNaN(p.x + p.y));
    let i = 0;
    if (!isDot(pts)) pts.forEach((p, n) => (i = advance(pts, i, { x: p.x + 9 * Math.sin(n), y: p.y + 9 * Math.cos(n * 1.7) })));
    else i = pts.length - 1;
    // Письмо без дорожки: допуск больше, но петлю всё равно нельзя перепрыгнуть одним касанием
    let w = 0;
    if (!isDot(pts)) pts.forEach((p, n) => (w = advance(pts, w, { x: p.x + 14 * Math.sin(n / 3), y: p.y + 14 * Math.cos(n / 4) }, 21)));
    if (!isDot(pts) && w < pts.length - 1) {
      bad++;
      console.log('✗ письмо', g.char, s + 1, w, pts.length - 1);
    }
    // Одно касание в начале не должно проводить штрих целиком
    const jump = !isDot(pts) && advance(pts, 0, pts[0]!) > 6;
    if (out || i < pts.length - 1 || jump) {
      bad++;
      console.log('✗', g.char, 'штрих', s + 1, { out, i, of: pts.length - 1, jump });
    }
  });
  if (g.picture && !g.word.toUpperCase().includes(g.char)) {
    bad++;
    console.log('✗ в слове нет буквы', g.char, g.word);
  }
}
console.log(bad ? `Ошибок: ${bad}` : `Все ${LETTERS.length + DIGITS.length} знака в порядке`);
if (bad) process.exitCode = 1;
