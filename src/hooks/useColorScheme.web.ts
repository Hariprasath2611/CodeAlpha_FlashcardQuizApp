import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

function subscribe(onStoreChange: () => void): () => void {
  const subscription = Appearance.addChangeListener(onStoreChange);
  return () => subscription.remove();
}

export function useColorScheme(): 'light' | 'dark' | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => Appearance.getColorScheme(),
    () => 'light'
  );
}
