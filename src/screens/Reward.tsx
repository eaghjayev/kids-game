import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BASKET, SUN, WATER, type Gift } from '../art/outfits';
import { note, sfx } from '../audio';
import { count } from '../data/russian';
import { streakOf, weekOf } from '../progress/days';
import { PLACES, wordsWith } from '../data/words';
import type { Station } from '../progress/lessons';
import { BASKET_SUNS, lessonsToday, rankOf, useStore, type Reward } from '../store';
import { C, F } from '../theme';
import { Art, Hedgehog, Hill, Pic, PopIn } from '../ui/Art';
import { Hand } from '../ui/Hand';
import { Petals } from '../ui/Petals';
import { BigButton, Press } from '../ui/Press';
import { useScale } from '../ui/scale';
import { SAY } from '../voice/phrases';
import { hush, say } from '../voice/say';
import { Vine } from '../ui/Vine';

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

/** Домик с тёплым окном */
const HOUSE = `<path d="M50 8L94 48H82V90H18V48H6Z" fill="${C.tomato}"/><path d="M24 46L50 22L76 46V84H24Z" fill="${C.wood}"/><rect x="38" y="48" width="24" height="24" rx="5" fill="${C.sun}"/><path d="M50 48V72M38 60H62" stroke="${C.milk}" stroke-width="4"/>`;

type Card = 'result' | 'streak' | 'rank' | 'station' | 'home';
type Props = { reward: Reward; sunsBefore: number; /** Пятая ступенька пройдена впервые */ station?: Station; /** Задание без экрана, которое взрослый читает вслух */ home?: string; onAgain?: () => void; onHome: () => void };

/** После урока: солнышки, потом (если есть повод) дни подряд, новое звание, новая гряда. */
export function RewardScreen({ reward, sunsBefore, station, home, onAgain, onHome }: Props) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const state = useStore();
  const streak = streakOf(state.days);
  const rank = rankOf(sunsBefore + reward.suns);
  const [cards] = useState<Card[]>(() => ['result', ...(station ? (['station'] as const) : []), ...(reward.newDay ? (['streak'] as const) : []), ...(rank.index > rankOf(sunsBefore).index ? (['rank'] as const) : []), ...(home ? (['home'] as const) : [])]);
  const [i, setI] = useState(0);
  const card = cards[i]!;
  const last = i === cards.length - 1;
  const days = count(streak, 'день', 'дня', 'дней');

  useEffect(() => {
    sfx(card === 'result' ? 'win' : card === 'home' ? 'rustle' : 'good');
    if (card === 'result') say(SAY.finished, { after: 1100 });
    if (card === 'station') say(station?.char ? [SAY.grown, SAY.built(station.char)] : SAY.stage, { after: 500 });
    if (card === 'streak') say(SAY.newDay, { after: 500 });
    if (card === 'rank') say(SAY.rank, { after: 500 });
    if (card === 'home') say([SAY.home, home!], { after: 400 });
  }, [card]);
  useEffect(() => hush, []);

  const sky = card === 'result' ? C.sky : card === 'streak' ? C.lilac : card === 'rank' ? C.pink : card === 'home' ? C.sun : C.lime;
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
        ) : card === 'home' ? (
          <>
            <T size={32 * s}>Задание от ёжика</T>
            <PopIn delay={150} style={{ marginTop: 20 * s, width: '100%', maxWidth: 460, backgroundColor: C.milk, borderRadius: 34 * s, paddingVertical: 26 * s, paddingHorizontal: 22 * s, alignItems: 'center', gap: 16 * s }}>
              <Art xml={HOUSE} width={96 * s} />
              <T size={27 * s}>{home!}</T>
              <T size={17 * s} color={C.beet}>Прочитайте ребёнку и сделайте вместе, без экрана</T>
            </PopIn>
          </>
        ) : (
          <>
            <T size={36 * s}>{station?.char ? 'Буква выросла!' : 'Этап пройден!'}</T>
            {station?.char ? (
              <>
                <PopIn delay={150} style={{ marginTop: 14 * s, backgroundColor: C.soil, borderRadius: 34 * s, padding: 12 * s }}><Vine char={station.char} size={150 * s} furrow /></PopIn>
                <View style={{ flexDirection: 'row', gap: 10 * s, marginTop: 16 * s }}>
                  {PLACES.map((p) => wordsWith(station.char!, p)[0]).filter((w, k, l) => w && l.indexOf(w) === k).map((w, k) => (
                    <PopIn key={w!.text} delay={500 + k * 200} style={{ width: 88 * s, height: 88 * s, borderRadius: 44 * s, backgroundColor: C.milk, alignItems: 'center', justifyContent: 'center' }}><Pic name={w!.text} size={64 * s} /></PopIn>
                  ))}
                </View>
              </>
            ) : null}
          </>
        )}
        <View style={{ flex: 1 }} />
        <Hedgehog width={(card === 'streak' || card === 'station' || card === 'home' ? 150 : 210) * s} mood="joy" style={{ marginBottom: -12 * s, zIndex: 1 }} />
      </View>
      <View style={{ width: '100%', zIndex: 2 }}>
        <Hill color={C.leaf} height={40 * s} />
        <View style={{ backgroundColor: C.leaf, paddingTop: 16 * s, paddingBottom: inset.bottom + 26 * s, paddingHorizontal: 24, gap: 12, alignItems: 'center' }}>
          <BigButton title={last && onAgain ? 'Готово' : 'Дальше'} icon={last && onAgain ? undefined : 'next'} color={C.ink} onPress={() => (last ? onHome() : setI(i + 1))} />
          {last && onAgain ? <BigButton title="Ещё раз" icon="again" color={C.beet} onPress={onAgain} /> : null}
        </View>
      </View>
      {card === 'streak' || card === 'home' ? null : <Petals />}
    </View>
  );
}

/** Буква пока даётся трудно: предлагаем пять коротких заданий, без укора и без обязательства */
export function ExtraScreen({ char, onStart, onLater }: { char: string; onStart: () => void; onLater: () => void }) {
  const { s } = useScale();
  useEffect(() => {
    say(SAY.extra(char), { after: 350 });
    return hush;
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.lilac, alignItems: 'center', justifyContent: 'center', gap: 20 * s, padding: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 * s }}>
        <Hedgehog width={170 * s} />
        <View style={{ width: 120 * s, height: 120 * s, borderRadius: 36 * s, backgroundColor: C.sun, alignItems: 'center', justifyContent: 'center' }}><T size={78 * s} color={C.tomatoDeep}>{char}</T></View>
      </View>
      <T size={30 * s}>{`Поиграем с буквой ${char} ещё чуть-чуть?`}</T>
      <BigButton title="Поиграем" icon="next" onPress={onStart} />
      <BigButton title="Потом" color={C.beet} onPress={onLater} />
    </View>
  );
}

/** Корзинка: три касания — и внутри наряд для ёжика */
export function BasketScreen({ gift, onOpen, onHome }: { gift: Gift | null; onOpen: () => void; onHome: () => void }) {
  const { s } = useScale();
  const inset = useSafeAreaInsets();
  const [taps, setTaps] = useState(0);
  useEffect(() => {
    say(SAY.basket, { after: 350 });
    return hush;
  }, []);
  const open = taps >= 3;
  const tap = () => {
    if (open) return;
    const n = taps + 1;
    setTaps(n);
    note(n * 2 - 1);
    if (n === 3) {
      onOpen();
      sfx('win');
      if (gift) say(SAY.gift, { after: 900 });
    }
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.pink, paddingTop: inset.top + 34 * s, paddingBottom: inset.bottom + 26 * s, paddingHorizontal: 20, alignItems: 'center' }}>
      <T size={36 * s}>{!open ? 'Постучи по корзинке' : gift ? gift.name : `+${BASKET_SUNS}`}</T>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {open ? (
          <PopIn>{gift ? <Hedgehog width={280 * s} mood="joy" wear={{ [gift.slot]: gift.id }} /> : <Art xml={SUN} width={230 * s} />}</PopIn>
        ) : (
          <Press key={taps} label="Открыть корзинку" quiet onPress={tap} style={{ padding: 20 }}>
            <View style={{ transform: [{ rotate: ['0deg', '-7deg', '8deg'][taps]! }, { scale: 1 + taps * 0.07 }] }}><Art xml={BASKET(false)} box="0 0 120 110" width={250 * s} /></View>
            <Hand size={84 * s} style={{ right: 30 * s, bottom: -10 * s }} />
          </Press>
        )}
        {open ? <View style={{ marginTop: -10 * s }}><Art xml={BASKET(true)} box="0 0 120 110" width={130 * s} /></View> : (
          <View style={{ flexDirection: 'row', gap: 12 * s }}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 20 * s, height: 20 * s, borderRadius: 10 * s, backgroundColor: i < taps ? C.ink : C.milk }} />)}</View>
        )}
      </View>
      <View style={{ minHeight: 70 * s }}>{open ? <BigButton title={gift ? 'Надеваем!' : 'Дальше'} color={C.ink} onPress={onHome} /> : null}</View>
      {open ? <Petals /> : null}
    </View>
  );
}

