// Resumen de entrenamiento para la Agenda: semana actual frente a la meta y últimas 8 semanas.
// StreakCards (racha actual y mejor racha) va aparte, en "Tus logros", que se abre desde la racha del Home.
import { Text, View } from 'react-native';

import { shortDay, type ProgressData } from '@/services/progress.service';
import { fontFamilies, makeStyles, typography } from '@/theme';
import { radii } from '@/theme/tokens';
import { currentLocale, useI18n } from '@/i18n';

const CHART_HEIGHT = 96;

export const formatNumber = (n: number) => new Intl.NumberFormat(currentLocale()).format(Math.round(n));

export function ProgressSummary({ data }: { data: ProgressData }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { week, weeks } = data;
  const weekProgress = Math.min(week.sessions / Math.max(week.goal, 1), 1);
  const maxWeek = Math.max(...weeks.map((w) => w.sessions), week.goal, 1);

  return (
    <View style={styles.container}>
      {/* Semana actual frente a la meta del onboarding */}
      <View style={styles.card}>
        <Text style={styles.overline}>{t.progress.thisWeek}</Text>
        <Text style={styles.weekValue}>
          {week.sessions} <Text style={styles.weekGoal}>{t.progress.ofGoal(week.goal)}</Text>
        </Text>
        <View style={styles.bar} accessible accessibilityLabel={t.progress.goalPercent(Math.round(weekProgress * 100))}>
          <View style={[styles.barFill, { width: `${weekProgress * 100}%` }]} />
        </View>
        <Text style={styles.muted}>
          {week.sessions >= week.goal ? t.progress.goalMet : t.progress.missing(week.goal - week.sessions)}
        </Text>
        <View style={styles.stats}>
          <Stat value={formatNumber(week.minutes)} label={t.progress.minutes} />
          <Stat value={formatNumber(week.sets)} label={t.progress.sets} />
          <Stat value={formatNumber(week.volume_kg)} label={t.progress.kgLifted} />
        </View>
      </View>

      {/* Últimas 8 semanas; la línea marca la meta */}
      <View style={styles.card}>
        <Text style={styles.overline}>{t.progress.lastWeeks}</Text>
        <View style={styles.chart}>
          <View style={[styles.goalLine, { bottom: (week.goal / maxWeek) * CHART_HEIGHT }]} />
          {weeks.map((w, i) => {
            const isCurrent = i === weeks.length - 1;
            return (
              <View
                key={w.start}
                style={styles.chartCol}
                accessible
                accessibilityLabel={t.progress.weekBar(shortDay(w.start), w.sessions)}>
                <View style={styles.chartTrack}>
                  <View
                    style={[
                      styles.chartBar,
                      { height: Math.max((w.sessions / maxWeek) * CHART_HEIGHT, w.sessions > 0 ? 4 : 2) },
                      w.sessions >= week.goal && styles.chartBarMet,
                      isCurrent && styles.chartBarCurrent,
                    ]}
                  />
                </View>
                <Text style={styles.chartLabel}>{Number(w.start.slice(8, 10))}</Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.muted}>{t.progress.goalLine(week.goal)}</Text>
      </View>
    </View>
  );
}

export function StreakCards({ streak }: { streak: ProgressData['streak'] }) {
  const { t } = useI18n();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={[styles.card, styles.half]}>
        <Text style={styles.overline}>{t.progress.currentStreak}</Text>
        <Text style={styles.bigValue}>
          {streak.current} <Text style={styles.unit}>{t.progress.day(streak.current)}</Text>
        </Text>
      </View>
      <View style={[styles.card, styles.half]}>
        <Text style={styles.overline}>{t.progress.bestStreak}</Text>
        <Text style={styles.bigValue}>
          {streak.best} <Text style={styles.unit}>{t.progress.day(streak.best)}</Text>
        </Text>
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { gap: 14 },
  card: {
    padding: 16,
    gap: 10,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  overline: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  weekValue: { fontFamily: fontFamilies.clashSemibold, fontSize: 30, color: colors.neutral50 },
  weekGoal: { ...typography.bodyMdRegular, color: colors.neutral400 },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.neutral700, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary500 },
  muted: { ...typography.bodySmRegular, color: colors.neutral500 },
  stats: { flexDirection: 'row', marginTop: 4 },
  stat: { flex: 1, gap: 2 },
  statValue: { ...typography.cardTitleMd, color: colors.neutral50 },
  chart: { height: CHART_HEIGHT + 20, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    marginBottom: 20,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary300,
  },
  chartCol: { flex: 1, alignItems: 'center', gap: 6 },
  chartTrack: { height: CHART_HEIGHT, width: '100%', justifyContent: 'flex-end' },
  chartBar: { width: '100%', borderRadius: 4, backgroundColor: colors.neutral700 },
  chartBarMet: { backgroundColor: colors.primary300 },
  chartBarCurrent: { backgroundColor: colors.primary500 },
  chartLabel: { ...typography.meta, fontSize: 11, color: colors.neutral500 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  bigValue: { fontFamily: fontFamilies.clashSemibold, fontSize: 28, color: colors.neutral50 },
  unit: { ...typography.bodyMdRegular, color: colors.neutral400 },
}));
