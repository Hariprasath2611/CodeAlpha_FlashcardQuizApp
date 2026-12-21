import { useCallback, useEffect, useState } from 'react';

import { initializeDatabase } from '@/database';

export type AppDatabaseState =
  | { readonly status: 'initializing'; readonly errorMessage: null }
  | { readonly status: 'ready'; readonly errorMessage: null }
  | { readonly status: 'error'; readonly errorMessage: string };

export interface UseAppDatabaseResult {
  readonly state: AppDatabaseState;
  readonly retry: () => void;
}

export function useAppDatabase(): UseAppDatabaseResult {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<AppDatabaseState>({
    status: 'initializing',
    errorMessage: null,
  });

  useEffect(() => {
    let active = true;
    setState({ status: 'initializing', errorMessage: null });

    initializeDatabase()
      .then(() => {
        if (active) {
          setState({ status: 'ready', errorMessage: null });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          const message =
            error instanceof Error
              ? error.message
              : 'Unable to open local flashcard database.';
          setState({ status: 'error', errorMessage: message });
        }
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  return { state, retry };
}
