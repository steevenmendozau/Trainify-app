// Valoración de esfuerzo al terminar (RF-25; CU-11): escala RPE de 1 a 10 y una nota opcional.
// "Omitir" cierra la sesión igual, sin valoración (CU-11, flujo alternativo 1).
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { RPE_NOTE_MAX, rpeLabel } from '@/services/session.service';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme';
import { useI18n } from '@/i18n';

type Props = {
  visible: boolean;
  saving: boolean;
  error: string | null;
  onSave: (rpe: number, note: string) => void;
  onSkip: () => void;
  onClose: () => void;
};

const SCALE = Array.from({ length: 10 }, (_, i) => i + 1);

export function RpeSheet({ visible, saving, error, onSave, onSkip, onClose }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [rpe, setRpe] = useState<number | null>(null);
  const [note, setNote] = useState('');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Tocar fuera cierra y vuelve al entrenamiento */}
        <Pressable style={styles.dismiss} onPress={saving ? undefined : onClose} accessibilityLabel={t.session.backToWorkout} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {t.session.rpeTitle}
            </Text>
            <Text style={styles.subtitle}>{t.session.rpeSubtitle}</Text>
          </View>

          <View style={styles.scale} accessibilityRole="radiogroup" accessibilityLabel={t.session.rpeScale}>
            {SCALE.map((n) => {
              const active = rpe === n;
              return (
                <Pressable
                  key={n}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={t.session.rpeOption(n, rpeLabel(n))}
                  onPress={() => setRpe(n)}
                  style={({ pressed }) => [styles.step, active && styles.stepActive, pressed && styles.pressed]}>
                  <Text style={[styles.stepText, active && styles.stepTextActive]}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[styles.level, rpe != null && styles.levelActive]}>{rpe != null ? rpeLabel(rpe) : t.session.rpePick}</Text>

          <View style={styles.noteBlock}>
            <TextField
              value={note}
              onChangeText={setNote}
              placeholder={t.session.rpeNote}
              multiline
              maxLength={RPE_NOTE_MAX}
            />
            <Text style={styles.counter}>
              {note.length}/{RPE_NOTE_MAX}
            </Text>
          </View>

          {!!error && <Text style={styles.error}>{error}</Text>}

          <Button title={t.session.rpeSave} onPress={() => rpe != null && onSave(rpe, note)} disabled={rpe == null} loading={saving} />
          <Pressable accessibilityRole="button" onPress={onSkip} disabled={saving} hitSlop={8} style={styles.skip}>
            {saving ? (
              <ActivityIndicator size="small" color={colors.neutral400} style={styles.hidden} />
            ) : (
              <Text style={styles.skipText}>{t.session.rpeSkip}</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  dismiss: { flex: 1 },
  sheet: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: 16,
    paddingTop: 10,
    paddingHorizontal: spacing.screenX,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.neutral900,
    borderTopWidth: 1,
    borderColor: colors.borderSocial,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.neutral700 },
  header: { gap: 6 },
  title: { ...typography.titleXL, fontSize: 24, color: colors.neutral50 },
  subtitle: { ...typography.bodyMdRegular, color: colors.neutral400 },
  scale: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  step: {
    width: '18%',
    height: 48,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  stepActive: { backgroundColor: colors.primary500, borderColor: colors.primary500 },
  pressed: { opacity: 0.8 },
  stepText: { fontFamily: fontFamilies.geistSemiBold, fontSize: 18, color: colors.neutral100 },
  stepTextActive: { color: colors.onPrimary },
  level: { ...typography.bodyMdMedium, color: colors.neutral500, textAlign: 'center' },
  levelActive: { color: colors.primary300 },
  noteBlock: { gap: 4 },
  counter: { ...typography.meta, fontSize: 12, color: colors.neutral500, alignSelf: 'flex-end' },
  error: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  skip: { alignSelf: 'center', paddingVertical: 4, minHeight: 24 },
  skipText: { ...typography.bodyMdMedium, color: colors.neutral400 },
  hidden: { opacity: 0 },
}));
