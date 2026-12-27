import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GIFTS, SUN, type Gift } from '../art/outfits';
import { say } from '../audio';
import { rankOf, setState, useStore } from '../store';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill } from '../ui/Art';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { Week } from './Reward';

/** Домик ёжика: звание, неделя и наряды из корзинок */
export function HeroScreen() {
  const { s, width } = useScale();
  const inset = useSafeAreaInsets();
  const state = useStore();
  const rank = rankOf(state.suns);
  const part = rank.next ? (state.suns - rank.from) / (rank.next.from - rank.from) : 1;
  useEffect(() => say(state.gifts.length ? 'Во что меня нарядим?' : 'Наряды лежат в корзинках на тропинке'), []);

  const inner = Math.min(width, 620) - 36;
  const cols = width > 600 ? 4 : 3;
  const cell = (inner - 10 * (cols - 1)) / cols;

  const tile = (g: Gift) => {
    const mine = state.gifts.includes(g.id);
    const on = state.wear[g.slot] === g.id;
    return (
      <Press key={g.id} label={mine ? `${g.name}${on ? ', надето' : ''}` : 'Ещё в корзинке'} onPress={() => {
        if (!mine) return say('Этот наряд ждёт в корзинке на тропинке');
        say(on ? 'Снимаем!' : g.name);
        setState({ wear: { ...state.wear, [g.slot]: on ? undefined : g.id } });
      }} style={{ width: cell, height: cell * 0.96, borderRadius: 24 * s, backgroundColor: on ? C.lime : mine ? C.milk : '#7B3358', alignItems: 'center', justifyContent: 'center' }}>
        {mine ? <Hedgehog width={cell * 0.78} wear={{ [g.slot]: g.id }} /> : <Text style={{ fontFamily: F.bold, fontSize: 40 * s, lineHeight: 50 * s, color: C.pink }}>?</Text>}
      </Press>
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.soil }} bounces={false} showsVerticalScrollIndicator={false}>
      <View style={{ backgroundColor: C.sky, paddingTop: inset.top + 20 * s, alignItems: 'center' }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 38 * s, lineHeight: 46 * s, color: C.ink }}>{rank.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 * s, marginTop: 8 * s, marginBottom: 34 * s }}>
          <Art xml={SUN} width={44 * s} />
          <View accessibilityLabel={rank.next ? `До звания ${rank.next.name} осталось ${rank.next.from - state.suns}` : 'Самое высокое звание'} style={{ width: 190 * s, height: 20 * s, borderRadius: 10 * s, backgroundColor: C.milk, overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(5, part * 100)}%`, height: '100%', borderRadius: 10 * s, backgroundColor: C.sunDeep }} />
          </View>
          <Text style={{ fontFamily: F.bold, fontSize: 20 * s, lineHeight: 26 * s, color: C.ink }}>{rank.next ? `${state.suns} из ${rank.next.from}` : String(state.suns)}</Text>
        </View>
        <Hedgehog width={216 * s} style={{ marginBottom: -14 * s, zIndex: 1 }} />
      </View>
      <View style={{ backgroundColor: C.sky }}><Hill color={C.soil} height={36 * s} /></View>
      <View style={{ alignItems: 'center', paddingTop: 12 * s, paddingBottom: 26 * s, gap: 18 * s }}>
        <Week />
        <View style={{ width: inner, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{GIFTS.map(tile)}</View>
      </View>
    </ScrollView>
  );
}
