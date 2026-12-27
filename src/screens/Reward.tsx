import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BASKET, SUN, WATER, type Gift } from '../art/outfits';
import { note, say, sfx } from '../audio';
import { count } from '../data/russian';
import { streakOf, weekOf } from '../progress/days';
import { lessonsToday, rankOf, useStore, type Reward } from '../store';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill, PopIn } from '../ui/Art';
import { Petals } from '../ui/Petals';
import { BigButton, Press } from '../ui/Press';
import { useScale } from '../ui/scale';

const T = ({ children, size, color = C.ink }: { children: string; size: number; color?: string }) => (
  <Text style={{ fontFamily: F.bold, fontSize: size, lineHeight: size * 1.22, color, textAlign: 'center' }}>{children}</Text>
);

/** Капли на сегодня: сколько уроков уже сделано из намеченных */
function Goal() {
  const { s } = useScale();
  const state = useStore();
  const n = lessonsToday(state);
  return (
    <View style={{ flexDirection: 'row', gap: 8 * s }} accessibilityLabel={`Сегодня уроков: ${n} из ${state.goal}`}>
      {Array.from({ length: state.goal }, (_, i) => (
        <View key={i} style={{ opacity: i < n ? 1 : 0.28 }}><Art xml={WATER} width={46 * s} /></View>
      ))}
    </View>
  );
}

export function Week() {
  const { s } = useScale();
  const { days } = useStore();
  return (
    <View style={{ flexDirection: 'row', gap: 6 * s, backgroundColor: C.milk, borderRadius: 26 * s, paddingVertical: 14 * s, paddingHorizontal: 14 * s }}>
      {weekOf(days).map((d) => (
        <View key={d.name} accessibilityLabel={`${d.name}: ${d.done ? 'занимались' : 'не занимались'}`} style={{ width: 38 * s, alignItems: 'center', gap: 4 * s }}>
          <T size={16 * s} color={d.today ? C.tomatoDeep : C.ink}>{d.name}</T>
          <View style={{ width: 36 * s, height: 36 * s, alignItems: 'center', justifyContent: 'center' }}>
            {d.done ? <Art xml={WATER} width={34 * s} /> : <View style={{ width: 14 * s, height: 14 * s, borderRadius: 7 * s, backgroundColor: C.ink, opacity: d.future ? 0.12 : 0.3 }} />}
          </View>
        </View>
      ))}
    </View>
  );
}

type Card = 'result' | 'streak' | 'rank' | 'unit';
type Props = { reward: Reward; sunsBefore: number; unitDone: boolean; onAgain?: () => void; onHome: () => void };

/** После урока: солнышки, потом (если есть повод) дни подряд, новое звание, новая гряда. */
export function RewardScreen({ reward, sunsBefore, unitDone, onAgain, onHome }: Props) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const state = useStore();
  const streak = streakOf(state.days);
  const rank = rankOf(sunsBefore + reward.suns);
  const [cards] = useState<Card[]>(() => ['result', ...(reward.newDay ? (['streak'] as const) : []), ...(rank.index > rankOf(sunsBefore).index ? (['rank'] as const) : []), ...(unitDone ? (['unit'] as const) : [])]);
  const [i, setI] = useState(0);
  const card = cards[i]!;
  const last = i === cards.length - 1;
  const days = count(streak, 'день', 'дня', 'дней');

  useEffect(() => {
    if (card === 'result') {
      sfx('win');
      say(`Урок пройден! ${reward.perfect ? 'Без единой ошибки! ' : ''}${reward.goalReached ? 'На сегодня огород полит!' : ''}`);
    } else {
      sfx('good');
      say(card === 'streak' ? (streak > 1 ? `${days} подряд! Огород растёт!` : 'Первый день! Приходи завтра!') : card === 'rank' ? `Теперь ты ${rank.name}!` : 'Гряда готова! Идём дальше!');
    }
  }, [card]);

  const sky = card === 'result' ? C.sky : card === 'streak' ? C.lilac : card === 'rank' ? C.pink : C.lime;
  return (
    <View style={{ flex: 1, backgroundColor: sky, paddingTop: inset.top + 24 * s, alignItems: 'center' }}>
      <View key={card} style={{ flex: 1, width: '100%', paddingHorizontal: 20, alignItems: 'center' }}>
        {card === 'result' ? (
          <>
            <T size={40 * s}>Урок пройден!</T>
            <PopIn delay={250} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * s, marginTop: 14 * s }}>
              <Art xml={SUN} width={74 * s} />
              <T size={52 * s}>{`+${reward.suns}`}</T>
            </PopIn>
            {reward.perfect ? <PopIn delay={600}><T size={22 * s}>Без единой ошибки</T></PopIn> : null}
            <View style={{ marginTop: 18 * s, backgroundColor: C.milk, borderRadius: 28 * s, paddingVertical: 14 * s, paddingHorizontal: 24 * s, alignItems: 'center', gap: 8 * s }}>
              <T size={20 * s}>{lessonsToday(state) >= state.goal ? 'На сегодня огород полит' : 'Поливаем огород сегодня'}</T>
              <Goal />
            </View>
          </>
        ) : card === 'streak' ? (
          <>
            <PopIn><Art xml={WATER} width={120 * s} /></PopIn>
            <T size={42 * s}>{streak > 1 ? `${days} подряд` : 'Первый день'}</T>
            <View style={{ height: 18 * s }} />
            <Week />
          </>
        ) : card === 'rank' ? (
          <>
            <T size={26 * s}>Новое звание</T>
            <PopIn delay={200}><T size={46 * s}>{rank.name}</T></PopIn>
          </>
        ) : (
          <>
            <T size={42 * s}>Гряда готова!</T>
            <T size={24 * s}>Дальше тебя ждут новые буквы</T>
          </>
        )}
        <View style={{ flex: 1 }} />
        <Hedgehog width={(card === 'streak' ? 170 : 210) * s} mood="joy" style={{ marginBottom: -12 * s, zIndex: 1 }} />
      </View>
      <View style={{ width: '100%', zIndex: 2 }}>
        <Hill color={C.leaf} height={40 * s} />
        <View style={{ backgroundColor: C.leaf, paddingTop: 16 * s, paddingBottom: inset.bottom + 26 * s, paddingHorizontal: 24, gap: 12, alignItems: 'center' }}>
          <BigButton title={last && onAgain ? 'Готово' : 'Дальше'} icon={last && onAgain ? undefined : 'next'} color={C.ink} onPress={() => (last ? onHome() : setI(i + 1))} />
          {last && onAgain ? <BigButton title="Ещё раз" icon="again" color={C.beet} onPress={onAgain} /> : null}
        </View>
      </View>
      {card === 'streak' ? null : <Petals />}
    </View>
  );
}

/** Корзинка: три касания — и внутри наряд для ёжика */
export function BasketScreen({ gift, onOpen, onHome }: { gift: Gift; onOpen: () => void; onHome: () => void }) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const [taps, setTaps] = useState(0);
  const open = taps >= 3;
  useEffect(() => say('Подарок! Постучи по корзинке!'), []);
  const tap = () => {
    if (open) return;
    const n = taps + 1;
    setTaps(n);
    note(n * 2 - 1);
    if (n === 3) {
      onOpen();
      sfx('win');
      say(`${gift.name}! Тебе нравится?`);
    }
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.pink, paddingTop: inset.top + 34 * s, paddingBottom: inset.bottom + 26 * s, paddingHorizontal: 20, alignItems: 'center' }}>
      <T size={36 * s}>{open ? gift.name : 'Подарок для ёжика'}</T>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {open ? (
          <PopIn><Hedgehog width={280 * s} mood="joy" wear={{ [gift.slot]: gift.id }} /></PopIn>
        ) : (
          <Press key={taps} label="Открыть корзинку" quiet onPress={tap} style={{ padding: 20 }}>
            <View style={{ transform: [{ rotate: ['0deg', '-7deg', '8deg'][taps]! }, { scale: 1 + taps * 0.07 }] }}><Art xml={BASKET(false)} box="0 0 120 110" width={250 * s} /></View>
          </Press>
        )}
        {open ? <View style={{ marginTop: -10 * s }}><Art xml={BASKET(true)} box="0 0 120 110" width={130 * s} /></View> : (
          <View style={{ flexDirection: 'row', gap: 12 * s }}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 20 * s, height: 20 * s, borderRadius: 10 * s, backgroundColor: i < taps ? C.ink : C.milk }} />)}</View>
        )}
      </View>
      <View style={{ minHeight: 70 * s }}>{open ? <BigButton title="Надеваем!" color={C.ink} onPress={onHome} /> : null}</View>
      {open ? <Petals /> : null}
    </View>
  );
}

