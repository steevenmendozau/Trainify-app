// Respuesta de Supabase → datos, o un Error con un mensaje para el usuario según qué se estaba cargando.
import { strings } from '@/i18n';
import type { Strings } from '@/i18n/es';

export type LoadErrorKey = keyof Strings['loadErrors'];

export const unwrap = <T>({ data, error }: { data: T | null; error: { message: string } | null }, what: LoadErrorKey): T => {
  if (error) throw new Error(strings().loadErrors[what]);
  return data as T;
};
