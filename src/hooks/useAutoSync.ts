
import {useCallback, useEffect, useRef} from 'react';
import {AppState} from 'react-native';

type SyncTask = (silent: boolean) => Promise<void>;

export default function useAutoSync(
  task: SyncTask,
  enabled: boolean = true,
  interval: number = 5000,
) {
  const taskRef = useRef(task);
  const enabledRef = useRef(enabled);

  const runningRef = useRef<Promise<void> | null>(
    null,
  );

  const mountedRef = useRef(true);

  taskRef.current = task;
  enabledRef.current = enabled;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(
    async (silent: boolean = false): Promise<void> => {
      if (!mountedRef.current) {
        return;
      }

      // Avoid overlapping requests.
      if (runningRef.current) {
        if (silent) {
          return;
        }

        await runningRef.current;

        if (!mountedRef.current) {
          return;
        }

        if (runningRef.current) {
          await runningRef.current;
          return;
        }
      }

      const request = Promise.resolve().then(
        () => taskRef.current(silent),
      );

      runningRef.current = request;

      try {
        await request;
      } finally {
        if (runningRef.current === request) {
          runningRef.current = null;
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const timer = setInterval(() => {
      const state = AppState.currentState;

      if (
        enabledRef.current &&
        (state === 'active' || state == null)
      ) {
        refresh(true).catch(() => {});
      }
    }, interval);

    const subscription = AppState.addEventListener(
      'change',
      state => {
        if (
          state === 'active' &&
          enabledRef.current
        ) {
          refresh(true).catch(() => {});
        }
      },
    );

    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [enabled, interval, refresh]);

  return refresh;
}
