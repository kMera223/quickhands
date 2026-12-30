import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { errorText } from '@/lib/errors';

/**
 * Loads data each time the page is opened, so it is always fresh.
 * Wrap `load` in useCallback, otherwise it would load again on every render.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const run = ++latest.current;
    try {
      const data = await load();
      // Ignore an old answer that arrives after a newer request
      if (run === latest.current) setState({ data });
    } catch (error) {
      if (run === latest.current) setState((old) => ({ ...old, error: errorText(error) }));
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload])
  );

  return { ...state, reload };
}
