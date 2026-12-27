import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { partsOf } from '../data/parts';
import { isDot, toPath, type Pt } from '../data/strokes';
import { marksOf, twinHint } from '../data/twins';
import { C } from '../theme';
import { hush, say, whenQuiet } from '../voice/say';
import { SAY } from '../voice/phrases';
import { PopIn } from './Art';
import { useScale } from './scale';
import { RATIO, VIEW } from './Vine';

function Card({ char, other, size }: { char: string; other: string; size: number }) {
  const line = (l: Pt[], i: number, color: string) => <Path key={color + i} d={toPath(l)} fill="none" stroke={color} strokeWidth={isDot(l) ? 17 : 15} strokeLinecap="round" strokeLinejoin="round" />;
  return (
    <View style={{ backgroundColor: C.milk, borderRadius: size * 0.24, padding: size * 0.08 }}>
      <Svg width={size} height={size * RATIO} viewBox={VIEW}>
        {partsOf(char).flatMap((p) => p.lines).map((l, i) => line(l, i, C.ink))}
        {marksOf(char, other).map((l, i) => line(l, i, C.tomato))}
      </Svg>
    </View>
  );
}

/** Две похожие буквы рядом: красным то, чем они отличаются. Держится, пока ёжик объясняет, или до касания. */
export function Twins({ pair, onClose }: { pair: [string, string] | null; onClose: () => void }) {
  const { s, width } = useScale();
  useEffect(() => {
    if (!pair) return;
    let live = true;
    const t = setTimeout(() => whenQuiet(() => live && onClose()), 2600);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [pair]);
  if (!pair) return null;
  const size = Math.min(132 * s, (width - 110) / 2);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Понятно" onPress={() => { hush(); onClose(); }}
      style={{ position: 'absolute', top: 10, bottom: 0, left: 0, right: 0, zIndex: 20, alignItems: 'center', justifyContent: 'center' }}>
      <PopIn style={{ flexDirection: 'row', gap: 14 * s, padding: 16 * s, borderRadius: 48 * s, backgroundColor: C.ink }}>
        <Card char={pair[0]} other={pair[1]} size={size} />
        <Card char={pair[1]} other={pair[0]} size={size} />
      </PopIn>
    </Pressable>
  );
}

/** Объясняет ошибку: чем выбранная буква не похожа на нужную */
export function useTwins() {
  const [pair, setPair] = useState<[string, string] | null>(null);
  const explain = (got: string, target: string, show = true): string => {
    const hint = twinHint(got, target);
    if (!hint) {
      setPair(null);
      say([SAY.itIs(got), SAY.need(target)], { after: 250 });
      return `${SAY.itIs(got)}. ${SAY.need(target)}`;
    }
    if (show) setPair([target, got]);
    say(hint, { after: 250 });
    return hint;
  };
  return { explain, view: <Twins pair={pair} onClose={() => setPair(null)} />, shown: !!pair };
}
