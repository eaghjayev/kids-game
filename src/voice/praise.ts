import { wordsWith } from '../data/words.ts';
import type { GameKind, PathNode } from '../progress/lessons.ts';
import { SAY } from './phrases.ts';

/** Чему был посвящён урок и сколько в нём не получилось с первого раза */
export type Learned = { node?: PathNode; game?: GameKind; char?: string; water?: boolean; /** Ошибки на новую букву */ missed: number; /** Все ошибки */ failed: number };

const GAME: Record<GameKind, string> = {
  trace: SAY.sumTrace, build: SAY.sumLetters, odd: SAY.sumTwins, rain: SAY.sumLetters, word: SAY.sumWord, syllables: SAY.sumWord, read: SAY.sumRead,
  jam: SAY.sumCount, scales: SAY.sumEven, crow: SAY.sumAdd, road: SAY.sumRoad, more: SAY.sumMore, shape: SAY.sumShape, pattern: SAY.sumPattern,
};

/**
 * Итог урока вместо «Молодец!»: что ребёнок теперь умеет. Когда было трудно, не говорим «умеешь»,
 * а называем то, что правда произошло. Пол ребёнка игра не знает, поэтому глаголов вроде «научился» здесь нет.
 */
export function learned({ node, game, char, water, missed, failed }: Learned): string {
  const c = char ?? node?.station.char;
  if (c && missed > 1) return SAY.sumTrying(c);
  if (!c && failed > 2) return SAY.sumHard;
  if (game) return GAME[game];
  if (water) return SAY.sumWater;
  if (!node) return SAY.sumKnow(c!);
  if (node.station.topic === 'letter') {
    if (node.level === 1) return SAY.sumKnow(c!);
    if (node.level === 2 && !wordsWith(c!, 'start').length) return SAY.sumKnow(c!);
    return node.level < 4 ? SAY.sumFind(c!) : node.level === 4 ? SAY.sumWrite(c!) : SAY.sumAll(c!);
  }
  return { blend: SAY.sumBlend, family: SAY.sumBlend, syllables: SAY.sumBlend, words: SAY.sumWord, math: SAY.sumNumbers, phrases: SAY.sumRead }[node.station.topic];
}
