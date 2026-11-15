// Paso 6 (opcional) — lesiones y condiciones de salud. Las recomendaciones bajan las rutinas que
// cargan la zona lesionada y, con una condición de precaución, no sugieren subir de nivel.
// Se guarda junto con el resto de respuestas al terminar el onboarding.
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { conditionOptions, injuryOptions, type Condition, type Injury } from '@/services/profile.service';
import { makeStyles, typography } from '@/theme';
import { useI18n } from '@/i18n';

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export default function HealthStep() {
  const { t } = useI18n();
  const styles = useStyles();
  const { answers, update } = useOnboarding();
  const { injuries, conditions } = answers.health;

  const setInjuries = (next: Injury[]) => update({ health: { ...answers.health, injuries: next } });
  const setConditions = (next: Condition[]) => update({ health: { ...answers.health, conditions: next } });

  return (
    <OnboardingStep
      step="health"
      title={t.onboarding.healthTitle}
      subtitle={t.onboarding.healthSubtitle}
      canContinue
      onSkip={() => {
        update({ health: { injuries: [], conditions: [] } });
        router.push('/onboarding/body');
      }}>
      <View style={styles.sections}>
        <View style={styles.section}>
          <Text style={styles.label}>{t.onboarding.injuries}</Text>
          <OptionGrid
            options={injuryOptions()}
            isSelected={(v) => injuries.includes(v)}
            onToggle={(v) => setInjuries(toggle(injuries, v))}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>{t.onboarding.conditions}</Text>
          <OptionGrid
            options={conditionOptions()}
            isSelected={(v) => conditions.includes(v)}
            onToggle={(v) => setConditions(toggle(conditions, v))}
          />
        </View>

        <Text style={styles.note}>{t.onboarding.healthNote}</Text>
      </View>
    </OnboardingStep>
  );
}

const useStyles = makeStyles((colors) => ({
  sections: { gap: 24 },
  section: { gap: 10 },
  label: { ...typography.overline, fontSize: 11, color: colors.neutral500 },
  note: { ...typography.bodySmRegular, color: colors.neutral500 },
}));
