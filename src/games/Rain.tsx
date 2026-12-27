import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { CLOUD, DROP, SPROUT, SUNFLOWER } from '../art/characters';
import { buzz, note, say, sfx } from '../audio';
import { FIRST_LETTERS, GLYPHS, LETTERS } from '../data/letters';
import { int, pick, praise, shuffle } from '../data/russian';
import { getState } from '../store';
import { C, F } from '../theme';
import { Art, ND, PopIn, useLater, type Mood } from '../ui/Art';
import { Frame, useRounds } from '../ui/Frame';
import { useScale } from '../ui/scale';

const NEED = 3;
const LANES = 4;
const ALL = LETTERS.map((l) => l.char);

type DropProps = { lane: number; laneWidth: number; height: number; size: number; getLetter: () => string; onHit: (letter: string) => boolean };

function LetterDrop({ lane, laneWidth, height, size, getLetter, onHit }: DropProps) {
  const [letter, setLetter] = useState(getLetter);
  const [turn, setTurn] = useState(0);
  const y = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const hit = useRef(false);
  const fresh = useRef(getLetter);
  fresh.current = getLetter;

  useEffect(() => {
    hit.current = false;
    y.setValue(0);
    scale.setValue(1);
    if (turn) setLetter(fresh.current());
    const a = Animated.timing(y, { toValue: 1, duration: int(6200, 8200), delay: turn ? int(100, 900) : lane * 900, easing: Easing.linear, useNativeDriver: ND });
    a.start(({ finished }) => finished && setTurn((t) => t + 1));
    return () => a.stop();
  }, [turn, lane, y, scale]);

  const press = () => {
    if (hit.current) return;
    if (onHit(letter)) {
      hit.current = true;
      Animated.timing(scale, { toValue: 0, duration: 180, useNativeDriver: ND }).start(() => setTurn((t) => t + 1));
    } else {
      Animated.sequence([1, -1, 1, 0].map((toValue) => Animated.timing(shake, { toValue, duration: 70, useNativeDriver: ND }))).start();
    }
  };

  return (
    <Animated.View
      style={{
        position: 'absolute', top: 0, left: lane * laneWidth + (laneWidth - size) / 2, width: size,
        opacity: y.interpolate({ inputRange: [0, 0.04, 0.92, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateY: y.interpolate({ inputRange: [0, 1], outputRange: [20, height - size * 1.1] }) },
          { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] }) },
          { scale },
        ],
      }}
    >
      {/* Капля движется, поэтому ловим её в момент касания, а не когда палец отпустили */}
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Капля ${letter}`}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={press}
        onAccessibilityTap={press}
        hitSlop={10}
        onStartShouldSetResponder={() => true}
        onResponderGrant={press}
      >
        <Art xml={DROP} box="0 0 100 120" width={size} />
        <Text style={{ position: 'absolute', left: 0, right: 0, top: size * 0.44, textAlign: 'center', fontFamily: F.bold, fontSize: size * 0.5, lineHeight: size * 0.62, color: C.ink }}>{letter}</Text>
      </View>
    </Animated.View>
  );
}

export function Rain({ onHome }: { onHome: () => void }) {
  const { s } = useScale();
  const { round, game, next, restart } = useRounds();
  const later = useLater();
  // Ловим знакомые буквы: сначала посаженные, потом самые простые
  const targets = useMemo(() => {
    const known = getState().planted.filter((c) => ALL.includes(c));
    const pool = shuffle(known).concat(shuffle(FIRST_LETTERS.filter((c) => !known.includes(c))));
    return pool.slice(0, 5);
  }, [game]);
  const target = targets[round % targets.length]!;
  const [caught, setCaught] = useState(0);
  const [mood, setMood] = useState<Mood>('happy');
  const [area, setArea] = useState({ w: 0, h: 0 });
  const others = useMemo(() => shuffle(ALL.filter((c) => c !== target)).slice(0, 5), [target]);

  const onHit = (letter: string) => {
    if (caught >= NEED) return false;
    if (letter !== target) {
      sfx('nope');
      setMood('think');
      say(`Это ${GLYPHS.get(letter)!.name}. А нам нужна ${GLYPHS.get(target)!.name}`);
      return false;
    }
    buzz('success');
    sfx('drop');
    note(caught * 2);
    const n = caught + 1;
    setCaught(n);
    setMood('happy');
    if (n === NEED) {
      setMood('joy');
      sfx('good');
      say(praise());
      later(() => {
        setCaught(0);
        setMood('happy');
        next();
      }, 1900);
    }
    return true;
  };

  const size = Math.min((area.w / LANES) * 0.86, 96 * s);

  return (
    <Frame sky={C.sky} ground={C.leaf} onHome={onHome} round={round} onRestart={restart} mood={mood} text={`Лови капли с буквой ${target}`} voice={`Лови капли с буквой ${GLYPHS.get(target)!.name}`} sayKey={round}>
      <View style={{ alignItems: 'center', marginTop: 10 * s, zIndex: 2, pointerEvents: 'none' }}>
        <Art xml={CLOUD} box="0 0 165 100" width={210 * s} />
        <Text style={{ position: 'absolute', top: 30 * s, fontFamily: F.bold, fontSize: 64 * s, lineHeight: 78 * s, color: C.tomatoDeep }}>{target}</Text>
      </View>
      <View style={{ flex: 1, marginTop: -26 * s }} onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {area.w > 0
          ? Array.from({ length: LANES }, (_, i) => (
              <LetterDrop key={`${game}-${round}-${i}`} lane={i} laneWidth={area.w / LANES} height={area.h} size={size} getLetter={() => (Math.random() < 0.45 ? target : pick(others))} onHit={onHit} />
            ))
          : null}
      </View>
      <View style={{ height: 118 * s, flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'flex-end', paddingBottom: 26 * s, pointerEvents: 'none' }}>
        {Array.from({ length: NEED }, (_, i) => (
          <View key={`${round}-${i}`} style={{ alignItems: 'center', justifyContent: 'flex-end', width: 90 * s }}>
            {i < caught ? <PopIn from={60 * s} style={{ marginBottom: -6 * s }}><Art xml={SUNFLOWER} box="0 0 100 160" width={74 * s} /></PopIn> : <Art xml={SPROUT} width={34 * s} style={{ marginBottom: -4 * s }} />}
            <View style={{ width: 76 * s, height: 20 * s, borderTopLeftRadius: 38 * s, borderTopRightRadius: 38 * s, backgroundColor: C.soil }} />
          </View>
        ))}
      </View>
    </Frame>
  );
}
