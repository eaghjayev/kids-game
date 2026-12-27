import { useEffect, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ICONS, SPROUT } from '../art/characters';
import { hush, note, say, sfx } from '../audio';
import { getState, setState } from '../store';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill, PopIn, type Mood } from './Art';
import { Finale } from './Finale';
import { Press, RoundButton } from './Press';
import { useScale } from './scale';

export const ROUNDS = 5;

/** Пять заданий подряд, потом праздник. */
export function useRounds() {
  const [round, setRound] = useState(0);
  const [game, setGame] = useState(0);
  return {
    round,
    /** Номер партии: по нему игры перемешивают задания заново */
    game,
    done: round >= ROUNDS,
    next: () => setRound((r) => r + 1),
    restart: () => {
      setRound(0);
      setGame((g) => g + 1);
    },
  };
}

type FrameProps = {
  sky: string;
  ground: string;
  /** Что написано у ёжика */
  text: string;
  /** Как произнести, если отличается от написанного */
  voice?: string;
  /** Фраза звучит сама, когда меняется задание; остальные реплики игра говорит через say() */
  sayKey?: string | number;
  mood?: Mood;
  round?: number;
  onHome: () => void;
  onRestart?: () => void;
  children: ReactNode;
};

export function Frame({ sky, ground, text, voice, sayKey, mood = 'happy', round, onHome, onRestart, children }: FrameProps) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const done = round !== undefined && round >= ROUNDS;

  useEffect(() => {
    if (!done) say(voice ?? text);
  }, [sayKey, done]);
  useEffect(() => hush, []);
  useEffect(() => {
    if (!done) return;
    setState({ flowers: getState().flowers + 1 });
    sfx('win');
    say('Урожай собран! У тебя вырос подсолнух!');
  }, [done]);

  if (done) return <Finale sky={sky} ground={ground} onHome={onHome} onRestart={onRestart!} />;

  return (
    <View style={{ flex: 1, backgroundColor: sky }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
        <Hill color={ground} height={40 * s} />
        <View style={{ height: 90 * s + inset.bottom, backgroundColor: ground }} />
      </View>

      <View style={{ paddingTop: inset.top + 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <RoundButton icon="home" label="Домой" onPress={onHome} size={54 * s} />
        {round !== undefined ? (
          <View accessibilityLabel={`Задание ${round + 1} из ${ROUNDS}`} style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 6 * s }}>
            {Array.from({ length: ROUNDS }, (_, i) => (
              <View key={i} style={{ width: 36 * s, height: 42 * s, alignItems: 'center', justifyContent: 'flex-end' }}>
                {i < round ? <PopIn style={{ marginBottom: -4 * s }}><Art xml={SPROUT} width={32 * s} /></PopIn> : null}
                <View style={{ width: 30 * s, height: 11 * s, borderTopLeftRadius: 15 * s, borderTopRightRadius: 15 * s, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, backgroundColor: C.soil, opacity: i <= round ? 1 : 0.4 }} />
              </View>
            ))}
          </View>
        ) : null}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginTop: 10 * s }}>
        <Hedgehog width={92 * s} mood={mood} />
        <View style={{ width: 0, height: 0, borderTopWidth: 9, borderBottomWidth: 9, borderRightWidth: 14, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: C.milk, marginLeft: 6, marginRight: -1 }} />
        <View style={{ flex: 1 }}>
          <Press label={`Повторить: ${voice ?? text}`} quiet onPress={() => say(voice ?? text)} style={{ backgroundColor: C.milk, borderRadius: 22, paddingVertical: 12 * s, paddingLeft: 16, paddingRight: 12, minHeight: 64 * s, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, fontFamily: F.bold, fontSize: 20 * s, lineHeight: 25 * s, color: C.ink }}>{text}</Text>
            <Art xml={ICONS.ear} width={26 * s} />
          </Press>
        </View>
      </View>

      <View style={{ flex: 1, paddingBottom: inset.bottom, width: '100%', maxWidth: 680, alignSelf: 'center' }}>{children}</View>
    </View>
  );
}
