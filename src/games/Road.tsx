import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { BASKET } from '../art/outfits';
import { buzz, note, sfx } from '../audio';
import { C, F } from '../theme';
import { Art, Hedgehog, ND, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

const CELLS = 10;
/** Насколько ступеньки уходят в траву */
const SOLE = 22;

/** Кубик, на котором бывает только одна точка или две */
function Dice({ n, size, spin }: { n: number; size: number; spin: Animated.Value }) {
  const dot = (i: number) => <View key={i} style={{ width: size * 0.22, height: size * 0.22, borderRadius: size, backgroundColor: C.tomato }} />;
  return (
    <Animated.View style={{ width: size, height: size, borderRadius: size * 0.24, backgroundColor: C.milk, borderBottomWidth: size * 0.08, borderColor: '#E8D3C4', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: size * 0.14, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      {n ? Array.from({ length: n }, (_, i) => dot(i)) : <Text style={{ fontFamily: F.bold, fontSize: size * 0.56, lineHeight: size * 0.7, color: C.ink }}>?</Text>}
    </Animated.View>
  );
}

/**
 * Тропа чисел: кубик даёт один шаг или два, ребёнок сам переставляет ёжика и слышит каждое число.
 * Ступеньки идут по прямой слева направо и растут: больше число — выше ступенька.
 */
export function Road({ from, start, rolls, onDone }: StepProps & { from: number; start: number; rolls: number[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const [pos, setPos] = useState(start);
  const [turn, setTurn] = useState(0);
  const [left, setLeft] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const [lost, setLost] = useState(false);
  const [h, setH] = useState(0);
  const mistakes = useRef(0);
  const spin = useRef(new Animated.Value(0)).current;
  const done = pos === CELLS;

  const pad = 50 * s;
  const w = Math.min(width - 12, 640);
  const cw = (w - pad - 14 * s) / CELLS;
  const hog = 60 * s;
  // Числа стоят в ряд у земли, как на линейке, и ёжик их не закрывает
  const base = 46 * s;
  const rise = Math.max(0, Math.min(31 * s, (h - base - hog - 44 * s) / (CELLS - 1)));
  const tall = (n: number) => (n ? base + (n - 1) * rise : 14 * s);
  const spot = (n: number) => ({ x: n ? pad + (n - 0.5) * cw : pad * 0.45, y: -tall(n) });

  const at = useRef(new Animated.ValueXY(spot(start))).current;
  const hop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!h) return;
    Animated.timing(at, { toValue: spot(pos), duration: 340, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }).start();
    hop.setValue(0);
    Animated.timing(hop, { toValue: 1, duration: 340, useNativeDriver: ND }).start();
  }, [pos, h, cw]);

  const roll = () => {
    if (left || done) return;
    const n = rolls[turn]!;
    sfx('rustle');
    buzz();
    setText(null);
    setMood('happy');
    spin.setValue(0);
    Animated.timing(spin, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start();
    setLeft(n);
    setTurn(turn + 1);
    say(SAY.steps(n), { after: 380 });
  };

  const step = (k: number) => {
    if (done) return;
    if (!left) {
      setText(SAY.dice);
      say(SAY.dice);
      return;
    }
    const next = pos + 1;
    if (k !== next) {
      mistakes.current++;
      setLost(true);
      setMood('think');
      sfx('nope');
      setText(`${SAY.roadNext} ${from + next}`);
      say([SAY.roadNext, String(from + next)], { after: 200 });
      return;
    }
    setLost(false);
    setText(null);
    setPos(next);
    setLeft(left - 1);
    note(next - 1);
    buzz();
    setMood('happy');
    if (next < CELLS) return say(String(from + next));
    setMood('joy');
    setText(SAY.roadEnd(from + next));
    sfx('good');
    say([String(from + next), SAY.roadEnd(from + next)]);
    later(() => onDone(mistakes.current), 1800);
  };

  const dice = 104 * s;
  return (
    <Frame sky={C.sky} ground={C.leaf} mood={mood} text={text ?? SAY.road(from + CELLS)} voice={[SAY.road(from + CELLS), SAY.dice]}>
      <View style={{ flex: 1, alignSelf: 'center', width: w, marginTop: 6 * s }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        {h ? (
          <>
            {Array.from({ length: CELLS }, (_, i) => {
              const n = i + 1;
              const now = n === pos;
              return (
                <View key={n} style={{ position: 'absolute', left: pad + i * cw, bottom: -SOLE * s }}>
                  <Press label={`Ступенька ${from + n}`} quiet disabled={done || n <= pos} onPress={() => step(n)}
                    style={{ width: cw - 3, height: tall(n) + SOLE * s, borderTopLeftRadius: 12 * s, borderTopRightRadius: 12 * s, backgroundColor: now ? C.sun : n < pos ? C.leafDeep : C.wood, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: (SOLE + 6) * s }}>
                    <Text style={{ fontFamily: F.bold, fontSize: Math.min((from + n > 99 ? 0.44 : from + n > 9 ? 0.6 : 0.8) * cw, 38 * s), lineHeight: 34 * s, color: now ? C.ink : C.milk }}>{from + n}</Text>
                  </Press>
                </View>
              );
            })}
            {done ? null : <View style={{ position: 'absolute', left: pad + 9.5 * cw - 21 * s, bottom: tall(CELLS) - 2, pointerEvents: 'none' }}><Art xml={BASKET(true)} box="0 0 120 110" width={42 * s} /></View>}
            <Animated.View style={{ position: 'absolute', left: -hog / 2, bottom: -4 * s, pointerEvents: 'none', transform: [{ translateX: at.x }, { translateY: at.y }] }}>
              <Animated.View style={{ transform: [{ translateY: hop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -26 * s, 0] }) }] }}>
                <Hedgehog width={hog} mood={done ? 'joy' : 'happy'} />
              </Animated.View>
            </Animated.View>
            {left && (teach || lost) ? <Hand size={46 * s} style={{ left: pad + (pos + 0.5) * cw - 12 * s, bottom: tall(pos + 1) - 58 * s }} /> : null}
          </>
        ) : null}
      </View>
      <View style={{ height: 170 * s, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22 * s }}>
        {/* Сколько шагов ещё осталось после броска */}
        <View style={{ width: 84 * s, alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'flex-end', gap: 8 * s }}>
          {left ? Array.from({ length: left }, (_, i) => <Art key={i} xml={BOOT} box="0 0 40 40" width={34 * s} />) : null}
        </View>
        <Press label="Бросить кубик" quiet disabled={!!left || done} onPress={roll} style={{ opacity: left || done ? 0.75 : 1 }}>
          <Dice n={left || turn ? rolls[Math.max(0, turn - 1)]! : 0} size={dice} spin={spin} />
          {!left && !done && (teach || turn === 0) ? <Hand size={62 * s} style={{ right: -20 * s, bottom: -22 * s }} /> : null}
        </Press>
        <View style={{ width: 84 * s }} />
      </View>
    </Frame>
  );
}

/** Сапожок: один шаг */
const BOOT = `<path d="M8 4H22V20C32 20 38 25 38 34H8Z" fill="${C.tomato}"/><path d="M6 3H24V10H6Z" fill="${C.tomatoDeep}"/>`;
