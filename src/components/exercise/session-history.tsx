// "Últimas sesiones" del detalle de ejercicio (Figma 96:1339): cuándo · volumen · mejor marca.
import { Text, View } from 'react-native';

import type { ExerciseSessionEntry } from '@/services/exercise.service';
import { typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

export function SessionHistory({ sessions }: { sessions: ExerciseSessionEntry[] }) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View>
      {sessions.map((s, i) => {
        const best = s.topWeight !== null ? t.exercises.kg(Number(s.topWeight)) : s.topReps !== null ? t.exercises.reps(s.topReps) : '—';
        return (
          <View
            key={s.sessionId}
            style={[styles.row, i < sessions.length - 1 && styles.divider]}
            accessible
            accessibilityLabel={t.exercises.historyRow(s.when, s.volume, best)}>
            <Text style={styles.when}>{s.when}</Text>
            <Text style={styles.volume}>{s.volume}</Text>
            <Text style={styles.best}>{best}</Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  when: { ...typography.bodyMdRegular, color: colors.neutral100, flex: 1 },
  volume: { ...typography.bodyMdRegular, color: colors.neutral500, width: 64, textAlign: 'right' },
  best: { ...typography.bodyMdBold, color: colors.neutral50, width: 84, textAlign: 'right' },
}));
