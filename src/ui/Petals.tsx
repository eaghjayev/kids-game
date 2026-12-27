import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { C } from '../theme';
import { ND } from './Art';
import { useScale } from './scale';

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

/** Дождь из лепестков для праздника */
export function Petals({ n = 22 }: { n?: number }) {
  const { width, height } = useScale();
  return <>{Array.from({ length: n }, (_, i) => <Petal key={i} i={i} width={width} height={height} />)}</>;
}
