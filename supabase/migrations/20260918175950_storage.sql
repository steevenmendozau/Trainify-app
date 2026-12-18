-- ============================================================
-- Supabase Storage (RF-02, RF-06, RNF-02)
-- Convención de rutas: <bucket>/<user_id>/<archivo>
--   avatars/<uid>/avatar.webp
--   exercise-media/<uid>/<exercise_id>.webp   (personalizados)
--   exercise-media/bank/<external_id>/0.webp  (banco general, subido con service role)
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
    ('avatars',        'avatars',        true, 2 * 1024 * 1024, array['image/webp','image/jpeg','image/png']),
    ('exercise-media', 'exercise-media', true, 2 * 1024 * 1024, array['image/webp','image/gif','image/jpeg','image/png'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Los buckets son públicos para lectura por URL (lazy loading / caché de imágenes, RNF-02).
-- La escritura queda limitada a la carpeta del propio usuario.

create policy "avatars: subir en su carpeta" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: actualizar en su carpeta" on storage.objects
    for update to authenticated
    using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: borrar en su carpeta" on storage.objects
    for delete to authenticated
    using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "exercise-media: subir en su carpeta" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'exercise-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "exercise-media: actualizar en su carpeta" on storage.objects
    for update to authenticated
    using (bucket_id = 'exercise-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "exercise-media: borrar en su carpeta" on storage.objects
    for delete to authenticated
    using (bucket_id = 'exercise-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
