import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { PictureName } from '../art/pictures';
import { buzz, note, say, sfx } from '../audio';
import { int, NUMBER_WORDS, praise, shuffle } from '../data/russian';
import { useStore } from '../store';
import { C, F } from '../theme';
import { Art, ND, Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useRounds } from '../ui/Frame';
import { useScale } from '../ui/scale';
import { Press } from '../ui/Press';

const GOODS: PictureName[] = ['огурец', 'тыква', 'свёкла', 'капуста', 'морковь'];
const ANGLE = 13;

export function Scales({ onHome }: { onHome: () => void }) {
  const { s, width } = useScale();
  const { max } = useStore();
  const { round, game, next, restart } = useRounds();
  const later = useLater();
  const goods = useMemo(() => shuffle(GOODS), [game]);
  const task = useMemo(() => {
    const left = int(Math.min(2 + round, max - 1), max);
    return { left, start: round === 0 ? left - 1 : int(Math.max(0, left - 5), left - 1) };
  }, [game, round, max]);

  const [added, setAdded] = useState(0);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const right = task.start + added;

  const tilt = useRef(new Animated.Value(-1)).current;
  useEffect(() => {
    const diff = right - task.left;
    Animated.spring(tilt, { toValue: Math.max(-1, Math.min(1, diff / 3)), friction: 4, tension: 30, useNativeDriver: ND }).start();
  }, [right, task, tilt]);

  const settle = (n: number) => {
    const total = task.start + n;
    setAdded(n);
    note(total - 1);
    if (total !== task.left) {
      setMood(total > task.left ? 'think' : 'happy');
      setText(total > task.left ? 'Ой, перевесило! Убери лишнее' : null);
      say(total > task.left ? 'Ой, перевесило! Убери лишнее' : NUMBER_WORDS[total]!);
      return;
    }
    setDone(true);
    later(() => {
      buzz('success');
      sfx('good');
      setMood('joy');
      setText(`Поровну! ${praise()}`);
      say(`Поровну! ${NUMBER_WORDS[task.start]} плюс ${NUMBER_WORDS[n]} равно ${NUMBER_WORDS[total]}`);
    }, 700);
    later(() => {
      setAdded(0);
      setDone(false);
      setMood('happy');
      setText(null);
      next();
    }, 3900);
  };

  const beam = Math.min(width - 48, 560);
  const arm = beam / 2 - 66 * s;
  const rise = arm * Math.sin((ANGLE * Math.PI) / 180);
  const panW = Math.min(150 * s, beam / 2 - 8);
  const item = (n: number) => (panW - 14) / (n > 6 ? 4 : 3);

  const pan = (side: 'left' | 'right', n: number, name: PictureName, color: string) => {
    const sign = side === 'left' ? -1 : 1;
    const size = item(Math.max(task.left, n));
    const body = (
      <View style={{ width: panW }}>
        <Svg width={panW} height={172 * s} style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
          <Path d={`M4 ${170 * s}L${panW / 2} 2L${panW - 4} ${170 * s}`} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" fill="none" />
        </Svg>
        <View style={{ height: 168 * s, flexDirection: 'row', flexWrap: 'wrap-reverse', justifyContent: 'center', alignContent: 'flex-start', paddingHorizontal: 6 }}>
          {Array.from({ length: n }, (_, i) => (
            <PopIn key={i} from={side === 'right' && i >= task.start ? -90 * s : -1}><Pic name={name} size={size} /></PopIn>
          ))}
        </View>
        <View style={{ height: 24 * s, backgroundColor: color, borderBottomLeftRadius: 60 * s, borderBottomRightRadius: 60 * s, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
        <Text style={{ fontFamily: F.bold, fontSize: 40 * s, lineHeight: 50 * s, textAlign: 'center', color: C.ink }}>{n}</Text>
      </View>
    );
    return (
      <Animated.View style={{ position: 'absolute', top: 26 * s, left: beam / 2 + sign * arm - panW / 2, transform: [{ translateY: tilt.interpolate({ inputRange: [-1, 1], outputRange: [-sign * rise, sign * rise] }) }] }}>
        {side === 'right' ? (
          <Press label="Убрать одно яблоко" quiet disabled={done || added === 0} onPress={() => settle(added - 1)}>{body}</Press>
        ) : body}
      </Animated.View>
    );
  };

  return (
    <Frame sky={C.teal} ground={C.wood} onHome={onHome} round={round} onRestart={restart} mood={mood} sayKey={round} text={text ?? 'Добавь яблок, чтобы стало поровну'}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View key={round} style={{ width: beam, height: 290 * s }}>
          <View style={{ position: 'absolute', left: beam / 2 - 9 * s, top: 18 * s, width: 18 * s, height: 252 * s, backgroundColor: C.woodDeep, borderRadius: 6 }} />
          <View style={{ position: 'absolute', left: beam / 2 - 60 * s, top: 262 * s, width: 120 * s, height: 28 * s, backgroundColor: C.woodDeep, borderTopLeftRadius: 28 * s, borderTopRightRadius: 28 * s }} />
          {pan('left', task.left, goods[Math.min(round, 4)]!, C.beet)}
          {pan('right', right, 'яблоко', C.sky)}
          <Animated.View style={{ position: 'absolute', top: 18 * s, left: beam / 2 - arm - 14 * s, width: arm * 2 + 28 * s, height: 16 * s, borderRadius: 8 * s, backgroundColor: C.sun, transform: [{ rotate: tilt.interpolate({ inputRange: [-1, 1], outputRange: [`-${ANGLE}deg`, `${ANGLE}deg`] }) }] }} />
          <View style={{ position: 'absolute', left: beam / 2 - 16 * s, top: 10 * s, width: 32 * s, height: 32 * s, borderRadius: 16 * s, backgroundColor: C.tomato }} />
        </View>
        <View style={{ height: 58 * s, justifyContent: 'center' }}>
          {done && mood === 'joy' ? (
            <PopIn><Text style={{ fontFamily: F.bold, fontSize: 46 * s, lineHeight: 56 * s, color: C.ink }}>{`${task.start} + ${added} = ${right}`}</Text></PopIn>
          ) : null}
        </View>
      </View>

      <View style={{ alignItems: 'center', paddingBottom: 24 * s }}>
        <Press label="Добавить яблоко" quiet disabled={done || right >= task.left + 2} onPress={() => settle(added + 1)}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', marginBottom: -20 * s }}>
              {[0, 1, 2].map((i) => <View key={i} style={{ marginHorizontal: -4 * s, marginTop: i === 1 ? 0 : 12 * s }}><Pic name="яблоко" size={66 * s} /></View>)}
            </View>
            <View style={{ width: 220 * s, backgroundColor: C.woodDeep, borderRadius: 16 * s, paddingVertical: 12 * s, alignItems: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 26 * s, color: C.milk }}>+ яблоко</Text>
            </View>
          </View>
        </Press>
      </View>
    </Frame>
  );
}
