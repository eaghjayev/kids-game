import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { CROW, CROW_BOX } from '../art/characters';
import { buzz, sfx } from '../audio';
import { count } from '../data/russian';
import { C, F } from '../theme';
import { Art, Hedgehog, ND, Pic, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';
import { Press } from '../ui/Press';

type Spot = { x: number; y: number };

/** Яблоко само перелетает, когда меняется его место. */
function Apple({ to, size }: { to: Spot; size: number }) {
  const v = useRef(new Animated.ValueXY(to)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: to, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start();
  }, [to.x, to.y, v]);
  return (
    <Animated.View style={{ position: 'absolute', left: -size / 2, top: -size / 2, pointerEvents: 'none', transform: [{ translateX: v.x }, { translateY: v.y }] }}>
      <Pic name="яблоко" size={size} />
    </Animated.View>
  );
}

// Места на иголках в поле ёжика 140×112
const SPINES: Spot[] = [
  { x: 40, y: 6 }, { x: 60, y: 1 }, { x: 80, y: 7 }, { x: 22, y: 19 }, { x: 50, y: 21 },
  { x: 70, y: 23 }, { x: 10, y: 37 }, { x: 32, y: 39 }, { x: 52, y: 42 }, { x: 14, y: 57 },
];

/** Сложение и вычитание с яблоками на иголках */
export function CrowGame({ plus, a, b, options, onDone }: StepProps & { plus: boolean; a: number; b: number; options: number[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const w = Math.min(width, 680);
  const result = plus ? a + b : a - b;

  const [stage, setStage] = useState<'start' | 'ask' | 'done'>('start');
  const [wrong, setWrong] = useState<number[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  // Ворона забирает яблоки на словах «Ворона взяла»
  const onVoice = (i: number) => {
    if (i !== 1) return;
    setStage((st) => (st === 'start' ? 'ask' : st));
    if (!plus) sfx('rustle');
  };

  const answer = (n: number) => {
    if (stage === 'done') return;
    if (n !== result) {
      sfx('nope');
      setMood('think');
      setWrong([...wrong, n]);
      setStage('ask');
      const tip = plus ? SAY.plusWrong : SAY.minusWrong;
      setText(tip);
      say(tip, { after: 250 });
      return;
    }
    setStage('done');
    setMood('joy');
    buzz('success');
    sfx('good');
    const praise = plus ? SAY.together(result) : SAY.stay(result);
    setText(praise);
    say(praise, { after: 450 });
    later(() => onDone(wrong.length), 3000);
  };

  const hog = Math.min(232 * s, w * 0.6);
  const k = hog / 140;
  const hogX = plus ? w * 0.04 : w * 0.03;
  const [h, setH] = useState(0);
  const hogY = h - 112 * k - 6 * s;
  const size = 40 * s;
  const onHog = (i: number): Spot => ({ x: hogX + SPINES[i]!.x * k, y: hogY + SPINES[i]!.y * k });
  const crowW = 128 * s;
  const crow = { x: w - crowW - 12, y: 6 * s };

  const spot = (i: number): Spot => {
    if (plus) {
      if (i < a || stage === 'done') return onHog(i);
      const j = i - a;
      return { x: w - 32 * s - (j % 3) * size * 0.95 - (j >= 3 ? size * 0.45 : 0), y: h - size * 0.6 - (j >= 3 ? size * 0.8 : 0) };
    }
    if (i < result || stage === 'start') return onHog(i);
    const j = i - result;
    return { x: crow.x + crowW * 0.2 + (j % 3) * size * 0.95 + (j >= 3 ? size * 0.45 : 0), y: crow.y + crowW * 0.9 + size * 0.5 + (j >= 3 ? size * 0.8 : 0) };
  };
  const totalApples = plus ? a + b : a;
  const apples = (n: number) => count(n, 'яблоко', 'яблока', 'яблок');

  return (
    <Frame
      sky={C.lilac} ground={C.leaf} mood={mood}
      voice={plus ? [SAY.iHave(a), SAY.onGrass(b), SAY.total] : [SAY.was(a), SAY.crow(b), SAY.left]} onVoice={onVoice}
      text={text ?? (plus ? `У меня ${apples(a)}, и ещё ${b} на траве. Сколько всего?` : `Было ${apples(a)}. Ворона взяла ${b}. Сколько осталось?`)}
    >
      <View style={{ flex: 1, marginTop: 8 }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        {h > 0 ? (
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
            {plus ? null : (
              <>
                <View style={{ position: 'absolute', right: -20, top: crow.y + crowW * 0.79, width: crowW * 1.3, height: 13 * s, borderRadius: 7 * s, backgroundColor: C.woodDeep, transform: [{ rotate: '-3deg' }] }} />
                <View style={{ position: 'absolute', left: crow.x, top: crow.y, transform: [{ scaleX: -1 }] }}><Art xml={CROW} box={CROW_BOX} width={crowW} /></View>
              </>
            )}
            <View style={{ position: 'absolute', left: hogX, top: hogY }}><Hedgehog width={hog} mood="happy" plain /></View>
            {Array.from({ length: totalApples }, (_, i) => <Apple key={i} to={spot(i)} size={size} />)}
          </View>
        ) : null}
      </View>

      <View style={{ alignItems: 'center', paddingBottom: 24 * s, paddingTop: 14 * s }}>
        <Text style={{ fontFamily: F.bold, fontSize: 52 * s, lineHeight: 62 * s, color: C.milk }}>{`${a} ${plus ? '+' : '−'} ${b} = ${stage === 'done' ? result : '?'}`}</Text>
        <View style={{ flexDirection: 'row', gap: 18 * s, marginTop: 10 * s }}>
          {options.map((n) => (
            <Press key={n} label={`Ответ ${n}`} quiet disabled={wrong.includes(n) || stage === 'done'} onPress={() => answer(n)}
              style={{ width: 88 * s, height: 88 * s, borderRadius: 44 * s, backgroundColor: stage === 'done' && n === result ? C.sun : C.milk, opacity: wrong.includes(n) || (stage === 'done' && n !== result) ? 0.35 : 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 48 * s, lineHeight: 58 * s, color: C.ink }}>{n}</Text>
              {n === result && stage === 'ask' && (teach || wrong.length > 1) ? <Hand size={62 * s} style={{ right: -12 * s, bottom: -26 * s }} /> : null}
            </Press>
          ))}
        </View>
      </View>
    </Frame>
  );
}
