// Paso 4 — minutos por sesión. recommend_playlists prioriza rutinas de duración parecida.
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { durationOptions } from '@/services/profile.service';
import { useI18n } from '@/i18n';

export default function DurationStep() {
  const { t } = useI18n();
  const { answers, update } = useOnboarding();

  return (
    <OnboardingStep
      step="duration"
      title={t.onboarding.durationTitle}
      subtitle={t.onboarding.durationSubtitle}
      canContinue={answers.sessionMinutes !== null}>
      <OptionGrid
        options={durationOptions()}
        multiple={false}
        isSelected={(v) => answers.sessionMinutes === v}
        onToggle={(v) => update({ sessionMinutes: v })}
      />
    </OnboardingStep>
  );
}
