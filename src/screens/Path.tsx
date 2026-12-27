import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import Svg, { Path as Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATERPILLAR_HEAD, ICONS, SPROUT, SUNFLOWER } from '../art/characters';
import { BASKET, SUN, WATER } from '../art/outfits';
import { sfx } from '../audio';
import { wordsWith } from '../data/words';
import { streakOf } from '../progress/days';
import { EARLY_LEVELS, ENDLESS_FROM, LEVELS, STATIONS, unitAt, type PathNode, type Station } from '../progress/lessons';
import { currentNode, isOpen, lessonsToday, levelOf, useStore } from '../store';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill, ND, Pic, PopIn } from '../ui/Art';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { Vine } from '../ui/Vine';

const SKIES = [C.lime, C.sky, C.pink, C.teal, C.lilac, C.sun];

/** Маленькая сводка сверху: дни подряд, цель на сегодня, солнышки */
function Stats({ onParents }: { onParents: () => void }) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const state = useStore();
  const streak = streakOf(state.days);
  const n = Math.min(lessonsToday(state), state.goal);
  const num = { fontFamily: F.bold, fontSize: 24 * s, lineHeight: 30 * s, color: C.ink } as const;
  return (
    <View style={{ backgroundColor: C.milk, paddingTop: inset.top + 6, paddingBottom: 8, zIndex: 3 }}>
      <View style={{ width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View accessibilityLabel={`Дней подряд: ${streak}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: streak ? 1 : 0.45 }}>
          <Art xml={WATER} width={32 * s} /><Text style={num}>{streak}</Text>
        </View>
        <View accessibilityLabel={`Сегодня уроков: ${n} из ${state.goal}`} style={{ flexDirection: 'row', gap: 7 * s }}>
          {Array.from({ length: state.goal }, (_, i) => (
            <View key={i} style={{ width: 40 * s, height: 18 * s, borderRadius: 9 * s, backgroundColor: i < n ? C.leaf : '#E7D3D9' }} />
          ))}
        </View>
        <View accessibilityLabel={`Солнышек: ${state.suns}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Art xml={SUN} width={36 * s} /><Text style={num}>{state.suns}</Text>
        </View>
        <Press label="Для взрослых" onPress={onParents} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Art xml={ICONS.gear} width={28} /></Press>
      </View>
    </View>
  );
}

function Pointer({ size }: { size: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([1, 0].map((toValue) => Animated.timing(v, { toValue, duration: 520, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }))));
    a.start();
    return () => a.stop();
  }, [v]);
  return (
    <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.35] }) }] }}>
      <Pic name="жук" size={size} />
    </Animated.View>
  );
}

/** Смешивает краску земли с цветом гряды: закрытый холмик бледный, но тропинка сквозь него не просвечивает */
function mix(a: string, b: string, part: number): string {
  const at = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(at(a, i) * part + at(b, i) * (1 - part))).join(',')})`;
}

const STAGES = ['Знакомство', 'В начале слова', 'В середине и в конце', 'Пишу сам', 'Вспоминаю'];
const titleOf = (n: PathNode) => (n.kind === 'basket' ? 'Корзинка' : `${n.station.char ? `Буква ${n.station.char}: ${STAGES[n.level - 1]}` : n.station.topic === 'family' || n.station.topic === 'blend' ? `Слоги ${n.station.label}` : `Этап ${n.station.id.slice(1, -1)}`}, ступенька ${n.level}`);

/** Что ждёт на ступеньке: сама буква, её место в слове, письмо, повторение */
function Sign({ node, color }: { node: PathNode; color: string }) {
  const { s } = useScale();
  const text = (t: string, size = 30) => <Text style={{ fontFamily: F.bold, fontSize: size * s, lineHeight: size * 1.24 * s, color }}>{t}</Text>;
  if (!node.station.char) return text(String(node.level));
  if (node.level === 1) return text(node.station.char);
  if (node.level === LEVELS) return <Pic name="тыква" size={34 * s} />;
  if (node.level === 4) return <Pic name="карандаш" size={34 * s} />;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 * s }}>
      {[0, 1, 2].map((k) => {
        const lit = node.level === 2 ? k === 0 : k > 0;
        return <View key={k} style={{ width: (lit ? 17 : 11) * s, height: (lit ? 17 : 11) * s, borderRadius: 5 * s, backgroundColor: color, opacity: lit ? 1 : 0.55 }} />;
      })}
    </View>
  );
}

const STEP = 98;
const STATION = 214;
const BLOCK = STATION + LEVELS * STEP;
/** В гряде азбуки после трёх букв идёт ещё короткая станция слогов */
const stationsHeight = (unit: number) => STATIONS * BLOCK + (unitAt(unit).stations.length > STATIONS ? STATION + EARLY_LEVELS * STEP : 0);
const heightOf = (unit: number) => stationsHeight(unit) + 176;
const PREVIEW = 118;
const CRUMB = 118;

/** Ступенька. Чем чаще проходишь, тем выше растение: росток, цветок, подсолнух. */
function Crumb({ node, sky, level, open, current, onPress }: { node: PathNode; sky: string; level: number; open: boolean; current: boolean; onPress: () => void }) {
  const { s } = useScale();
  const basket = node.kind === 'basket';
  const w = (basket ? 116 : 88) * s;
  const color = current ? C.tomato : open ? C.soil : mix(C.soil, sky, 0.45);
  return (
    <Press label={`${titleOf(node)}${open ? (level ? `, пройдено ${level}` : '') : ', пока закрыто'}`} quiet={!open} onPress={onPress} style={{ width: 118 * s, height: CRUMB * s, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ height: 66 * s, justifyContent: 'flex-end', marginBottom: -6 * s, zIndex: 1 }}>
        {basket ? <View style={{ marginBottom: -8 * s }}><Art xml={BASKET(level > 0)} box="0 0 120 110" width={84 * s} /></View>
          : current ? <View style={{ marginBottom: 12 * s }}><Pointer size={38 * s} /></View>
          : level === 1 ? <Art xml={SPROUT} width={38 * s} />
          : level === 2 ? <Pic name="цветок" size={48 * s} />
          : level >= 3 ? <Art xml={SUNFLOWER} box="0 0 100 160" width={38 * s} /> : null}
      </View>
      <View style={{ width: w, height: 50 * s, borderTopLeftRadius: 44 * s, borderTopRightRadius: 44 * s, borderBottomLeftRadius: 16 * s, borderBottomRightRadius: 16 * s, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 6 * s, borderBottomColor: current ? C.tomatoDeep : open ? C.soilDark : mix(C.soilDark, sky, 0.55) }}>
        {basket ? null : <Sign node={node} color={level ? C.sun : C.milk} />}
      </View>
    </Press>
  );
}

/** Станция: большая грядка с буквой. Когда пройдены все пять ступенек, буква вырастает лозой. */
function StationBed({ station, sky, done, open }: { station: Station; sky: string; done: boolean; open: boolean }) {
  const { s } = useScale();
  const h = 158 * s;
  const word = station.char ? wordsWith(station.char, 'start')[0] ?? wordsWith(station.char, 'middle')[0] : undefined;
  // Длинные подписи («А-НА-НАС») помельче
  const k = station.label.length > 6 ? 0.42 : station.label.length > 4 ? 0.56 : station.label.length > 2 ? 0.74 : 1;
  const label = (t: string) => <Text style={{ fontFamily: F.bold, fontSize: 96 * k * s, lineHeight: 118 * k * s, color: open ? C.milk : 'rgba(255,247,236,0.6)' }}>{t}</Text>;
  return (
    <View accessibilityLabel={station.char ? `Буква ${station.char}${done ? ', выросла' : ''}` : undefined} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ height: h, minWidth: 150 * s, paddingHorizontal: 16 * s, borderRadius: 40 * s, backgroundColor: open ? C.soil : mix(C.soil, sky, 0.45), alignItems: 'center', justifyContent: 'center' }}>
        {station.char ? (done ? <Vine char={station.char} size={112 * s} furrow /> : label(station.char))
          : station.topic === 'words' ? <Art xml={CATERPILLAR_HEAD} box="0 0 100 110" width={104 * s} />
          : station.topic === 'phrases' ? <View style={{ flexDirection: 'row' }}><Pic name="дом" size={78 * s} /><Pic name="лук" size={78 * s} /></View>
          : label(station.label)}
      </View>
      {word && open ? <View style={{ width: 84 * s, height: 84 * s, borderRadius: 42 * s, marginLeft: -22 * s, marginTop: 92 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}><Pic name={word.text} size={60 * s} /></View> : null}
    </View>
  );
}

const skyOf = (unit: number) => SKIES[unit % SKIES.length]!;
const bend = (n: PathNode) => (n.kind === 'basket' ? 0 : [0.45, 0.95, 0.55, -0.3, -0.85][n.level - 1]! * ((n.unit * STATIONS + Math.floor(n.pos / LEVELS)) % 2 ? -1 : 1));
/** Верх ступеньки внутри гряды */
const topOf = (n: PathNode) => (n.kind === 'basket' ? stationsHeight(n.unit) + 6 : Math.floor(n.pos / LEVELS) * BLOCK + STATION - 14 + (n.level - 1) * STEP);

type UnitProps = { unit: number; levels: number[]; opened: boolean[]; current?: string; width: number; onOpen: (n: PathNode) => void; onLocked: () => void };

const UnitBand = memo(function UnitBand({ unit, levels, opened, current, width, onOpen, onLocked }: UnitProps) {
  const { s } = useScale();
  const { stations, nodes } = unitAt(unit);
  const color = skyOf(unit);
  const swing = Math.min(width / 2 - 74 * s, 160);
  const x = (n: PathNode) => width / 2 + bend(n) * swing;
  const dots: [number, number][] = [];
  nodes.forEach((n) => {
    if (n.level === 1) dots.push([width / 2, (Math.floor(n.pos / LEVELS) * BLOCK + 100) * s]);
    dots.push([x(n), (topOf(n) + CRUMB - 26) * s]);
  });
  const d = dots.map(([px, py], i) => {
    if (!i) return `M${px} ${py}`;
    const [ax, ay] = dots[i - 1]!;
    return `C${ax} ${(ay + py) / 2} ${px} ${(ay + py) / 2} ${px} ${py}`;
  }).join('');
  const height = heightOf(unit) * s;
  return (
    <View style={{ marginTop: -34 * s }}>
      <Hill color={color} height={36 * s} flip={unit % 2 === 1} />
      <View style={{ height, backgroundColor: color }}>
        <Svg width={width} height={height} style={{ position: 'absolute', pointerEvents: 'none' }}>
          <Line d={d} stroke={C.milk} strokeWidth={11 * s} strokeDasharray={[1, 22 * s]} strokeLinecap="round" fill="none" />
        </Svg>
        {stations.map((st, i) => (
          <View key={st.id} style={{ position: 'absolute', top: (i * BLOCK + 20) * s, left: 0, right: 0, pointerEvents: 'none' }}>
            <StationBed station={st} sky={color} open={opened[i * LEVELS]!} done={nodes.every((n, k) => n.kind === 'basket' || n.station !== st || levels[k]! > 0)} />
          </View>
        ))}
        {nodes.map((n, i) => {
          const here = n.id === current;
          const right = bend(n) >= 0;
          return (
            <View key={n.id} style={{ position: 'absolute', left: 0, right: 0, top: topOf(n) * s, height: CRUMB * s, pointerEvents: 'box-none' }}>
              {here ? (
                <PopIn style={{ position: 'absolute', bottom: 0, left: right ? x(n) - 174 * s : x(n) + 52 * s }}>
                  <Hedgehog width={116 * s} style={right ? undefined : { transform: [{ scaleX: -1 }] }} />
                </PopIn>
              ) : null}
              <View style={{ position: 'absolute', left: x(n) - 59 * s }}>
                <Crumb node={n} sky={color} level={levels[i]!} open={opened[i]!} current={here} onPress={() => (opened[i] ? onOpen(n) : onLocked())} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}, (a, b) => a.width === b.width && a.current === b.current && a.levels.join() === b.levels.join() && a.opened.join() === b.opened.join());

/** Свёрнутая гряда: пройденную можно развернуть, будущая показывает, что ждёт впереди */
function Folded({ unit, passed, onPress }: { unit: number; passed: boolean; onPress: () => void }) {
  const { s } = useScale();
  const color = skyOf(unit);
  const { stations } = unitAt(unit);
  return (
    <View style={{ marginTop: -34 * s }}>
      <Press label={`Гряда ${unit + 1}${stations[0]!.char ? `: ${stations.map((x) => x.label).join(', ')}` : ''}${passed ? ', пройдена, открыть' : ', впереди'}`} disabled={!passed} onPress={onPress}>
        <Hill color={color} height={36 * s} flip={unit % 2 === 1} />
        <View style={{ height: PREVIEW * s, backgroundColor: color, flexDirection: 'row', justifyContent: 'center', gap: 22 * s, paddingTop: 2 * s }}>
          {stations.map((st) => (
            <View key={st.id} style={{ alignItems: 'center', opacity: passed ? 1 : 0.45, minWidth: 64 * s }}>
              {st.topic === 'words' ? <View style={{ marginTop: 6 * s }}><Art xml={CATERPILLAR_HEAD} box="0 0 100 110" width={48 * s} /></View>
                : st.topic === 'phrases' ? <View style={{ flexDirection: 'row', marginTop: 10 * s }}><Pic name="дом" size={42 * s} /><Pic name="лук" size={42 * s} /></View>
                : <Text style={{ fontFamily: F.bold, fontSize: (st.label.length > 4 ? 22 : st.label.length > 2 ? 34 : 48) * s, lineHeight: 60 * s, color: C.ink }}>{st.label}</Text>}
              {passed ? <View style={{ marginTop: -4 * s }}><Pic name="цветок" size={26 * s} /></View> : null}
            </View>
          ))}
        </View>
      </Press>
    </View>
  );
}

/** Сколько бесконечных гряд видно впереди */
const AHEAD = 3;

/** Тропинка: 33 буквы по пять ступенек и слоги из пройденных букв, а дальше слова, счёт и чтение без конца */
export function PathScreen({ onOpen, onParents }: { onOpen: (n: PathNode) => void; onParents: () => void }) {
  const { s, width } = useScale();
  const state = useStore();
  const cur = currentNode(state);
  const scroll = useRef<ScrollViewInstance>(null);
  const [view, setView] = useState(0);
  const [unfolded, setUnfolded] = useState<number[]>([]);
  const last = Math.max(ENDLESS_FROM - 1, cur.unit) + AHEAD;

  const toCurrent = (animated: boolean) => {
    let top = 34 * s;
    for (let u = 0; u < cur.unit; u++) top += ((unfolded.includes(u) ? heightOf(u) : PREVIEW) + 2) * s;
    scroll.current?.scrollTo({ y: Math.max(0, top + topOf(cur) * s - view * (cur.level === 1 ? 0.5 : 0.36)), animated });
  };
  useEffect(() => {
    if (view) toCurrent(false);
  }, [view > 0, cur.id, s]);

  // Закрытая ступенька возвращает к ёжику
  const locked = () => {
    sfx('nope');
    toCurrent(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: SKIES[0] }}>
      <Stats onParents={onParents} />
      <ScrollView ref={scroll} style={{ flex: 1 }} bounces={false} showsVerticalScrollIndicator={false} onLayout={(e) => setView(e.nativeEvent.layout.height)}>
        <View style={{ height: 34 * s, backgroundColor: SKIES[0] }} />
        {Array.from({ length: last + 1 }, (_, u) => {
          if (u !== cur.unit && !unfolded.includes(u)) return <Folded key={u} unit={u} passed={u < cur.unit} onPress={() => setUnfolded([...unfolded, u])} />;
          const { nodes } = unitAt(u);
          return <UnitBand key={u} unit={u} width={width} levels={nodes.map((n) => levelOf(state, n))} opened={nodes.map((n) => isOpen(state, n, cur))} current={cur.id} onOpen={onOpen} onLocked={locked} />;
        })}
      </ScrollView>
    </View>
  );
}
