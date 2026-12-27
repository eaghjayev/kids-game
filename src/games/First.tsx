import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { buzz, say, sfx } from '../audio';
import { GLYPHS } from '../data/letters';
import { praise } from '../data/russian';
import { C, F } from '../theme';
import { Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, type StepProps } from '../ui/Frame';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';

/** С какой буквы начинается слово? */
export function First({ char, options, onDone }: StepProps & { char: string; options: string[] }) {
  const { s } = useScale();
  const later = useLater();
  const { word, picture } = GLYPHS.get(char)!;
  const [wrong, setWrong] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const busy = useRef(false);

  const answer = (c: string) => {
    if (busy.current) return;
    if (c !== char) {
      sfx('nope');
      setMood('think');
      setWrong([...wrong, c]);
      say(`Это ${GLYPHS.get(c)!.name}. Послушай: ${word}`);
      return;
    }
    busy.current = true;
    setDone(true);
    setMood('joy');
    buzz('success');
    sfx('good');
    say(`${GLYPHS.get(char)!.name}. ${word}. ${praise()}`);
    later(() => onDone(wrong.length), 2300);
  };

  const size = options.length > 3 ? 80 * s : 98 * s;
  return (
    <Frame sky={C.sun} ground={C.leaf} mood={mood} sayKey={char} text="С какой буквы начинается слово?" voice={`${word}. С какой буквы начинается слово ${word}?`}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 * s }}>
        <PopIn>
          <Press label={word} quiet onPress={() => say(word)} style={{ width: 230 * s, height: 230 * s, borderRadius: 115 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
            <Pic name={picture!} size={172 * s} />
          </Press>
        </PopIn>
        <View style={{ height: 58 * s, justifyContent: 'center' }}>
          {done ? (
            <PopIn><Text style={{ fontFamily: F.bold, fontSize: 44 * s, lineHeight: 54 * s, color: C.ink }}><Text style={{ color: C.tomatoDeep }}>{char}</Text>{word.toUpperCase().slice(1)}</Text></PopIn>
          ) : (
            // Точка на каждую букву: видно, какое слово длинное
            <View style={{ flexDirection: 'row', gap: 10 * s }}>{[...word].map((_, i) => <View key={i} style={{ width: (i ? 14 : 24) * s, height: (i ? 14 : 24) * s, borderRadius: 12 * s, alignSelf: 'center', backgroundColor: i ? C.ink : C.tomato }} />)}</View>
          )}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 * s, paddingBottom: 28 * s }}>
        {options.map((c) => (
          <Press key={c} label={`Буква ${c}`} quiet disabled={done || wrong.includes(c)} onPress={() => answer(c)}
            style={{ width: size, height: size, borderRadius: 26 * s, backgroundColor: done && c === char ? C.sun : C.milk, opacity: wrong.includes(c) || (done && c !== char) ? 0.3 : 1, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: size * 0.6, lineHeight: size * 0.75, color: C.ink }}>{c}</Text>
          </Press>
        ))}
      </View>
    </Frame>
  );
}
