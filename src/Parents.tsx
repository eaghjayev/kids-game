import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hasRussianVoice, hush, say } from './audio';
import { int, shuffle } from './data/russian';
import { resetProgress, setState, useStore } from './store';
import { C, F } from './theme';
import { Press, RoundButton } from './ui/Press';

const T = ({ children, size = 20, color = C.ink }: { children: ReactNode; size?: number; color?: string }) => (
  <Text style={{ fontFamily: F.bold, fontSize: size, lineHeight: size * 1.3, color }}>{children}</Text>
);

const Choice = ({ on, title, onPress, color = C.leafDeep }: { on: boolean; title: string; onPress: () => void; color?: string }) => (
  <Press label={title} onPress={onPress} style={{ minHeight: 52, minWidth: 92, paddingHorizontal: 20, borderRadius: 26, backgroundColor: on ? color : C.white, alignItems: 'center', justifyContent: 'center' }}>
    <T color={on ? C.milk : C.ink}>{title}</T>
  </Press>
);

/** Простой замок от малышей: таблица умножения. */
function Gate({ onOpen }: { onOpen: () => void }) {
  const [seed, setSeed] = useState(0);
  const q = useMemo(() => {
    const a = int(6, 9);
    const b = int(6, 9);
    return { a, b, options: shuffle([a * b, a * b + int(1, 4), a * b - int(1, 4), a * b + 10]) };
  }, [seed]);
  return (
    <View style={{ gap: 20 }}>
      <T size={24}>{`Для взрослых: сколько будет ${q.a} × ${q.b}?`}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {q.options.map((n) => <Choice key={n} on={false} title={String(n)} onPress={() => (n === q.a * q.b ? onOpen() : setSeed(seed + 1))} />)}
      </View>
    </View>
  );
}

const Row = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 56 }}>
    <View style={{ flex: 1 }}><T>{title}</T></View>
    {children}
  </View>
);

export function Parents({ onHome }: { onHome: () => void }) {
  const inset = useSafeAreaInsets();
  const state = useStore();
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [voice, setVoice] = useState<boolean | null>(null);
  useEffect(() => {
    hush();
    hasRussianVoice().then(setVoice);
  }, []);
  const toggle = { trackColor: { true: C.leaf, false: '#D8B9C8' }, thumbColor: C.white };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFE3EA', paddingTop: inset.top + 8 }}>
      <View style={{ paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <RoundButton icon="home" label="Домой" onPress={onHome} />
        <T size={32}>Для взрослых</T>
      </View>
      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: inset.bottom + 30, gap: 14, width: '100%', maxWidth: 620, alignSelf: 'center' }}>
        {!open ? <Gate onOpen={() => setOpen(true)} /> : (
          <>
            <Row title="Считаем до">
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Choice on={state.max === 5} title="5" onPress={() => setState({ max: 5 })} />
                <Choice on={state.max === 10} title="10" onPress={() => setState({ max: 10 })} />
              </View>
            </Row>
            <Row title="Звуки"><Switch accessibilityLabel="Звуки" value={state.sound} onValueChange={(sound) => setState({ sound })} {...toggle} /></Row>
            <Row title="Голос ёжика"><Switch accessibilityLabel="Голос ёжика" value={state.voice} onValueChange={(v) => { setState({ voice: v }); if (v) say('Привет! Я ёжик!'); }} {...toggle} /></Row>
            {voice === false ? <T size={17} color={C.tomatoDeep}>На устройстве нет русского голоса. Скачайте его в настройках телефона, в разделе озвучивания текста.</T> : null}
            <Row title={`Посажено букв и цифр: ${state.planted.length} из 43`}>
              {asking ? null : <Choice on={false} title="Сбросить" onPress={() => setAsking(true)} />}
            </Row>
            {asking ? (
              <View style={{ gap: 12 }}>
                <T>Удалить все посаженные буквы и подсолнухи? Вернуть их не получится.</T>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Choice on title="Удалить" color={C.tomatoDeep} onPress={() => { resetProgress(); setAsking(false); }} />
                  <Choice on={false} title="Оставить" onPress={() => setAsking(false)} />
                </View>
              </View>
            ) : null}
            <T size={17}>Играйте по 10–15 минут и называйте звуки вслух вместе с ребёнком: «б», а не «бэ». Ёжик произносит названия букв, а звуки лучше слышны от вас.</T>
          </>
        )}
      </ScrollView>
    </View>
  );
}
