// Tarjeta del banco de ejercicios (RF-04). Mismo lenguaje que home/playlist-card variante square:
// imagen con radio 8, título Clash y subtítulo apagado. Usa thumbnail_url (≤ 50 KB) por el RNF-02.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ExerciseCard as ExerciseCardData } from '@/services/exercise.service';
import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  exercise: ExerciseCardData;
  width: number;
  onPress?: () => void;
  /** Modo selección del editor: undefined = tarjeta normal; true/false = seleccionable con check */
  selected?: boolean;
};

export function ExerciseCard({ exercise, width, onPress, selected }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const image = exercise.thumbnail_url ?? exercise.media_url;
  const selectable = selected !== undefined;

  return (
    <Pressable
      // Seleccionable: la tarjeta entera es la casilla; el check es solo un indicador visual
      accessibilityRole={selectable ? 'checkbox' : 'button'}
      accessibilityState={selectable ? { checked: selected } : undefined}
      accessibilityLabel={t.exercises.cardLabel(exercise.name, exercise.difficultyLabel, exercise.muscleLabel)}
      onPress={onPress}
      style={({ pressed }) => [{ width }, styles.card, pressed && styles.pressed]}>
      <View style={[styles.image, { height: width }, selected && styles.imageSelected]}>
        {image ? (
          <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <Image source={require('@/assets/figma/icon-dumbbell.svg')} style={styles.placeholder} tintColor={colors.neutral500} />
        )}
        {exercise.isCustom && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t.exercises.mine}</Text>
          </View>
        )}
        {selectable && (
          <View style={[styles.check, selected && styles.checkOn]}>
            {selected && <Image source={require('@/assets/figma/icon-check-sm.svg')} style={styles.checkIcon} tintColor={colors.onPrimary} />}
          </View>
        )}
      </View>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={2}>
          {exercise.name}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.level}>{exercise.difficultyLabel}</Text>
          <View style={styles.dot} />
          <Text style={styles.meta} numberOfLines={1}>
            {exercise.muscleLabel}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { gap: 12 },
  pressed: { opacity: 0.85 },
  image: {
    width: '100%',
    borderRadius: radii.xs,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageSelected: { borderWidth: 2, borderColor: colors.primary500 },
  placeholder: { width: 28, height: 28, opacity: 0.6 },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.neutral50,
    backgroundColor: colors.neutral900,
    opacity: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.primary500, borderColor: colors.primary500, opacity: 1 },
  checkIcon: { width: 13, height: 13 },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.xs,
    backgroundColor: colors.primary500,
  },
  badgeText: { ...typography.bodySmMedium, fontSize: 11, color: colors.onPrimary },
  texts: { gap: 4 },
  title: { ...typography.cardTitleSm, lineHeight: 18, color: colors.neutral50 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  level: { ...typography.bodySmMedium, color: colors.neutral400 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary500 },
  meta: { ...typography.bodySmRegular, color: colors.neutral500, flexShrink: 1 },
}));
