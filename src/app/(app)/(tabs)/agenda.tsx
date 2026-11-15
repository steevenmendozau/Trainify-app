// Agenda (RF-14, RF-16; CU-12) — Figma 77:2798. Calendario mensual o semanal con los días
// entrenados marcados; al tocar un día se ve cómo te fue (sesiones completadas) y sus rutinas,
// o se ofrece asignar una. Abajo, el resumen de la semana, las últimas 8 semanas y la racha.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { DayResult } from '@/components/calendar/day-result';
import { DayEntryRow } from '@/components/calendar/day-entry-row';
import { PeriodNav } from '@/components/calendar/period-nav';
import { ViewToggle, type CalendarView } from '@/components/calendar/view-toggle';
import { TAB_BAR_HEIGHT } from '@/components/home/tab-bar';
import { ProgressSummary } from '@/components/progress/progress-summary';
import { Button } from '@/components/ui/button';
import { confirm, notify } from '@/lib/notify';
import {
  addDays,
  calendarService,
  fromISODate,
  longDay,
  monthTitle,
  monthWeeks,
  startOfWeek,
  toISODate,
  weekTitle,
  weekdayList,
  type CalendarDays,
  type CalendarEntry,
  type DayResults,
} from '@/services/calendar.service';
import { progressService, type ProgressData } from '@/services/progress.service';
import { radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

export default function AgendaScreen() {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const today = toISODate(new Date());

  const [view, setView] = useState<CalendarView>('month');
  const [selected, setSelected] = useState(today);
  // Mes que se muestra (día 1) o lunes de la semana que se muestra
  const [anchor, setAnchor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [days, setDays] = useState<CalendarDays | null>(null);
  const [results, setResults] = useState<DayResults>({});
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  const weeks = useMemo(
    () =>
      view === 'month'
        ? monthWeeks(anchor.getFullYear(), anchor.getMonth())
        : [Array.from({ length: 7 }, (_, i) => addDays(anchor, i))],
    [view, anchor],
  );
  const from = weeks[0]![0]!;
  const to = weeks.at(-1)![6]!;
  const rangeKey = `${toISODate(from)}_${toISODate(to)}`;

  const load = useCallback(async () => {
    try {
      setError(null);
      const [nextDays, nextResults, nextProgress] = await Promise.all([
        calendarService.load(from, to),
        calendarService.results(from, to),
        // El resumen es un extra: si falla, la agenda se muestra igual
        progressService.load().catch(() => null),
      ]);
      setDays(nextDays);
      setResults(nextResults);
      setProgress(nextProgress);
    } catch (err) {
      setError(err instanceof Error ? err.message : strings().agenda.loadError);
    }
  }, [rangeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Se recarga al volver de asignar una rutina o de entrenar
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const changeView = (next: CalendarView) => {
    const day = fromISODate(selected);
    setView(next);
    setAnchor(next === 'week' ? startOfWeek(day) : new Date(day.getFullYear(), day.getMonth(), 1));
  };

  const move = (step: 1 | -1) => {
    if (view === 'week') {
      setAnchor(addDays(anchor, 7 * step));
      setSelected(toISODate(addDays(fromISODate(selected), 7 * step)));
      return;
    }
    const next = new Date(anchor.getFullYear(), anchor.getMonth() + step, 1);
    setAnchor(next);
    // Al cambiar de mes se selecciona hoy si cae en ese mes; si no, el día 1
    const now = new Date();
    const sameMonth = now.getFullYear() === next.getFullYear() && now.getMonth() === next.getMonth();
    setSelected(sameMonth ? today : toISODate(next));
  };

  const onRemove = async (entry: CalendarEntry) => {
    if (!entry.scheduledWorkoutId) return;
    const message = entry.repeatsOn
      ? t.agenda.removeRepeating(entry.playlistName, weekdayList(entry.repeatsOn))
      : t.agenda.removeOnce(entry.playlistName);
    const ok = await confirm(t.agenda.removeTitle, message, { confirmText: t.agenda.remove, destructive: true });
    if (!ok) return;
    setRemoving(entry.scheduledWorkoutId);
    try {
      await calendarService.unassign(entry.scheduledWorkoutId);
      await load();
    } catch (err) {
      notify(t.common.oops, err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setRemoving(null);
    }
  };

  const assign = () => router.push({ pathname: '/agenda/assign', params: { date: selected } });

  const dayResults = results[selected] ?? [];
  // Los entrenamientos sin planificar ya salen en "Cómo te fue": no se repiten en la lista
  const entries = (days?.[selected] ?? []).filter((e) => !(e.kind === 'UNSCHEDULED' && dayResults.length > 0));
  const isPast = selected < today;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.glow, colors.neutral900]}
        locations={[0.1, 0.5]}
        start={{ x: 0.967, y: -0.017 }}
        end={{ x: 0.033, y: 1.017 }}
        style={styles.glow}
        pointerEvents="none"
      />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.neutral400} />}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {t.agenda.title}
          </Text>
          <ViewToggle value={view} onChange={changeView} />
        </View>

        <View style={styles.card}>
          <PeriodNav
            title={view === 'month' ? monthTitle(anchor) : weekTitle(anchor)}
            onPrev={() => move(-1)}
            onNext={() => move(1)}
            prevLabel={view === 'month' ? t.agenda.prevMonth : t.agenda.prevWeek}
            nextLabel={view === 'month' ? t.agenda.nextMonth : t.agenda.nextWeek}
          />
          <CalendarGrid
            weeks={weeks}
            month={view === 'month' ? anchor.getMonth() : undefined}
            days={days ?? {}}
            selected={selected}
            today={today}
            onSelect={setSelected}
          />
        </View>

        <View style={styles.day}>
          <Text style={styles.dayTitle}>{selected === today ? t.agenda.today(longDay(fromISODate(selected))) : longDay(fromISODate(selected))}</Text>

          {!days && !error && <ActivityIndicator color={colors.primary500} style={styles.loader} />}
          {error && (
            <View style={styles.error}>
              <Text style={styles.errorText}>{error}</Text>
              <Button title={t.common.retry} variant="ghost" onPress={load} />
            </View>
          )}

          {dayResults.length > 0 && (
            <DayResult results={dayResults} onOpen={(sessionId) => router.push(`/summary/${sessionId}`)} />
          )}

          {days &&
            (entries.length === 0 && dayResults.length > 0 ? (
              !isPast && <Button title={t.agenda.assignAnother} variant="ghost" onPress={assign} />
            ) : entries.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>{isPast ? t.agenda.noneTrained : t.agenda.noneScheduled}</Text>
                {!isPast && <Text style={styles.emptyBody}>{t.agenda.assignHint}</Text>}
                {!isPast && <Button title={t.agenda.assign} onPress={assign} />}
              </View>
            ) : (
              <View style={styles.list}>
                {entries.map((e, i) => (
                  <DayEntryRow
                    key={`${e.scheduledWorkoutId ?? e.playlistId}-${i}`}
                    entry={e}
                    onOpen={() => router.push(`/playlist/${e.playlistId}`)}
                    onStart={
                      e.kind === 'SCHEDULED' && !e.completed && selected === today
                        ? () => router.push(`/session/${e.playlistId}`)
                        : undefined
                    }
                    onRemove={e.kind === 'SCHEDULED' && !isPast ? () => onRemove(e) : undefined}
                    removing={removing === e.scheduledWorkoutId}
                  />
                ))}
                {!isPast && <Button title={t.agenda.assignAnother} variant="ghost" onPress={assign} />}
              </View>
            ))}
        </View>

        {progress && (
          <View style={styles.progress}>
            <Text style={styles.dayTitle}>{t.agenda.yourProgress}</Text>
            <ProgressSummary data={progress} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 495, opacity: 0.18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screenX,
    marginBottom: 20,
  },
  title: { ...typography.titleXL, color: colors.neutral50 },
  card: {
    marginHorizontal: spacing.screenX,
    padding: 14,
    gap: 14,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  day: { marginTop: 28, paddingHorizontal: spacing.screenX, gap: 14 },
  dayTitle: { ...typography.sectionTitle, fontSize: 20, color: colors.neutral50 },
  loader: { marginTop: 24 },
  error: { gap: 16, alignItems: 'center', marginTop: 12 },
  errorText: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  empty: {
    padding: 20,
    gap: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderGhost,
  },
  emptyTitle: { ...typography.bodyMdBold, color: colors.neutral100 },
  emptyBody: { ...typography.bodyMdRegular, color: colors.neutral400, marginBottom: 6 },
  list: { gap: 10 },
  progress: { marginTop: 32, paddingHorizontal: spacing.screenX, gap: 14 },
}));
