import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ICONS, SPROUT } from '../art/characters';
import { hush, say } from '../audio';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill, ND, type Mood } from './Art';
import { Press, RoundButton } from './Press';
import { useScale } from './scale';

/** Урок сообщает заданию, сколько уже пройдено и куда выходить */
export const LessonContext = createContext<{ progress: number | null; onHome: () => void }>({ progress: null, onHome: () => {} });
/** Каждое задание по окончании сообщает, сколько раз ошиблись */
export type StepProps = { onDone: (mistakes: number) => void };

/** Лоза прогресса: тянется вправо с каждым верным заданием */
function Progress({ value }: { value: number }) {
  const { s } = useScale();
  const [w, setW] = useState(0);
  const v = useRef(new Animated.Value(value)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: value, friction: 7, tension: 50, useNativeDriver: ND }).start();
  }, [value, v]);
  const h = 18 * s;
  const x = v.interpolate({ inputRange: [0, 1], outputRange: [h * 1.2 - w, 0], extrapolate: 'clamp' });
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={`Пройдено ${Math.round(value * 100)} процентов урока`} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: 46 * s, marginRight: 14 * s, justifyContent: 'flex-end', paddingBottom: 6 * s }}>
      <View style={{ height: h, borderRadius: h / 2, backgroundColor: C.soil, overflow: 'hidden' }}>
        {w ? <Animated.View style={{ width: w, height: h, borderRadius: h / 2, backgroundColor: C.leaf, borderWidth: 3, borderColor: C.soil, transform: [{ translateX: x }] }} /> : null}
      </View>
      {w ? <Animated.View style={{ position: 'absolute', left: w - 25 * s, bottom: 16 * s, transform: [{ translateX: x }] }}><Art xml={SPROUT} width={32 * s} /></Animated.View> : null}
    </View>
  );
}

type FrameProps = {
  sky: string;
  ground: string;
  /** Что написано у ёжика */
  text: string;
  /** Как произнести, если отличается от написанного */
  voice?: string;
  /** Фраза звучит сама, когда меняется задание; остальные реплики игра говорит через say() */
  sayKey?: string | number;
  mood?: Mood;
  children: ReactNode;
};

export function Frame({ sky, ground, text, voice, sayKey, mood = 'happy', children }: FrameProps) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const { progress, onHome } = useContext(LessonContext);

  useEffect(() => say(voice ?? text), [sayKey]);
  useEffect(() => hush, []);

  return (
    <View style={{ flex: 1, backgroundColor: sky }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Hill color={ground} height={40 * s} />
        <View style={{ height: 90 * s + inset.bottom, backgroundColor: ground }} />
      </View>

      <View style={{ paddingTop: inset.top + 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <RoundButton icon="close" label="Выйти" onPress={onHome} size={54 * s} />
        {progress === null ? null : <Progress value={progress} />}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginTop: 10 * s }}>
        <Hedgehog width={92 * s} mood={mood} />
        <View style={{ width: 0, height: 0, borderTopWidth: 9, borderBottomWidth: 9, borderRightWidth: 14, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: C.milk, marginLeft: 6, marginRight: -1 }} />
        <View style={{ flex: 1 }}>
          <Press label={`Повторить: ${voice ?? text}`} quiet onPress={() => say(voice ?? text)} style={{ backgroundColor: C.milk, borderRadius: 22, paddingVertical: 12 * s, paddingLeft: 16, paddingRight: 12, minHeight: 64 * s, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, fontFamily: F.bold, fontSize: 20 * s, lineHeight: 25 * s, color: C.ink }}>{text}</Text>
            <Art xml={ICONS.ear} width={26 * s} />
          </Press>
        </View>
      </View>

      <View style={{ flex: 1, paddingBottom: inset.bottom, width: '100%', maxWidth: 680, alignSelf: 'center' }}>{children}</View>
    </View>
  );
}
