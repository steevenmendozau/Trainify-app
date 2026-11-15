// ProgressRepository — dashboard de progreso y logros (get_progress devuelve todo en un JSON).
import { supabase } from '@/lib/supabase';

export const progressRepository = {
  /** Semana actual, últimas 8 semanas, racha, totales y récords, en la zona horaria del dispositivo. */
  get() {
    return supabase.rpc('get_progress', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  },
};
