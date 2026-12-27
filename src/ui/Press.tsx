import { useRef, type ReactNode } from 'react';
import { Animated, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { ICONS } from '../art/characters';
import { buzz, sfx } from '../audio';
import { C, F } from '../theme';
import { Art, ND } from './Art';
import { useScale } from './scale';

type PressProps = {
  label: string;
  onPress: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  /** Не издавать щелчок (когда звук играет сама игра) */
  quiet?: boolean;
};

export function Press({ label, onPress, children, style, disabled, quiet }: PressProps) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) => Animated.spring(v, { toValue, friction: 4, tension: 160, useNativeDriver: ND }).start();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPressIn={() => to(0.9)}
      onPressOut={() => to(1)}
      onPress={() => {
        if (!quiet) sfx('pop');
        buzz();
        onPress();
      }}
    >
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export const RoundButton = ({ icon, label, onPress, size = 56, color = C.ink }: { icon: keyof typeof ICONS; label: string; onPress: () => void; size?: number; color?: string }) => (
  <Press label={label} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
    <Art xml={ICONS[icon]} width={size * 0.56} />
  </Press>
);

export function BigButton({ title, icon, onPress, color = C.leafDeep, disabled }: { title: string; icon?: keyof typeof ICONS; onPress: () => void; color?: string; disabled?: boolean }) {
  const s = Math.max(1, useScale().s);
  return (
  <Press label={title} onPress={onPress} disabled={disabled} style={{ minHeight: 64 * s, paddingHorizontal: 28 * s, borderRadius: 32 * s, backgroundColor: color, opacity: disabled ? 0.35 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
    <Text style={{ fontFamily: F.bold, fontSize: 26 * s, color: C.milk }}>{title}</Text>
    {icon ? <View><Art xml={ICONS[icon]} width={26 * s} /></View> : null}
  </Press>
);
}
