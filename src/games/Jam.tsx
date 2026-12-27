import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { berry, JAR_BACK, JAR_FRONT, JAR_LID } from '../art/characters';
import { buzz, note, sfx } from '../audio';
import { count, pick } from '../data/russian';
import { C, F } from '../theme';
import { Art, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';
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
  const { teach } = useLesson();
  const jam = JAMS[kind]!;
  const pile = Math.min(goal + 3, 12);

  const [inJar, setInJar] = useState<number[]>([]);
  const [closed, setClosed] = useState(false);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);

  const next = Array.from({ length: pile }, (_, i) => i).find((i) => !inJar.includes(i));
  const art = berry(jam.color, jam.shade);

  const tell = (t: string) => {
    setText(t);
  };

  const add = (i: number) => {
    const n = inJar.length + 1;
    setInJar([...inJar, i]);
    setMood('happy');
    setText(null);
    note(n - 1);
    say(String(n));
  };
  const back = (i: number) => {
    setInJar(inJar.filter((x) => x !== i));
    setText(null);
    sfx('pop');
  };
  const close = () => {
    const n = inJar.length;
    if (n !== goal) {
      mistakes.current++;
      sfx('nope');
      setMood('think');
      const more = n < goal ? SAY.jamMore : SAY.jamLess;
      tell(`${SAY.jamHave(n)}. ${more}`);
      say([SAY.jamHave(n), more], { after: 250 });
      return;
    }
    buzz('success');
    sfx('good');
    setClosed(true);
    setMood('joy');
    const cheer = pick(SAY.cheer);
    tell(`${count(n, 'ягода', 'ягоды', 'ягод')}. ${cheer}`);
    say([SAY.jamHave(n), cheer], { after: 450 });
    later(() => onDone(mistakes.current), 2200);
  };

  const u = 1.18 * s; // точка банки → точка экрана
  const b = 40 * u;

  return (
    <Frame sky={C.pink} ground={C.wood} mood={mood} text={text ?? SAY.jam(goal)} voice={[SAY.jam(goal)]}>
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
            {/* Сколько ягод уже внутри: растёт с каждым касанием */}
            {inJar.length ? (
              <PopIn key={inJar.length} style={{ position: 'absolute', right: -26 * u, top: 96 * u, width: 58 * u, height: 58 * u, borderRadius: 29 * u, backgroundColor: inJar.length === goal ? C.leaf : C.milk, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <Text style={{ fontFamily: F.bold, fontSize: 34 * u, lineHeight: 42 * u, color: inJar.length === goal ? C.milk : C.ink }}>{inJar.length}</Text>
              </PopIn>
            ) : null}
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
                  <Press label="Ягода" quiet disabled={closed} onPress={() => add(i)}>
                    <Art xml={art} width={48 * s} />
                    {teach && inJar.length < goal && i === next ? <Hand size={46 * s} style={{ right: -14 * s, bottom: -20 * s }} /> : null}
                  </Press>
                )}
              </View>
            );
          })}
        </View>
      </View>
      <View style={{ alignItems: 'center', paddingTop: 14 * s, paddingBottom: 22 * s }}>
        <BigButton title="Закрыть банку" onPress={close} disabled={closed || inJar.length === 0} />
        {teach && inJar.length === goal && !closed ? <Hand size={52 * s} style={{ right: '26%', bottom: 0 }} /> : null}
      </View>
    </Frame>
  );
}
