import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';
import { HEDGEHOG } from '../art/characters';
import { giftArt } from '../art/outfits';
import { PICTURES, type PictureName } from '../art/pictures';
import { useStore, type State } from '../store';

/** Анимации на web не умеют нативный драйвер — на телефоне он включён всегда */
export const ND = Platform.OS !== 'web';

type ArtProps = { xml: string; box?: string; width: number; height?: number; style?: StyleProp<ViewStyle> };

export const Art = memo(function Art({ xml, box = '0 0 100 100', width, height, style }: ArtProps) {
  const [, , w, h] = box.split(' ').map(Number);
  const full = useMemo(() => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${xml}</svg>`, [xml, box]);
  return <SvgXml xml={full} width={width} height={height ?? (width * h!) / w!} style={[{ pointerEvents: 'none' }, style]} />;
});

export const Pic = ({ name, size, style }: { name: PictureName; size: number; style?: StyleProp<ViewStyle> }) => (
  <Art xml={PICTURES[name]} width={size} style={style} />
);

export type Mood = 'happy' | 'think' | 'joy';

/** Ёжик тихонько дышит, а от радости подпрыгивает. */
export function Hedgehog({ width, mood = 'happy', plain, wear, style }: { width: number; mood?: Mood; /** Без нарядов */ plain?: boolean; /** Примерить: по умолчанию то, что надето */ wear?: State['wear']; style?: StyleProp<ViewStyle> }) {
  const store = useStore();
  const on = plain ? {} : (wear ?? store.wear);
  const clothes = giftArt(on.neck) + giftArt(on.eyes) + giftArt(on.head);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    const joy = mood === 'joy';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: joy ? 220 : 1300, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: joy ? 220 : 1300, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, v]);
  const lift = mood === 'joy' ? -width * 0.12 : -width * 0.018;
  return (
    <Animated.View style={[{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, lift] }) }] }, style]}>
      {/* Поле выше на 26, чтобы поместились шляпы; отступ это прячет */}
      <View style={{ height: (width * 112) / 140, justifyContent: 'flex-end' }}>
        <Art xml={HEDGEHOG(mood) + clothes} box="0 -26 140 138" width={width} style={{ marginTop: (-width * 26) / 140 }} />
      </View>
    </Animated.View>
  );
}

/** Появляется с упругим «чпок». */
export function PopIn({ children, delay = 0, from = 0, style }: { children: ReactNode; delay?: number; from?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.spring(v, { toValue: 1, delay, friction: 5, tension: 90, useNativeDriver: ND });
    a.start();
    return () => a.stop();
  }, [delay, v]);
  return (
    <Animated.View style={[{ opacity: v.interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }, { scale: from ? 1 : v }] }, style]}>
      {children}
    </Animated.View>
  );
}

/** Волнистый край холма */
export function Hill({ color, height = 34, flip }: { color: string; height?: number; flip?: boolean }) {
  return (
    <Svg width="100%" height={height} viewBox="0 0 400 40" preserveAspectRatio="none" style={{ marginBottom: -1, transform: [{ scaleX: flip ? -1 : 1 }], pointerEvents: 'none' }}>
      <Path d="M0 40V24C60 0 120 0 190 16C260 32 330 34 400 10V40Z" fill={color} />
    </Svg>
  );
}

/** Таймеры, которые сами гаснут, когда ребёнок уходит с экрана */
export function useLater() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const [later] = useState(() => (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  });
  return later;
}
