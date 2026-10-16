// Respuestas del onboarding mientras el usuario avanza entre pasos.
// Se guardan todas juntas en Supabase al final (paso "Datos físicos").
import { createContext, useContext, useState, type ReactNode } from 'react';

import { EMPTY_ANSWERS, type OnboardingAnswers } from '@/services/profile.service';

// Orden de los pasos (rutas dentro de src/app/onboarding)
export const ONBOARDING_STEPS = ['goal', 'level', 'frequency', 'duration', 'equipment', 'health', 'body'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

type Ctx = {
  answers: OnboardingAnswers;
  update: (patch: Partial<OnboardingAnswers>) => void;
};

const OnboardingContext = createContext<Ctx | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [answers, setAnswers] = useState<OnboardingAnswers>(EMPTY_ANSWERS);
  const update = (patch: Partial<OnboardingAnswers>) => setAnswers((a) => ({ ...a, ...patch }));
  return <OnboardingContext.Provider value={{ answers, update }}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding debe usarse dentro de <OnboardingProvider>');
  return ctx;
}
