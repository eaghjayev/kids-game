import { useEffect, useRef } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';
import { HAND } from '../art/characters';
import { Art, ND } from './Art';

/**
 * Рука-подсказка: постукивает по тому, что нужно нажать.
 * Голоса в игре нет, поэтому новое задание объясняет она, а не слова.
 */
export function Hand({ size, style }: { size: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.timing(v, { toValue: 0, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.delay(240),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [v]);
  return (
    <Animated.View style={[{ position: 'absolute', zIndex: 5, pointerEvents: 'none', transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, size * 0.28] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] }) }] }, style]}>
      <Art xml={HAND} box="0 0 100 110" width={size} />
    </Animated.View>
  );
}
