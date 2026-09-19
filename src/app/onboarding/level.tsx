// Paso 2 — nivel de experiencia (selección única). Alimenta recommend_exercises / recommend_playlists.
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { LEVEL_OPTIONS } from '@/services/profile.service';

export default function LevelStep() {
  const { answers, update } = useOnboarding();

  return (
    <OnboardingStep
      step="level"
      title="¿Cuánta experiencia tienes?"
      subtitle="Ajustamos la dificultad de los ejercicios a tu nivel."
      canContinue={answers.level !== null}>
      <OptionGrid
        options={LEVEL_OPTIONS}
        columns={1}
        multiple={false}
        isSelected={(v) => answers.level === v}
        onToggle={(v) => update({ level: v })}
      />
    </OnboardingStep>
  );
}
