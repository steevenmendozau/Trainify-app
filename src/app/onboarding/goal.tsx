// Paso 1 — Figma "Registro" 127:696: "¿Cuál es tu objetivo?" (selección múltiple).
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { GOAL_OPTIONS, type Goal } from '@/services/profile.service';

export default function GoalStep() {
  const { answers, update } = useOnboarding();
  const toggle = (g: Goal) =>
    update({ goals: answers.goals.includes(g) ? answers.goals.filter((x) => x !== g) : [...answers.goals, g] });

  return (
    <OnboardingStep
      step="goal"
      title="¿Cuál es tu objetivo?"
      subtitle="Elige uno o varios, así te recomendamos mejores rutinas."
      canContinue={answers.goals.length > 0}>
      <OptionGrid options={GOAL_OPTIONS} isSelected={(g) => answers.goals.includes(g)} onToggle={toggle} />
    </OnboardingStep>
  );
}
