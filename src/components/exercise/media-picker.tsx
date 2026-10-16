// Imagen opcional del ejercicio propio (RF-06): caja para elegir y, con imagen, preview + "Quitar".
// "Quitar" va como hermano del área pulsable (en web un botón no puede contener otro botón).
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  uri: string | null;
  loading?: boolean;
  error?: string;
  onPick: () => void;
  onRemove: () => void;
};

const SIZE = 132;

export function MediaPicker({ uri, loading = false, error, onPick, onRemove }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={uri ? t.exercises.changeImage : t.exercises.chooseImage}
            disabled={loading}
            onPress={onPick}
            style={({ pressed }) => [styles.box, !uri && styles.boxEmpty, !!error && styles.boxError, pressed && styles.pressed]}>
            {loading ? (
              <ActivityIndicator color={colors.primary500} />
            ) : uri ? (
              <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <>
                <View style={styles.plus}>
                  <Image source={require('@/assets/figma/icon-plus-sm.svg')} style={styles.plusIcon} />
                </View>
                <Text style={styles.boxText}>{t.exercises.addImage}</Text>
              </>
            )}
          </Pressable>
        </View>

        <View style={styles.side}>
          <Text style={styles.hint}>
            {t.exercises.imageHint}
          </Text>
          {!!uri && !loading && (
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={onPick} hitSlop={6}>
                <Text style={styles.link}>{t.exercises.change}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={onRemove} hitSlop={6}>
                <Text style={styles.remove}>{t.exercises.remove}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrapper: { gap: 6 },
  row: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  box: {
    width: SIZE,
    height: SIZE,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  boxEmpty: { borderStyle: 'dashed', borderColor: colors.borderGhost },
  boxError: { borderColor: colors.primary500 },
  pressed: { opacity: 0.8 },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusIcon: { width: 14, height: 14 },
  boxText: { ...typography.bodySmMedium, color: colors.neutral400 },
  side: { flex: 1, gap: 12 },
  hint: { ...typography.bodySmRegular, color: colors.neutral500 },
  actions: { flexDirection: 'row', gap: 20 },
  link: { ...typography.bodyMdBold, color: colors.primary300 },
  remove: { ...typography.bodyMdBold, color: colors.neutral400 },
  error: { ...typography.bodySmMedium, color: colors.primary300, paddingHorizontal: 4 },
}));
