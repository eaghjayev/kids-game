import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { berry } from '../art/characters';
import { buzz, note, sfx } from '../audio';
import { shuffle } from '../data/russian';
import { C, F } from '../theme';
import { Art, ND, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { useAfterVoice } from '../ui/useAfterVoice';
import { SAY } from '../voice/phrases';
import { hush, say } from '../voice/say';

const COLORS: [string, string][] = [[C.tomato, C.tomatoDeep], ['#5B6BD6', '#3C489E'], [C.beet, '#8A1546']];

function Berry({ x, y, size, xml, extra }: { x: number; y: number; size: number; xml: string; extra: boolean }) {
  const at = useRef(new Animated.ValueXY({ x, y })).current;
  useEffect(() => {
    Animated.timing(at, { toValue: { x, y }, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start();
  }, [x, y]);
  return (
    <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: extra ? C.sun : 'transparent', alignItems: 'center', justifyContent: 'center', transform: [{ translateX: at.x }, { translateY: at.y }] }}>
      <Art xml={xml} width={size * 0.84} />
    </Animated.View>
  );
}

/** Где больше? После ответа ягоды встают парами, и лишние видно сразу. */
export function More({ ask, rounds, onDone }: StepProps & { ask: 'more' | 'less'; rounds: [number, number][] }) {
  const { s, width } = useScale();
  const { teach } = useLesson();
  const next = useAfterVoice();
  const [at, setAt] = useState(0);
  const [paired, setPaired] = useState(false);
  const [won, setWon] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const mistakes = useRef(0);
  const pair = rounds[at]!;
  const low = Math.min(...pair);
  const high = Math.max(...pair);
  const right = ask === 'more' ? high : low;
  const [color, shade] = COLORS[at % 3]!;
  const xml = berry(color, shade);
  const task = ask === 'more' ? SAY.more : SAY.less;

  const card = Math.min((Math.min(width, 620) - 36) / 2, 230 * s);
  const cell = Math.min(card / 3.3, 54 * s);
  const field = { w: cell * 3, h: cell * 5 };
  // До ответа ягоды лежат россыпью: количество нужно увидеть, а не угадать по высоте кучки
  const scatter = useMemo(() => pair.map(() => shuffle(Array.from({ length: 12 }, (_, i) => i)).map((i) => ({ x: (i % 3) * cell + (Math.random() - 0.5) * cell * 0.14, y: cell * 0.5 + Math.floor(i / 3) * cell + (Math.random() - 0.5) * cell * 0.14 }))), [at, cell]);
  const lined = (i: number) => ({ x: cell * 0.5 + (i % 2) * cell, y: field.h - cell * (Math.floor(i / 2) + 1) });

  const tap = (n: number) => {
    if (won) return hush();
    const fact = ask === 'more' ? SAY.moreIs(high, low) : SAY.lessIs(low, high);
    setPaired(true);
    setText(fact);
    if (n !== right) {
      mistakes.current++;
      sfx('nope');
      setMood('think');
      say(fact, { after: 250 });
      return;
    }
    setWon(true);
    setMood('joy');
    buzz('success');
    if (at + 1 < rounds.length) note(at * 2 + 1);
    else sfx('good');
    say(fact, { after: 200 });
    next(() => {
      if (at + 1 >= rounds.length) return onDone(mistakes.current);
      setAt(at + 1);
      setPaired(false);
      setWon(false);
      setMood('happy');
      setText(null);
      say(task);
    }, 1500);
  };

  return (
    <Frame sky={C.lilac} ground={C.leaf} mood={mood} text={text ?? task} voice={[task]}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        {pair.map((n, side) => (
          <Press key={`${at}-${side}`} label={`Карточка ${n}`} quiet disabled={paired && !won && n !== right} onPress={() => tap(n)}
            style={{ width: card, paddingVertical: 14 * s, borderRadius: 40 * s, backgroundColor: won && n === right ? '#FFE9A8' : C.milk, opacity: paired && !won && n !== right ? 0.75 : 1, alignItems: 'center' }}>
            <View style={{ width: field.w, height: field.h }}>
              {Array.from({ length: n }, (_, i) => {
                const p = paired ? lined(i) : scatter[side]![i]!;
                return <Berry key={i} x={p.x} y={p.y} size={cell} xml={xml} extra={paired && i >= low} />;
              })}
            </View>
            <Text style={{ fontFamily: F.bold, fontSize: 60 * s, lineHeight: 74 * s, color: C.ink }}>{n}</Text>
            {n === right && !won && (paired || (teach && at === 0)) ? <Hand size={66 * s} style={{ right: 6 * s, bottom: -26 * s }} /> : null}
          </Press>
        ))}
      </View>
      <View style={{ height: 92 * s, flexDirection: 'row', justifyContent: 'center', gap: 12 * s }}>
        {rounds.map((_, i) => <View key={i} style={{ width: 20 * s, height: 20 * s, borderRadius: 10 * s, backgroundColor: i < at || (i === at && won) ? C.sun : C.milk, opacity: i <= at ? 1 : 0.5 }} />)}
      </View>
    </Frame>
  );
}
