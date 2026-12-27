import { GLYPHS, LETTERS } from './letters.ts';
import { isDot, sampleStroke, type Pt } from './strokes.ts';

/** Деталь буквы: палочка, дуга или точки над Ё */
export type Part = { lines: Pt[][] };

const cache = new Map<string, Part[]>();
/** Делит букву на детали. Обычно деталь — это штрих; буквы в один штрих (О, С, З) делим пополам. */
export function partsOf(char: string): Part[] {
  const old = cache.get(char);
  if (old) return old;
  const strokes = GLYPHS.get(char)!.strokes.map(sampleStroke);
  const dots = strokes.filter(isDot);
  const parts: Part[] = strokes.filter((p) => !isDot(p)).map((p) => ({ lines: [p] }));
  if (parts.length === 1) {
    const pts = parts[0]!.lines[0]!;
    const mid = Math.floor(pts.length / 2);
    parts.splice(0, 1, { lines: [pts.slice(0, mid + 1)] }, { lines: [pts.slice(mid)] });
  }
  if (dots.length) parts.push({ lines: dots });
  cache.set(char, parts);
  return parts;
}

export function centerOf(part: Part): Pt {
  const all = part.lines.flat();
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/** Насколько две детали различаются по форме, если наложить их центрами. 0 — одинаковые */
export function difference(a: Part, b: Part): number {
  const ca = centerOf(a);
  const cb = centerOf(b);
  const pa = a.lines.flat().map((p) => ({ x: p.x - ca.x, y: p.y - ca.y }));
  const pb = b.lines.flat().map((p) => ({ x: p.x - cb.x, y: p.y - cb.y }));
  const far = (from: Pt[], to: Pt[]) => Math.max(...from.map((p) => Math.min(...to.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))));
  return Math.max(far(pa, pb), far(pb, pa));
}
/** Такие детали ребёнок не различит, поэтому они взаимозаменяемы: две палочки у И подходят на оба места */
export const SAME = 13;
/** Лишняя деталь должна отличаться заметно */
export const DIFFERENT = 24;

export type PartRef = { char: string; part: number };
export const partAt = (r: PartRef) => partsOf(r.char)[r.part]!;
export const ALL_PARTS: PartRef[] = LETTERS.flatMap((l) => partsOf(l.char).map((_, part) => ({ char: l.char, part })));
