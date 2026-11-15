// Portada propia de la rutina: vista previa 4:3 y, al lado, elegir/cambiar y quitar.
// Sin portada se muestra la foto del primer ejercicio (fallbackUri), igual que en las tarjetas.
// "Quitar" va como hermano del área pulsable (en web un botón no puede contener otro botón).
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radii, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  /** Portada propia (elegida o ya guardada) */
  uri: string | null;
  /** Foto que se usa si no hay portada propia */
  fallbackUri?: string | null;
  error?: string;
  onPick: () => void;
  onRemove: () => void;
};

export function CoverPicker({ uri, fallbackUri, error, onPick, onRemove }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const shown = uri ?? fallbackUri;

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={uri ? t.editor.changeCover : t.editor.addCover}
          onPress={onPick}
          style={({ pressed }) => [
            styles.preview,
            !shown && styles.previewEmpty,
            !!error && styles.previewError,
            pressed && styles.pressed,
          ]}>
          {shown ? (
            <Image
              source={{ uri: shown }}
              style={[StyleSheet.absoluteFill, !uri && styles.fallback]}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <Image
              source={require('@/assets/figma/icon-plus-md.svg')}
              style={styles.plus}
              tintColor={colors.neutral400}
            />
          )}
        </Pressable>

        <View style={styles.side}>
          <Text style={styles.hint}>{t.editor.coverHint}</Text>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onPick}
              hitSlop={6}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
              <Text style={styles.actionText}>{uri ? t.editor.changeCover : t.editor.addCover}</Text>
            </Pressable>
            {!!uri && (
              <Pressable accessibilityRole="button" onPress={onRemove} hitSlop={6}>
                <Text style={styles.remove}>{t.editor.removeCover}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrapper: { gap: 6 },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  preview: {
    width: 132,
    aspectRatio: 4 / 3,
    borderRadius: radii.sm,
    overflow: 'hidden',
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmpty: { borderStyle: 'dashed', borderColor: colors.borderGhost },
  previewError: { borderColor: colors.primary500 },
  // La foto del ejercicio es solo una referencia: atenuada para que se note que no es una portada propia
  fallback: { opacity: 0.45 },
  plus: { width: 24, height: 24 },
  side: { flex: 1, gap: 10 },
  hint: { ...typography.bodySmRegular, color: colors.neutral400 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  action: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 99,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  actionText: { ...typography.bodySmMedium, fontFamily: 'Inter_700Bold', color: colors.neutral50 },
  remove: { ...typography.bodySmMedium, color: colors.primary300 },
  error: { ...typography.bodySmMedium, color: colors.primary300 },
  pressed: { opacity: 0.8 },
}));
