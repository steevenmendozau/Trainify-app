// Fila de bloque en el detalle de rutina (Figma 210:606): número, ícono 44 px con fondo rojo al 24 %,
// nombre, "4×8 · 80kg" • grupo muscular y flecha. Los ejercicios muestran su miniatura del banco.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { muscleLabel } from '@/lib/labels';
import { blockPrescription, specialBlockLabel, type PlaylistBlock } from '@/services/playlist-detail.service';
import { typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = { block: PlaylistBlock; index: number; onPress?: () => void };

export function BlockRow({ block, index, onPress }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const isExercise = block.kind === 'EXERCISE' && block.exercise;
  const title = isExercise ? block.exercise!.name : specialBlockLabel(block.kind);
  const tag = isExercise ? muscleLabel(block.exercise!.muscle_group) : block.notes;
  const prescription = blockPrescription(block);

  return (
    <Pressable
      accessibilityRole={isExercise ? 'button' : undefined}
      accessibilityLabel={t.playlist.blockLabel(index, title, prescription)}
      disabled={!isExercise}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {/* Solo los ejercicios llevan número; los bloques especiales (RF-09) no */}
      <Text style={styles.index}>{index > 0 ? index : ''}</Text>
      <View style={[styles.iconBox, !isExercise && styles.iconBoxSpecial]}>
        {isExercise && block.exercise!.thumbnail_url ? (
          <Image source={{ uri: block.exercise!.thumbnail_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Image source={require('@/assets/figma/icon-exercise.svg')} style={styles.icon} tintColor={colors.neutral50} />
        )}
      </View>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.metaRow}>
          {!!prescription && <Text style={styles.meta}>{prescription}</Text>}
          {!!prescription && !!tag && <View style={styles.dot} />}
          {!!tag && (
            <Text style={styles.meta} numberOfLines={1}>
              {tag}
            </Text>
          )}
        </View>
      </View>
      {isExercise && <Image source={require('@/assets/figma/icon-chevron.svg')} style={styles.chevron} tintColor={colors.neutral50} />}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.7 },
  index: { ...typography.bodySmMedium, fontFamily: 'Inter_700Bold', width: 22, textAlign: 'center', color: colors.neutral50 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 11,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,20,78,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxSpecial: { backgroundColor: colors.neutral800 },
  icon: { width: 15, height: 10 },
  texts: { flex: 1, gap: 2 },
  title: { ...typography.bodyMdBold, color: colors.neutral50 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meta: { ...typography.bodySmMedium, color: colors.neutral500, flexShrink: 1 },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.primary500 },
  // El SVG apunta a la izquierda; en el diseño está volteado
  chevron: { width: 18, height: 18, transform: [{ scaleX: -1 }] },
}));
