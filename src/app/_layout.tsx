import { Geist_400Regular, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { GeistMono_600SemiBold } from '@expo-google-fonts/geist-mono';
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_500Medium,
  HankenGrotesk_800ExtraBold,
} from '@expo-google-fonts/hanken-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_700Bold } from '@expo-google-fonts/inter';
import { SpecialGothicExpandedOne_400Regular } from '@expo-google-fonts/special-gothic-expanded-one';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, type ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { DialogHost } from '@/components/ui/dialog-host';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { fontFamilies } from '@/theme/tokens';
import { ThemeProvider, useTheme } from '@/theme';
import { LanguageProvider } from '@/i18n';

SplashScreen.preventAutoHideAsync();


function RootNavigator() {
  const { colors } = useTheme();
  const { session, profile, initializing, profileLoading } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    [fontFamilies.clashSemibold]: require('@/assets/fonts/ClashGrotesk-Semibold.ttf'),
    [fontFamilies.clashMedium]: require('@/assets/fonts/ClashGrotesk-Medium.ttf'),
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    HankenGrotesk_400Regular,
    HankenGrotesk_500Medium,
    HankenGrotesk_800ExtraBold,
    Geist_400Regular,
    Geist_600SemiBold,
    GeistMono_600SemiBold,
    SpecialGothicExpandedOne_400Regular,
  });

  const ready = (fontsLoaded || !!fontError) && !initializing;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  // Mientras carga el perfil de una sesión recién iniciada se sigue en las pantallas de auth:
  // así no se pasa un instante por el onboarding antes de saber si ya lo completó.
  const signedIn = !!session && !profileLoading;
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
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      {/* App principal */}
      <Stack.Protected guard={signedIn && onboarded}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

// Tema de react-navigation (fondo entre transiciones) y barra de estado, según el tema activo
function ThemedNavigation({ children }: { children: ReactNode }) {
  const { colors, scheme } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = useMemo(
    () => ({ ...base, colors: { ...base.colors, background: colors.neutral900, primary: colors.primary500 } }),
    [base, colors],
  );
  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {children}
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  return (
    // Requerido por react-native-gesture-handler: los gestos solo funcionan dentro de esta raíz
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <ThemedNavigation>
          <LanguageProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
            <DialogHost />
          </LanguageProvider>
        </ThemedNavigation>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
