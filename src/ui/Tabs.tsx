import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TABS } from '../art/outfits';
import { thirsty, useStore } from '../store';
import { C } from '../theme';
import { Art } from './Art';
import { Press } from './Press';
import { useScale } from './scale';

export type Tab = keyof typeof TABS;
const LABELS: Record<Tab, string> = { path: 'Тропинка', games: 'Игры', garden: 'Мои грядки', hero: 'Ёжик' };

export function Tabs({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const dry = thirsty(useStore()).length > 0;
  return (
    <View accessibilityRole="tablist" style={{ backgroundColor: C.milk, paddingTop: 8, paddingBottom: Math.max(inset.bottom, 8), flexDirection: 'row', justifyContent: 'center', gap: 14 * s }}>
      {(Object.keys(TABS) as Tab[]).map((t) => (
        <Press key={t} label={t === 'garden' && dry ? 'Мои грядки, пора полить' : LABELS[t]} onPress={() => onTab(t)} style={{ width: 74 * s, height: 56 * s, borderRadius: 24 * s, backgroundColor: t === tab ? C.sun : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          <Art xml={TABS[t]} width={38 * s} />
          {t === 'garden' && dry ? <View style={{ position: 'absolute', top: 5 * s, right: 14 * s, width: 16 * s, height: 16 * s, borderRadius: 8 * s, backgroundColor: C.skyDeep, borderWidth: 2, borderColor: C.milk }} /> : null}
        </Press>
      ))}
    </View>
  );
}
