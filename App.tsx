import { BalsamiqSans_700Bold } from '@expo-google-fonts/balsamiq-sans/700Bold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, BackHandler } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initAudio } from './src/audio';
import { Garden } from './src/Garden';
import { Caterpillar } from './src/games/Caterpillar';
import { CrowGame } from './src/games/Crow';
import { Jam } from './src/games/Jam';
import { Rain } from './src/games/Rain';
import { Scales } from './src/games/Scales';
import { nextGlyph, Trace } from './src/games/Trace';
import { Home, type Place } from './src/Home';
import { Parents } from './src/Parents';
import { loadState } from './src/store';
import { ND } from './src/ui/Art';

SplashScreen.preventAutoHideAsync().catch(() => {});

type Scene = { place: Exclude<Place, 'trace'> | 'home' | 'parents' } | { place: 'trace'; char: string; from: 'home' | 'garden' };

function FadeIn({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 220, useNativeDriver: ND }).start();
  }, [v]);
  return <Animated.View style={{ flex: 1, opacity: v }}>{children}</Animated.View>;
}

export default function App() {
  const [fonts, fontError] = useFonts({ BalsamiqSans_700Bold });
  const [loaded, setLoaded] = useState(false);
  const [scene, setScene] = useState<Scene>({ place: 'home' });

  useEffect(() => {
    initAudio();
    loadState().then(() => setLoaded(true));
  }, []);

  const ready = loaded && (fonts || !!fontError);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  const back = () => setScene(scene.place === 'trace' && scene.from === 'garden' ? { place: 'garden' } : { place: 'home' });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (scene.place === 'home') return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [scene]);

  if (!ready) return null;

  const view = () => {
    switch (scene.place) {
      case 'home':
        return <Home onOpen={(p) => setScene(p === 'trace' ? { place: 'trace', char: nextGlyph(), from: 'home' } : { place: p })} onParents={() => setScene({ place: 'parents' })} />;
      case 'trace':
        return <Trace key={scene.char} char={scene.char} onHome={back} onNext={(char) => setScene({ ...scene, char })} />;
      case 'rain':
        return <Rain onHome={back} />;
      case 'caterpillar':
        return <Caterpillar onHome={back} />;
      case 'jam':
        return <Jam onHome={back} />;
      case 'scales':
        return <Scales onHome={back} />;
      case 'crow':
        return <CrowGame onHome={back} />;
      case 'garden':
        return <Garden onHome={back} onPick={(char) => setScene({ place: 'trace', char, from: 'garden' })} />;
      case 'parents':
        return <Parents onHome={back} />;
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <FadeIn key={scene.place === 'trace' ? scene.char : scene.place}>{view()}</FadeIn>
    </SafeAreaProvider>
  );
}
