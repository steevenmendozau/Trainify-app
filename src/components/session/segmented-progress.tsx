// Progreso por ejercicio (Figma 102:2008): un segmento por ejercicio, 3 px de alto.
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

export function SegmentedProgress({ total, current }: { total: number; current: number }) {
  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityLabel={`Ejercicio ${current + 1} de ${total}`}
      accessibilityValue={{ min: 1, max: total, now: current + 1 }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.segment, i > current && styles.pending]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 3, borderRadius: 22, backgroundColor: colors.primary500 },
  pending: { opacity: 0.2 },
});
