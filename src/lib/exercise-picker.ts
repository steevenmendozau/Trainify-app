// Canal entre el banco en modo selección (/exercises?mode=pick) y el editor de rutinas (RF-08).
// expo-router no devuelve resultados de una pantalla a otra: el editor se suscribe al montarse y el
// banco emite lo elegido antes de volver atrás.
import type { EditorExercise } from '@/services/playlist-editor.service';

type Listener = (exercises: EditorExercise[]) => void;

const listeners = new Set<Listener>();

/** Devuelve la función para cancelar la suscripción (úsala en la limpieza del efecto). */
export function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Entrega los ejercicios a quien esté escuchando. Devuelve false si no hay ningún editor abierto. */
export function emit(exercises: EditorExercise[]) {
  listeners.forEach((listener) => listener(exercises));
  return listeners.size > 0;
}
