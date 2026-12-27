import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { berry, JAR_BACK, JAR_FRONT, JAR_LID } from '../art/characters';
import { buzz, note, say, sfx } from '../audio';
import { count, NUMBER_WORDS, praise } from '../data/russian';
import { C, F } from '../theme';
import { Art, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, type StepProps } from '../ui/Frame';
import { useScale } from '../ui/scale';
import { BigButton, Press } from '../ui/Press';

const JAMS = [
  { name: 'Вишнёвое', color: C.beet, shade: '#8A1546' },
  { name: 'Черничное', color: '#5B6BD6', shade: '#3C489E' },
  { name: 'Клубничное', color: C.tomato, shade: C.tomatoDeep },
  { name: 'Ежевичное', color: C.plum, shade: '#4B2A78' },
  { name: 'Абрикосовое', color: '#FF9A2E', shade: '#E0761A' },
];

/** Отсчитай столько ягод, сколько на этикетке */
export function Jam({ goal, jam: kind, onDone }: StepProps & { goal: number; jam: number }) {
  const { s } = useScale();
  const later = useLater();
  const mistakes = useRef(0);
  const jam = JAMS[kind]!;
  const pile = Math.min(goal + 3, 12);

  const [inJar, setInJar] = useState<number[]>([]);
  const [closed, setClosed] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);

  const art = berry(jam.color, jam.shade);
  const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);

  const tell = (t: string) => {
    setText(t);
    say(t);
  };

  const add = (i: number) => {
    const n = inJar.length + 1;
    setInJar([...inJar, i]);
    setMood('happy');
    setText(null);
    note(n - 1);
    say(cap(NUMBER_WORDS[n]!));
  };
  const back = (i: number) => {
    setInJar(inJar.filter((x) => x !== i));
    setText(null);
    sfx('pop');
    say(cap(NUMBER_WORDS[inJar.length - 1]!));
  };
  const close = () => {
    const n = inJar.length;
    if (n !== goal) {
      mistakes.current++;
      sfx('nope');
      setMood('think');
      tell(`Тут ${count(n, 'ягода', 'ягоды', 'ягод')}. ${n < goal ? 'Нужно ещё!' : 'Многовато!'}`);
      return;
    }
    buzz('success');
    sfx('good');
    setClosed(true);
    setMood('joy');
    tell(`${count(n, 'ягода', 'ягоды', 'ягод')}. ${praise()}`);
    later(() => onDone(mistakes.current), 2200);
  };

  const u = 1.18 * s; // точка банки → точка экрана
  const b = 40 * u;

  return (
    <Frame sky={C.pink} ground={C.wood} mood={mood} sayKey={goal} text={text ?? `Положи в банку ${count(goal, 'ягоду', 'ягоды', 'ягод')}`}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <PopIn from={-60}>
          <View style={{ width: 200 * u, height: 230 * u }}>
            <Art xml={JAR_BACK} box="0 0 200 230" width={200 * u} style={{ position: 'absolute' }} />
            <View style={{ position: 'absolute', left: 20 * u, right: 20 * u, bottom: 8 * u, flexDirection: 'row', flexWrap: 'wrap-reverse' }}>
              {inJar.map((i) => (
                <PopIn key={i} from={-150 * u}>
                  <Press label="Достать ягоду" quiet disabled={closed} onPress={() => back(i)}><Art xml={art} width={b} /></Press>
                </PopIn>
              ))}
            </View>
            <Art xml={JAR_FRONT} box="0 0 200 230" width={200 * u} style={{ position: 'absolute', opacity: 0.6 }} />
            <View style={{ position: 'absolute', top: 50 * u, left: 50 * u, right: 50 * u, height: 48 * u, borderRadius: 12 * u, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-2deg' }], pointerEvents: 'none' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 38 * u, lineHeight: 46 * u, color: C.ink }}>{goal}</Text>
            </View>
            {closed ? <PopIn from={-90 * u} style={{ position: 'absolute', top: -6 * u }}><Art xml={JAR_LID} box="0 0 200 50" width={200 * u} /></PopIn> : null}
          </View>
        </PopIn>
        <Text style={{ fontFamily: F.bold, fontSize: 20 * s, color: C.ink, marginTop: 8 * s }}>{jam.name} варенье</Text>
      </View>

      <View style={{ paddingHorizontal: 18, alignItems: 'center' }}>
        <View style={{ backgroundColor: C.woodDeep, borderRadius: 26 * s, padding: 10 * s, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: '100%', maxWidth: 400 * s, minHeight: 128 * s }}>
          {Array.from({ length: pile }, (_, i) => {
            const gone = inJar.includes(i);
            return (
              <View key={i} style={{ width: 54 * s, height: 54 * s, alignItems: 'center', justifyContent: 'center' }}>
                {gone ? <View style={{ width: 16 * s, height: 8 * s, borderRadius: 8, backgroundColor: C.ink, opacity: 0.25 }} /> : (
                  <Press label="Ягода" quiet disabled={closed} onPress={() => add(i)}><Art xml={art} width={48 * s} /></Press>
                )}
              </View>
            );
          })}
        </View>
      </View>
      <View style={{ alignItems: 'center', paddingTop: 14 * s, paddingBottom: 22 * s }}>
        <BigButton title="Закрыть банку" onPress={close} disabled={closed || inJar.length === 0} />
      </View>
    </Frame>
  );
}
