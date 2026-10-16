// Progreso del onboarding: segmentos iguales, los completados en Primary/500.
// Mismo estilo que la barra de progreso del Home (fondo blanco al 25 %, radio completo).
import { View } from 'react-native';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';


export function ProgressBar({ step, total }: { step: number; total: number }) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityLabel={t.common.stepOf(step, total)}
      accessibilityValue={{ min: 1, max: total, now: step }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.segment, i < step && styles.done]} />
      ))}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flex: 1, flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 4.6, borderRadius: 999, backgroundColor: colors.borderGhost },
  done: { backgroundColor: colors.primary500 },
}));
