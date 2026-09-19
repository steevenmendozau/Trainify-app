// Progreso del onboarding: segmentos iguales, los completados en Primary/500.
// Mismo estilo que la barra de progreso del Home (fondo blanco al 25 %, radio completo).
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

export function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityLabel={`Paso ${step} de ${total}`}
      accessibilityValue={{ min: 1, max: total, now: step }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.segment, i < step && styles.done]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 4.6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.25)' },
  done: { backgroundColor: colors.primary500 },
});
