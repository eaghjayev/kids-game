import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import { sfx } from '../audio';
import { Build } from '../games/Build';
import { Caterpillar } from '../games/Caterpillar';
import { CrowGame } from '../games/Crow';
import { Blend } from '../games/Blend';
import { Find } from '../games/Find';
import { First } from '../games/First';
import { Fonts } from '../games/Fonts';
import { More } from '../games/More';
import { Pattern } from '../games/Pattern';
import { Road } from '../games/Road';
import { Shapes } from '../games/Shapes';
import { Jam } from '../games/Jam';
import { Odd } from '../games/Odd';
import { Pairs } from '../games/Pairs';
import { Rain } from '../games/Rain';
import { Read } from '../games/Read';
import { Row } from '../games/Row';
import { Scales } from '../games/Scales';
import { Syllables } from '../games/Syllables';
import { Trace } from '../games/Trace';
import { Write } from '../games/Write';
import { charsOf, type Step } from '../progress/lessons';
import { needsTeaching, practise, tallyLetter, taught } from '../store';
import { C, F } from '../theme';
import { Hedgehog, PopIn } from '../ui/Art';
import { LessonContext } from '../ui/Frame';
import { BigButton } from '../ui/Press';
import { SAY } from '../voice/phrases';
import { hush, say, whenQuiet } from '../voice/say';
import { useScale } from '../ui/scale';

function Play({ step, onDone }: { step: Step; onDone: (mistakes: number) => void }) {
  switch (step.kind) {
    case 'trace': return <Trace {...step} onDone={onDone} />;
    case 'rain': return <Rain {...step} onDone={onDone} />;
    case 'first': return <First {...step} onDone={onDone} />;
    case 'pairs': return <Pairs {...step} onDone={onDone} />;
    case 'word': return <Caterpillar {...step} onDone={onDone} />;
    case 'write': return <Write {...step} onDone={onDone} />;
    case 'build': return <Build {...step} onDone={onDone} />;
    case 'fonts': return <Fonts {...step} onDone={onDone} />;
    case 'odd': return <Odd {...step} onDone={onDone} />;
    case 'find': return <Find {...step} onDone={onDone} />;
    case 'blend': return <Blend {...step} onDone={onDone} />;
    case 'syllables': return <Syllables {...step} onDone={onDone} />;
    case 'read': return <Read {...step} onDone={onDone} />;
    case 'row': return <Row {...step} onDone={onDone} />;
    case 'jam': return <Jam {...step} onDone={onDone} />;
    case 'scales': return <Scales {...step} onDone={onDone} />;
    case 'road': return <Road {...step} onDone={onDone} />;
    case 'more': return <More {...step} onDone={onDone} />;
    case 'shape': return <Shapes {...step} onDone={onDone} />;
    case 'pattern': return <Pattern {...step} onDone={onDone} />;
    case 'crow': return <CrowGame {...step} onDone={onDone} />;
  }
}

/** Случайный промах по капле или лишняя ягода — ещё не ошибка */
const EASY: Step['kind'][] = ['rain', 'fonts', 'odd', 'jam', 'scales', 'road', 'shape'];
const forgiven = (kind: Step['kind']) => (EASY.includes(kind) ? 1 : 0);
const MAX_AGAIN = 3;

type Props = { steps: Step[]; /** Буква, которую сейчас учат: по ней считаем точность */ focus?: string; onQuit: () => void; /** failed — все задания, что не вышли с первого раза; missed — из них на букву, которую учат */ onFinish: (failed: number, missed: number) => void };

/** Проводит по заданиям. Что не получилось, возвращается в конце урока ещё раз. */
export function Lesson({ steps, focus, onQuit, onFinish }: Props) {
  const { s } = useScale();
  const [queue, setQueue] = useState(() => steps.map((step) => ({ step, again: false })));
  const [at, setAt] = useState(0);
  const [right, setRight] = useState(0);
  const [asking, setAsking] = useState(false);
  const [bridge, setBridge] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const failed = useRef(0);
  const missed = useRef(0);
  const live = useRef(true);
  const over = useRef(false);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      hush();
    };
  }, []);

  const quit = () => {
    if (at === 0) return onQuit();
    hush();
    setAsking(true);
    say(SAY.quit);
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (asking) setAsking(false);
      else quit();
      return true;
    });
    return () => sub.remove();
  });

  /** Задание решено. Следующее начнётся, когда ёжик договорит; касание экрана листает сразу. */
  const done = (mistakes: number) => {
    if (over.current) return;
    over.current = true;
    setWaiting(true);
    const { step, again } = queue[at]!;
    const next = () => {
      if (!live.current) return;
      over.current = false;
      setWaiting(false);
      forward(mistakes);
    };
    whenQuiet(() => {
      // Вернулось трудное и вышло: это стоит назвать
      if (live.current && again && mistakes <= forgiven(step.kind)) say(SAY.fixed);
      whenQuiet(next);
    });
  };
  const forward = (mistakes: number) => {
    const { step, again } = queue[at]!;
    const ok = mistakes <= forgiven(step.kind);
    practise(charsOf(step), ok);
    if (focus && !again && charsOf(step).includes(focus)) tallyLetter(focus, ok);
    if (needsTeaching(step.kind)) taught(step.kind);
    let next = queue;
    if (ok || again) setRight(right + 1);
    else {
      failed.current++;
      if (focus && charsOf(step).includes(focus)) missed.current++;
      // Не больше трёх повторов, чтобы урок не затянулся
      if (queue.length - steps.length < MAX_AGAIN) next = [...queue, { step, again: true }];
      else setRight(right + 1);
    }
    setQueue(next);
    if (at + 1 >= next.length) return onFinish(failed.current, missed.current);
    setAt(at + 1);
    if (next[at + 1]!.again && !again) {
      setBridge(true);
      sfx('rustle');
      say(SAY.again, { after: 400 });
    }
  };

  const kind = queue[at]!.step.kind;
  // Решаем один раз на задание, иначе подсказка пропала бы посреди него
  const teach = useMemo(() => needsTeaching(kind), [at, kind]);
  const context = useMemo(() => ({ progress: Math.min(1, right / steps.length), onHome: quit, teach }), [right, steps.length, at, teach]);

  if (bridge) {
    return (
      <View style={{ flex: 1, backgroundColor: C.lilac, alignItems: 'center', justifyContent: 'center', gap: 26 * s, padding: 28 }}>
        <Hedgehog width={220 * s} mood="think" />
        <Text style={{ fontFamily: F.bold, fontSize: 32 * s, lineHeight: 40 * s, color: C.ink, textAlign: 'center' }}>Ещё разок то, что было трудно</Text>
        <BigButton title="Попробую" icon="next" onPress={() => setBridge(false)} />
      </View>
    );
  }

  return (
    <LessonContext.Provider value={context}>
      <View testID={`step-${at}`} style={{ flex: 1 }}><Play key={at} step={queue[at]!.step} onDone={done} /></View>
      {waiting ? <Pressable accessibilityLabel="Дальше без ожидания" onPress={hush} style={{ position: 'absolute', top: 120 * s, bottom: 0, left: 0, right: 0 }} /> : null}
      {asking ? (
        <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(74,23,54,0.72)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <PopIn style={{ backgroundColor: C.milk, borderRadius: 36 * s, padding: 26 * s, alignItems: 'center', gap: 16 * s, width: '100%', maxWidth: 420 }}>
            <Hedgehog width={150 * s} mood="think" />
            <Text style={{ fontFamily: F.bold, fontSize: 28 * s, lineHeight: 35 * s, color: C.ink, textAlign: 'center' }}>Уйти с урока?</Text>
            <BigButton title="Играть дальше" onPress={() => setAsking(false)} />
            <BigButton title="Уйти" color={C.beet} onPress={onQuit} />
          </PopIn>
        </View>
      ) : null}
    </LessonContext.Provider>
  );
}
