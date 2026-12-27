import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SUNFLOWER } from '../art/characters';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill, ND, PopIn } from './Art';
import { useScale } from './scale';
import { BigButton } from './Press';

const PETALS = [C.sun, C.tomato, C.milk, C.pink, C.lime, C.beet];

function Petal({ i, width, height }: { i: number; width: number; height: number }) {
  const v = useRef(new Animated.Value(0)).current;
  const o = useMemo(() => ({ x: Math.random() * width, size: 12 + Math.random() * 14, time: 2600 + Math.random() * 2400, delay: Math.random() * 2200, sway: 30 + Math.random() * 40 }), [width]);
  useEffect(() => {
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: o.time, delay: o.delay, easing: Easing.linear, useNativeDriver: ND }), { iterations: 4 });
    a.start();
    return () => a.stop();
  }, [o, v]);
  return (
    <Animated.View
      style={{
        position: 'absolute', left: o.x, top: -30, width: o.size, height: o.size * 1.5, backgroundColor: PETALS[i % PETALS.length],
        borderTopLeftRadius: o.size, borderBottomRightRadius: o.size, pointerEvents: 'none',
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 60] }) },
          { translateX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, o.sway, 0, -o.sway, 0] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', i % 2 ? '540deg' : '-420deg'] }) },
        ],
      }}
    />
  );
}

export function Finale({ sky, ground, onHome, onRestart }: { sky: string; ground: string; onHome: () => void; onRestart: () => void }) {
  const { s, width, height } = useScale();
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: sky, paddingTop: inset.top + 28 * s, alignItems: 'center' }}>
      <Text style={{ fontFamily: F.bold, fontSize: 40 * s, color: C.ink, textAlign: 'center' }}>Урожай собран!</Text>
      <Text style={{ fontFamily: F.bold, fontSize: 21 * s, color: C.ink, textAlign: 'center', marginTop: 6 }}>У тебя вырос подсолнух</Text>
      <View style={{ flex: 1 }} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', marginBottom: -26 * s, zIndex: 1 }}>
        <Hedgehog width={204 * s} mood="joy" style={{ marginBottom: 6 * s }} />
        <PopIn delay={300} from={260 * s}><Art xml={SUNFLOWER} box="0 0 100 160" width={164 * s} /></PopIn>
      </View>
      <View style={{ width: '100%', zIndex: 2 }}>
        <Hill color={ground} height={40 * s} />
        <View style={{ backgroundColor: ground, paddingTop: 18 * s, paddingBottom: inset.bottom + 28 * s, paddingHorizontal: 24, gap: 14, alignItems: 'center' }}>
          <BigButton title="Ещё раз" icon="again" onPress={onRestart} color={C.beet} />
          <BigButton title="Домой" icon="home" onPress={onHome} color={C.ink} />
        </View>
      </View>
      {Array.from({ length: 22 }, (_, i) => <Petal key={i} i={i} width={width} height={height} />)}
    </View>
  );
}
