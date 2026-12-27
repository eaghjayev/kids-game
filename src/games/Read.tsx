import { useState } from 'react';
import { Text, View } from 'react-native';
import type { PictureName } from '../art/pictures';
import { buzz, sfx } from '../audio';
import { WORD } from '../data/words';
import { C, F } from '../theme';
import { Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

/** Прочитай и найди картинку. Слоги одного слова окрашены по очереди — так легче читать. */
export function Read({ text, answer, options, onDone }: StepProps & { text: string; answer: PictureName[]; options: PictureName[][] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const [wrong, setWrong] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text2, setText] = useState<string | null>(null);
  const many = answer.length > 1;

  const tap = (i: number) => {
    if (done) return;
    if (options[i]!.join() !== answer.join()) {
      sfx('nope');
      setMood('think');
      setWrong([...wrong, i]);
      const got = options[i]!;
      setText(many ? SAY.readAgain : `Это ${got[0]}. ${SAY.readWrong}`);
      say(many ? SAY.readAgain : [got[0]!, SAY.readWrong], { after: 250 });
      return;
    }
    setDone(true);
    setText(SAY.readDone);
    setMood('joy');
    sfx('good');
    say([...answer, SAY.readDone], { after: 450 });
    buzz('success');
    later(() => onDone(wrong.length), 1700);
  };

  const w = Math.min(width, 640) - 32;
  const card = many ? w : (w - 24 * s) / 3;
  const pic = many ? Math.min(78 * s, w / answer.length - 30) : card * 0.76;
  const size = many ? 32 * s : Math.min(66 * s, (w - 40) / (text.length * 0.74));
  return (
    <Frame sky={C.lime} ground={C.leaf} mood={mood} text={text2 ?? SAY.read} voice={[SAY.read]}>
      <View style={{ flex: many ? undefined : 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 18 * s }}>
        <PopIn style={{ backgroundColor: C.milk, borderRadius: 34 * s, paddingVertical: 20 * s, paddingHorizontal: 20 * s, maxWidth: w }}>
          <Text accessibilityLabel={`Надпись ${text}`} style={{ fontFamily: F.bold, fontSize: size, lineHeight: size * 1.28, color: C.ink, textAlign: 'center' }}>
            {many ? text : WORD.get(answer[0]!)!.syllables.map((p, i) => <Text key={i} style={{ color: i % 2 ? C.beet : C.ink }}>{p}</Text>)}
          </Text>
        </PopIn>
      </View>
      <View style={{ flex: many ? 1 : undefined, flexDirection: many ? 'column' : 'row', justifyContent: 'center', alignItems: 'center', gap: 12 * s, paddingBottom: (many ? 20 : 46) * s }}>
        {options.map((o, i) => {
          const right = o.join() === answer.join();
          return (
            <Press key={i} label={`Картинка ${o.join(', ')}`} quiet disabled={done || wrong.includes(i)} onPress={() => tap(i)}
              style={{ width: card, height: many ? pic + 26 * s : card * 1.12, borderRadius: 28 * s, backgroundColor: done && right ? C.sun : C.milk, opacity: wrong.includes(i) || (done && !right) ? 0.35 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
              {o.map((n) => <Pic key={n} name={n} size={pic} />)}
              {right && !done && (teach || wrong.length > 1) ? <Hand size={62 * s} style={{ right: 4 * s, bottom: -26 * s }} /> : null}
            </Press>
          );
        })}
      </View>
    </Frame>
  );
}
