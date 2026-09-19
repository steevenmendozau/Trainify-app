// Paso 5 — dónde entrena / equipamiento (selección múltiple). recommend_* puntúan por equipo disponible.
// "Gimnasio completo" y "Solo peso corporal" son excluyentes con el resto.
import { OnboardingStep } from '@/components/onboarding/onboarding-step';
import { OptionGrid } from '@/components/onboarding/option-grid';
import { useOnboarding } from '@/providers/onboarding-provider';
import { EQUIPMENT_OPTIONS, type EquipmentChoice } from '@/services/profile.service';

const EXCLUSIVE: EquipmentChoice[] = ['gym', 'bodyweight'];

export default function EquipmentStep() {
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
      title="¿Con qué equipo cuentas?"
      subtitle="Elige todo lo que tengas a mano para entrenar."
      canContinue={answers.equipment.length > 0}>
      <OptionGrid options={EQUIPMENT_OPTIONS} isSelected={(v) => answers.equipment.includes(v)} onToggle={toggle} />
    </OnboardingStep>
  );
}
