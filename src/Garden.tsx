import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SUNFLOWER } from './art/characters';
import { say } from './audio';
import { DIGITS, LETTERS, type Glyph } from './data/letters';
import { useStore } from './store';
import { C, F } from './theme';
import { Art, Hill, Pic } from './ui/Art';
import { useScale } from './ui/scale';
import { Press, RoundButton } from './ui/Press';
import { Vine } from './ui/Vine';

/** Все грядки: выбирай любую букву или цифру. Посаженные уже выросли. */
export function Garden({ onHome, onPick }: { onHome: () => void; onPick: (char: string) => void }) {
  const { s, width } = useScale();
  const inset = useSafeAreaInsets();
  const { planted, flowers } = useStore();
  useEffect(() => say('Вот мои грядки. Выбирай, что посадим!'), []);

  const inner = Math.min(width, 720) - 28;
  const cols = width > 600 ? 6 : 4;
  const cell = inner / cols;

  const bed = (g: Glyph) => {
    const grown = planted.includes(g.char);
    return (
      <Press key={g.char} label={`${g.char}, ${grown ? g.word : 'ещё не посажена'}`} onPress={() => onPick(g.char)} style={{ width: cell, height: cell * 1.2, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 }}>
        {grown ? (
          <View style={{ marginBottom: -cell * 0.1, zIndex: 1 }}>{g.picture ? <Pic name={g.picture} size={cell * 0.6} /> : <Vine char={g.char} size={cell * 0.52} />}</View>
        ) : null}
        <View style={{ width: cell * 0.88, height: cell * 0.52, borderTopLeftRadius: cell * 0.44, borderTopRightRadius: cell * 0.44, borderBottomLeftRadius: 12, borderBottomRightRadius: 12, backgroundColor: grown ? C.soilDark : '#7B3358', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Text style={{ fontFamily: F.bold, fontSize: cell * 0.36, lineHeight: cell * 0.46, color: grown ? C.sun : C.milk }}>{g.char}</Text>
        </View>
      </Press>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.sky }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%', backgroundColor: C.soil }} />
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: inset.top + 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <RoundButton icon="home" label="Домой" onPress={onHome} size={54 * s} />
          <Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 36 * s, lineHeight: 44 * s, color: C.ink }}>Мои грядки</Text>
        </View>
        <View style={{ height: 116 * s, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', marginBottom: -22 * s }}>
          {flowers === 0 ? (
            <Text style={{ fontFamily: F.bold, fontSize: 18 * s, lineHeight: 24 * s, color: C.ink, textAlign: 'center', paddingHorizontal: 30, paddingBottom: 46 * s }}>Доиграй любую игру, и здесь вырастет подсолнух</Text>
          ) : Array.from({ length: Math.min(flowers, 9) }, (_, i) => <View key={i} style={{ marginHorizontal: -7 * s, marginBottom: ((i * 7) % 3) * -8 * s }}><Art xml={SUNFLOWER} box="0 0 100 160" width={62 * s} /></View>)}
        </View>
        <Hill color={C.soil} height={36 * s} />
        <View style={{ backgroundColor: C.soil, alignItems: 'center', paddingHorizontal: 14, paddingBottom: inset.bottom + 24 }}>
          <View style={{ width: inner, flexDirection: 'row', flexWrap: 'wrap' }}>{LETTERS.map(bed)}</View>
          <Text accessibilityRole="header" style={{ alignSelf: 'flex-start', fontFamily: F.bold, fontSize: 30 * s, lineHeight: 38 * s, color: C.milk, marginTop: 18, marginLeft: 8 }}>Цифры</Text>
          <View style={{ width: inner, flexDirection: 'row', flexWrap: 'wrap' }}>{DIGITS.map(bed)}</View>
        </View>
      </ScrollView>
    </View>
  );
}
