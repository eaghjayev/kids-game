import { useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { buzz, note, sfx } from '../audio';
import { advance, isDot, toPath, type Pt } from '../data/strokes';
import { C, F } from '../theme';
import { useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';
import { RATIO, strokesOf, Vine, VIEW } from '../ui/Vine';

/** Без дорожки рука гуляет сильнее, чем на обводке */
const LOOSE = 21;

/** Напиши букву сам: видна только точка, откуда начать. После двух неудач появляется борозда. */
export function Write({ char, onDone }: StepProps & { char: string }) {
  const { s } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const strokes = useMemo(() => strokesOf(char), [char]);
  const [pos, setPos] = useState({ stroke: 0, index: 0 });
  const [ink, setInk] = useState<Pt[]>([]);
  const [tries, setTries] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const [area, setArea] = useState({ w: 0, h: 0 });
  const live = useRef(pos);
  const line = useRef<Pt[]>([]);
  const start = useRef<Pt>({ x: 0, y: 0 });
  const misses = useRef(0);
  /** За это касание штрих уже дописан: палец, который задержался или проехал дальше, — не промах */
  const wrote = useRef(false);
  const size = Math.min(area.w, area.h / RATIO);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const help = tries > 1;
  const finished = pos.stroke >= strokes.length;

  const step = (p: Pt) => {
    const { stroke, index } = live.current;
    const pts = strokes[stroke];
    if (!pts) return;
    const next = isDot(pts) ? (Math.hypot(pts[0]!.x - p.x, pts[0]!.y - p.y) < 20 ? pts.length - 1 : index) : advance(pts, index, p, LOOSE);
    if (next === index) return;
    if (Math.floor(next / 7) !== Math.floor(index / 7)) note(Math.floor(next / 7));
    if (next < pts.length - 1) live.current = { stroke, index: next };
    else {
      live.current = { stroke: stroke + 1, index: 0 };
      wrote.current = true;
      line.current = [];
      setTries(0);
      setMood('happy');
      buzz('success');
      if (stroke + 1 < strokes.length) sfx('drop');
      else {
        setMood('joy');
        sfx('good');
        say(SAY.wrote(char), { after: 450 });
        later(() => onDone(misses.current > 1 ? 1 : 0), 1700);
      }
    }
    setPos(live.current);
  };
  const lift = () => {
    // Штрих не дошёл до конца: чернила стираем и начинаем его с точки
    if (live.current.index > 0 || line.current.length > 6) {
      live.current = { stroke: live.current.stroke, index: 0 };
      if (live.current.stroke < strokes.length && !wrote.current) {
        misses.current++;
        say(misses.current === 2 ? SAY.writeHelp : SAY.writeAgain, { after: 250 });
        setTries((t) => t + 1);
        setMood('think');
        sfx('nope');
      }
      setPos(live.current);
    }
    line.current = [];
    setInk([]);
  };
  const act = useRef({ step, lift });
  act.current = { step, lift };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const k = 116 / sizeRef.current;
        start.current = { x: e.nativeEvent.locationX * k - 8, y: e.nativeEvent.locationY * k - 6 };
        line.current = [start.current];
        wrote.current = false;
        act.current.step(start.current);
        setInk([...line.current]);
      },
      onPanResponderMove: (_, g) => {
        const k = 116 / sizeRef.current;
        const to = { x: start.current.x + g.dx * k, y: start.current.y + g.dy * k };
        const from = line.current[line.current.length - 1] ?? to;
        const n = Math.max(1, Math.min(40, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 5)));
        for (let i = 1; i <= n; i++) {
          const p = { x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n };
          line.current.push(p);
          act.current.step(p);
        }
        setInk([...line.current]);
      },
      onPanResponderRelease: () => act.current.lift(),
      onPanResponderTerminate: () => act.current.lift(),
    }),
  ).current;

  const dot = strokes[pos.stroke]?.[0];
  return (
    <Frame sky={C.lilac} ground={C.leaf} mood={mood} text={finished ? SAY.wrote(char) : help ? SAY.writeHelp : SAY.write(char)} voice={[SAY.write(char)]}>
      <View style={{ flex: 1, margin: 16 * s, marginBottom: 12 * s, backgroundColor: C.soil, borderRadius: 40 * s, padding: 10 * s }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {size > 0 ? (
            <View style={{ width: size, height: size * RATIO }}>
              <Vine char={char} size={size} stroke={pos.stroke} index={pos.index} furrow={help || (teach && !finished)} faint={!help} />
              <Svg width={size} height={size * RATIO} viewBox={VIEW} style={{ position: 'absolute', pointerEvents: 'none' }}>
                {ink.length > 1 ? <Path d={toPath(ink)} fill="none" stroke={C.pink} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} /> : null}
                {dot && !pos.index ? <Circle cx={dot.x} cy={dot.y} r={8.5} fill={C.sun} /> : null}
                {dot && !pos.index ? <Circle cx={dot.x} cy={dot.y} r={3.5} fill={C.tomato} /> : null}
              </Svg>
              <View testID="write" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} {...pan.panHandlers} />
            </View>
          ) : null}
        </View>
      </View>
      {/* Образец: как выглядит готовая буква */}
      <View style={{ height: 150 * s, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 104 * s, height: 112 * s, borderRadius: 30 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.bold, fontSize: 76 * s, lineHeight: 94 * s, color: C.ink }}>{char}</Text>
        </View>
      </View>
    </Frame>
  );
}
