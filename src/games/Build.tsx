import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { buzz, note, sfx } from '../audio';
import { centerOf, difference, partAt, partsOf, SAME, type Part, type PartRef } from '../data/parts';
import { isDot, toPath } from '../data/strokes';
import { C, F } from '../theme';
import { PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';
import { RATIO, VIEW } from '../ui/Vine';

const COLORS = [C.tomato, C.skyDeep, C.sunDeep, C.leaf, C.plum, C.beet];
const Lines = ({ part, color, w = 17 }: { part: Part; color: string; w?: number }) => (
  <>{part.lines.map((l, i) => <Path key={i} d={toPath(l)} fill="none" stroke={color} strokeWidth={isDot(l) ? w * 0.9 : w} strokeLinecap="round" strokeLinejoin="round" />)}</>
);

/** Собери букву из палочек и дуг. Две детали лишние. */
export function Build({ char, tiles, onDone }: StepProps & { char: string; tiles: PartRef[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const parts = partsOf(char);
  /** Какая плитка встала на какое место */
  const [placed, setPlaced] = useState<{ tile: number; part: number }[]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const [h, setH] = useState(0);
  const mistakes = useRef(0);
  const done = placed.length === parts.length;

  /** Место для плитки: своя деталь или такая же по форме */
  const placeFor = (i: number) => parts.findIndex((p, k) => !placed.some((x) => x.part === k) && difference(p, partAt(tiles[i]!)) < SAME);
  const tap = (i: number) => {
    if (done || placed.some((x) => x.tile === i)) return;
    const part = placeFor(i);
    if (part < 0) {
      mistakes.current++;
      setWrong([...wrong, i]);
      setMood('think');
      sfx('nope');
      setText(SAY.buildWrong);
      say(SAY.buildWrong, { after: 250 });
      return;
    }
    const next = [...placed, { tile: i, part }];
    setPlaced(next);
    setText(null);
    setMood('happy');
    buzz();
    note(next.length * 2 - 1);
    if (next.length < parts.length) return;
    setMood('joy');
    sfx('good');
    say(SAY.wrote(char), { after: 450 });
    later(() => onDone(mistakes.current), 1700);
  };

  const field = Math.min(h / RATIO - 8, width * 0.62, 330 * s);
  const cols = tiles.length > 5 ? Math.ceil(tiles.length / 2) : tiles.length;
  const tile = Math.min(84 * s, (Math.min(width, 560) - 32 - 10 * (cols - 1)) / cols);
  const outline = teach || mistakes.current > 1;
  const hint = tiles.findIndex((_, i) => !placed.some((x) => x.tile === i) && placeFor(i) >= 0);
  return (
    <Frame sky={C.sun} ground={C.wood} mood={mood} text={done ? SAY.wrote(char) : text ?? SAY.build(char)} voice={[SAY.build(char)]}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 10 * s }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        {h ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 * s }}>
            <View style={{ backgroundColor: C.milk, borderRadius: 36 * s, padding: 4 }}>
              <Svg width={field} height={field * RATIO} viewBox={VIEW}>
                {outline ? parts.map((p, i) => <Lines key={i} part={p} color="#EBDDD0" w={19} />) : null}
                {placed.map((x) => <Lines key={x.part} part={parts[x.part]!} color={done ? C.leaf : COLORS[x.tile % COLORS.length]!} />)}
              </Svg>
            </View>
            {/* Образец */}
            <View style={{ width: 66 * s, height: 74 * s, borderRadius: 20 * s, backgroundColor: C.soil, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 46 * s, lineHeight: 57 * s, color: C.milk }}>{char}</Text>
            </View>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingTop: 16 * s, paddingBottom: 24 * s, paddingHorizontal: 16 }}>
        {tiles.map((r, i) => {
          const part = partAt(r);
          const c = centerOf(part);
          const gone = placed.some((x) => x.tile === i);
          return (
            <PopIn key={i} delay={i * 40}>
              <Press label={`Деталь ${i + 1}`} quiet disabled={gone || done || wrong.includes(i)} onPress={() => tap(i)}
                style={{ width: tile, height: tile * 1.14, borderRadius: 22 * s, backgroundColor: C.milk, opacity: gone ? 0.25 : wrong.includes(i) ? 0.4 : 1, alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={tile * 0.84} height={tile * 0.97} viewBox={`${c.x - 58} ${c.y - 67} 116 134`} style={{ pointerEvents: 'none' }}>{gone ? null : <Lines part={part} color={COLORS[i % COLORS.length]!} />}</Svg>
                {i === hint && !done && (teach || mistakes.current > 1) ? <Hand size={tile * 0.7} style={{ right: -6, bottom: -tile * 0.2 }} /> : null}
              </Press>
            </PopIn>
          );
        })}
      </View>
    </Frame>
  );
}
