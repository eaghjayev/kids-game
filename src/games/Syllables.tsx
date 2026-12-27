import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import type { PictureName } from '../art/pictures';
import { buzz, note, sfx } from '../audio';
import { WORD } from '../data/words';
import { C, F } from '../theme';
import { Pic, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

const WAGONS = [C.tomato, C.skyDeep, C.leafDeep, C.plum];

/** Паровоз: собери слово из слогов-вагонов */
export function Syllables({ word, tiles, guide, gaps, onDone }: StepProps & { word: PictureName; tiles: string[]; guide?: boolean; gaps?: number[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const parts = WORD.get(word)!.syllables;
  const [used, setUsed] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const mistakes = useRef(0);
  // Какие вагоны заполняет ребёнок; остальные приезжают уже с буквами
  const holes = gaps ?? parts.map((_, i) => i);
  const step = used.length;
  const done = step === holes.length;
  const at = done ? parts.length : holes[step]!;

  const tap = (i: number) => {
    if (done || used.includes(i)) return;
    if (tiles[i] !== parts[at]) {
      mistakes.current++;
      setMisses(misses + 1);
      setMood('think');
      sfx('nope');
      say([tiles[i]!, SAY.listen, word], { after: 250 });
      return;
    }
    setUsed([...used, i]);
    setMisses(0);
    setMood('happy');
    buzz();
    note(step * 2);
    if (step + 1 < holes.length) return say(tiles[i]!, { after: 120 });
    setMood('joy');
    sfx('good');
    say([tiles[i]!, word], { after: 200 });
    later(() => onDone(mistakes.current), 1900);
  };

  const inner = Math.min(width, 640) - 24;
  const engine = 58 * s;
  const wagon = Math.min(112 * s, (inner - engine - 6 * s * parts.length) / parts.length);
  const font = (t: string) => Math.min(44 * s, (wagon / t.length) * 1.12);
  const wheel = (k: number) => <View key={k} style={{ width: 18 * s, height: 18 * s, borderRadius: 9 * s, backgroundColor: C.ink }} />;
  const hint = tiles.findIndex((t, i) => t === parts[at] && !used.includes(i));

  return (
    <Frame sky={C.sky} ground={C.leaf} mood={mood} text={gaps ? SAY.gap : SAY.train} voice={[gaps ? SAY.gap : SAY.train, word]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <PopIn style={{ width: 178 * s, height: 178 * s, borderRadius: 89 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
          <View accessibilityLabel={word}><Pic name={word} size={134 * s} /></View>
        </PopIn>
      </View>
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 * s }}>
          {parts.map((p, i) => {
            const ready = !holes.includes(i) || holes.indexOf(i) < step;
            return (
            <View key={i} style={{ width: wagon }}>
              <View style={{ height: 78 * s, borderRadius: 18 * s, borderWidth: ready ? 0 : 4, borderStyle: 'dashed', borderColor: i === at ? C.tomatoDeep : C.ink, backgroundColor: ready ? WAGONS[i % 4] : C.milk, alignItems: 'center', justifyContent: 'center' }}>
                {ready ? <PopIn from={-50 * s}><Text style={{ fontFamily: F.bold, fontSize: font(p), lineHeight: font(p) * 1.25, color: C.milk }}>{p}</Text></PopIn> : guide ? <Text style={{ fontFamily: F.bold, fontSize: font(p), lineHeight: font(p) * 1.25, color: C.ink, opacity: 0.24 }}>{p}</Text> : null}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: -6 * s }}>{[0, 1].map(wheel)}</View>
            </View>
            );
          })}
          <View style={{ width: engine }}>
            <View style={{ width: 18 * s, height: 26 * s, marginLeft: 30 * s, backgroundColor: C.ink, borderTopLeftRadius: 6, borderTopRightRadius: 6 }} />
            <View style={{ height: 62 * s, borderTopLeftRadius: 14 * s, borderTopRightRadius: 28 * s, borderBottomRightRadius: 10 * s, borderBottomLeftRadius: 6 * s, backgroundColor: C.sun, padding: 9 * s }}><View style={{ width: 18 * s, height: 20 * s, borderRadius: 5, backgroundColor: C.milk }} /></View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: -6 * s }}>{[0, 1].map(wheel)}</View>
          </View>
        </View>
        <View style={{ width: inner, height: 7 * s, borderRadius: 4, backgroundColor: C.woodDeep, marginTop: 2 }} />
      </View>
      <View style={{ minHeight: 210 * s, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 12 * s, paddingHorizontal: 14 }}>
        {tiles.map((t, i) => {
          const gone = used.includes(i);
          return (
            <Press key={i} label={`Слог ${t}`} quiet disabled={gone || done} onPress={() => tap(i)}
              style={{ minWidth: 100 * s, height: 76 * s, paddingHorizontal: 18 * s, borderRadius: 24 * s, backgroundColor: C.milk, opacity: gone ? 0.25 : 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 40 * s, lineHeight: 50 * s, color: C.ink }}>{t}</Text>
              {i === hint && (teach || misses > 1) ? <Hand size={56 * s} style={{ right: -8 * s, bottom: -24 * s }} /> : null}
            </Press>
          );
        })}
      </View>
    </Frame>
  );
}
