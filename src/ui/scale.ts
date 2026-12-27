import { useWindowDimensions } from 'react-native';

/** Единый масштаб: игра одинаково смотрится на iPhone SE и на планшете. */
export function useScale() {
  const { width, height } = useWindowDimensions();
  const s = Math.max(0.74, Math.min(width / 390, height / 800, 1.7));
  return { s, width, height };
}
