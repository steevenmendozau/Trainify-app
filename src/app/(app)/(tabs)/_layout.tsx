import { router } from 'expo-router';
import Tabs from 'expo-router/js-tabs';

import { TabBar } from '@/components/home/tab-bar';
import { useTheme } from '@/theme';

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      initialRouteName="home"
      tabBar={(props) => <TabBar {...props} />}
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
