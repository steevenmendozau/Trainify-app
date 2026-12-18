// Stack de la app principal: las pestañas y, encima de ellas, pantallas de detalle
// (se abren sin la barra inferior, como en Spotify).
import { Stack } from 'expo-router';
import { useTheme } from '@/theme';


export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.neutral900 } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="playlist/[id]" />
      <Stack.Screen name="exercises/index" />
      <Stack.Screen name="exercises/[id]" />
      <Stack.Screen name="exercises/new" />
      <Stack.Screen name="agenda/assign" />
      <Stack.Screen name="progress" />
      <Stack.Screen name="search" />
      <Stack.Screen name="explore" />
      <Stack.Screen name="user/[id]" />
      {/* Entrenamiento a pantalla completa: sin gesto de volver para no salir sin querer */}
      <Stack.Screen name="session/[playlistId]" options={{ gestureEnabled: false }} />
      <Stack.Screen name="summary/[sessionId]" options={{ gestureEnabled: false }} />
      <Stack.Screen name="share/[sessionId]" />
    </Stack>
  );
}
