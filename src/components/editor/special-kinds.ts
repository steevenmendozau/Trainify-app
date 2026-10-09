// Datos de presentación de los bloques especiales (RF-09), compartidos por special-block-editor y
// add-block-bar: ícono, paso del stepper y texto de ejemplo de la nota.
import type { SpecialKind } from '@/services/playlist-editor.service';

export const SPECIAL_KIND_UI: Record<SpecialKind, { icon: number; step: number; placeholder: string }> = {
  // Pausas cortas: pasos de 15 s
  REST: { icon: require('@/assets/figma/icon-clock.svg'), step: 15, placeholder: 'Nota opcional (ej. respira hondo)' },
  HYDRATION: { icon: require('@/assets/figma/icon-water.svg'), step: 15, placeholder: 'Nota opcional (ej. 250 ml de agua)' },
  // Bloques largos: pasos de 30 s
  WARMUP: { icon: require('@/assets/figma/icon-flame.svg'), step: 30, placeholder: 'Ej. Movilidad de hombros y 5 min de bici' },
  STRETCH: { icon: require('@/assets/figma/icon-stretch.svg'), step: 30, placeholder: 'Nota opcional (ej. isquiotibiales)' },
};

/** 45 → "45 s", 300 → "5 min", 330 → "5 min 30 s" */
export function formatDuration(secs: number | null) {
  if (!secs) return 'Sin duración';
  if (secs < 60) return `${secs} s`;
  const min = Math.floor(secs / 60);
  const rest = secs % 60;
  return rest ? `${min} min ${rest} s` : `${min} min`;
}
