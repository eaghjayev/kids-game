import { BalsamiqSans_700Bold } from '@expo-google-fonts/balsamiq-sans/700Bold';
import { Comfortaa_700Bold } from '@expo-google-fonts/comfortaa/700Bold';
import { Neucha_400Regular } from '@expo-google-fonts/neucha/400Regular';
import { Oswald_600SemiBold } from '@expo-google-fonts/oswald/600SemiBold';
import { PTSerif_700Bold } from '@expo-google-fonts/pt-serif/700Bold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initAudio } from './src/audio';
import { homeTask } from './src/data/home';
import { dayKey } from './src/progress/days';
import { isLastLevel, buildExtra, buildFree, buildLesson, buildWatering, traceStep, type GameKind, type PathNode, type Station, type Step } from './src/progress/lessons';
import { GamesScreen } from './src/screens/Games';
import { GardenScreen } from './src/screens/Garden';
import { HeroScreen } from './src/screens/Hero';
import { Lesson } from './src/screens/Lesson';
import { Parents } from './src/screens/Parents';
import { PathScreen } from './src/screens/Path';
import { BasketScreen, CheckScreen, ExtraScreen, RewardScreen } from './src/screens/Reward';
import { learned } from './src/voice/praise';
import { checkNode, offersCheck, passesCheck } from './src/progress/check';
import { closeByCheck, closeLetter, finishLesson, getState, giftOf, knownChars, levelOf, loadState, openBasket, passedLetters, setState, settleLetter, thirsty, type Reward } from './src/store';
import { ND } from './src/ui/Art';
import { Tabs, type Tab } from './src/ui/Tabs';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Откуда начат урок: тропинка, свободная игра, полив или одна буква с грядки */
type Source = { from: 'path'; node: PathNode; /** Короткий путь: проверка сразу после первых ступенек */ check?: boolean } | { from: 'game'; game: GameKind } | { from: 'water' } | { from: 'extra'; char: string } | { from: 'bed'; char: string };
type Scene =
  | { place: 'tabs' }
  | { place: 'parents' }
  | { place: 'lesson'; key: number; source: Source; steps: Step[] }
  | { place: 'reward'; key: number; source: Source; reward: Reward; learned: string; /** Буква пройдена чисто: дальше предложим проверку */ check?: PathNode; station?: Station; home?: string }
  | { place: 'extra'; char: string }
  | { place: 'check'; node: PathNode }
  | { place: 'basket'; node: PathNode };

function stepsFor(source: Source): Step[] {
  const s = getState();
  const known = knownChars(s);
  if (source.from === 'path' && source.node.station.topic === 'blend') return buildLesson(source.node, passedLetters(s), [], Math.min(2, levelOf(s, source.node)));
  if (source.from === 'path') return buildLesson(source.node, known, thirsty(s), Math.min(2, levelOf(s, source.node)), source.check);
  if (source.from === 'game') return buildFree(source.game, source.game === 'syllables' || source.game === 'read' ? passedLetters(s) : known, s.max);
  if (source.from === 'extra') return buildExtra(source.char, known);
  if (source.from === 'water') return buildWatering(thirsty(s), known);
  return [traceStep(source.char)];
}

function FadeIn({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 220, useNativeDriver: ND }).start();
  }, [v]);
  return <Animated.View style={{ flex: 1, opacity: v }}>{children}</Animated.View>;
}

export default function App() {
  const [fonts, fontError] = useFonts({ BalsamiqSans_700Bold, PTSerif_700Bold, Comfortaa_700Bold, Neucha_400Regular, Oswald_600SemiBold });
  const [loaded, setLoaded] = useState(false);
  const [scene, setScene] = useState<Scene>({ place: 'tabs' });
  const [tab, setTab] = useState<Tab>('path');

  useEffect(() => {
    initAudio();
    loadState().then(() => setLoaded(true));
  }, []);

  const ready = loaded && (fonts || !!fontError);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  const home = () => setScene({ place: 'tabs' });
  useEffect(() => {
    // На уроке кнопку «Назад» перехватывает сам урок
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (scene.place !== 'tabs') home();
      else if (tab !== 'path') setTab('path');
      else return false;
      return true;
    });
    return () => sub.remove();
  }, [scene, tab]);

  if (!ready) return null;

  const start = (source: Source) => setScene({ place: 'lesson', key: Date.now(), source, steps: stepsFor(source) });
  const finish = (source: Source, failed: number, missed: number, steps: Step[]) => {
    if (source.from === 'bed') return home();
    if (source.from === 'extra') settleLetter(source.char);
    const s = getState();
    const node = source.from === 'path' ? source.node : undefined;
    const check = source.from === 'path' && !!source.check;
    // Проверка не вышла — ступенька не засчитывается, и ребёнок спокойно идёт дальше по порядку
    const passed = !check || passesCheck(missed);
    const station = node && passed && isLastLevel(node) && !levelOf(s, node) ? node.station : undefined;
    if (check && station?.char) closeByCheck(station.char);
    if (station?.char) closeLetter(station.char);
    const reward = finishLesson({ node: passed ? node : undefined, free: source.from === 'game' });
    // Задание для дома — раз в день, после первого урока на тропинке; потом его можно найти в разделе для взрослых
    const day = dayKey();
    const task = node && s.home.day !== day ? homeTask(node.station.char, steps.map((x) => x.kind), getState().days.length - 1) : undefined;
    if (task) setState({ home: { day, text: task } });
    setScene({ place: 'reward', key: Date.now(), source, station, home: task, reward, check: node && !check && offersCheck(node, missed, getState()) ? checkNode(node) : undefined, learned: learned({ node, game: source.from === 'game' ? source.game : undefined, char: source.from === 'extra' ? source.char : undefined, water: source.from === 'water', missed, failed }) });
  };

  const view = () => {
    switch (scene.place) {
      case 'tabs':
        return (
          <>
            <FadeIn key={tab}>
              {tab === 'path' ? <PathScreen onOpen={(node) => (node.kind === 'basket' ? setScene({ place: 'basket', node }) : start({ from: 'path', node }))} onParents={() => setScene({ place: 'parents' })} />
                : tab === 'games' ? <GamesScreen onOpen={(game) => start({ from: 'game', game })} />
                : tab === 'garden' ? <GardenScreen onWater={() => start({ from: 'water' })} onPick={(char) => start({ from: 'bed', char })} />
                : <HeroScreen />}
            </FadeIn>
            <Tabs tab={tab} onTab={setTab} />
          </>
        );
      case 'lesson':
        return <Lesson steps={scene.steps} focus={scene.source.from === 'path' ? scene.source.node.station.char : undefined} onQuit={home} onFinish={(failed, missed) => finish(scene.source, failed, missed, scene.steps)} />;
      case 'reward':
        return <RewardScreen reward={scene.reward} learned={scene.learned} station={scene.station} home={scene.home} onHome={() => (scene.station?.char && getState().shaky.includes(scene.station.char) ? setScene({ place: 'extra', char: scene.station.char }) : scene.check ? setScene({ place: 'check', node: scene.check }) : home())} onAgain={scene.source.from === 'game' ? () => start(scene.source) : undefined} />;
      case 'extra':
        return <ExtraScreen char={scene.char} onStart={() => start({ from: 'extra', char: scene.char })} onLater={home} />;
      case 'check':
        return <CheckScreen char={scene.node.station.char!} onCheck={() => start({ from: 'path', node: scene.node, check: true })} onLater={home} />;
      case 'basket':
        return <BasketScreen gift={giftOf(scene.node)} onOpen={() => openBasket(scene.node)} onHome={home} />;
      case 'parents':
        return <Parents onHome={home} />;
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <FadeIn key={'key' in scene ? scene.key : scene.place}>{view()}</FadeIn>
    </SafeAreaProvider>
  );
}
