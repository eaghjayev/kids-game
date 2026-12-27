import { useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { buzz, note, sfx } from '../audio';
import { PUZZLES, type ShapeKind } from '../data/puzzles';
import { C } from '../theme';
import { ND, useLater, type Mood } from '../ui/Art';
import { Frame, useLesson, type StepProps } from '../ui/Frame';
import { Hand } from '../ui/Hand';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { say } from '../voice/say';

const COLORS = [C.tomato, C.sun, C.skyDeep, C.pink, C.leaf, C.plum, '#FF9A2E'];
const sizeOf = (k: ShapeKind) => (k === 'q' || k === 'b' ? 2 : 1);
const cornered = (k: ShapeKind) => k === 't' || k === 'b';

/** Контур детали; r — где прямой угол, см. src/data/puzzles.ts */
function outline(k: ShapeKind, r: number, n: number): string {
  const p = [`0 0`, `${n} 0`, `${n} ${n}`, `0 ${n}`]; // по часовой от левого верхнего
  if (!cornered(k)) return `M${p.join('L')}Z`;
  const skip = [1, 2, 3, 0][r]!; // угол напротив прямого
  return `M${p.filter((_, i) => i !== skip).join('L')}Z`;
}

/** Сложи картинку из треугольников и квадратов. Нажал — фигура повернулась, потянул — поехала. */
export function Shapes({ puzzle, turns, lines, onDone }: StepProps & { puzzle: number; turns: number[]; lines: boolean }) {
  const { s, width } = useScale();
  const later = useLater();
  const { teach } = useLesson();
  const { pieces, w, h, dots, what, done: ready } = PUZZLES[puzzle]!;
  const [area, setArea] = useState({ w: 0, h: 0 });
  /** Место на картинке для каждой детали; null — ещё в лотке */
  const [placed, setPlaced] = useState<(number | null)[]>(() => pieces.map(() => null));
  const [rot, setRot] = useState(() => pieces.map((p, i) => (p.r + turns[i]!) % 4));
  const [held, setHeld] = useState<number | null>(null);
  const [mood, setMood] = useState<Mood>('happy');
  const [text, setText] = useState<string | null>(null);
  const [stuck, setStuck] = useState<number | null>(null);
  const mistakes = useRef(0);
  const done = placed.every((x) => x !== null);

  // Самый крупный масштаб, при котором помещаются и картинка, и лоток
  const plan = useMemo(() => {
    const W = area.w - 24;
    for (let u = Math.min(84 * s, W / 4); u > 20; u -= 2) {
      const gap = u * 0.24;
      const rows: number[][] = [[]];
      let x = 0;
      pieces.forEach((p, i) => {
        const n = sizeOf(p.k) * u;
        if (x && x + n > W) {
          rows.push([]);
          x = 0;
        }
        rows[rows.length - 1]!.push(i);
        x += n + gap;
      });
      const tall = rows.map((r) => Math.max(...r.map((i) => sizeOf(pieces[i]!.k))) * u);
      const tray = tall.reduce((a, b) => a + b + gap, gap);
      const top = area.h - tray;
      if (h * u + 24 * s > top) continue;
      const spots: { x: number; y: number }[] = [];
      let y = top + gap;
      rows.forEach((r, k) => {
        const full = r.reduce((a, i) => a + sizeOf(pieces[i]!.k) * u + gap, -gap);
        let rx = (area.w - full) / 2;
        r.forEach((i) => {
          const n = sizeOf(pieces[i]!.k) * u;
          spots[i] = { x: rx, y: y + (tall[k]! - n) / 2 };
          rx += n + gap;
        });
        y += tall[k]! + gap;
      });
      return { u, tray, spots, x: (area.w - w * u) / 2, y: (top - h * u) / 2 };
    }
    return null;
  }, [area.w, area.h, puzzle, s]);

  const move = useRef(pieces.map(() => new Animated.ValueXY({ x: 0, y: 0 }))).current;
  const spin = useRef(pieces.map((_, i) => new Animated.Value(rot[i]!))).current;
  const full = useRef(rot.slice());
  const drag = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);

  const turn = (i: number) => {
    sfx('pop');
    buzz();
    setStuck(null);
    setText(null);
    setMood('happy');
    full.current[i] = full.current[i]! + 1;
    Animated.spring(spin[i]!, { toValue: full.current[i]!, friction: 7, tension: 90, useNativeDriver: ND }).start();
    setRot((r) => r.map((x, k) => (k === i ? (x + 1) % 4 : x)));
  };
  const home = (i: number) => Animated.spring(move[i]!, { toValue: { x: 0, y: 0 }, friction: 7, tension: 70, useNativeDriver: ND }).start();
  const refuse = (i: number, phrase: string) => {
    mistakes.current++;
    sfx('nope');
    setMood('think');
    setText(phrase);
    say(phrase, { after: 250 });
    home(i);
  };

  const drop = (i: number, dx: number, dy: number) => {
    if (!plan) return;
    const me = pieces[i]!;
    const n = sizeOf(me.k);
    const cx = (plan.spots[i]!.x + dx - plan.x) / plan.u + n / 2;
    const cy = (plan.spots[i]!.y + dy - plan.y) / plan.u + n / 2;
    // Ближайшие свободные места: сначала подходящие по форме
    const free = pieces.map((p, k) => ({ p, k, d: Math.hypot(p.x + sizeOf(p.k) / 2 - cx, p.y + sizeOf(p.k) / 2 - cy) })).filter((x) => !placed.includes(x.k));
    const same = free.filter((x) => x.p.k === me.k && x.d < 0.8).sort((a, b) => a.d - b.d);
    const fits = same.find((x) => !cornered(me.k) || x.p.r === rot[i]);
    if (!fits) {
      if (same.length) {
        setStuck(i);
        return refuse(i, SAY.turnIt);
      }
      const near = free.filter((x) => x.d < 0.9 * Math.max(1, sizeOf(x.p.k) * 0.8)).sort((a, b) => a.d - b.d)[0];
      if (!near) return home(i);
      return refuse(i, cornered(near.p.k) !== cornered(me.k) ? (cornered(near.p.k) ? SAY.needTriangle : SAY.needSquare) : SAY.otherSize);
    }
    Animated.spring(move[i]!, { toValue: { x: plan.x + fits.p.x * plan.u - plan.spots[i]!.x, y: plan.y + fits.p.y * plan.u - plan.spots[i]!.y }, friction: 8, tension: 90, useNativeDriver: ND }).start();
    const next = placed.map((x, k) => (k === i ? fits.k : x));
    setPlaced(next);
    setStuck(null);
    setText(null);
    setMood('happy');
    buzz();
    note(next.filter((x) => x !== null).length);
    if (next.some((x) => x === null)) return;
    setMood('joy');
    setText(ready);
    sfx('good');
    say(ready, { after: 450 });
    later(() => onDone(mistakes.current), 2600);
  };

  const act = useRef({ plan, placed, done, turn, drop });
  act.current = { plan, placed, done, turn, drop };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { plan: p, placed: on, done: over } = act.current;
        const { locationX: x, locationY: y } = e.nativeEvent;
        if (!p || over) return;
        // Берём ближайшую к пальцу деталь в лотке
        let best = -1;
        let far = Infinity;
        p.spots.forEach((q, i) => {
          if (on[i] !== null) return;
          const n = sizeOf(pieces[i]!.k) * p.u;
          const d = Math.hypot(q.x + n / 2 - x, q.y + n / 2 - y);
          if (d < n * 0.72 + 8 && d < far) [best, far] = [i, d];
        });
        if (best < 0) return;
        drag.current = { i: best, x: 0, y: 0, moved: false };
        setHeld(best);
      },
      onPanResponderMove: (_, g) => {
        const d = drag.current;
        if (!d) return;
        if (Math.hypot(g.dx, g.dy) > 8) d.moved = true;
        d.x = g.dx;
        d.y = g.dy;
        if (d.moved) move[d.i]!.setValue({ x: g.dx, y: g.dy });
      },
      onPanResponderRelease: () => {
        const d = drag.current;
        drag.current = null;
        setHeld(null);
        if (!d) return;
        if (d.moved) act.current.drop(d.i, d.x, d.y);
        else if (cornered(pieces[d.i]!.k)) act.current.turn(d.i);
      },
      onPanResponderTerminate: () => {
        const d = drag.current;
        drag.current = null;
        setHeld(null);
        if (d) home(d.i);
      },
    }),
  ).current;

  const u = plan?.u ?? 0;
  const lead = pieces.findIndex((_, i) => placed[i] === null);
  // Подсветить места, куда подойдёт деталь в руке
  const show = held !== null && (teach || mistakes.current > 1) ? pieces[held]!.k : null;
  return (
    <Frame sky={C.lime} ground={C.wood} mood={mood} text={text ?? `Сложи ${what}`} voice={[`Сложи ${what}`]}>
      <View style={{ flex: 1, marginTop: 10 * s, marginBottom: 14 * s }} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {plan ? (
          <>
            <View style={{ position: 'absolute', left: 8, right: 8, bottom: 0, height: plan.tray, borderRadius: 30 * s, backgroundColor: C.woodDeep }} />
            <Svg width={w * u + 12} height={h * u + 12} viewBox={`-6 -6 ${w * u + 12} ${h * u + 12}`} style={{ position: 'absolute', left: plan.x - 6, top: plan.y - 6 }}>
              {pieces.map((p, i) => <Path key={i} transform={`translate(${p.x * u} ${p.y * u})`} d={outline(p.k, p.r, sizeOf(p.k) * u)} fill={C.leafDeep} stroke={C.leafDeep} strokeWidth={8} strokeLinejoin="round" />)}
              {pieces.map((p, i) => <Path key={`l${i}`} transform={`translate(${p.x * u} ${p.y * u})`} d={outline(p.k, p.r, sizeOf(p.k) * u)} fill={show === p.k && !placed.includes(i) ? C.sun : lines ? '#2C7F4E' : C.leafDeep} stroke={lines || show === p.k ? C.lime : C.leafDeep} strokeWidth={lines ? 3 : 0} strokeDasharray="7 6" strokeLinejoin="round" />)}
            </Svg>
            {pieces.map((p, i) => {
              const n = sizeOf(p.k) * u;
              return (
                <Animated.View key={i} accessibilityLabel={`Фигура ${i} ${p.k} ${rot[i]} ${placed[i] === null ? 'лоток' : 'место'}`}
                  style={{ position: 'absolute', left: plan.spots[i]!.x, top: plan.spots[i]!.y, width: n, height: n, zIndex: held === i ? 5 : 1, transform: [{ translateX: move[i]!.x }, { translateY: move[i]!.y }, { rotate: spin[i]!.interpolate({ inputRange: [0, 4], outputRange: ['0deg', '360deg'], extrapolate: 'extend' }) }] }}>
                  <Svg width={n} height={n} viewBox={`0 0 ${n} ${n}`}>
                    <Path d={outline(p.k, 0, n)} fill={COLORS[i % COLORS.length]} stroke={C.milk} strokeWidth={held === i ? 5 : 2} strokeLinejoin="round" />
                  </Svg>
                </Animated.View>
              );
            })}
            {done ? (
              <Svg width={w * u} height={h * u} style={{ position: 'absolute', left: plan.x, top: plan.y, zIndex: 6 }}>
                {dots.map(([x, y, r], i) => <Circle key={i} cx={x * u} cy={y * u} r={r * u} fill={r > 0.2 ? C.milk : C.ink} stroke={C.ink} strokeWidth={r > 0.2 ? 5 : 0} />)}
              </Svg>
            ) : null}
            {held === null && !done && (stuck !== null || (teach && placed.every((x) => x === null))) ? (
              <Hand size={54 * s} style={{ left: plan.spots[stuck ?? lead]!.x + (sizeOf(pieces[stuck ?? lead]!.k) * u) / 2, top: plan.spots[stuck ?? lead]!.y + (sizeOf(pieces[stuck ?? lead]!.k) * u) / 2 }} />
            ) : null}
            <View testID="shapes" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9 }} {...pan.panHandlers} />
          </>
        ) : null}
      </View>
    </Frame>
  );
}
