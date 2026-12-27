import { useState } from 'react';
import { Text, View } from 'react-native';
import { berry } from '../art/characters';
import { buzz, sfx } from '../audio';
import { pick } from '../data/russian';
import { C, F } from '../theme';
import { Art, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

/** Какое число пропало с забора? Пока числа маленькие, под каждым столько же ягод. */
export function Row({ numbers, hole, options, onDone }: StepProps & { numbers: number[]; hole: number; options: number[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const answer = numbers[hole]!;
  const [wrong, setWrong] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const [lit, setLit] = useState(-1);
  const small = Math.max(...numbers) <= 10;

  const tap = (n: number) => {
    if (done) return;
    if (n !== answer) {
      sfx('nope');
      setMood('think');
      setWrong([...wrong, n]);
      setText(hole ? SAY.rowWrong : SAY.rowFirst);
      // Считаем вслух до пустой доски, доски подсвечиваются по очереди
      say(hole ? [SAY.rowWrong, ...numbers.slice(0, hole).map(String)] : SAY.rowFirst, { after: 250, onPart: (i) => setLit(i - 1) });
      return;
    }
    setDone(true);
    setText(null);
    setLit(-1);
    setMood('joy');
    sfx('good');
    say([String(answer), pick(SAY.cheer)], { after: 400 });
    buzz('success');
    later(() => onDone(wrong.length), 1700);
  };

  const gap = 8 * s;
  const board = Math.min(96 * s, (Math.min(width, 620) - 32 - gap * (numbers.length - 1)) / numbers.length);
  return (
    <Frame sky={C.sky} ground={C.leaf} mood={mood} text={text ?? SAY.row} voice={[SAY.row]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View>
          <View style={{ position: 'absolute', left: -14 * s, right: -14 * s, top: board * 1.35, height: 18 * s, borderRadius: 9 * s, backgroundColor: C.woodDeep }} />
          <View style={{ flexDirection: 'row', gap }}>
            {numbers.map((n, i) => {
              const open = i === hole && !done;
              return (
                <View key={i} style={{ width: board, height: board * 1.8, borderTopLeftRadius: board * 0.5, borderTopRightRadius: board * 0.5, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: open ? C.milk : lit === i ? C.tomato : C.wood, borderWidth: open ? 4 : 0, borderStyle: 'dashed', borderColor: C.tomatoDeep, alignItems: 'center', paddingTop: board * 0.36 }}>
                  {open ? null : <PopIn><Text style={{ fontFamily: F.bold, fontSize: board * (n > 99 ? 0.42 : 0.56), lineHeight: board * 0.72, color: i === hole ? C.sun : C.milk }}>{n}</Text></PopIn>}
                </View>
              );
            })}
          </View>
          {small ? (
            <View style={{ flexDirection: 'row', gap, marginTop: 14 * s }}>
              {numbers.map((n, i) => (
                <View key={i} style={{ width: board, minHeight: board * 1.1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'flex-start' }}>
                  {i === hole && !done ? null : Array.from({ length: n }, (_, k) => <Art key={k} xml={berry(C.tomato, C.tomatoDeep)} width={board / 3.4} />)}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 * s, paddingBottom: 30 * s }}>
        {options.map((n) => (
          <Press key={n} label={`Ответ ${n}`} quiet disabled={done || wrong.includes(n)} onPress={() => tap(n)}
            style={{ width: 96 * s, height: 96 * s, borderRadius: 48 * s, backgroundColor: done && n === answer ? C.sun : C.milk, opacity: wrong.includes(n) || (done && n !== answer) ? 0.35 : 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: (n > 99 ? 38 : 48) * s, lineHeight: 60 * s, color: C.ink }}>{n}</Text>
            {n === answer && !done && (teach || wrong.length > 1) ? <Hand size={62 * s} style={{ right: -10 * s, bottom: -26 * s }} /> : null}
          </Press>
        ))}
      </View>
    </Frame>
  );
}
