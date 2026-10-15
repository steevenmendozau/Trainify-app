// Paso 3 — días de entrenamiento por semana (1–7).
import { Pressable, Text, View } from 'react-native';

import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { useOnboarding } from '@/providers/onboarding-provider';
import { DAYS_OPTIONS } from '@/services/profile.service';
import { radii, typography } from '@/theme/tokens';
import { makeStyles } from '@/theme';

const HINTS: Record<number, string> = {
  1: 'Un día bien aprovechado ya suma. ¡Empecemos!',
  2: 'Buen punto de partida para crear el hábito.',
  3: 'Ideal para empezar: rutinas de cuerpo completo.',
  4: 'Perfecto para dividir en tren superior e inferior.',
  5: 'Te armamos una división por grupos musculares.',
  6: 'Nivel atleta: no olvides los días de descanso activo.',
  7: 'Todos los días: incluiremos sesiones suaves y movilidad.',
};

export default function FrequencyStep() {
  const styles = useStyles();
  const { answers, update } = useOnboarding();
  const days = answers.daysPerWeek;

  return (
    <OnboardingStep
      step="frequency"
      title="¿Cuántos días por semana entrenarás?"
      subtitle="Lo usamos para tu plan semanal y tu racha."
      canContinue={days !== null}>
      <View style={styles.row} accessibilityRole="radiogroup">
        {DAYS_OPTIONS.map((d) => {
          const active = d === days;
          return (
            <Pressable
              key={d}
              accessibilityRole="radio"
              accessibilityLabel={`${d} ${d === 1 ? 'día' : 'días'}`}
              accessibilityState={{ checked: active }}
              onPress={() => update({ daysPerWeek: d })}
              style={({ pressed }) => [styles.day, active && styles.dayActive, pressed && styles.pressed]}>
              <Text style={[styles.dayText, active && styles.dayTextActive]}>{d}</Text>
            </Pressable>
          );
        })}
      </View>
      {days !== null && (
        <View style={styles.hint}>
          <Text style={styles.hintTitle}>
            {days} {days === 1 ? 'día' : 'días'} por semana
          </Text>
          <Text style={styles.hintBody}>{HINTS[days]}</Text>
        </View>
      )}
    </OnboardingStep>
  );
}

const useStyles = makeStyles((colors) => ({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  day: {
    flex: 1,
    aspectRatio: 0.8,
    borderRadius: radii.md,
    backgroundColor: colors.neutral800,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayActive: { backgroundColor: colors.primary500, borderColor: 'transparent' },
  pressed: { opacity: 0.85 },
  dayText: { ...typography.titleXL, fontSize: 22, color: colors.neutral100 },
  dayTextActive: { color: colors.onPrimary },
  hint: { backgroundColor: colors.neutral800, borderRadius: radii.lg, padding: 16, gap: 4 },
  hintTitle: { ...typography.bodyMdBold, color: colors.neutral100 },
  hintBody: { ...typography.bodyMdRegular, color: colors.neutral400 },
}));
