import { useEffect, useRef, useState } from 'react';
import { whenQuiet } from '../voice/say';

/** Продолжить, когда ёжик договорит, но не раньше чем через min миллисекунд */
export function useAfterVoice() {
  const live = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  const [after] = useState(() => (fn: () => void, min = 0) => {
    timer.current = setTimeout(() => whenQuiet(() => live.current && fn()), min);
  });
  return after;
}
