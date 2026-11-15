// Cuadrícula de días de lunes a domingo. La vista mensual pasa todas las semanas del mes;
// la semanal, una sola. Debajo, la leyenda de los indicadores.
import { Text, View } from 'react-native';

import { longDay, toISODate, weekdays, type CalendarDays } from '@/services/calendar.service';
import { typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

import { DayCell, type DayMark } from './day-cell';
import { useI18n } from '@/i18n';

type Props = {
  weeks: Date[][];
  /** Mes que se está mostrando: los días de otros meses se ven apagados. Sin valor, ninguno. */
  month?: number;
  days: CalendarDays;
  selected: string;
  today: string;
  onSelect: (iso: string) => void;
};

function markFor(entries: CalendarDays[string] | undefined): DayMark {
  if (!entries?.length) return null;
  if (entries.some((e) => e.completed)) return 'done';
  return 'pending';
}

export function CalendarGrid({ weeks, month, days, selected, today, onSelect }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {weekdays().map((w) => (
          <Text key={w.value} style={styles.weekday} accessibilityLabel={w.label}>
            {w.short}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={toISODate(week[0]!)} style={styles.row}>
          {week.map((d) => {
            const iso = toISODate(d);
            return (
              <DayCell
                key={iso}
                day={d.getDate()}
                label={longDay(d)}
                selected={iso === selected}
                today={iso === today}
                muted={month != null && d.getMonth() !== month}
                mark={markFor(days[iso])}
                onPress={() => onSelect(iso)}
              />
            );
          })}
        </View>
      ))}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, styles.done]} />
          <Text style={styles.legendText}>{t.agenda.trained}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, styles.pending]} />
          <Text style={styles.legendText}>{t.agenda.scheduled}</Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { gap: 2 },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', ...typography.overline, fontSize: 11, color: colors.neutral500, marginBottom: 4 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  done: { backgroundColor: colors.primary500 },
  pending: { borderWidth: 1.5, borderColor: colors.neutral400 },
  legendText: { ...typography.meta, fontSize: 12, color: colors.neutral500 },
}));
