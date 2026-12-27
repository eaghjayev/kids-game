import { type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gameReady, type GameKind } from '../progress/lessons';
import { passedLetters, useStore } from '../store';
import { berry, CATERPILLAR_HEAD, CLOUD, CROW, CROW_BOX, HOME_SCALES, JAR_BACK, JAR_LID, SUNFLOWER } from '../art/characters';

import { C, F } from '../theme';
import { Art, Hedgehog, Hill, Pic } from '../ui/Art';
import { useScale } from '../ui/scale';
import { Press } from '../ui/Press';
import { Vine } from '../ui/Vine';



function Row({ id, title, color, text = C.ink, flip, children, height = 148, onOpen }: { id: GameKind; title: string; color: string; text?: string; flip?: boolean; children: ReactNode; height?: number; onOpen: (p: GameKind) => void }) {
  const { s, width } = useScale();
  return (
  <View style={{ marginTop: -34 * s }}>
    <Press label={title} onPress={() => onOpen(id)}>
      <Hill color={color} height={36 * s} flip={flip} />
      <View style={{ backgroundColor: color, height: height * s, flexDirection: flip ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Math.max(22, (width - 620) / 2), paddingBottom: 38 * s }}>
        <Text style={{ flex: 1, fontFamily: F.bold, fontSize: 29 * s, lineHeight: 34 * s, color: text, textAlign: flip ? 'right' : 'left' }}>{title}</Text>
        <View style={{ width: 176 * s, height: 150 * s, marginTop: -34 * s, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
      </View>
    </Press>
  </View>
);
}

/** Свободная игра: любое упражнение пять раз подряд. Читать не нужно, хватает картинки. */
export function GamesScreen({ onOpen }: { onOpen: (p: GameKind) => void }) {
  const { s, width } = useScale();
  const inset = useSafeAreaInsets();
  // Слоги и чтение появляются, когда для них хватает пройденных букв
  const passed = passedLetters(useStore());

  return (
    <View style={{ flex: 1, backgroundColor: C.lime }}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: C.sun, paddingTop: inset.top + 14 * s }}>
          <Text accessibilityRole="header" style={{ marginHorizontal: Math.max(22, (width - 620) / 2), fontFamily: F.bold, fontSize: 44 * s, lineHeight: 52 * s, color: C.ink }}>Игры</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 4 * s, marginTop: 2 * s, marginBottom: 14 * s }}>
            <Art xml={SUNFLOWER} box="0 0 100 160" width={72 * s} />
            <Hedgehog width={196 * s} />
            <Art xml={SUNFLOWER} box="0 0 100 160" width={92 * s} />
          </View>
        </View>

        <Row onOpen={onOpen} id="trace" title="Посади букву" color={C.leaf} text={C.milk}>
          <View style={{ flexDirection: 'row', backgroundColor: C.soil, borderRadius: 26 * s, paddingHorizontal: 10 * s, paddingVertical: 8 * s, transform: [{ rotate: '-3deg' }] }}>
            <Vine char="А" size={74 * s} furrow /><Vine char="Я" size={74 * s} furrow />
          </View>
        </Row>
        <Row onOpen={onOpen} id="rain" title="Дождик из букв" color={C.sky} flip>
          <Art xml={CLOUD} box="0 0 165 100" width={134 * s} />
          <View style={{ flexDirection: 'row', gap: 12 * s, marginTop: 2 }}>
            {['М', 'О', 'У'].map((l, i) => <Text key={l} style={{ fontFamily: F.bold, fontSize: 30 * s, lineHeight: 36 * s, marginTop: (i % 2) * 8 * s, color: C.milk }}>{l}</Text>)}
          </View>
        </Row>
        <Row onOpen={onOpen} id="word" title="Голодная гусеница" color={C.lime}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {['Ж', 'У', 'К'].map((l, i) => (
              <View key={l} style={{ width: 42 * s, height: 42 * s, borderRadius: 21 * s, marginRight: -5 * s, marginTop: i % 2 ? -14 * s : 8 * s, backgroundColor: i % 2 ? '#56C46F' : C.leaf, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.bold, fontSize: 24 * s, lineHeight: 30 * s, color: C.milk }}>{l}</Text>
              </View>
            ))}
            <View style={{ marginTop: -26 * s }}><Art xml={CATERPILLAR_HEAD} box="0 0 100 110" width={60 * s} /></View>
          </View>
        </Row>
        <Row onOpen={onOpen} id="jam" title="Варим варенье" color={C.pink} flip>
          <View style={{ width: 108 * s, height: 124 * s }}>
            <Art xml={JAR_BACK} box="0 0 200 230" width={108 * s} style={{ position: 'absolute' }} />
            <View style={{ position: 'absolute', left: 12 * s, bottom: 6 * s, width: 86 * s, flexDirection: 'row', flexWrap: 'wrap-reverse' }}>
              {Array.from({ length: 5 }, (_, i) => <Art key={i} xml={berry(C.beet, '#8A1546')} width={28 * s} />)}
            </View>
            <Art xml={JAR_LID} box="0 0 200 50" width={108 * s} style={{ position: 'absolute', top: -3 * s }} />
            <View style={{ position: 'absolute', top: 27 * s, left: 28 * s, right: 28 * s, height: 30 * s, borderRadius: 8, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 24 * s, lineHeight: 30 * s, color: C.ink }}>5</Text></View>
          </View>
        </Row>
        <Row onOpen={onOpen} id="scales" title="Весы: сделай поровну" color={C.teal}>
          <Art xml={HOME_SCALES} box="0 0 200 142" width={164 * s} />
          <View style={{ position: 'absolute', left: 14 * s, top: 55 * s, flexDirection: 'row' }}><Pic name="морковь" size={24 * s} /><Pic name="морковь" size={24 * s} /></View>
          <View style={{ position: 'absolute', right: 15 * s, top: 38 * s }}><Pic name="яблоко" size={27 * s} /></View>
        </Row>
        <Row onOpen={onOpen} id="crow" title="Ёжик и ворона" color={C.lilac} flip>
          <Art xml={CROW} box={CROW_BOX} width={132 * s} />
          <View style={{ position: 'absolute', right: 6 * s, bottom: 22 * s, flexDirection: 'row' }}><Pic name="яблоко" size={36 * s} /><Pic name="яблоко" size={36 * s} /></View>
        </Row>
        <Row onOpen={onOpen} id="road" title="Тропа чисел" color={C.sky}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 * s }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <View key={n} style={{ width: 30 * s, height: (28 + n * 9) * s, borderTopLeftRadius: 9 * s, borderTopRightRadius: 9 * s, backgroundColor: n < 3 ? C.leafDeep : n === 3 ? C.sun : C.wood, alignItems: 'center', paddingTop: 3 * s }}><Text style={{ fontFamily: F.bold, fontSize: 20 * s, lineHeight: 25 * s, color: n === 3 ? C.ink : C.milk }}>{n}</Text></View>
            ))}
          </View>
          <View style={{ position: 'absolute', left: 50 * s, top: 26 * s }}><Hedgehog width={62 * s} plain /></View>
        </Row>
        <Row onOpen={onOpen} id="more" title="Где больше?" color={C.beet} text={C.milk} flip>
          <View style={{ flexDirection: 'row', gap: 10 * s }}>
            {[2, 5].map((n) => (
              <View key={n} style={{ width: 74 * s, height: 96 * s, borderRadius: 20 * s, backgroundColor: C.milk, flexDirection: 'row', flexWrap: 'wrap-reverse', justifyContent: 'center', alignContent: 'flex-start', padding: 6 * s }}>
                {Array.from({ length: n }, (_, i) => <Art key={i} xml={berry(C.tomato, C.tomatoDeep)} width={28 * s} />)}
              </View>
            ))}
          </View>
        </Row>
        <Row onOpen={onOpen} id="shape" title="Сложи картинку" color={C.lime}>
          <Svg width={110 * s} height={126 * s} viewBox="-4 -4 128 146">
            <Path d="M0 60L60 0V60Z" fill={C.tomato} stroke={C.milk} strokeWidth={4} strokeLinejoin="round" />
            <Path d="M60 0L120 60H60Z" fill={C.plum} stroke={C.milk} strokeWidth={4} strokeLinejoin="round" />
            <Path d="M0 60H120V138H0Z" fill={C.sun} stroke={C.milk} strokeWidth={4} strokeLinejoin="round" />
          </Svg>
        </Row>
        <Row onOpen={onOpen} id="pattern" title="Узор на заборе" color={C.teal} flip>
          <View style={{ flexDirection: 'row', gap: 4 * s }}>
            {(['яблоко', 'гриб', 'яблоко', 'гриб'] as const).map((n, i) => (
              <View key={i} style={{ width: 38 * s, height: 92 * s, borderTopLeftRadius: 19 * s, borderTopRightRadius: 19 * s, backgroundColor: C.wood, alignItems: 'center', paddingTop: 16 * s }}><Pic name={n} size={33 * s} /></View>
            ))}
          </View>
        </Row>
        <Row onOpen={onOpen} id="build" title="Собери букву" color={C.sun}>
          <Vine char="Р" size={96 * s} />
        </Row>
        <Row onOpen={onOpen} id="odd" title="Похожие буквы" color={C.pink} flip>
          <View style={{ flexDirection: 'row', gap: 6 * s }}>
            {['Ш', 'Щ', 'Ш'].map((l, i) => (
              <View key={i} style={{ width: 52 * s, height: 58 * s, borderRadius: 14 * s, backgroundColor: i === 1 ? C.sun : C.milk, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 34 * s, lineHeight: 42 * s, color: C.ink }}>{l}</Text></View>
            ))}
          </View>
        </Row>
        {gameReady('syllables', passed) ? (
        <Row onOpen={onOpen} id="syllables" title="Паровоз из слогов" color={C.sky}>
          <View style={{ flexDirection: 'row', gap: 6 * s }}>
            {['ЛУ', 'НА'].map((l, i) => (
              <View key={l} style={{ width: 74 * s, height: 58 * s, borderRadius: 14 * s, backgroundColor: i ? C.leafDeep : C.tomato, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 32 * s, lineHeight: 40 * s, color: C.milk }}>{l}</Text></View>
            ))}
          </View>
        </Row>
        ) : null}
        {gameReady('read', passed) ? (
        <Row onOpen={onOpen} id="read" title="Читаем слова" color={C.lime} flip>
          <View style={{ alignItems: 'center' }}>
            <Pic name="кольцо" size={70 * s} />
            <Text style={{ fontFamily: F.bold, fontSize: 26 * s, lineHeight: 32 * s, color: C.ink }}>КОЛЬЦО</Text>
          </View>
        </Row>
        ) : null}
      </ScrollView>
    </View>
  );
}
