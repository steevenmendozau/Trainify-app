import { router } from 'expo-router';

import { Button } from '@/components/ui/button';
import { ComingSoon } from '@/components/ui/coming-soon';

// Pantalla 3 del bloque A (RF-06). Existe ya para que el atajo del banco vacío tenga destino.
export default function NewExerciseScreen() {
  return (
    <ComingSoon title="Nuevo ejercicio" description="Crear ejercicio personalizado. Próximamente.">
      <Button title="Volver" variant="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/exercises'))} />
    </ComingSoon>
  );
}
