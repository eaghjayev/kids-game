import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { BUTTERFLY_BODY, CATERPILLAR_HEAD, WING } from '../art/characters';
import { note, say, sfx } from '../audio';
import { GLYPHS, LETTERS, WORDS } from '../data/letters';
import { praise, shuffle } from '../data/russian';
import { C, F } from '../theme';
import { Art, ND, Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useRounds } from '../ui/Frame';
import { useScale } from '../ui/scale';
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

export function Caterpillar({ onHome }: { onHome: () => void }) {
  const { s, width } = useScale();
  const { round, game, next, restart } = useRounds();
  const later = useLater();
  const words = useMemo(() => [...shuffle(WORDS.filter((w) => w.length === 3)).slice(0, 2), ...shuffle(WORDS.filter((w) => w.length > 3)).slice(0, 3)], [game]);
  const word = words[Math.min(round, words.length - 1)]!;
  const letters = useMemo(() => word.toUpperCase().split(''), [word]);
  // Сначала потерялась одна буква, потом две, в конце — три
  const holes = useMemo(() => shuffle(letters.map((_, i) => i)).slice(0, round < 2 ? 1 : round < 4 ? 2 : 3).sort((a, b) => a - b), [letters, round]);
  const leaves = useMemo(() => {
    const need = holes.map((i) => letters[i]!);
    const extra = shuffle(LETTERS.map((l) => l.char).filter((c) => !letters.includes(c) && !'ЪЬ'.includes(c))).slice(0, 4 - Math.min(need.length, 3) + 1);
    return shuffle([...need, ...extra]).slice(0, 5);
  }, [holes, letters]);

  const [filled, setFilled] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const [fly, setFly] = useState(false);

  const hole = holes[filled];
  const choose = (letter: string, i: number) => {
    if (hole === undefined) return;
    if (letter !== letters[hole]) {
      sfx('nope');
      setMood('think');
      setMisses((m) => m + 1);
      say(misses ? `Нужна буква ${GLYPHS.get(letters[hole]!)!.name}` : `Это ${GLYPHS.get(letter)!.name}. Послушай ещё раз: ${word}`);
      return;
    }
    note(filled * 2 + 1);
    setMisses(0);
    setMood('happy');
    setUsed([...used, i]);
    setFilled(filled + 1);
    if (filled + 1 < holes.length) return say(GLYPHS.get(letter)!.name);
    later(() => {
      sfx('good');
      setMood('joy');
      setFly(true);
      say(`${word}! ${praise()}`);
    }, 550);
    later(() => {
      setFly(false);
      setFilled(0);
      setUsed([]);
      setMood('happy');
      next();
    }, 3200);
  };

  const leaf = Math.min(78 * s, (Math.min(width, 680) - 24 - 12 * s * (leaves.length - 1)) / leaves.length);
  const seg = Math.min(74 * s, (Math.min(width, 680) - 40) / (letters.length * 0.9 + 1.05));

  return (
    <Frame sky={C.lime} ground={C.leaf} onHome={onHome} round={round} onRestart={restart} mood={mood} text="Накорми гусеницу нужной буквой" voice={`Это ${word}. Какой буквы не хватает?`} sayKey={round}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <PopIn key={word}>
          <Press label={word} quiet onPress={() => say(word)} style={{ width: 178 * s, height: 178 * s, borderRadius: 89 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
            <Pic name={word} size={136 * s} />
          </Press>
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
                    {open ? null : k >= 0 ? <PopIn><Text style={{ fontFamily: F.bold, fontSize: seg * 0.6, lineHeight: seg * 0.76, color: C.sun }}>{l}</Text></PopIn> : <Text style={{ fontFamily: F.bold, fontSize: seg * 0.6, lineHeight: seg * 0.76, color: C.milk }}>{l}</Text>}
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
          const hint = misses >= 2 && hole !== undefined && l === letters[hole] && !used.includes(i);
          return (
            <Press key={`${round}-${i}`} label={`Буква ${l}`} quiet disabled={used.includes(i) || hole === undefined} onPress={() => choose(l, i)}
              style={{ width: leaf, height: leaf * 1.12, backgroundColor: hint ? C.sun : C.milk, opacity: used.includes(i) ? 0.25 : 1, borderTopLeftRadius: 60 * s, borderBottomRightRadius: 60 * s, borderTopRightRadius: 20 * s, borderBottomLeftRadius: 20 * s, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: leaf * 0.58, lineHeight: leaf * 0.72, color: C.ink }}>{l}</Text>
            </Press>
          );
        })}
      </View>
    </Frame>
  );
}
