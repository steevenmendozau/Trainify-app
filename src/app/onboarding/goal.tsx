// Paso 1 — Figma "Registro" 127:696: "¿Cuál es tu objetivo?" (selección múltiple).
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { goalOptions, type Goal } from '@/services/profile.service';
import { useI18n } from '@/i18n';

export default function GoalStep() {
  const { t } = useI18n();
  const { answers, update } = useOnboarding();
  const toggle = (g: Goal) =>
    update({ goals: answers.goals.includes(g) ? answers.goals.filter((x) => x !== g) : [...answers.goals, g] });

  return (
    <OnboardingStep
      step="goal"
      title={t.onboarding.goalTitle}
      subtitle={t.onboarding.goalSubtitle}
      canContinue={answers.goals.length > 0}>
      <OptionGrid options={goalOptions()} isSelected={(g) => answers.goals.includes(g)} onToggle={toggle} />
    </OnboardingStep>
  );
}
