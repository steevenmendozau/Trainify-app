import { router } from 'expo-router';
import Tabs from 'expo-router/js-tabs';

import { TabBar } from '@/components/home/tab-bar';
import { useTheme } from '@/theme';
import { LanguageScope } from '@/i18n';

// Pantalla inicial de este layout (desde el SDK 58 ya no es la prop initialRouteName del navegador)
export const unstable_settings = { anchor: 'home' };

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenLayout={({ children }) => <LanguageScope>{children}</LanguageScope>}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.neutral900 } }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="library" />
      {/* "+" no cambia de pestaña: abre el editor encima (pantalla completa, sin barra inferior) */}
      <Tabs.Screen
        name="create"
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push('/playlist/edit');
          },
        }}
      />
      <Tabs.Screen name="agenda" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
