// Tarjeta "Tu progreso" del detalle de ejercicio (Figma 96:1339): récord personal, variación y gráfica.
// Sin historial muestra un estado vacío con el mismo marco.
import { Text, View } from 'react-native';

import type { ExerciseProgress } from '@/services/exercise.service';
import { fontFamilies, radii, typography } from '@/theme/tokens';

import { ProgressChart } from './progress-chart';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

const fmt = (n: number) => String(Math.round(n * 10) / 10);

export function ProgressCard({ progress }: { progress: ExerciseProgress | null }) {
  const { t } = useI18n();
  const styles = useStyles();
  const record = progress?.record;
  const delta = progress?.delta ?? 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.exercises.yourProgress}</Text>
        {delta > 0 && record && (
          <View style={styles.pill}>
            <Text style={styles.pillText}>
              +{fmt(delta)} {record.unit}
            </Text>
          </View>
        )}
      </View>

      {record ? (
        <>
          <View style={styles.recordRow} accessible accessibilityLabel={t.exercises.personalRecord(fmt(record.value), record.unit)}>
            <Text style={styles.recordValue}>{fmt(record.value)}</Text>
            <Text style={styles.recordLabel}>{t.exercises.recordLabel(record.unit)}</Text>
          </View>
          <ProgressChart values={progress!.chart} />
        </>
      ) : (
        <Text style={styles.empty}>
          {t.exercises.noProgress}
        </Text>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.neutral800,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 16,
    gap: 14,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.bodyMdBold, color: colors.neutral50 },
  pill: { backgroundColor: colors.neutral900, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5 },
  pillText: { ...typography.bodySmMedium, fontFamily: fontFamilies.interBold, color: colors.neutral50 },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  recordValue: { fontFamily: fontFamilies.geistSemiBold, fontSize: 30, lineHeight: 34, color: colors.neutral50 },
  recordLabel: { ...typography.bodyMdRegular, color: colors.neutral400 },
  empty: { ...typography.bodyMdRegular, color: colors.neutral400 },
}));
