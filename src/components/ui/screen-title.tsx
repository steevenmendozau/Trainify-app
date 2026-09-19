// Título + subtítulo de las pantallas de auth (Figma: Title/XL + Body/Md/Regular, separación 8 px).
import { StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/theme/tokens';

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, maxWidth: 300 },
  title: { ...typography.titleXL, color: colors.neutral100 },
  subtitle: { ...typography.bodyMdRegular, color: colors.neutral400 },
});
