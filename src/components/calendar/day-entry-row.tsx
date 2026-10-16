// Rutina de un día de la agenda: estado (entrenada / pendiente), nombre, si se repite y acciones.
// La fila abre el detalle; "entrenar" y "quitar" son botones hermanos (un botón no contiene otro).
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { weekdayList, type CalendarEntry } from '@/services/calendar.service';
import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { strings, useI18n } from '@/i18n';

type Props = {
  entry: CalendarEntry;
  onOpen: () => void;
  onStart?: () => void;
  onRemove?: () => void;
  removing?: boolean;
};

function subtitle(entry: CalendarEntry) {
  const t = strings().agenda;
  if (entry.kind === 'UNSCHEDULED') return t.unscheduled;
  const repeat = entry.repeatsOn ? t.repeats(weekdayList(entry.repeatsOn)) : t.once;
  return entry.completed ? t.completed(repeat) : repeat;
}

export function DayEntryRow({ entry, onOpen, onStart, onRemove, removing }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.agenda.open(entry.playlistName)}
        onPress={onOpen}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
        <View style={[styles.status, entry.completed && styles.statusDone]}>
          {entry.completed ? (
            <Image source={require('@/assets/figma/icon-check-sm.svg')} style={styles.check} tintColor={colors.onPrimary} />
          ) : (
            <Image source={require('@/assets/figma/icon-dumbbell.svg')} style={styles.dumbbell} tintColor={colors.neutral400} />
          )}
        </View>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {entry.playlistName}
          </Text>
          <Text style={[styles.meta, entry.completed && styles.metaDone]} numberOfLines={1}>
            {subtitle(entry)}
          </Text>
        </View>
      </Pressable>
      {onStart && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.agenda.start(entry.playlistName)}
          onPress={onStart}
          hitSlop={6}
          style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
          <Image source={require('@/assets/figma/icon-play-sm.svg')} style={styles.playIcon} tintColor={colors.onPrimary} />
        </Pressable>
      )}
      {onRemove && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.agenda.removeLabel(entry.playlistName)}
          onPress={onRemove}
          disabled={removing}
          hitSlop={6}
          style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
          {removing ? (
            <ActivityIndicator size="small" color={colors.neutral400} />
          ) : (
            <Image source={require('@/assets/figma/icon-close.svg')} style={styles.closeIcon} tintColor={colors.neutral400} />
          )}
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.8 },
  status: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDone: { backgroundColor: colors.primary500 },
  check: { width: 18, height: 18 },
  dumbbell: { width: 20, height: 20 },
  texts: { flex: 1, minWidth: 0, gap: 3 },
  title: { ...typography.cardTitleSm, color: colors.neutral50 },
  meta: { ...typography.meta, fontSize: 12, color: colors.neutral500 },
  metaDone: { color: colors.primary300 },
  play: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { width: 14, height: 14 },
  remove: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { width: 14, height: 14 },
}));
