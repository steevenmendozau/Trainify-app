// Stack de la app principal: las pestañas y, encima de ellas, pantallas de detalle
// (se abren sin la barra inferior, como en Spotify).
import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.neutral900 } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="playlist/[id]" />
    </Stack>
  );
}
