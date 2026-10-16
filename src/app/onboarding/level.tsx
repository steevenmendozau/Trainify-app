// Paso 2 — nivel de experiencia (selección única). Alimenta recommend_exercises / recommend_playlists.
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { levelOptions } from '@/services/profile.service';
import { useI18n } from '@/i18n';

export default function LevelStep() {
  const { t } = useI18n();
  const { answers, update } = useOnboarding();

  return (
    <OnboardingStep
      step="level"
      title={t.onboarding.levelTitle}
      subtitle={t.onboarding.levelSubtitle}
      canContinue={answers.level !== null}>
      <OptionGrid
        options={levelOptions()}
        columns={1}
        multiple={false}
        isSelected={(v) => answers.level === v}
        onToggle={(v) => update({ level: v })}
      />
    </OnboardingStep>
  );
}
