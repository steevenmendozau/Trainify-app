// Barra de navegación flotante (Figma 210:458): píldora 335 px, radio 66, botón central "+" rojo 50×38.
// Íconos activos en blanco, inactivos en gris. Fondo más claro que en Figma (Neutral/800), borde
// completo y sombra: en modo oscuro la barra se confundía con el fondo.
import { Image } from 'expo-image';
import type Tabs from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';


type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, { source: number; width: number; height: number }> = {
  home: { source: require('@/assets/figma/tab-home.svg'), width: 24, height: 24 },
  library: { source: require('@/assets/figma/tab-library.svg'), width: 20.4, height: 20.4 },
  create: { source: require('@/assets/figma/tab-plus.svg'), width: 24, height: 24 },
  agenda: { source: require('@/assets/figma/tab-calendar.svg'), width: 20, height: 20.25 },
  profile: { source: require('@/assets/figma/tab-profile.svg'), width: 15.5, height: 18.5 },
};

export const TAB_BAR_HEIGHT = 71;

export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { bottom: Math.max(insets.bottom - 8, 16) }]} pointerEvents="box-none">
      <View style={styles.bar} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const icon = ICONS[route.name];
          if (!icon) return null;
          const focused = state.index === index;
          const onPress = () => {
            // tabPress lo escucha (tabs)/_layout para abrir el editor en vez de la pestaña "+"
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          const isCreate = route.name === 'create';

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={t.tabs[route.name as keyof typeof t.tabs]}
              accessibilityState={{ selected: focused }}
              onPress={onPress}
              hitSlop={8}
              style={({ pressed }) => [isCreate ? styles.create : styles.item, pressed && styles.pressed]}>
              <Image
                source={icon.source}
                style={{ width: icon.width, height: icon.height }}
                // Inactivos en Neutral/500 y el activo en blanco
                tintColor={isCreate ? undefined : focused ? colors.neutral50 : colors.neutral500}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrapper: { position: 'absolute', left: 20, right: 20, alignItems: 'center' },
  bar: {
    width: '100%',
    maxWidth: 335,
    backgroundColor: colors.tabBar,
    borderRadius: 66,
    borderWidth: 1,
    borderColor: colors.tabBarBorder,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
    paddingTop: 17,
    paddingBottom: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  item: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  create: {
    width: 50,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
}));
