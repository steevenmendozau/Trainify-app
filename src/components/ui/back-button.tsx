// Botón "atrás" circular de 32 px (Figma: Group 23086). Antes era un SVG con el círculo y la
// flecha pintados; ahora el círculo es una vista y la flecha se tiñe, para que siga el tema.
// size="lg" (40 px) en el onboarding: con 32 px costaba acertarle con el dedo.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

export function BackButton({ onPress, size = 'md' }: { onPress?: () => void; size?: 'md' | 'lg' }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.common.back}
      hitSlop={8}
      style={[styles.circle, size === 'lg' && styles.circleLg]}
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace('/welcome')))}>
      <Image source={require('@/assets/figma/icon-chevron.svg')} style={[styles.icon, size === 'lg' && styles.iconLg]} tintColor={colors.neutral50} />
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleLg: { width: 40, height: 40, borderRadius: 20 },
  icon: { width: 18, height: 18 },
  iconLg: { width: 22, height: 22 },
}));
