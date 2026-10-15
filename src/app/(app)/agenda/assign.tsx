// Asignar rutina a un día (RF-15; CU-12). Se elige una o varias rutinas (propias o guardadas),
// la fecha y, si se quiere, los días de la semana en que se repite y por cuánto tiempo.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PeriodNav } from '@/components/calendar/period-nav';
import { RoutineOptionRow } from '@/components/calendar/routine-option';
import { Chip } from '@/components/exercise/filter-chips';
import { BackButton } from '@/components/ui/back-button';
import { Button } from '@/components/ui/button';
import { ScreenTitle } from '@/components/ui/screen-title';
import { notify } from '@/lib/notify';
import { useAuth } from '@/providers/auth-provider';
import {
  addDays,
  calendarService,
  fromISODate,
  isoWeekday,
  longDay,
  toISODate,
  UNTIL_OPTIONS,
  validateAssign,
  WEEKDAYS,
  type RoutineOption,
} from '@/services/calendar.service';
import { spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/agenda'));

export default function AssignRoutineScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session!.user.id;
  const today = toISODate(new Date());
  const params = useLocalSearchParams<{ date?: string }>();

  const [date, setDate] = useState(params.date && params.date >= today ? params.date : today);
  const [routines, setRoutines] = useState<RoutineOption[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [repeat, setRepeat] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>([isoWeekday(fromISODate(date))]);
  const [untilWeeks, setUntilWeeks] = useState<number | null>(8);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    calendarService
      .routineOptions(userId)
      .then(setRoutines)
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'No se pudieron cargar tus rutinas.'));
  }, [userId]);

  const changeDate = (step: 1 | -1) => {
    const next = toISODate(addDays(fromISODate(date), step));
    if (next < today) return;
    setDate(next);
    // Si aún no tocó los días, la repetición sigue al día elegido
    if (weekdays.length === 1) setWeekdays([isoWeekday(fromISODate(next))]);
  };

  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const input = { playlistIds: picked, date, weekdays: repeat ? weekdays : null, untilWeeks };
  const problem = validateAssign(input);

  const onSave = async () => {
    if (problem) return notify('Falta algo', problem);
    setSaving(true);
    try {
      await calendarService.assign(input);
      goBack();
    } catch (err) {
      notify('Ups', err instanceof Error ? err.message : 'Ocurrió un error.');
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120 }]}>
        <BackButton onPress={goBack} />
        <ScreenTitle title="Asignar rutina" subtitle="Elige qué vas a entrenar y cuándo. Puedes repetirlo cada semana." />

        <Section title="FECHA">
          <View style={styles.box}>
            <PeriodNav
              title={date === today ? `Hoy · ${longDay(fromISODate(date))}` : longDay(fromISODate(date))}
              onPrev={() => changeDate(-1)}
              onNext={() => changeDate(1)}
              prevLabel="Día anterior"
              nextLabel="Día siguiente"
            />
          </View>
        </Section>

        <Section title="RUTINAS" hint={picked.length ? `${picked.length} elegida${picked.length > 1 ? 's' : ''}` : undefined}>
          {!routines && !loadError && <ActivityIndicator color={colors.primary500} />}
          {loadError && <Text style={styles.error}>{loadError}</Text>}
          {routines?.length === 0 && (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Aún no tienes rutinas propias ni guardadas. Crea una o guarda una de la comunidad para agendarla.
              </Text>
              <Button title="Crear rutina" variant="ghost" onPress={() => router.push('/playlist/edit')} />
            </View>
          )}
          {routines?.map((r) => (
            <RoutineOptionRow key={r.id} routine={r} selected={picked.includes(r.id)} onPress={() => setPicked(toggle(picked, r.id))} />
          ))}
        </Section>

        <Section title="REPETIR">
          <View style={styles.chips}>
            <Chip label="Solo este día" active={!repeat} onPress={() => setRepeat(false)} />
            <Chip label="Cada semana" active={repeat} onPress={() => setRepeat(true)} />
          </View>
          {repeat && (
            <>
              <Text style={styles.label}>Los días</Text>
              <View style={styles.weekdays}>
                {WEEKDAYS.map((w) => {
                  const active = weekdays.includes(w.value);
                  return (
                    <Chip key={w.value} label={w.short} active={active} onPress={() => setWeekdays(toggle(weekdays, w.value))} />
                  );
                })}
              </View>
              <Text style={styles.label}>Durante</Text>
              <View style={styles.chips}>
                {UNTIL_OPTIONS.map((o) => (
                  <Chip key={o.label} label={o.label} active={untilWeeks === o.weeks} onPress={() => setUntilWeeks(o.weeks)} />
                ))}
              </View>
            </>
          )}
        </Section>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Button
          title={picked.length > 1 ? `Asignar ${picked.length} rutinas` : 'Asignar rutina'}
          onPress={onSave}
          loading={saving}
          disabled={!!problem}
        />
      </View>
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.neutral900 },
  content: { paddingHorizontal: spacing.screenX, gap: 24 },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  hint: { ...typography.meta, fontSize: 12, color: colors.primary300 },
  box: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  weekdays: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { ...typography.bodySmMedium, color: colors.neutral400, marginTop: 6 },
  error: { ...typography.bodyMdMedium, color: colors.primary300 },
  emptyBox: { gap: 12 },
  emptyText: { ...typography.bodyMdRegular, color: colors.neutral400 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 12,
    paddingHorizontal: spacing.screenX,
    backgroundColor: colors.scrim,
  },
}));
