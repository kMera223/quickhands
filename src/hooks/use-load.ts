import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { errorText } from '@/lib/errors';
import { onJobChange } from '@/lib/jobs';

/**
 * Loads data each time the page is opened or the user comes back to the app.
 * Wrap `load` in useCallback, otherwise it would load again on every render.
 * `watchJobs` also reloads when a matching job changes, e.g. `id=eq.<job id>`.
 */
export function useLoad<T>(load: () => Promise<T>, watchJobs?: string) {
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
      const appState = AppState.addEventListener('change', (state) => {
        if (state === 'active') void reload();
      });
      const stopWatching = watchJobs ? onJobChange(watchJobs, () => void reload()) : undefined;
      // Runs when the user leaves the page
      return () => {
        appState.remove();
        stopWatching?.();
      };
    }, [reload, watchJobs])
  );

  return { ...state, reload };
}
