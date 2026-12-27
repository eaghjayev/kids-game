import { useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { buzz, note, say, sfx } from '../audio';
import { GLYPHS } from '../data/letters';
import { praise, shuffle } from '../data/russian';
import { C, F } from '../theme';
import { Pic, useLater, type Mood } from '../ui/Art';
import { Frame, type StepProps } from '../ui/Frame';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';

const VINES = [C.leafDeep, C.beet, C.tomato];

/** Соедини букву с картинкой: между ними вырастает лоза. */
export function Pairs({ chars, onDone }: StepProps & { chars: string[] }) {
  const { s, width } = useScale();
  const later = useLater();
  const left = useMemo(() => shuffle(chars), [chars]);
  const right = useMemo(() => {
    const r = shuffle(chars);
    // Чтобы ответы не стояли прямо напротив букв
    return r.every((c, i) => c === left[i]) ? [...r.slice(1), r[0]!] : r;
  }, [chars, left]);
  const [chosen, setChosen] = useState<{ side: 'left' | 'right'; char: string } | null>(null);
  const [found, setFound] = useState<string[]>([]);
  const [mood, setMood] = useState<Mood>('happy');
  const mistakes = useRef(0);

  const tap = (side: 'left' | 'right', char: string) => {
    const g = GLYPHS.get(char)!;
    if (!chosen || chosen.side === side) {
      setChosen({ side, char });
      sfx('pop');
      say(side === 'left' ? g.name : g.word);
      return;
    }
    setChosen(null);
    if (chosen.char !== char) {
      mistakes.current++;
      sfx('nope');
      setMood('think');
      const word = side === 'right' ? g : GLYPHS.get(chosen.char)!;
      say(`${word.word} начинается с буквы ${word.name}`);
      return;
    }
    const next = [...found, char];
    setFound(next);
    setMood('happy');
    note(next.length * 2 - 1);
    buzz();
    if (next.length < chars.length) return say(`${g.name}. ${g.word}`);
    setMood('joy');
    sfx('good');
    say(`${g.name}. ${g.word}. ${praise()}`);
    later(() => onDone(mistakes.current), 2300);
  };

  const card = 112 * s;
  const row = card + 20 * s;
  const w = Math.min(width - 48, 460);
  const tile = (side: 'left' | 'right', char: string) => {
    const on = chosen?.side === side && chosen.char === char;
    const ready = found.includes(char);
    return (
      <Press key={char} label={side === 'left' ? `Буква ${char}` : `Картинка ${GLYPHS.get(char)!.word}`} quiet disabled={ready} onPress={() => tap(side, char)}
        style={{ width: card, height: card, borderRadius: side === 'left' ? 30 * s : card / 2, marginBottom: 20 * s, backgroundColor: on ? C.sun : C.milk, borderWidth: 5, borderColor: ready ? VINES[found.indexOf(char)]! : on ? C.ink : C.milk, alignItems: 'center', justifyContent: 'center' }}>
        {side === 'left' ? <Text style={{ fontFamily: F.bold, fontSize: 64 * s, lineHeight: 80 * s, color: C.ink }}>{char}</Text> : <Pic name={GLYPHS.get(char)!.picture!} size={78 * s} />}
      </Press>
    );
  };

  return (
    <Frame sky={C.teal} ground={C.leaf} mood={mood} sayKey={chars.join('')} text="Соедини букву и картинку">
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: w, height: row * 3, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Svg width={w} height={row * 3} style={{ position: 'absolute', pointerEvents: 'none' }}>
            {found.map((c, i) => {
              const y1 = left.indexOf(c) * row + card / 2;
              const y2 = right.indexOf(c) * row + card / 2;
              return <Path key={c} d={`M${card} ${y1}C${w / 2} ${y1} ${w / 2} ${y2} ${w - card} ${y2}`} stroke={VINES[i]} strokeWidth={9 * s} strokeLinecap="round" fill="none" />;
            })}
          </Svg>
          <View>{left.map((c) => tile('left', c))}</View>
          <View>{right.map((c) => tile('right', c))}</View>
        </View>
      </View>
    </Frame>
  );
}
