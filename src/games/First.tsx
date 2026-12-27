import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { buzz, sfx } from '../audio';
import type { PictureName } from '../art/pictures';
import { C, F } from '../theme';
import { Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Press } from '../ui/Press';
import { Hand } from '../ui/Hand';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

/** С какой буквы начинается слово? */
export function First({ char, word, options, onDone }: StepProps & { char: string; word: PictureName; options: string[] }) {
  const { s } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const [wrong, setWrong] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const busy = useRef(false);

  const answer = (c: string) => {
    if (busy.current) return;
    if (c !== char) {
      sfx('nope');
      setMood('think');
      setWrong([...wrong, c]);
      setText(`${SAY.itIs(c)}. ${SAY.listen}`);
      say([SAY.itIs(c), SAY.listen, word], { after: 250 });
      return;
    }
    busy.current = true;
    setDone(true);
    setText(SAY.starts(char));
    setMood('joy');
    buzz('success');
    sfx('good');
    say([word, SAY.starts(char)], { after: 450 });
    later(() => onDone(wrong.length), 2300);
  };

  const size = options.length > 3 ? 80 * s : 98 * s;
  return (
    <Frame sky={C.sun} ground={C.leaf} mood={mood} text={text ?? SAY.first} voice={[SAY.firstOf(word)]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 * s }}>
        <PopIn>
          <View accessibilityLabel={word} style={{ width: 230 * s, height: 230 * s, borderRadius: 115 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
            <Pic name={word} size={172 * s} />
          </View>
        </PopIn>
        <View style={{ height: 58 * s, justifyContent: 'center' }}>
          {done ? (
            <PopIn><Text style={{ fontFamily: F.bold, fontSize: 44 * s, lineHeight: 54 * s, color: C.ink }}><Text style={{ color: C.tomatoDeep }}>{char}</Text>{word.toUpperCase().slice(1)}</Text></PopIn>
          ) : (
            // Слово без первой буквы: показываем, что именно нарисовано
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * s }}>
              <View style={{ width: 46 * s, height: 50 * s, borderRadius: 14 * s, borderWidth: 4, borderStyle: 'dashed', borderColor: C.tomatoDeep }} />
              <Text style={{ fontFamily: F.bold, fontSize: 44 * s, lineHeight: 54 * s, color: C.ink }}>{word.toUpperCase().slice(1)}</Text>
            </View>
          )}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 * s, paddingBottom: 28 * s }}>
        {options.map((c) => (
          <Press key={c} label={`Буква ${c}`} quiet disabled={done || wrong.includes(c)} onPress={() => answer(c)}
            style={{ width: size, height: size, borderRadius: 26 * s, backgroundColor: done && c === char ? C.sun : C.milk, opacity: wrong.includes(c) || (done && c !== char) ? 0.3 : 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: size * 0.6, lineHeight: size * 0.75, color: C.ink }}>{c}</Text>
            {c === char && !done && (teach || wrong.length > 1) ? <Hand size={size * 0.7} style={{ right: -size * 0.14, bottom: -size * 0.26 }} /> : null}
          </Press>
        ))}
      </View>
    </Frame>
  );
}
