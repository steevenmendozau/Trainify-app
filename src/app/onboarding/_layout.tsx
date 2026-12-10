import { Stack } from 'expo-router';

import { OnboardingProvider } from '@/providers/onboarding-provider';
import { useTheme } from '@/theme';

// Pantalla inicial de este layout (desde el SDK 58 ya no es la prop initialRouteName del navegador)
export const unstable_settings = { anchor: 'goal' };

export default function OnboardingLayout() {
  const { colors } = useTheme();
  return (
    <OnboardingProvider>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.neutral900 } }}
      />
    </OnboardingProvider>
  );
}
