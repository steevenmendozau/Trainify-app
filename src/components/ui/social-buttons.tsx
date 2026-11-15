// "También puedes iniciar con" + botones Apple / Google (Figma: alto 50, radio 14, borde 12 % blanco).
// El login social (OAuth) está fuera del MVP según el SRS §10.3: por ahora avisa que llegará pronto.
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { notify } from '@/lib/notify';
import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

const PROVIDERS = [
  // Apple es monocromo y sigue el tema; Google lleva sus colores de marca
  { name: 'Apple', icon: require('@/assets/figma/icon-apple.svg'), tint: true },
  { name: 'Google', icon: require('@/assets/figma/icon-google.svg'), tint: false },
] as const;

export function SocialButtons() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const comingSoon = (provider: string) =>
    notify(t.ui.signInWith(provider), t.ui.providerSoon);

  return (
    <View style={styles.container}>
      <Text style={styles.caption}>{t.ui.alsoSignInWith}</Text>
      <View style={styles.row}>
        {PROVIDERS.map((p) => (
          <Pressable
            key={p.name}
            accessibilityRole="button"
            accessibilityLabel={t.ui.signInWith(p.name)}
            onPress={() => comingSoon(p.name)}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <Image source={p.icon} style={styles.icon} contentFit="contain" tintColor={p.tint ? colors.neutral50 : undefined} />
            <Text style={styles.label}>{p.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { width: '100%', gap: 20, alignItems: 'center' },
  caption: { ...typography.bodyMdMedium, color: colors.neutral400, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10, width: '100%' },
  button: {
    flex: 1,
    height: 50,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSocial,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  pressed: { opacity: 0.7 },
  icon: { width: 17, height: 17 },
  label: { ...typography.bodyMdBold, color: colors.neutral100 },
}));
