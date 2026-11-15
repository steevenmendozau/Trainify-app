// Rutina seleccionable al asignar (selección múltiple): miniatura, nombre, duración y check.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { RoutineOption } from '@/services/calendar.service';
import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

export function RoutineOptionRow({ routine, selected, onPress }: { routine: RoutineOption; selected: boolean; onPress: () => void }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={routine.name}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.rowActive, pressed && styles.pressed]}>
      <View style={styles.thumb}>
        {routine.coverUrl ? (
          <Image source={{ uri: routine.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Image source={require('@/assets/figma/icon-dumbbell.svg')} style={styles.placeholder} tintColor={colors.neutral500} />
        )}
      </View>
      <View style={styles.texts}>
        <Text style={[styles.title, selected && styles.textActive]} numberOfLines={1}>
          {routine.name}
        </Text>
        <Text style={[styles.meta, selected && styles.metaActive]} numberOfLines={1}>
          {t.agenda.routineMeta(routine.estMinutes, routine.exerciseCount)} · {routine.mine ? t.agenda.createdByYou : t.agenda.saved}
        </Text>
      </View>
      <View style={[styles.box, selected && styles.boxActive]}>
        {selected && <Image source={require('@/assets/figma/icon-check-sm.svg')} style={styles.check} tintColor={colors.onPrimary} />}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  rowActive: { backgroundColor: colors.primary100, borderColor: 'transparent' },
  pressed: { opacity: 0.85 },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: radii.xs,
    overflow: 'hidden',
    backgroundColor: colors.neutral700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { width: 20, height: 20 },
  texts: { flex: 1, minWidth: 0, gap: 3 },
  title: { ...typography.cardTitleSm, color: colors.neutral50 },
  textActive: { color: colors.onPrimarySoft },
  meta: { ...typography.meta, fontSize: 12, color: colors.neutral500 },
  metaActive: { color: colors.neutral500 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.neutral500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: { backgroundColor: colors.primary500, borderColor: colors.primary500 },
  check: { width: 12, height: 12 },
}));
