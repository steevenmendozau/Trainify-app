// "También puedes iniciar con" + botones Apple / Google (Figma: alto 50, radio 14, borde 12 % blanco).
// El login social (OAuth) está fuera del MVP según el SRS §10.3: por ahora avisa que llegará pronto.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { notify } from '@/lib/notify';
import { colors, radii, typography } from '@/theme/tokens';

const PROVIDERS = [
  { name: 'Apple', icon: require('@/assets/figma/icon-apple.svg') },
  { name: 'Google', icon: require('@/assets/figma/icon-google.svg') },
] as const;

export function SocialButtons() {
  const comingSoon = (provider: string) =>
    notify(`Iniciar con ${provider}`, 'Esta opción llegará en una próxima versión.');

  return (
    <View style={styles.container}>
      <Text style={styles.caption}>También puedes iniciar con</Text>
      <View style={styles.row}>
        {PROVIDERS.map((p) => (
          <Pressable
            key={p.name}
            accessibilityRole="button"
            accessibilityLabel={`Iniciar con ${p.name}`}
            onPress={() => comingSoon(p.name)}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <Image source={p.icon} style={styles.icon} contentFit="contain" />
            <Text style={styles.label}>{p.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
