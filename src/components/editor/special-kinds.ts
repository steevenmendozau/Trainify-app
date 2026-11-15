// Datos de presentación de los bloques especiales (RF-09), compartidos por special-block-editor y
// add-block-bar: ícono y paso del stepper.
import type { SpecialKind } from '@/services/playlist-editor.service';
import { strings } from '@/i18n';

// El texto de ejemplo de la nota está en t.editor.notePlaceholders
export const SPECIAL_KIND_UI: Record<SpecialKind, { icon: number; step: number }> = {
  // Pausas cortas: pasos de 15 s
  REST: { icon: require('@/assets/figma/icon-clock.svg'), step: 15 },
  HYDRATION: { icon: require('@/assets/figma/icon-water.svg'), step: 15 },
  // Bloques largos: pasos de 30 s
  WARMUP: { icon: require('@/assets/figma/icon-flame.svg'), step: 30 },
  STRETCH: { icon: require('@/assets/figma/icon-stretch.svg'), step: 30 },
};

/** 45 → "45 s", 300 → "5 min", 330 → "5 min 30 s" */
export function formatDuration(secs: number | null) {
  if (!secs) return strings().editor.noDuration;
  if (secs < 60) return `${secs} s`;
  const min = Math.floor(secs / 60);
  const rest = secs % 60;
  return rest ? `${min} min ${rest} s` : `${min} min`;
}
