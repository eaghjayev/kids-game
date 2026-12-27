import { useState, useRef } from 'react';
import { View } from 'react-native';
import type { PictureName } from '../art/pictures';
import { buzz, note, sfx } from '../audio';
import { C } from '../theme';
import { Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

/** Узор на заборе: рисунки повторяются по правилу, нужно найти, что будет дальше. */
export function Pattern({ items, holes, options, onDone }: StepProps & { items: PictureName[]; holes: number; options: PictureName[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const first = items.length - holes;
  const [filled, setFilled] = useState(0);
  const [wrong, setWrong] = useState<PictureName[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const [lit, setLit] = useState(-1);
  const mistakes = useRef(0);
  const at = first + filled;
  const done = filled === holes;

  const tap = (name: PictureName) => {
    if (done) return;
    if (name !== items[at]) {
      mistakes.current++;
      setWrong([...wrong, name]);
      setMood('think');
      sfx('nope');
      setText(SAY.patternWrong);
      // Ёжик проговаривает узор, доски загораются по очереди: ритм слышно и видно
      say([SAY.patternWrong, ...items.slice(0, at)], { after: 250, onPart: (i) => setLit(i - 1) });
      return;
    }
    setLit(-1);
    setWrong([]);
    setText(null);
    setFilled(filled + 1);
    setMood('happy');
    buzz();
    note(filled * 2 + 1);
    if (filled + 1 < holes) return say(name);
    setMood('joy');
    setText(SAY.patternEnd);
    sfx('good');
    say([name, SAY.patternEnd], { after: 150 });
    later(() => onDone(mistakes.current), 2000);
  };

  const gap = 4 * s;
  const board = Math.min(78 * s, (Math.min(width, 640) - 20 - gap * (items.length - 1)) / items.length);
  const tall = Math.min(board * 2.6, 150 * s);
  const choice = 100 * s;
  return (
    <Frame sky={C.sky} ground={C.leaf} mood={mood} text={text ?? SAY.pattern} voice={[SAY.pattern]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View>
          {[0.42, 0.78].map((y) => <View key={y} style={{ position: 'absolute', left: -8, right: -8, top: tall * y, height: 14 * s, borderRadius: 7 * s, backgroundColor: C.woodDeep }} />)}
          <View style={{ flexDirection: 'row', gap }}>
            {items.map((name, i) => {
              const open = i >= at;
              const on = lit === i || (done && i >= first);
              return (
                <View key={i} accessibilityLabel={open ? 'Пустая доска' : `Доска ${name}`} style={{ width: board, height: tall, borderTopLeftRadius: board / 2, borderTopRightRadius: board / 2, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: open ? C.milk : on ? C.sun : C.wood, borderWidth: open ? 4 : 0, borderStyle: 'dashed', borderColor: i === at ? C.tomatoDeep : C.woodDeep, alignItems: 'center', paddingTop: open ? 0 : board * 0.12, transform: [{ translateY: on ? -8 * s : 0 }] }}>
                  {open ? null : <PopIn style={{ width: board * 0.9, height: board * 0.9, borderRadius: board, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}><Pic name={name} size={board * 0.7} /></PopIn>}
                </View>
              );
            })}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14 * s, paddingBottom: 34 * s }}>
        {options.map((name) => (
          <Press key={name} label={`Рисунок ${name}`} quiet disabled={done || wrong.includes(name)} onPress={() => tap(name)}
            style={{ width: choice, height: choice, borderRadius: choice / 2, backgroundColor: C.milk, opacity: wrong.includes(name) ? 0.35 : 1, alignItems: 'center', justifyContent: 'center' }}>
            <Pic name={name} size={choice * 0.7} />
            {name === items[at] && (teach || wrong.length > 0) && lit < 0 ? <Hand size={62 * s} style={{ right: -12 * s, bottom: -24 * s }} /> : null}
          </Press>
        ))}
      </View>
    </Frame>
  );
}
