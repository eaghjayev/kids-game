import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import Svg, { Path as Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATERPILLAR_HEAD, ICONS, SPROUT, SUNFLOWER } from '../art/characters';
import { BASKET, SUN, WATER } from '../art/outfits';
import { say, sfx } from '../audio';
import { streakOf } from '../progress/days';
import { UNITS, type PathNode, type Unit } from '../progress/lessons';
import { currentNode, isOpen, lessonsToday, levelOf, useStore } from '../store';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill, ND, Pic, PopIn } from '../ui/Art';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';

const SKIES = [C.lime, C.sky, C.pink, C.teal, C.lilac, C.sun];
/** Тропинка петляет: сдвиг каждого урока от середины */
const BEND = [-0.1, 0.55, 0.9, 0.45, -0.35, -0.9, -0.3];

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

const titleOf = (n: PathNode) => (n.kind === 'letter' ? `Буква ${n.char}` : n.kind === 'math' ? 'Счёт' : n.kind === 'basket' ? 'Подарок' : n.kind === 'words' ? 'Слова' : 'Праздник урожая');

/** Смешивает краску земли с цветом гряды: закрытый холмик бледный, но тропинка сквозь него не просвечивает */
function mix(a: string, b: string, part: number): string {
  const at = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(at(a, i) * part + at(b, i) * (1 - part))).join(',')})`;
}

/** Урок — холмик земли. Чем чаще проходишь, тем выше растение: росток, цветок, подсолнух. */
function Mound({ node, sky, level, open, current, onPress }: { node: PathNode; sky: string; level: number; open: boolean; current: boolean; onPress: () => void }) {
  const { s } = useScale();
  const w = 112 * s;
  const color = current ? C.tomato : open ? C.soil : mix(C.soil, sky, 0.45);
  const label = { fontFamily: F.bold, fontSize: 38 * s, lineHeight: 46 * s, color: level ? C.sun : C.milk } as const;
  return (
    <Press label={`${titleOf(node)}${open ? (level ? `, пройден ${level} раз` : '') : ', пока закрыт'}`} quiet={!open} onPress={onPress} style={{ width: w, height: 132 * s, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ height: 70 * s, justifyContent: 'flex-end', marginBottom: -7 * s, zIndex: 1 }}>
        {node.kind === 'basket' ? <View style={{ marginBottom: -6 * s }}><Art xml={BASKET(level > 0)} box="0 0 120 110" width={78 * s} /></View>
          : current ? <View style={{ marginBottom: 14 * s }}><Pointer size={44 * s} /></View>
          : level === 1 ? <Art xml={SPROUT} width={50 * s} />
          : level === 2 ? <Pic name="цветок" size={62 * s} />
          : level >= 3 ? <Art xml={SUNFLOWER} box="0 0 100 160" width={46 * s} /> : null}
      </View>
      <View style={{ width: w, height: 62 * s, borderTopLeftRadius: 56 * s, borderTopRightRadius: 56 * s, borderBottomLeftRadius: 18 * s, borderBottomRightRadius: 18 * s, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 7 * s, borderBottomColor: current ? C.tomatoDeep : open ? C.soilDark : mix(C.soilDark, sky, 0.55) }}>
        {node.kind === 'fest' ? <Pic name="тыква" size={44 * s} />
          : node.kind === 'words' ? <Art xml={CATERPILLAR_HEAD} box="0 0 100 110" width={42 * s} />
          : node.kind === 'basket' ? null
          : <Text style={label}>{node.kind === 'math' ? `+${node.label}`.slice(node.char ? 1 : 0) : node.label}</Text>}
      </View>
    </Press>
  );
}

const STEP = 122;
const HEAD = 118;
const TAIL = 66;
const PREVIEW = 128;

type UnitProps = { unit: Unit; levels: number[]; opened: boolean[]; current?: string; width: number; onOpen: (n: PathNode) => void; onLocked: () => void };

const UnitBand = memo(function UnitBand({ unit, levels, opened, current, width, onOpen, onLocked }: UnitProps) {
  const { s } = useScale();
  const color = SKIES[unit.index % SKIES.length]!;
  const swing = Math.min(width / 2 - 84 * s, 170);
  const x = (i: number) => width / 2 + BEND[i]! * (unit.index % 2 ? -1 : 1) * swing;
  const y = (i: number) => (HEAD + i * STEP) * s + 100 * s;
  const d = unit.nodes.map((_, i) => (i ? `C${x(i - 1)} ${(y(i - 1) + y(i)) / 2} ${x(i)} ${(y(i - 1) + y(i)) / 2} ${x(i)} ${y(i)}` : `M${x(0)} ${y(0)}`)).join('');
  const height = (HEAD + unit.nodes.length * STEP + TAIL) * s;
  return (
    <View style={{ marginTop: -34 * s }}>
      <Hill color={color} height={36 * s} flip={unit.index % 2 === 1} />
      <View style={{ height, backgroundColor: color }}>
        <View style={{ position: 'absolute', top: 10 * s, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 16 * s }}>
          {unit.letters.map((l) => <Text key={l} style={{ fontFamily: F.bold, fontSize: 60 * s, lineHeight: 72 * s, color: C.ink }}>{l}</Text>)}
        </View>
        <Svg width={width} height={height} style={{ position: 'absolute', pointerEvents: 'none' }}>
          <Line d={d} stroke={C.milk} strokeWidth={13 * s} strokeDasharray={[1, 25 * s]} strokeLinecap="round" fill="none" />
        </Svg>
        {unit.nodes.map((n, i) => {
          const here = n.id === current;
          const right = x(i) > width / 2;
          return (
            <View key={n.id} style={{ position: 'absolute', left: 0, right: 0, top: (HEAD + i * STEP) * s, height: 132 * s, pointerEvents: 'box-none' }}>
              {here ? (
                <PopIn style={{ position: 'absolute', bottom: 0, left: right ? x(i) - 190 * s : x(i) + 64 * s }}>
                  <Hedgehog width={118 * s} style={right ? undefined : { transform: [{ scaleX: -1 }] }} />
                </PopIn>
              ) : null}
              <View style={{ position: 'absolute', left: x(i) - 56 * s }}>
                <Mound node={n} sky={color} level={levels[i]!} open={opened[i]!} current={here} onPress={() => (opened[i] ? onOpen(n) : onLocked())} />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}, (a, b) => a.width === b.width && a.current === b.current && a.levels.join() === b.levels.join() && a.opened.join() === b.opened.join());

/** Тропинка через весь огород: 11 гряд, от первых гласных до твёрдого знака */
export function PathScreen({ onOpen, onParents }: { onOpen: (n: PathNode) => void; onParents: () => void }) {
  const { s, width } = useScale();
  const state = useStore();
  const cur = currentNode(state);
  const scroll = useRef<ScrollViewInstance>(null);
  const [view, setView] = useState(0);
  const at = cur ? cur.unit : UNITS.length - 1;

  useEffect(() => say(state.suns ? 'Идём дальше!' : 'Привет! Я ёжик. Пойдём по тропинке растить буквы!'), []);
  useEffect(() => {
    if (!view || !cur) return;
    const unitHeight = (HEAD + 7 * STEP + TAIL + 2) * s;
    const top = cur.unit * unitHeight + (HEAD + UNITS[cur.unit]!.nodes.indexOf(cur) * STEP) * s;
    scroll.current?.scrollTo({ y: Math.max(0, top - view * 0.4), animated: false });
  }, [view > 0, cur?.id, s]);

  const locked = () => {
    sfx('nope');
    say('Сначала пройди урок, где стоит ёжик');
  };

  return (
    <View style={{ flex: 1, backgroundColor: SKIES[0] }}>
      <Stats onParents={onParents} />
      <ScrollView ref={scroll} style={{ flex: 1 }} bounces={false} showsVerticalScrollIndicator={false} onLayout={(e) => setView(e.nativeEvent.layout.height)}>
        <View style={{ height: 34 * s, backgroundColor: SKIES[0] }} />
        {UNITS.map((u) => {
          // Дальние гряды только выглядывают: видно, какие буквы ждут впереди
          if (u.index > at + 1) {
            const color = SKIES[u.index % SKIES.length]!;
            return (
              <View key={u.index} style={{ marginTop: -34 * s }} accessibilityLabel={`Гряда ${u.index + 1}: ${u.letters.join(', ')}`}>
                <Hill color={color} height={36 * s} flip={u.index % 2 === 1} />
                <View style={{ height: PREVIEW * s, backgroundColor: color, flexDirection: 'row', justifyContent: 'center', gap: 16 * s, paddingTop: 6 * s }}>
                  {u.letters.map((l) => <Text key={l} style={{ fontFamily: F.bold, fontSize: 50 * s, lineHeight: 62 * s, color: C.ink, opacity: 0.45 }}>{l}</Text>)}
                </View>
              </View>
            );
          }
          return <UnitBand key={u.index} unit={u} width={width} levels={u.nodes.map((n) => levelOf(state, n))} opened={u.nodes.map((n) => isOpen(state, n))} current={cur?.id} onOpen={onOpen} onLocked={locked} />;
        })}
        <View style={{ marginTop: -34 * s }}>
          <Hill color={C.leaf} height={36 * s} />
          <View style={{ backgroundColor: C.leaf, alignItems: 'center', paddingTop: 10 * s, paddingBottom: 30 * s, gap: 10 }}>
            <Art xml={SUNFLOWER} box="0 0 100 160" width={90 * s} />
            <Text style={{ fontFamily: F.bold, fontSize: 26 * s, lineHeight: 34 * s, color: C.milk, textAlign: 'center' }}>{cur ? 'Вся азбука' : 'Вся азбука выросла!'}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
