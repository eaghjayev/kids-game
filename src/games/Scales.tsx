import { useEffect, useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { PictureName } from '../art/pictures';
import { buzz, note, sfx } from '../audio';
import { pick } from '../data/russian';
import { C, F } from '../theme';
import { Art, ND, Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';
import { Press } from '../ui/Press';

const GOODS: PictureName[] = ['огурец', 'тыква', 'свёкла', 'капуста', 'морковь'];
const ANGLE = 13;

/** Добавь яблок, чтобы чаши сравнялись */
export function Scales({ left, start, good, onDone }: StepProps & { left: number; start: number; good: number }) {
  const { s, width } = useScale();
  const later = useLater();
  const mistakes = useRef(0);
  const { teach } = useLesson();

  const [added, setAdded] = useState(0);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const right = start + added;

  const tilt = useRef(new Animated.Value(-1)).current;
  useEffect(() => {
    const diff = right - left;
    Animated.spring(tilt, { toValue: Math.max(-1, Math.min(1, diff / 3)), friction: 4, tension: 30, useNativeDriver: ND }).start();
  }, [right, left, tilt]);

  const settle = (n: number) => {
    const total = start + n;
    setAdded(n);
    note(total - 1);
    if (total <= left) say(String(total));
    else say(SAY.scalesOver, { after: 200 });
    if (total !== left) {
      if (total > left) mistakes.current++;
      setMood(total > left ? 'think' : 'happy');
      setText(total > left ? SAY.scalesOver : null);
      return;
    }
    setDone(true);
    later(() => {
      buzz('success');
      sfx('good');
      setMood('joy');
      const cheer = pick(SAY.cheer);
      setText(`${SAY.even} ${cheer}`);
      say([SAY.even, cheer], { after: 300 });
    }, 700);
    later(() => onDone(mistakes.current), 3700);
  };

  const beam = Math.min(width - 48, 560);
  const arm = beam / 2 - 66 * s;
  const rise = arm * Math.sin((ANGLE * Math.PI) / 180);
  const panW = Math.min(150 * s, beam / 2 - 8);
  const item = (n: number) => (panW - 14) / (n > 6 ? 4 : 3);

  const pan = (side: 'left' | 'right', n: number, name: PictureName, color: string) => {
    const sign = side === 'left' ? -1 : 1;
    const size = item(Math.max(left, n));
    const body = (
      <View style={{ width: panW }}>
        <Svg width={panW} height={172 * s} style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}>
          <Path d={`M4 ${170 * s}L${panW / 2} 2L${panW - 4} ${170 * s}`} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" fill="none" />
        </Svg>
        <View style={{ height: 168 * s, flexDirection: 'row', flexWrap: 'wrap-reverse', justifyContent: 'center', alignContent: 'flex-start', paddingHorizontal: 6 }}>
          {Array.from({ length: n }, (_, i) => (
            <PopIn key={i} from={side === 'right' && i >= start ? -90 * s : -1}><Pic name={name} size={size} /></PopIn>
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
    <Frame sky={C.teal} ground={C.wood} mood={mood} text={text ?? SAY.scales} voice={[SAY.scales]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: beam, height: 290 * s }}>
          <View style={{ position: 'absolute', left: beam / 2 - 9 * s, top: 18 * s, width: 18 * s, height: 252 * s, backgroundColor: C.woodDeep, borderRadius: 6 }} />
          <View style={{ position: 'absolute', left: beam / 2 - 60 * s, top: 262 * s, width: 120 * s, height: 28 * s, backgroundColor: C.woodDeep, borderTopLeftRadius: 28 * s, borderTopRightRadius: 28 * s }} />
          {pan('left', left, GOODS[good]!, C.beet)}
          {pan('right', right, 'яблоко', C.sky)}
          <Animated.View style={{ position: 'absolute', top: 18 * s, left: beam / 2 - arm - 14 * s, width: arm * 2 + 28 * s, height: 16 * s, borderRadius: 8 * s, backgroundColor: C.sun, transform: [{ rotate: tilt.interpolate({ inputRange: [-1, 1], outputRange: [`-${ANGLE}deg`, `${ANGLE}deg`] }) }] }} />
          <View style={{ position: 'absolute', left: beam / 2 - 16 * s, top: 10 * s, width: 32 * s, height: 32 * s, borderRadius: 16 * s, backgroundColor: C.tomato }} />
        </View>
        <View style={{ height: 58 * s, justifyContent: 'center' }}>
          {done && mood === 'joy' ? (
            <PopIn><Text style={{ fontFamily: F.bold, fontSize: 46 * s, lineHeight: 56 * s, color: C.ink }}>{`${start} + ${added} = ${right}`}</Text></PopIn>
          ) : null}
        </View>
      </View>

      <View style={{ alignItems: 'center', paddingBottom: 24 * s }}>
        <Press label="Добавить яблоко" quiet disabled={done || right >= left + 2} onPress={() => settle(added + 1)}>
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', marginBottom: -20 * s }}>
              {[0, 1, 2].map((i) => <View key={i} style={{ marginHorizontal: -4 * s, marginTop: i === 1 ? 0 : 12 * s }}><Pic name="яблоко" size={66 * s} /></View>)}
            </View>
            <View style={{ width: 220 * s, backgroundColor: C.woodDeep, borderRadius: 16 * s, paddingVertical: 12 * s, alignItems: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 26 * s, color: C.milk }}>+ яблоко</Text>
            </View>
            {teach && !done ? <Hand size={60 * s} style={{ right: 14 * s, bottom: -14 * s }} /> : null}
          </View>
        </Press>
      </View>
    </Frame>
  );
}
