import { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { RouteErrorFallback } from '@/components';
import { APP_CONFIG } from '@/constants';
import { useTheme } from '@/hooks';

export { RouteErrorFallback as ErrorBoundary };

SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore if splash screen was already hidden during fast refresh.
});

export default function RootLayout() {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {
      // Ignore if splash screen was already hidden.
    });
  }, []);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen
          name="index"
          options={{
            title: APP_CONFIG.name,
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="flashcards/index"
          options={{
            title: 'Decks',
          }}
        />
        <Stack.Screen
          name="flashcards/[deckId]"
          options={{
            title: 'Deck',
          }}
        />
        <Stack.Screen
          name="flashcards/study/[deckId]"
          options={{
            title: 'Study',
          }}
        />
        <Stack.Screen
          name="flashcards/quiz/index"
          options={{
            title: 'Quiz Setup',
          }}
        />
        <Stack.Screen
          name="flashcards/quiz/[deckId]"
          options={{
            title: 'Quiz',
          }}
        />
        <Stack.Screen
          name="+not-found"
          options={{
            title: 'Not Found',
          }}
        />
      </Stack>
    </>
  );
}
