import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import type { PictureName } from '../art/pictures';
import { buzz, note, sfx } from '../audio';
import { C, F } from '../theme';
import { Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { useTwins } from '../ui/Twins';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

/** Найди букву внутри слова: в начале, в середине или в конце. Если их несколько — все. */
export function Find({ char, word, onDone }: StepProps & { char: string; word: PictureName }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const letters = [...word.toUpperCase()];
  const total = letters.filter((l) => l === char).length;
  const [found, setFound] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const mistakes = useRef(0);
  const twins = useTwins();
  const done = found.length === total;
  const task = total > 1 ? SAY.findAll(char) : SAY.find(char);

  const tap = (i: number) => {
    if (done || found.includes(i)) return;
    if (letters[i] !== char) {
      mistakes.current++;
      sfx('nope');
      setWrong(i);
      setMood('think');
      setText(twins.explain(letters[i]!, char));
      return;
    }
    const next = [...found, i];
    setFound(next);
    setWrong(null);
    setText(null);
    buzz();
    note(next.length * 2);
    if (next.length < total) return setMood('happy');
    setMood('joy');
    sfx('good');
    // Одна буква — называем её место, несколько — саму букву
    const at = letters.indexOf(char);
    const praise = total > 1 ? SAY.knows(char) : SAY.at[at === 0 ? 'start' : at === letters.length - 1 ? 'end' : 'middle'](char);
    setText(praise);
    say([word, praise], { after: 450 });
    later(() => onDone(mistakes.current), 1700);
  };

  const gap = 6 * s;
  const tile = Math.min(76 * s, (Math.min(width, 680) - 28 - gap * (letters.length - 1)) / letters.length);
  const target = letters.findIndex((l, i) => l === char && !found.includes(i));
  return (
    <Frame sky={C.pink} ground={C.leaf} mood={mood} text={text ?? task} voice={[task, word]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 34 * s }}>
        <PopIn style={{ flexDirection: 'row', alignItems: 'center', gap: 18 * s }}>
          <View style={{ width: 92 * s, height: 92 * s, borderRadius: 28 * s, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.bold, fontSize: 60 * s, lineHeight: 74 * s, color: C.tomatoDeep }}>{char}</Text>
          </View>
          <View accessibilityLabel={word} style={{ width: 200 * s, height: 200 * s, borderRadius: 100 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
            <Pic name={word} size={148 * s} />
          </View>
        </PopIn>
        <View style={{ flexDirection: 'row', gap }}>
          {letters.map((l, i) => {
            const on = found.includes(i);
            return (
              <Press key={i} label={`${i + 1}: ${l}`} quiet disabled={on} onPress={() => tap(i)}
                style={{ width: tile, height: Math.max(tile * 1.2, 62 * s), borderRadius: tile * 0.28, backgroundColor: on ? C.leafDeep : C.milk, opacity: wrong === i ? 0.45 : 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.bold, fontSize: tile * 0.66, lineHeight: tile * 0.84, color: on ? C.sun : C.ink }}>{l}</Text>
                {i === target && (teach || mistakes.current > 1) ? <Hand size={Math.max(tile * 0.8, 44 * s)} style={{ left: tile * 0.35, bottom: -tile * 0.6 }} /> : null}
              </Press>
            );
          })}
        </View>
        {/* Рельс под словом: светится вагон, где нашлась буква — начало, середина или конец */}
        <View style={{ flexDirection: 'row', gap: 10 * s }}>
          {['Начало', 'Середина', 'Конец'].map((name, k) => {
            const lit = found.some((i) => (k === 0 ? i === 0 : k === 2 ? i === letters.length - 1 : i > 0 && i < letters.length - 1));
            return (
              <View key={name} style={{ minWidth: 92 * s, paddingHorizontal: 12 * s, height: 38 * s, borderRadius: 19 * s, backgroundColor: lit ? C.leafDeep : 'rgba(255,247,236,0.55)', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.bold, fontSize: 17 * s, lineHeight: 22 * s, color: lit ? C.sun : C.ink }}>{name}</Text>
              </View>
            );
          })}
        </View>
      </View>
      <View style={{ height: 96 * s }} />
      {twins.view}
    </Frame>
  );
}
