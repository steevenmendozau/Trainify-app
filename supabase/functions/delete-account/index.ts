// RNF-06 · Eliminar cuenta y todos los datos del usuario.
// El usuario solo puede borrarse a sí mismo: el id sale de su JWT, no del body.
// Los datos de public.* se borran en cascada desde auth.users; aquí además
// se limpian sus archivos de Storage (avatars/<uid>/, exercise-media/<uid>/).
//
// Desde Expo:  await supabase.functions.invoke('delete-account', { method: 'POST' })
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

// Devuelve null si la carpeta quedó vacía, o el mensaje de error.
async function removeFolder(admin: ReturnType<typeof createClient>, bucket: string, prefix: string) {
  const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000 });
  if (error) return `${bucket}: ${error.message}`;
  if (!data?.length) return null;
  const { error: removeError } = await admin.storage.from(bucket).remove(data.map((f) => `${prefix}/${f.name}`));
  return removeError ? `${bucket}: ${removeError.message}` : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return json({ error: 'No autenticado' }, 401);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  const { data: { user }, error: userError } = await admin.auth.getUser(token);
  if (userError || !user) return json({ error: 'Sesión inválida' }, 401);

  // Primero la cuenta (borra en cascada todo public.*). Si falla, no se toca nada más.
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error('deleteUser', user.id, error.message);
    return json({ error: 'No se pudo eliminar la cuenta' }, 500);
  }

  // Después los archivos. Si alguno falla, la cuenta ya no existe: se registra para limpiarlo.
  const storageErrors = (
    await Promise.all([removeFolder(admin, 'avatars', user.id), removeFolder(admin, 'exercise-media', user.id)])
  ).filter(Boolean);
  if (storageErrors.length) console.error('storage cleanup', user.id, storageErrors);

  return json({ deleted: true, storage_cleaned: storageErrors.length === 0 });
});
