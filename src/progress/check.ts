import { LETTER_UNITS, LEVELS, unitAt, type PathNode } from './lessons.ts';

/*
 * «Проверим?» Ребёнок, который букву уже знает, не обязан проходить все пять ступенек.
 * Прошёл ступеньку без ошибок в заданиях на эту букву — ёжик предлагает проверку, то есть сразу пятую ступеньку.
 * Проверка пройдена — буква закрыта, а пропущенные ступеньки остаются открытыми для желающих.
 */

/** Сколько ошибок на новую букву ещё не мешают пройти проверку */
export const CHECK_MISSES = 1;

type Progress = { levels: Record<string, number>; closed: string[] };

/** Ступенька проверки для этой буквы */
export const checkNode = (node: PathNode): PathNode => unitAt(node.unit).nodes.find((n) => n.station.id === node.station.id && n.level === LEVELS)!;

/** Предлагать ли проверку после ступеньки: missed — ошибки в заданиях на саму букву */
export function offersCheck(node: PathNode, missed: number, s: Progress): boolean {
  if (node.unit >= LETTER_UNITS || node.kind !== 'lesson' || !node.station.char) return false;
  // После четвёртой ступеньки пятая и так следующая
  if (missed > 0 || node.level >= LEVELS - 1) return false;
  return !s.closed.includes(node.station.char) && !s.levels[checkNode(node).id];
}
export const passesCheck = (missed: number) => missed <= CHECK_MISSES;

/** Ступенька позади: пройдена или больше не нужна, потому что буква сдана проверкой */
export const isBehind = (s: Progress, node: PathNode) => !!s.levels[node.id] || (node.kind === 'lesson' && !!node.station.char && s.closed.includes(node.station.char));
