import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import type { PictureName } from '../art/pictures';
import { BUTTERFLY_BODY, CATERPILLAR_HEAD, WING } from '../art/characters';
import { note, sfx } from '../audio';
import { C, F } from '../theme';
import { Art, ND, Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';
import { Press } from '../ui/Press';

function Butterfly({ size }: { size: number }) {
  const flap = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([1, 0].map((toValue) => Animated.timing(flap, { toValue, duration: 170, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }))));
    a.start();
    Animated.timing(rise, { toValue: 1, duration: 2300, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }).start();
    return () => a.stop();
  }, [flap, rise]);
  const sx = flap.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] });
  const wing = (mirror: boolean) => (
    <Animated.View style={{ width: size, marginLeft: mirror ? -size * 0.02 : 0, transform: [{ translateX: flap.interpolate({ inputRange: [0, 1], outputRange: [0, (mirror ? -1 : 1) * size * 0.25] }) }, { scaleX: sx }] }}>
      <Art xml={WING} box="0 0 100 130" width={size} style={mirror ? { transform: [{ scaleX: -1 }] } : undefined} />
    </Animated.View>
  );
  return (
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', transform: [{ translateY: rise.interpolate({ inputRange: [0, 0.3, 1], outputRange: [30, 0, -size * 1.1] }) }, { rotate: rise.interpolate({ inputRange: [0, 0.4, 0.7, 1], outputRange: ['0deg', '-9deg', '8deg', '-4deg'] }) }] }}>
      {wing(false)}
      {wing(true)}
      <View style={{ position: 'absolute' }}><Art xml={BUTTERFLY_BODY} box="0 0 40 122" width={size * 0.36} /></View>
    </Animated.View>
  );
}

const SEGMENTS = [C.leaf, '#56C46F'];

/** Вставь пропавшие буквы в слово */
export function Caterpillar({ word, holes, leaves, guide, onDone }: StepProps & { word: PictureName; holes: number[]; leaves: string[]; guide?: boolean }) {
  const { s, width } = useScale();
  const later = useLater();
  const letters = word.toUpperCase().split('');
  const mistakes = useRef(0);
  const { teach } = useLesson();

  const [filled, setFilled] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const task = holes.length === letters.length ? SAY.spell : holes.length > 1 ? SAY.holes : SAY.hole;
  const [fly, setFly] = useState(false);

  const hole = holes[filled];
  const choose = (letter: string, i: number) => {
    if (hole === undefined) return;
    if (letter !== letters[hole]) {
      mistakes.current++;
      sfx('nope');
      setMood('think');
      setMisses((m) => m + 1);
      setText(`${SAY.itIs(letter)}. ${SAY.listen}`);
      say([SAY.itIs(letter), SAY.listen, word], { after: 250 });
      return;
    }
    note(filled * 2 + 1);
    setMisses(0);
    setText(null);
    setMood('happy');
    setUsed([...used, i]);
    setFilled(filled + 1);
    if (filled + 1 < holes.length) return say(letter, { after: 100 });
    say([letter, word], { after: 100 });
    later(() => {
      sfx('good');
      setMood('joy');
      setFly(true);
    }, 550);
    later(() => onDone(mistakes.current), 3000);
  };

  const leaf = Math.min(78 * s, (Math.min(width, 680) - 24 - 12 * s * (leaves.length - 1)) / leaves.length);
  const seg = Math.min(74 * s, (Math.min(width, 680) - 40) / (letters.length * 0.9 + 1.05));

  return (
    <Frame sky={C.lime} ground={C.leaf} mood={mood} text={text ?? task} voice={[task, word]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <PopIn key={word}>
          <View accessibilityLabel={word} style={{ width: 178 * s, height: 178 * s, borderRadius: 89 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
            <Pic name={word} size={136 * s} />
          </View>
        </PopIn>
      </View>

      <View style={{ height: 150 * s, justifyContent: 'center', alignItems: 'center' }}>
        {fly ? (
          <Butterfly size={92 * s} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {letters.map((l, i) => {
              const k = holes.indexOf(i);
              const open = k >= filled;
              return (
                <View key={i} style={{ marginRight: -seg * 0.1, marginTop: i % 2 ? -seg * 0.22 : seg * 0.12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', position: 'absolute', bottom: -seg * 0.12, left: seg * 0.15, right: seg * 0.15 }}>
                    {[0, 1].map((f) => <View key={f} style={{ width: seg * 0.17, height: seg * 0.24, borderRadius: seg * 0.09, backgroundColor: C.ink }} />)}
                  </View>
                  <View style={{ width: seg, height: seg, borderRadius: seg / 2, backgroundColor: open ? C.milk : SEGMENTS[i % 2], borderWidth: open ? 4 : 0, borderStyle: 'dashed', borderColor: k === filled ? C.tomato : C.leafDeep, alignItems: 'center', justifyContent: 'center' }}>
                    {open ? (guide ? <Text style={{ fontFamily: F.bold, fontSize: seg * 0.6, lineHeight: seg * 0.76, color: C.ink, opacity: 0.24 }}>{l}</Text> : null) : k >= 0 ? <PopIn><Text style={{ fontFamily: F.bold, fontSize: seg * 0.6, lineHeight: seg * 0.76, color: C.sun }}>{l}</Text></PopIn> : <Text style={{ fontFamily: F.bold, fontSize: seg * 0.6, lineHeight: seg * 0.76, color: C.milk }}>{l}</Text>}
                  </View>
                </View>
              );
            })}
            <View style={{ marginTop: -seg * 0.34 }}><Art xml={CATERPILLAR_HEAD} box="0 0 100 110" width={seg * 1.2} /></View>
          </View>
        )}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 * s, paddingBottom: 26 * s, paddingTop: 16 * s, paddingHorizontal: 12 }}>
        {leaves.map((l, i) => {
          const hint = (misses >= 2 || teach) && hole !== undefined && i === leaves.findIndex((x, j) => x === letters[hole] && !used.includes(j));
          return (
            <Press key={i} label={`Буква ${l}`} quiet disabled={used.includes(i) || hole === undefined} onPress={() => choose(l, i)}
              style={{ width: leaf, height: leaf * 1.12, backgroundColor: hint ? C.sun : C.milk, opacity: used.includes(i) ? 0.25 : 1, borderTopLeftRadius: 60 * s, borderBottomRightRadius: 60 * s, borderTopRightRadius: 20 * s, borderBottomLeftRadius: 20 * s, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: leaf * 0.58, lineHeight: leaf * 0.72, color: C.ink }}>{l}</Text>
              {hint ? <Hand size={leaf * 0.8} style={{ right: -leaf * 0.2, bottom: -leaf * 0.42 }} /> : null}
            </Press>
          );
        })}
      </View>
    </Frame>
  );
}
