// Paso 4 — minutos por sesión. recommend_playlists prioriza rutinas de duración parecida.
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { DURATION_OPTIONS } from '@/services/profile.service';

export default function DurationStep() {
  const { answers, update } = useOnboarding();

  return (
    <OnboardingStep
      step="duration"
      title="¿Cuánto tiempo tienes por sesión?"
      subtitle="Te recomendamos rutinas que quepan en tu día."
      canContinue={answers.sessionMinutes !== null}>
      <OptionGrid
        options={DURATION_OPTIONS}
        multiple={false}
        isSelected={(v) => answers.sessionMinutes === v}
        onToggle={(v) => update({ sessionMinutes: v })}
      />
    </OnboardingStep>
  );
}
