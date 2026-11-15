// Paso 7 (último, opcional) — edad, sexo, altura y peso. Sirven para calorías (fórmula MET, RF-26)
// y para ver tu progreso. Al terminar se guardan TODAS las respuestas del onboarding.
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/providers/auth-provider';
import { useOnboarding } from '@/providers/onboarding-provider';
import {
  EMPTY_ANSWERS,
  sexOptions,
  profileService,
  validateBody,
  type BodyErrors,
  type OnboardingAnswers,
} from '@/services/profile.service';
import { radii, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';
import { useI18n } from '@/i18n';

export default function BodyStep() {
  const { t } = useI18n();
  const styles = useStyles();
  const { session, refreshProfile } = useAuth();
  const { answers, update } = useOnboarding();
  const [errors, setErrors] = useState<BodyErrors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const body = answers.body;
  const setBody = (patch: Partial<OnboardingAnswers['body']>) => update({ body: { ...body, ...patch } });

  const finish = async (final: OnboardingAnswers) => {
    if (!session) return;
    const found = validateBody(final.body);
    setErrors(found);
    if (Object.keys(found).length) return;
    setError(null);
    setSaving(true);
    try {
      await profileService.completeOnboarding(session.user.id, final);
      await refreshProfile(); // el layout raíz pasa a la app principal
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.genericError);
      setSaving(false);
    }
  };

  return (
    <OnboardingStep
      step="body"
      title={t.onboarding.bodyTitle}
      subtitle={t.onboarding.bodySubtitle}
      canContinue
      continueLabel={t.onboarding.startTraining}
      loading={saving}
      error={error}
      onContinue={() => finish(answers)}
      onSkip={() => finish({ ...answers, body: EMPTY_ANSWERS.body })}>
      <View style={styles.fields}>
        <TextField
          placeholder={t.onboarding.age}
          suffix={t.onboarding.years}
          keyboardType="number-pad"
          maxLength={3}
          value={body.age}
          onChangeText={(age) => setBody({ age })}
          error={errors.age}
        />

        <View style={styles.sexRow} accessibilityRole="radiogroup">
          {sexOptions().map((o) => {
            const active = body.sex === o.value;
            return (
              <Pressable
                key={o.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setBody({ sex: active ? null : o.value })}
                style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.pressed]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.pair}>
          <View style={styles.flex}>
            <TextField
              placeholder={t.onboarding.height}
              suffix="cm"
              keyboardType="decimal-pad"
              maxLength={5}
              value={body.heightCm}
              onChangeText={(heightCm) => setBody({ heightCm })}
              error={errors.heightCm}
            />
          </View>
          <View style={styles.flex}>
            <TextField
              placeholder={t.onboarding.weight}
              suffix="kg"
              keyboardType="decimal-pad"
              maxLength={5}
              value={body.weightKg}
              onChangeText={(weightKg) => setBody({ weightKg })}
              error={errors.weightKg}
            />
          </View>
        </View>
        <Text style={styles.privacy}>{t.onboarding.bodyNote}</Text>
      </View>
    </OnboardingStep>
  );
}

const useStyles = makeStyles((colors) => ({
  fields: { gap: 12 },
  sexRow: { flexDirection: 'row', gap: 8 },
  chip: {
    flexGrow: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
  },
  chipActive: { backgroundColor: colors.primary100, borderColor: colors.primary500 },
  pressed: { opacity: 0.85 },
  chipText: { ...typography.bodyMdBold, color: colors.neutral100 },
  chipTextActive: { color: colors.onPrimarySoft },
  pair: { flexDirection: 'row', gap: 12 },
  flex: { flex: 1 },
  privacy: { ...typography.bodySmRegular, color: colors.neutral500 },
}));
