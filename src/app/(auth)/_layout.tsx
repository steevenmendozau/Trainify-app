import { Stack } from 'expo-router';
import { useTheme } from '@/theme';


// Pantalla inicial de este layout (desde el SDK 58 ya no es la prop initialRouteName del navegador)
export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.neutral900 } }}
    />
  );
}
