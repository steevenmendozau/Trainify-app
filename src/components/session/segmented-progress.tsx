// Progreso por ejercicio (Figma 102:2008): un segmento por ejercicio, 3 px de alto.
import { View } from 'react-native';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';


export function SegmentedProgress({ total, current }: { total: number; current: number }) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityLabel={t.session.progress(current + 1, total)}
      accessibilityValue={{ min: 1, max: total, now: current + 1 }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.segment, i > current && styles.pending]} />
      ))}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 3, borderRadius: 22, backgroundColor: colors.primary500 },
  pending: { opacity: 0.2 },
}));
