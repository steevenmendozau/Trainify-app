// Paso 5 — dónde entrena / equipamiento (selección múltiple). recommend_* puntúan por equipo disponible.
// "Gimnasio completo" y "Solo peso corporal" son excluyentes con el resto.
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { equipmentOptions, type EquipmentChoice } from '@/services/profile.service';
import { useI18n } from '@/i18n';

const EXCLUSIVE: EquipmentChoice[] = ['gym', 'bodyweight'];

export default function EquipmentStep() {
  const { t } = useI18n();
  const { answers, update } = useOnboarding();

  const toggle = (value: EquipmentChoice) => {
    const current = answers.equipment;
    if (current.includes(value)) return update({ equipment: current.filter((v) => v !== value) });
    if (EXCLUSIVE.includes(value)) return update({ equipment: [value] });
    update({ equipment: [...current.filter((v) => !EXCLUSIVE.includes(v)), value] });
  };

  return (
    <OnboardingStep
      step="equipment"
      title={t.onboarding.equipmentTitle}
      subtitle={t.onboarding.equipmentSubtitle}
      canContinue={answers.equipment.length > 0}>
      <OptionGrid options={equipmentOptions()} isSelected={(v) => answers.equipment.includes(v)} onToggle={toggle} />
    </OnboardingStep>
  );
}
