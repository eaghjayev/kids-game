import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GIFTS, type Gift } from '../art/outfits';
import { sfx } from '../audio';
import { setState, useStore } from '../store';
import { C, F } from '../theme';
import { Hedgehog, Hill } from '../ui/Art';
import { Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { Week } from './Reward';

/** Домик ёжика: дни игры и наряды из корзинок */
export function HeroScreen() {
  const { s, width } = useScale();
  const inset = useSafeAreaInsets();
  const state = useStore();

  const inner = Math.min(width, 620) - 36;
  const cols = width > 600 ? 4 : 3;
  const cell = (inner - 10 * (cols - 1)) / cols;

  const tile = (g: Gift) => {
    const mine = state.gifts.includes(g.id);
    const on = state.wear[g.slot] === g.id;
    return (
      <Press key={g.id} label={mine ? `${g.name}${on ? ', надето' : ''}` : 'Ещё в корзинке'} onPress={() => {
        if (!mine) return sfx('nope');
        setState({ wear: { ...state.wear, [g.slot]: on ? undefined : g.id } });
      }} style={{ width: cell, height: cell * 0.96, borderRadius: 24 * s, backgroundColor: on ? C.lime : mine ? C.milk : '#7B3358', alignItems: 'center', justifyContent: 'center' }}>
        {mine ? <Hedgehog width={cell * 0.78} wear={{ [g.slot]: g.id }} /> : <Text style={{ fontFamily: F.bold, fontSize: 40 * s, lineHeight: 50 * s, color: C.pink }}>?</Text>}
      </Press>
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.soil }} bounces={false} showsVerticalScrollIndicator={false}>
      <View style={{ backgroundColor: C.sky, paddingTop: inset.top + 20 * s, alignItems: 'center' }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 38 * s, lineHeight: 46 * s, color: C.ink }}>Домик ёжика</Text>
        <View style={{ height: 34 * s }} />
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
