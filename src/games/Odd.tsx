import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { buzz, note, sfx } from '../audio';
import { pick } from '../data/russian';
import { C, F } from '../theme';
import { useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { useTwins } from '../ui/Twins';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

/** В каждом ряду одна буква не такая: Ш Ш Щ Ш. Учит смотреть на мелкие отличия. */
export function Odd({ rows, onDone }: StepProps & { char: string; rows: { letters: string[]; odd: number }[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const mistakes = useRef(0);
  const twins = useTwins();

  const tap = (r: number, i: number) => {
    if (r !== at) return;
    if (i !== rows[r]!.odd) {
      mistakes.current++;
      setWrong([...wrong, `${r}-${i}`]);
      setMood('think');
      sfx('nope');
      const { letters, odd } = rows[r]!;
      setText(twins.explain(letters[i]!, letters[odd]!));
      return;
    }
    setAt(at + 1);
    setMood('happy');
    setText(null);
    buzz();
    note(at * 2 + 1);
    if (at + 1 < rows.length) return;
    setMood('joy');
    sfx('good');
    say(pick(SAY.cheer), { after: 500 });
    later(() => onDone(mistakes.current), 1600);
  };

  const gap = 10 * s;
  const cell = Math.min(82 * s, (Math.min(width, 560) - 64 - gap * 3) / 4);
  return (
    <Frame sky={C.pink} ground={C.leaf} mood={mood} text={text ?? SAY.odd} voice={[SAY.odd]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 * s }}>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', gap, padding: 12 * s, borderRadius: 34 * s, backgroundColor: r === at ? C.beet : 'rgba(179,34,95,0.28)' }}>
            {row.letters.map((l, i) => {
              const hit = r < at && i === row.odd;
              return (
                <Press key={i} label={`Ряд ${r + 1}, ${i + 1}: ${l}`} quiet disabled={r !== at || wrong.includes(`${r}-${i}`)} onPress={() => tap(r, i)}
                  style={{ width: cell, height: cell * 1.1, borderRadius: 22 * s, backgroundColor: hit ? C.sun : C.milk, opacity: r > at ? 0.5 : (r < at && !hit) || wrong.includes(`${r}-${i}`) ? 0.45 : 1, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.bold, fontSize: cell * 0.64, lineHeight: cell * 0.82, color: C.ink }}>{l}</Text>
                  {r === at && i === row.odd && (teach || mistakes.current > 1) ? <Hand size={cell * 0.75} style={{ right: -8, bottom: -cell * 0.3 }} /> : null}
                </Press>
              );
            })}
          </View>
        ))}
      </View>
      <View style={{ height: 90 * s }} />
      {twins.view}
    </Frame>
  );
}
