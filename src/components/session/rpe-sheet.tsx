// Valoración al terminar (RF-25; CU-11): "¿Cómo te fue?" con una escala de 5 sensaciones y una
// nota opcional. Cada sensación se guarda como un RPE de 1 a 10 (FEELINGS en session.service).
// Las opciones van en lista para que nombre y descripción entren completos en cualquier idioma;
// las barras de la izquierda marcan la intensidad (1 a 5) y la elegida usa el estilo de OptionCard.
// "Omitir" cierra la sesión igual, sin valoración (CU-11, flujo alternativo 1).
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { FEELINGS, RPE_NOTE_MAX, type FeelingKey } from '@/services/session.service';
import { radii, spacing, typography } from '@/theme/tokens';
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

// Altura de cada barra de intensidad, de menor a mayor
const BAR_HEIGHTS = [8, 12, 16, 20, 24];

export function RpeSheet({ visible, saving, error, onSave, onSkip, onClose }: Props) {
  const { t } = useI18n();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [feeling, setFeeling] = useState<FeelingKey | null>(null);
  const selected = FEELINGS.find((f) => f.key === feeling);
  const barColor = (filled: boolean, active: boolean) =>
    filled ? colors.primary500 : active ? colors.borderGhost : colors.neutral700;
  const [note, setNote] = useState('');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Tocar fuera cierra y vuelve al entrenamiento */}
        <Pressable
          style={styles.dismiss}
          onPress={saving ? undefined : onClose}
          accessibilityLabel={t.session.backToWorkout}
        />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {t.session.rpeTitle}
            </Text>
            <Text style={styles.subtitle}>{t.session.rpeSubtitle}</Text>
          </View>

          <View style={styles.scale} accessibilityRole="radiogroup" accessibilityLabel={t.session.rpeScale}>
            {FEELINGS.map((f, level) => {
              const active = feeling === f.key;
              const text = t.session.feelings[f.key];
              return (
                <Pressable
                  key={f.key}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${text.label}. ${text.detail}`}
                  onPress={() => setFeeling(f.key)}
                  style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && styles.pressed]}>
                  <View style={styles.bars} importantForAccessibility="no-hide-descendants">
                    {BAR_HEIGHTS.map((height, i) => (
                      <View
                        key={height}
                        style={[styles.bar, { height, backgroundColor: barColor(i <= level, active) }]}
                      />
                    ))}
                  </View>
                  <View style={styles.optionTexts}>
                    <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{text.label}</Text>
                    <Text style={[styles.optionDetail, active && styles.optionDetailActive]}>{text.detail}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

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

          <Button
            title={t.session.rpeSave}
            onPress={() => selected && onSave(selected.rpe, note)}
            disabled={!selected}
            loading={saving}
          />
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
  scale: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radii.lg,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  optionActive: { backgroundColor: colors.primary100, borderColor: colors.primary500 },
  pressed: { opacity: 0.8 },
  bars: { width: 32, height: 24, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 4, borderRadius: 2 },
  optionTexts: { flex: 1, gap: 2 },
  optionLabel: { ...typography.bodyMdBold, color: colors.neutral100 },
  optionLabelActive: { color: colors.onPrimarySoft },
  optionDetail: { ...typography.bodySmRegular, color: colors.neutral400 },
  optionDetailActive: { color: colors.neutral500 },
  noteBlock: { gap: 4 },
  counter: { ...typography.meta, fontSize: 12, color: colors.neutral500, alignSelf: 'flex-end' },
  error: { ...typography.bodyMdMedium, color: colors.primary300, textAlign: 'center' },
  skip: { alignSelf: 'center', paddingVertical: 4, minHeight: 24 },
  skipText: { ...typography.bodyMdMedium, color: colors.neutral400 },
  hidden: { opacity: 0 },
}));
