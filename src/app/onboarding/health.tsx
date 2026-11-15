// Paso 6 (opcional) — lesiones y condiciones de salud. Las recomendaciones bajan las rutinas que
// cargan la zona lesionada y, con una condición de precaución, no sugieren subir de nivel.
// Se guarda junto con el resto de respuestas al terminar el onboarding.
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { CONDITION_OPTIONS, INJURY_OPTIONS, type Condition, type Injury } from '@/services/profile.service';
import { makeStyles, typography } from '@/theme';

const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export default function HealthStep() {
  const styles = useStyles();
  const { answers, update } = useOnboarding();
  const { injuries, conditions } = answers.health;

  const setInjuries = (next: Injury[]) => update({ health: { ...answers.health, injuries: next } });
  const setConditions = (next: Condition[]) => update({ health: { ...answers.health, conditions: next } });

  return (
    <OnboardingStep
      step="health"
      title="¿Hay algo que debamos cuidar?"
      subtitle="Opcional. Así evitamos recomendarte rutinas que carguen una zona lesionada."
      canContinue
      onSkip={() => {
        update({ health: { injuries: [], conditions: [] } });
        router.push('/onboarding/body');
      }}>
      <View style={styles.sections}>
        <View style={styles.section}>
          <Text style={styles.label}>LESIONES O MOLESTIAS</Text>
          <OptionGrid
            options={INJURY_OPTIONS}
            isSelected={(v) => injuries.includes(v)}
            onToggle={(v) => setInjuries(toggle(injuries, v))}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>CONDICIONES DE SALUD</Text>
          <OptionGrid
            options={CONDITION_OPTIONS}
            isSelected={(v) => conditions.includes(v)}
            onToggle={(v) => setConditions(toggle(conditions, v))}
          />
        </View>

        <Text style={styles.note}>
          Solo tú puedes ver estos datos. Trainify no reemplaza la indicación de un médico: si tienes una condición de
          salud, consulta antes de empezar a entrenar.
        </Text>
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
