// Tarjeta de "Tus Rutinas" (Figma 210:478 + 210:482): 227×218, radio 12, foto de fondo,
// "CONTINUAR", nombre, progreso y barra roja cuando hay una sesión en curso.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { muscleList } from '@/lib/labels';
import type { MyRoutine } from '@/repositories/playlist.repository';
import { fontFamilies, radii, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

export const ROUTINE_CARD_WIDTH = 227;

export function RoutineCard({ routine, onPress }: { routine: MyRoutine; onPress?: () => void }) {
  const { t } = useI18n();
  const styles = useStyles();
  const inProgress = !!routine.session_id;
  const progress = inProgress && routine.exercise_count ? routine.exercises_done / routine.exercise_count : 0;
  const meta = inProgress
    ? t.home.progress(Math.min(routine.exercises_done + 1, routine.exercise_count), routine.exercise_count, routine.remaining_minutes)
    : t.home.routineMeta(routine.exercise_count, routine.est_minutes);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.home.openRoutine(routine.name, inProgress)}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {routine.cover_url && <Image source={{ uri: routine.cover_url }} style={StyleSheet.absoluteFill} contentFit="cover" />}
      <LinearGradient
        colors={['rgba(5,5,5,0.05)', 'rgba(5,5,5,0.85)']}
        locations={[0.25, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>
        <Text style={styles.overline}>{inProgress ? t.home.continue : t.home.yourRoutine}</Text>
        <Text style={styles.title} numberOfLines={1}>
          {routine.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {inProgress ? meta : muscleList(routine.muscle_groups) || meta}
        </Text>
        {inProgress ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.max(progress, 0.04) * 100}%` }]} />
          </View>
        ) : (
          <Text style={styles.meta}>{meta}</Text>
        )}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    width: ROUTINE_CARD_WIDTH,
    height: 218,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    justifyContent: 'flex-end',
  },
  pressed: { opacity: 0.9 },
  content: { paddingHorizontal: 9, paddingBottom: 16, gap: 2, width: 195, marginLeft: 0 },
  overline: { ...typography.overline, color: colors.onMedia, marginBottom: 2 },
  title: { fontFamily: fontFamilies.clashSemibold, fontSize: 18.46, letterSpacing: -0.5, color: colors.onMedia },
  meta: { fontFamily: fontFamilies.hankenMedium, fontSize: 12, color: colors.onMedia, paddingBottom: 4 },
  track: { height: 4.6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.25)', marginTop: 6, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 99, backgroundColor: colors.primary500 },
}));
