import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { CROW, CROW_BOX } from '../art/characters';
import { buzz, say, sfx } from '../audio';
import { count, int, NUMBER_WORDS, praise, shuffle } from '../data/russian';
import { useStore } from '../store';
import { C, F } from '../theme';
import { Art, Hedgehog, ND, Pic, useLater, type Mood } from '../ui/Art';
import { Frame, useRounds } from '../ui/Frame';
import { useScale } from '../ui/scale';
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

export function CrowGame({ onHome }: { onHome: () => void }) {
  const { s, width } = useScale();
  const { max } = useStore();
  const { round, game, next, restart } = useRounds();
  const later = useLater();
  const w = Math.min(width, 680);

  const task = useMemo(() => {
    const plus = round % 2 === 0;
    const total = int(Math.min(3 + Math.floor(round / 2), max), max);
    const b = int(1, Math.min(total - 1, 5));
    const a = plus ? total - b : total;
    const answer = plus ? total : total - b;
    const near = shuffle([answer - 2, answer - 1, answer + 1, answer + 2].filter((n) => n >= 0 && n <= max + 1)).slice(0, 2);
    return { plus, a, b, answer, options: [answer, ...near].sort((x, y) => x - y) };
  }, [game, round, max]);

  const [stage, setStage] = useState<'start' | 'ask' | 'done'>('start');
  const [wrong, setWrong] = useState<number[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  useEffect(() => {
    setStage('start');
    setWrong([]);
    setMood('happy');
    const t = setTimeout(() => {
      setStage((st) => (st === 'start' ? 'ask' : st));
      if (!task.plus) sfx('rustle');
    }, 1300);
    return () => clearTimeout(t);
  }, [task]);

  const answer = (n: number) => {
    if (stage === 'done') return;
    if (n !== task.answer) {
      sfx('nope');
      setMood('think');
      setWrong([...wrong, n]);
      say(task.plus ? 'Посчитай все яблоки вместе' : 'Посчитай яблоки на ёжике');
      return;
    }
    setStage('done');
    setMood('joy');
    buzz('success');
    sfx('good');
    say(`${NUMBER_WORDS[task.a]} ${task.plus ? 'плюс' : 'минус'} ${NUMBER_WORDS[task.b]} равно ${NUMBER_WORDS[task.answer]}. ${praise()}`);
    later(next, 3300);
  };

  const hog = Math.min(232 * s, w * 0.6);
  const k = hog / 140;
  const hogX = task.plus ? w * 0.04 : w * 0.03;
  const [h, setH] = useState(0);
  const hogY = h - 112 * k - 6 * s;
  const size = 40 * s;
  const onHog = (i: number): Spot => ({ x: hogX + SPINES[i]!.x * k, y: hogY + SPINES[i]!.y * k });
  const crowW = 128 * s;
  const crow = { x: w - crowW - 12, y: 6 * s };

  const spot = (i: number): Spot => {
    if (task.plus) {
      if (i < task.a || stage === 'done') return onHog(i);
      const j = i - task.a;
      return { x: w - 32 * s - (j % 3) * size * 0.95 - (j >= 3 ? size * 0.45 : 0), y: h - size * 0.6 - (j >= 3 ? size * 0.8 : 0) };
    }
    if (i < task.answer || stage === 'start') return onHog(i);
    const j = i - task.answer;
    return { x: crow.x + crowW * 0.2 + (j % 3) * size * 0.95 + (j >= 3 ? size * 0.45 : 0), y: crow.y + crowW * 0.9 + size * 0.5 + (j >= 3 ? size * 0.8 : 0) };
  };
  const totalApples = task.plus ? task.a + task.b : task.a;
  const apples = (n: number) => count(n, 'яблоко', 'яблока', 'яблок');

  return (
    <Frame
      sky={C.lilac} ground={C.leaf} onHome={onHome} round={round} onRestart={restart} mood={mood} sayKey={round}
      text={task.plus ? `У меня ${apples(task.a)}, и ещё ${task.b} на траве. Сколько всего?` : `Было ${apples(task.a)}. Ворона взяла ${task.b}. Сколько осталось?`}
    >
      <View style={{ flex: 1, marginTop: 8 }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        {h > 0 ? (
          <View key={round} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
            {task.plus ? null : (
              <>
                <View style={{ position: 'absolute', right: -20, top: crow.y + crowW * 0.79, width: crowW * 1.3, height: 13 * s, borderRadius: 7 * s, backgroundColor: C.woodDeep, transform: [{ rotate: '-3deg' }] }} />
                <View style={{ position: 'absolute', left: crow.x, top: crow.y, transform: [{ scaleX: -1 }] }}><Art xml={CROW} box={CROW_BOX} width={crowW} /></View>
              </>
            )}
            <View style={{ position: 'absolute', left: hogX, top: hogY }}><Hedgehog width={hog} mood="happy" /></View>
            {Array.from({ length: totalApples }, (_, i) => <Apple key={i} to={spot(i)} size={size} />)}
          </View>
        ) : null}
      </View>

      <View style={{ alignItems: 'center', paddingBottom: 24 * s, paddingTop: 14 * s }}>
        <Text style={{ fontFamily: F.bold, fontSize: 52 * s, lineHeight: 62 * s, color: C.milk }}>{`${task.a} ${task.plus ? '+' : '−'} ${task.b} = ${stage === 'done' ? task.answer : '?'}`}</Text>
        <View style={{ flexDirection: 'row', gap: 18 * s, marginTop: 10 * s }}>
          {task.options.map((n) => (
            <Press key={`${round}-${n}`} label={`Ответ ${n}`} quiet disabled={wrong.includes(n) || stage === 'done'} onPress={() => answer(n)}
              style={{ width: 88 * s, height: 88 * s, borderRadius: 44 * s, backgroundColor: stage === 'done' && n === task.answer ? C.sun : C.milk, opacity: wrong.includes(n) || (stage === 'done' && n !== task.answer) ? 0.35 : 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 48 * s, lineHeight: 58 * s, color: C.ink }}>{n}</Text>
            </Press>
          ))}
        </View>
      </View>
    </Frame>
  );
}
