import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { buzz, note, sfx } from '../audio';
import { C, F, LETTER_FONTS } from '../theme';
import { PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { useTwins } from '../ui/Twins';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

const TILT = [-7, 5, -4, 6, -5, 4, -6, 7, -3];

/** Одна и та же буква выглядит по-разному: найди все четыре */
export function Fonts({ char, cells, onDone }: StepProps & { char: string; cells: { char: string; font: number }[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const [found, setFound] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const mistakes = useRef(0);
  const twins = useTwins();
  const total = cells.filter((x) => x.char === char).length;
  const done = found.length === total;

  const tap = (i: number) => {
    if (done || found.includes(i)) return;
    if (cells[i]!.char !== char) {
      mistakes.current++;
      setWrong([...wrong, i]);
      setMood('think');
      sfx('nope');
      setText(twins.explain(cells[i]!.char, char));
      return;
    }
    const next = [...found, i];
    setFound(next);
    setMood('happy');
    setText(null);
    buzz();
    note(next.length);
    if (next.length < total) return;
    setText(SAY.knows(char));
    setMood('joy');
    sfx('good');
    say(SAY.knows(char), { after: 500 });
    later(() => onDone(mistakes.current), 1600);
  };

  const gap = 12 * s;
  const cell = Math.min(108 * s, (Math.min(width, 560) - 36 - gap * 2) / 3);
  const hint = cells.findIndex((x, i) => x.char === char && !found.includes(i));
  return (
    <Frame sky={C.teal} ground={C.leaf} mood={mood} text={text ?? SAY.findAll(char)} voice={[SAY.findAll(char)]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 * s }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 * s }}>
          <View style={{ width: 84 * s, height: 84 * s, borderRadius: 26 * s, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: 56 * s, lineHeight: 69 * s, color: C.tomatoDeep }}>{char}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 * s }}>
            {Array.from({ length: total }, (_, i) => <View key={i} style={{ width: 22 * s, height: 22 * s, borderRadius: 11 * s, backgroundColor: i < found.length ? C.sun : C.milk, opacity: i < found.length ? 1 : 0.5 }} />)}
          </View>
        </View>
        <View style={{ width: cell * 3 + gap * 2 + 2, flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {cells.map((x, i) => {
            const on = found.includes(i);
            return (
              <PopIn key={i} delay={i * 35}>
                <Press label={`Клетка ${i + 1}: ${x.char}`} quiet disabled={on || done || wrong.includes(i)} onPress={() => tap(i)}
                  style={{ width: cell, height: cell, borderRadius: 28 * s, backgroundColor: on ? C.sun : C.milk, opacity: wrong.includes(i) ? 0.35 : 1, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: LETTER_FONTS[x.font], fontSize: cell * 0.6, lineHeight: cell * 0.86, color: C.ink, transform: [{ rotate: `${TILT[i % 9]}deg` }] }}>{x.char}</Text>
                  {i === hint && (teach || mistakes.current > 1) ? <Hand size={cell * 0.6} style={{ right: -4, bottom: -cell * 0.18 }} /> : null}
                </Press>
              </PopIn>
            );
          })}
        </View>
      </View>
      <View style={{ height: 90 * s }} />
      {twins.view}
    </Frame>
  );
}
