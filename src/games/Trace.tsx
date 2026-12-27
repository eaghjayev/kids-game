import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { berry, SPROUT } from '../art/characters';
import { PICTURES } from '../art/pictures';
import { buzz, note, say, sfx } from '../audio';
import { DIGITS, GLYPHS, LETTERS } from '../data/letters';
import { NUMBER_WORDS, praise } from '../data/russian';
import { advance, isDot, type Pt } from '../data/strokes';
import { getState, plant } from '../store';
import { C, F } from '../theme';
import { Art, Pic, PopIn, useLater } from '../ui/Art';
import { Frame } from '../ui/Frame';
import { useScale } from '../ui/scale';
import { BigButton } from '../ui/Press';
import { RATIO, strokesOf, Vine } from '../ui/Vine';

/** По грядке ползёт красный жук — на зелёной лозе его хорошо видно */
const LADYBUG = PICTURES.жук.replaceAll(C.leafDeep, C.tomatoDeep).replaceAll(C.leaf, C.tomato).replaceAll(C.sun, C.milk);

/** Следующая ещё не посаженная буква (или цифра), начиная с текущей */
export function nextGlyph(after?: string): string {
  const { planted } = getState();
  const row = (after && DIGITS.some((d) => d.char === after) ? DIGITS : LETTERS).map((g) => g.char);
  const start = after ? row.indexOf(after) + 1 : 0;
  const order = [...row.slice(start), ...row.slice(0, start)];
  return order.find((c) => !planted.includes(c)) ?? order[0]!;
}

export function Trace({ char, onHome, onNext }: { char: string; onHome: () => void; onNext: (char: string) => void }) {
  const { s } = useScale();
  const glyph = GLYPHS.get(char)!;
  const isDigit = !glyph.picture;
  const strokes = useMemo(() => strokesOf(char), [char]);
  const later = useLater();

  const [pos, setPos] = useState({ stroke: 0, index: 0 });
  const [grown, setGrown] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [ghost, setGhost] = useState<number | null>(null);
  const live = useRef(pos);
  const finger = useRef<Pt | null>(null);
  const touched = useRef(0);
  const finished = pos.stroke >= strokes.length;

  const size = Math.min(area.w, area.h / RATIO);
  const sizeRef = useRef(size);
  sizeRef.current = size;

  // Если ребёнок задумался — вторая, прозрачная коровка показывает дорогу
  useEffect(() => {
    if (finished) return;
    touched.current = Date.now();
    const t = setInterval(() => {
      const pts = strokes[live.current.stroke];
      if (!pts) return;
      if (Date.now() - touched.current < 2500) return setGhost(null);
      setGhost((g) => (g === null || g >= pts.length + 8 ? live.current.index : g + 1));
    }, 45);
    return () => clearInterval(t);
  }, [finished, strokes]);

  const step = (p: Pt) => {
    const { stroke, index } = live.current;
    const pts = strokes[stroke];
    if (!pts) return;
    const next = isDot(pts) ? (Math.hypot(pts[0]!.x - p.x, pts[0]!.y - p.y) < 18 ? pts.length - 1 : index) : advance(pts, index, p);
    if (next === index) return;
    if (Math.floor(next / 7) !== Math.floor(index / 7)) {
      note(Math.floor(next / 7));
      buzz();
    }
    if (next < pts.length - 1) {
      live.current = { stroke, index: next };
    } else {
      live.current = { stroke: stroke + 1, index: 0 };
      buzz('success');
      if (stroke + 1 >= strokes.length) finish();
      else sfx('drop');
    }
    setPos(live.current);
  };

  const finish = () => {
    plant(char);
    sfx('good');
    later(() => {
      setGrown(true);
      sfx('rustle');
      say(`${praise()} ${isDigit ? `Цифра ${glyph.name}` : `${glyph.name}. ${glyph.word}`}!`);
    }, 650);
  };

  const stepRef = useRef(step);
  stepRef.current = step;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const k = 116 / sizeRef.current;
        finger.current = { x: e.nativeEvent.locationX * k - 8, y: e.nativeEvent.locationY * k - 6 };
        start.current = finger.current;
        touched.current = Date.now();
        setGhost(null);
        stepRef.current(finger.current);
      },
      onPanResponderMove: (_, g) => {
        const k = 116 / sizeRef.current;
        const to = { x: start.current.x + g.dx * k, y: start.current.y + g.dy * k };
        const from = finger.current ?? to;
        // Быстрое движение разбиваем на шаги, чтобы коровка не отставала
        const n = Math.min(40, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 5));
        for (let i = 1; i <= n; i++) stepRef.current({ x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n });
        finger.current = to;
        touched.current = Date.now();
      },
      onPanResponderRelease: () => {
        finger.current = null;
      },
    }),
  ).current;
  const start = useRef<Pt>({ x: 0, y: 0 });

  const active = strokes[pos.stroke];
  const bug = active?.[pos.index];
  const guide = active && ghost !== null ? active[Math.min(ghost, active.length - 1)] : undefined;
  // Росток внизу тянется вверх вместе с буквой
  const progress = Math.min(1, (pos.stroke + (active ? pos.index / active.length : 0)) / strokes.length);
  const px = (v: number, off: number) => ((v + off) * size) / 116;
  const bugSize = size * 0.19;
  const n = isDigit ? Number(char) : 0;
  const at = glyph.word.toUpperCase().indexOf(char);

  return (
    <Frame
      sky={C.sun}
      ground={C.leaf}
      onHome={onHome}
      mood={grown ? 'joy' : 'happy'}
      sayKey={char}
      text={grown ? 'Выросло! Сажаем дальше?' : isDigit ? `Проведи жука по цифре ${char}` : `Проведи жука по букве ${char}`}
      voice={grown ? `${glyph.name}. ${glyph.word}` : isDigit ? `Проведи жука по цифре ${glyph.name}` : `Проведи жука по букве ${glyph.name}`}
    >
      <View style={{ flex: 1, margin: 16 * s, marginBottom: 12 * s, backgroundColor: C.soil, borderRadius: 40 * s, padding: 10 * s }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {size > 0 ? (
            <View style={{ width: size, height: size * RATIO }}>
              <Vine char={char} size={size} stroke={pos.stroke} index={pos.index} furrow />
              {guide ? <View style={{ position: 'absolute', opacity: 0.45, left: px(guide.x, 8) - bugSize / 2, top: px(guide.y, 6) - bugSize / 2, pointerEvents: 'none' }}><Art xml={LADYBUG} width={bugSize} /></View> : null}
              {bug && !finished ? <View style={{ position: 'absolute', left: px(bug.x, 8) - bugSize / 2, top: px(bug.y, 6) - bugSize / 2, pointerEvents: 'none' }}><Art xml={LADYBUG} width={bugSize} /></View> : null}
              {/* Отдельный слой касаний: координаты пальца всегда считаются от борозды, а не от рисунка под ним */}
              <View testID="trace" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} {...pan.panHandlers} />
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ height: 210 * s, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 * s }}>
        {grown ? (
          <>
            <PopIn from={90 * s} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 * s }}>
              {isDigit ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 190 * s, gap: 4 }}>
                  {Array.from({ length: n }, (_, i) => <Art key={i} xml={berry(C.tomato, C.tomatoDeep)} width={34 * s} />)}
                </View>
              ) : (
                <View style={{ width: 118 * s, height: 118 * s, borderRadius: 59 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}>
                  <Pic name={glyph.picture!} size={92 * s} />
                </View>
              )}
              <Text style={{ fontFamily: F.bold, fontSize: (glyph.word.length > 6 ? 30 : 38) * s, color: C.ink }}>
                {isDigit ? NUMBER_WORDS[n]!.toUpperCase() : (
                  <>
                    {glyph.word.toUpperCase().slice(0, at)}
                    <Text style={{ color: C.tomatoDeep }}>{char}</Text>
                    {glyph.word.toUpperCase().slice(at + 1)}
                  </>
                )}
              </Text>
            </PopIn>
            <BigButton title="Дальше" icon="next" onPress={() => onNext(nextGlyph(char))} />
          </>
        ) : (
          <View style={{ alignItems: 'center', marginBottom: 40 * s, pointerEvents: 'none' }}>
            <View style={{ marginBottom: -6 * s }}><Art xml={SPROUT} width={(34 + 74 * progress) * s} /></View>
            <View style={{ width: 110 * s, height: 26 * s, borderTopLeftRadius: 55 * s, borderTopRightRadius: 55 * s, backgroundColor: C.soil }} />
          </View>
        )}
      </View>
    </Frame>
  );
}
