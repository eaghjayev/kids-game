export type Pt = { x: number; y: number };

const STEP = 3;

/** Превращает путь (M, L, C) в равномерно расставленные точки — по ним ползёт божья коровка. */
export function sampleStroke(d: string): Pt[] {
  const raw: Pt[] = [];
  let cur: Pt = { x: 0, y: 0 };
  for (const [, cmd, args] of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = args!.trim().split(/[\s,]+/).map(Number);
    if (cmd === 'M') {
      cur = { x: n[0]!, y: n[1]! };
      raw.push(cur);
    } else if (cmd === 'L') {
      cur = { x: n[0]!, y: n[1]! };
      raw.push(cur);
    } else {
      const [x1, y1, x2, y2, x, y] = n as [number, number, number, number, number, number];
      const from = cur;
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        const u = 1 - t;
        raw.push({
          x: u * u * u * from.x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x,
          y: u * u * u * from.y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y,
        });
      }
      cur = { x, y };
    }
  }

  const out: Pt[] = [raw[0]!];
  let carry = 0;
  for (let i = 1; i < raw.length; i++) {
    const a = raw[i - 1]!;
    const b = raw[i]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let at = STEP - carry;
    while (at <= len) {
      out.push({ x: a.x + ((b.x - a.x) * at) / len, y: a.y + ((b.y - a.y) * at) / len });
      at += STEP;
    }
    carry = len - (at - STEP);
  }
  const end = raw[raw.length - 1]!;
  const last = out[out.length - 1]!;
  if (out.length === 1 || Math.hypot(end.x - last.x, end.y - last.y) > 0.5) out.push(end);
  return out;
}

/** Точки-«капли» (например, над Ё) ставятся одним касанием. */
export const isDot = (pts: Pt[]) => pts.length <= 2;

export const toPath = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

const TOLERANCE = 15;
const LOOKAHEAD = 9;

/**
 * Насколько продвинулся палец по штриху. Вперёд смотрим недалеко,
 * чтобы нельзя было перепрыгнуть петлю, но дрожащая рука не мешала.
 */
export function advance(pts: Pt[], index: number, finger: Pt, tolerance = TOLERANCE): number {
  let next = index;
  for (let i = index; i <= Math.min(index + LOOKAHEAD, pts.length - 1); i++) {
    if (Math.hypot(pts[i]!.x - finger.x, pts[i]!.y - finger.y) <= tolerance) next = i;
  }
  return next;
}
