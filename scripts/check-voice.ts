// Проверяет, что у каждой фразы ёжика есть запись, что записи свежие и что их понимают модели распознавания речи.
// Запуск: npm run check:voice
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { allPhrases, spoken } from '../src/voice/phrases.ts';

type Clip = { text: string; file: string; ms: number; heard: string[]; err: number[]; whole: boolean };
const dir = new URL('../assets/voice/', import.meta.url);
const report: Record<string, Clip> = JSON.parse(readFileSync(new URL('report.json', dir), 'utf8'));
const phrases = allPhrases();
const bad: string[] = [];
for (const p of phrases) {
  const c = report[p];
  if (!c) bad.push(`нет записи: ${p}`);
  else if (!existsSync(new URL(c.file, dir))) bad.push(`нет файла: ${p}`);
  else if (c.text !== spoken(p)) bad.push(`запись устарела: ${p}`);
  else if (!c.whole) bad.push(`обрезан конец: ${p}`);
}
const extra = readdirSync(dir).filter((f) => f.endsWith('.mp3') && !Object.values(report).some((c) => c.file === f));
extra.forEach((f) => bad.push(`лишний файл: ${f}`));
// Слоги и буквы без слова модели путают сами, поэтому их только считаем
const long = phrases.filter((p) => report[p] && spoken(p).length > 8);
const unclear = long.filter((p) => Math.min(...report[p]!.err) > 0.08);
unclear.forEach((p) => bad.push(`непонятно: ${p} → ${report[p]!.heard.join(' / ')}`));
bad.slice(0, 20).forEach((b) => console.log('✗', b));
const clean = phrases.filter((p) => report[p] && Math.min(...report[p]!.err) === 0).length;
console.log(bad.length ? `Ошибок: ${bad.length}` : `Фраз: ${phrases.length}, из них дословно распознано: ${clean}`);
if (bad.length) process.exitCode = 1;
