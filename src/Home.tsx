import { useEffect, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { berry, CATERPILLAR_HEAD, CLOUD, CROW, CROW_BOX, HOME_SCALES, ICONS, JAR_BACK, JAR_LID, SUNFLOWER } from './art/characters';
import { say } from './audio';
import { useStore } from './store';
import { C, F } from './theme';
import { Art, Hedgehog, Hill, Pic } from './ui/Art';
import { useScale } from './ui/scale';
import { Press } from './ui/Press';
import { Vine } from './ui/Vine';

export type Place = 'trace' | 'rain' | 'caterpillar' | 'jam' | 'scales' | 'crow' | 'garden';

function Row({ id, title, color, text = C.ink, flip, children, height = 148, onOpen }: { id: Place; title: string; color: string; text?: string; flip?: boolean; children: ReactNode; height?: number; onOpen: (p: Place) => void }) {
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

/** Огород сверху вниз: каждый холм — игра. Читать не нужно, хватает картинки. */
export function Home({ onOpen, onParents }: { onOpen: (p: Place) => void; onParents: () => void }) {
  const { s, width } = useScale();
  const inset = useSafeAreaInsets();
  const { planted, flowers } = useStore();
  useEffect(() => say('Привет! Это мой огород. Во что поиграем?'), []);

  return (
    <View style={{ flex: 1, backgroundColor: C.soilDark }}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: C.sun, paddingTop: inset.top + 14 * s }}>
          <View style={{ paddingHorizontal: Math.max(22, (width - 620) / 2), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 50 * s, lineHeight: 52 * s, color: C.ink }}>{'Азбука\nна грядке'}</Text>
            <Press label="Для взрослых" onPress={onParents} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Art xml={ICONS.gear} width={34} /></Press>
          </View>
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
        <Row onOpen={onOpen} id="caterpillar" title="Голодная гусеница" color={C.lime}>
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
        <Row onOpen={onOpen} id="garden" title="Мои грядки" color={C.soil} text={C.milk} height={176}>
          <View style={{ flexDirection: 'row' }}><Pic name="морковь" size={62 * s} /><Pic name="свёкла" size={62 * s} /><Pic name="редис" size={62 * s} /></View>
        </Row>
        <View style={{ backgroundColor: C.soil, marginTop: -40 * s, paddingBottom: inset.bottom + 26 * s, paddingHorizontal: Math.max(22, (width - 620) / 2) }}>
          <Text style={{ fontFamily: F.bold, fontSize: 18 * s, lineHeight: 24 * s, color: C.pink }}>{`Посажено: ${planted.length}. Подсолнухов: ${flowers}`}</Text>
        </View>
      </ScrollView>
    </View>
  );
}
