import { memo, useMemo } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { GLYPHS } from '../data/letters';
import { isDot, sampleStroke, toPath, type Pt } from '../data/strokes';
import { C } from '../theme';

const strokesCache = new Map<string, Pt[][]>();
export function strokesOf(char: string): Pt[][] {
  let s = strokesCache.get(char);
  if (!s) {
    s = GLYPHS.get(char)!.strokes.map(sampleStroke);
    strokesCache.set(char, s);
  }
  return s;
}

const BLOOMS = [C.tomato, C.pink, C.white, C.sun];
const LEAF = 'M0 0C-5 -3 -6 -10 0 -15C6 -10 5 -3 0 0Z';

function Bloom({ x, y, i }: { x: number; y: number; i: number }) {
  const color = BLOOMS[i % BLOOMS.length]!;
  return (
    <G x={x} y={y}>
      {[0, 72, 144, 216, 288].map((a) => <Circle key={a} cx={5.4 * Math.cos((a * Math.PI) / 180)} cy={5.4 * Math.sin((a * Math.PI) / 180)} r={4.2} fill={color} />)}
      <Circle r={3.6} fill={color === C.sun ? C.tomato : C.sunDeep} />
    </G>
  );
}

/** Лоза, выросшая вдоль штриха до точки `upto`. */
const VineStroke = memo(function VineStroke({ pts, upto, index }: { pts: Pt[]; upto: number; index: number }) {
  const shown = pts.slice(0, upto + 1);
  const leaves = useMemo(() => {
    const out: { x: number; y: number; r: number; dark: boolean }[] = [];
    for (let i = 4; i < pts.length - 2; i += 6) {
      const a = pts[i - 1]!;
      const b = pts[i + 1]!;
      const dir = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90;
      const left = out.length % 2 === 0;
      out.push({ x: pts[i]!.x, y: pts[i]!.y, r: dir + (left ? -62 : 62), dark: !left });
    }
    return out;
  }, [pts]);
  if (isDot(pts)) return upto >= pts.length - 1 ? <Bloom x={pts[0]!.x} y={pts[0]!.y} i={index} /> : null;
  if (upto < 1) return null;
  const grown = Math.floor((upto - 4) / 6) + 1;
  const end = pts[pts.length - 1]!;
  return (
    <G>
      {leaves.slice(0, Math.max(0, grown)).map((l, i) => <Path key={i} d={LEAF} fill={l.dark ? '#56C46F' : C.lime} transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.r.toFixed(0)}) scale(1.05)`} />)}
      <Path d={toPath(shown)} fill="none" stroke={C.leaf} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      {upto >= pts.length - 1 ? <Bloom x={end.x} y={end.y} i={index} /> : null}
    </G>
  );
});

export const VIEW = '-8 -6 116 144';
export const RATIO = 144 / 116;

/** stroke/index — где сейчас ребёнок; по умолчанию буква уже выросла целиком. */
export function Vine({ char, size, stroke = 99, index = 0, furrow, faint }: { char: string; size: number; stroke?: number; index?: number; furrow?: boolean; faint?: boolean }) {
  const strokes = strokesOf(char);
  const active = strokes[stroke];
  return (
    <Svg width={size} height={size * RATIO} viewBox={VIEW} style={{ pointerEvents: 'none' }}>
      {furrow ? strokes.map((pts, i) => <Path key={i} d={toPath(pts)} fill="none" stroke={C.soilDark} strokeWidth={21} strokeLinecap="round" strokeLinejoin="round" />) : null}
      {furrow && active && !faint ? active.filter((_, i) => i > index && i % 4 === 0).map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={2.4} fill={C.milk} />) : null}
      {strokes.map((pts, i) => (i <= stroke ? <VineStroke key={i} pts={pts} index={i} upto={i < stroke ? pts.length - 1 : index} /> : null))}
    </Svg>
  );
}
