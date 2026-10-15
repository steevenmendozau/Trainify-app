import { Stack } from 'expo-router';

import { OnboardingProvider } from '@/providers/onboarding-provider';
import { useTheme } from '@/theme';

export default function OnboardingLayout() {
  const { colors } = useTheme();
  return (
    <OnboardingProvider>
      <Stack
        initialRouteName="goal"
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.neutral900 } }}
      />
    </OnboardingProvider>
  );
}
