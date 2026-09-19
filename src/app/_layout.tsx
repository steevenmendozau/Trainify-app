import { HankenGrotesk_800ExtraBold } from '@expo-google-fonts/hanken-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_700Bold } from '@expo-google-fonts/inter';
import { SpecialGothicExpandedOne_400Regular } from '@expo-google-fonts/special-gothic-expanded-one';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { colors, fontFamilies } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.neutral900, primary: colors.primary500 },
};

function RootNavigator() {
  const { session, profile, initializing } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    [fontFamilies.clashSemibold]: require('@/assets/fonts/ClashGrotesk-Semibold.ttf'),
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    HankenGrotesk_800ExtraBold,
    SpecialGothicExpandedOne_400Regular,
  });

  const ready = (fontsLoaded || !!fontError) && !initializing;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  const signedIn = !!session;
  const onboarded = !!profile?.onboarding_completed_at;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.neutral900 } }}>
      <Stack.Screen name="index" />
      {/* Sin sesión: bienvenida, login, registro */}
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      {/* Con sesión pero sin objetivos elegidos */}
      <Stack.Protected guard={signedIn && !onboarded}>
        <Stack.Screen name="onboarding/goal" />
      </Stack.Protected>
      {/* App principal */}
      <Stack.Protected guard={signedIn && onboarded}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={theme}>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
