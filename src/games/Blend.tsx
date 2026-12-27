import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Text, View } from 'react-native';
import { buzz, note, sfx } from '../audio';
import { C, F } from '../theme';
import { ND, Pic, PopIn, useLater } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

/** Слияние: улитка везёт первую букву ко второй, и получается слог. М → А = МА */
export function Blend({ a, b, onDone }: StepProps & { a: string; b: string }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const w = Math.min(width, 620) - 40;
  const card = 124 * s;
  const way = w - card * 2;
  const x = useRef(new Animated.Value(0)).current;
  const at = useRef(0);
  const from = useRef(0);
  const [done, setDone] = useState(false);
  const [held, setHeld] = useState(false);
  const live = useRef({ way, done });
  live.current = { way, done };

  const join = () => {
    if (live.current.done) return;
    live.current.done = true;
    Animated.timing(x, { toValue: live.current.way, duration: 120, useNativeDriver: ND }).start(() => {
      setDone(true);
      sfx('good');
      buzz('success');
      say(`${a}${b}`, { after: 350 });
      later(() => onDone(0), 1900);
    });
  };
  const joinRef = useRef(join);
  joinRef.current = join;

  // Улитка сама немного выползает: видно, куда её вести
  useEffect(() => {
    if (held || done) return;
    const nudge = Animated.loop(
      Animated.sequence([
        Animated.delay(teach ? 500 : 2600),
        Animated.timing(x, { toValue: at.current + Math.min(way * 0.3, way - at.current), duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
        Animated.timing(x, { toValue: at.current, duration: 500, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
      ]),
    );
    nudge.start();
    return () => nudge.stop();
  }, [held, done, teach, way, x]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        from.current = at.current;
        setHeld(true);
      },
      onPanResponderMove: (_, g) => {
        if (live.current.done) return;
        const next = Math.max(0, Math.min(live.current.way, from.current + g.dx));
        if (Math.floor((next / live.current.way) * 6) > Math.floor((at.current / live.current.way) * 6)) note(Math.floor((next / live.current.way) * 6));
        at.current = next;
        x.setValue(next);
        if (next >= live.current.way * 0.9) joinRef.current();
      },
      onPanResponderRelease: () => setHeld(false),
      onPanResponderTerminate: () => setHeld(false),
    }),
  ).current;

  const letter = (t: string, color: string) => (
    <View style={{ width: card, height: card, borderRadius: 34 * s, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.bold, fontSize: (t.length > 1 ? 62 : 82) * s, lineHeight: 100 * s, color: C.ink }}>{t}</Text>
    </View>
  );
  return (
    <Frame sky={C.lilac} ground={C.leaf} mood={done ? 'joy' : 'happy'} text={done ? `${a} и ${b} — вместе ${a}${b}` : `Довези ${a} до ${b}`} voice={[SAY.blend]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ height: 180 * s, justifyContent: 'center' }}>
          {done ? (
            <PopIn style={{ paddingHorizontal: 44 * s, height: 170 * s, borderRadius: 48 * s, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}>
              <Text accessibilityLabel={`Слог ${a}${b}`} style={{ fontFamily: F.bold, fontSize: 118 * s, lineHeight: 146 * s, color: C.tomatoDeep }}>{a}{b}</Text>
            </PopIn>
          ) : null}
        </View>
        <View style={{ width: w, height: card + 62 * s, marginTop: 20 * s }}>
          <View style={{ position: 'absolute', left: card * 0.5, right: card * 0.5, bottom: 4 * s, height: 16 * s, borderRadius: 8 * s, backgroundColor: C.soil }} />
          <View style={{ position: 'absolute', right: 0, top: 0, opacity: done ? 0.4 : 1 }}>{letter(b, C.milk)}</View>
          <Animated.View testID="blend" accessibilityLabel={`Улитка с буквой ${a}`} {...pan.panHandlers} style={{ position: 'absolute', left: 0, top: 0, opacity: done ? 0.4 : 1, transform: [{ translateX: x }] }}>
            <View style={{ pointerEvents: 'none' }}>
              {letter(a, C.sun)}
              <View style={{ position: 'absolute', left: card * 0.12, top: card - 14 * s }}><Pic name="улитка" size={76 * s} /></View>
              {teach && !held && !done ? <Hand size={60 * s} style={{ right: -10 * s, bottom: -50 * s }} /> : null}
            </View>
          </Animated.View>
        </View>
      </View>
      <View style={{ height: 80 * s }} />
    </Frame>
  );
}
