// Fila de la Biblioteca: portada 64 px, nombre, músculos, duración y, según la pestaña,
// el autor (rutinas ajenas) y una nota ("En curso · 2 de 6", "Hace 3 días").
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OwnerTag } from '@/components/home/owner-tag';
import { muscleList } from '@/lib/labels';
import type { LibraryItem } from '@/services/library.service';
import { radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

export function LibraryRow({ item, onPress }: { item: LibraryItem; onPress: () => void }) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const muscles = muscleList(item.muscleGroups);
  const inProgress = item.inProgress;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.library.open(item.name)}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.thumb}>
        {item.coverUrl ? (
          <Image source={{ uri: item.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <Image source={require('@/assets/figma/icon-dumbbell.svg')} style={styles.placeholder} tintColor={colors.neutral500} />
        )}
      </View>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={1}>
          {item.name}
        </Text>
        {!!muscles && (
          <Text style={styles.muscles} numberOfLines={1}>
            {muscles}
          </Text>
        )}
        <View style={styles.metaRow}>
          <Image source={require('@/assets/figma/icon-clock.svg')} style={styles.clock} tintColor={colors.neutral500} />
          <Text style={styles.meta} numberOfLines={1}>
            {item.estMinutes} min · {item.exerciseCount} {item.exerciseCount === 1 ? 'ejercicio' : 'ejercicios'}
            {!!item.note && <Text style={inProgress ? styles.noteActive : undefined}> · {item.note}</Text>}
          </Text>
        </View>
        <OwnerTag owner={item.owner} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: spacing.screenX },
  pressed: { opacity: 0.8 },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radii.xs,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { width: 24, height: 24 },
  texts: { flex: 1, minWidth: 0, gap: 3 },
  title: { ...typography.cardTitleSm, color: colors.neutral50 },
  muscles: { ...typography.cardSubtitle, fontSize: 13, color: colors.neutral400 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  clock: { width: 12, height: 12 },
  meta: { ...typography.meta, fontSize: 12, color: colors.neutral500, flexShrink: 1 },
  noteActive: { color: colors.primary300 },
}));
