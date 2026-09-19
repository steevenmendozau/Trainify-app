import { Stack } from 'expo-router';

import { OnboardingProvider } from '@/providers/onboarding-provider';
import { colors } from '@/theme/tokens';

export default function OnboardingLayout() {
  return (
    <OnboardingProvider>
      <Stack
        initialRouteName="goal"
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.neutral900 } }}
      />
    </OnboardingProvider>
  );
}
