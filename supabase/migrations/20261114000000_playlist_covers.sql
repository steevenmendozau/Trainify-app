-- ============================================================
-- Portada propia de las rutinas
--
-- playlist-covers:     bucket público (2 MB, JPEG/PNG/WebP). Cada usuario sube solo en su carpeta
--                      <user_id>/..., igual que exercise-media.
-- save_playlist:       si p_playlist trae "cover_url" la guarda (null la quita); si no la trae,
--                      deja la que había. Así las llamadas viejas no borran la portada.
-- playlist_summaries:  la miniatura usa la portada propia antes que la foto del primer ejercicio
--                      (antes era al revés y la portada propia no se veía en las tarjetas).
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('playlist-covers', 'playlist-covers', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "playlist-covers: subir en su carpeta" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'playlist-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "playlist-covers: actualizar en su carpeta" on storage.objects
    for update to authenticated
    using (bucket_id = 'playlist-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "playlist-covers: borrar en su carpeta" on storage.objects
    for delete to authenticated
    using (bucket_id = 'playlist-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);

do $$
declare def text;
begin
    -- save_playlist: cover_url en el insert y, en el update, solo si viene en el JSON
    def := pg_get_functiondef('public.save_playlist(jsonb,jsonb)'::regprocedure);
    if position('insert into public.playlists (id, owner_id, name, description, visibility)' in def) = 0
       or position('            visibility  = excluded.visibility' in def) = 0 then
        raise exception 'save_playlist cambió';
    end if;
    def := replace(def,
        'insert into public.playlists (id, owner_id, name, description, visibility)',
        'insert into public.playlists (id, owner_id, name, description, visibility, cover_url)');
    def := replace(def,
        'coalesce(p_playlist ->> ''visibility'', ''PRIVATE'')
    )',
        'coalesce(p_playlist ->> ''visibility'', ''PRIVATE''),
        p_playlist ->> ''cover_url''
    )');
    def := replace(def,
        '            visibility  = excluded.visibility',
        '            visibility  = excluded.visibility,
            cover_url   = case when p_playlist ? ''cover_url'' then excluded.cover_url
                               else public.playlists.cover_url end');
    if position('p_playlist ->> ''cover_url''' in def) = 0 then raise exception 'save_playlist: no se pudo agregar cover_url'; end if;
    execute def;

    -- playlist_summaries: portada propia primero también en la miniatura
    def := pg_get_viewdef('public.playlist_summaries'::regclass);
    if position('COALESCE(fx.cover_thumb, p.cover_url) AS cover_thumb_url' in def) = 0 then
        raise exception 'playlist_summaries cambió';
    end if;
    execute 'create or replace view public.playlist_summaries with (security_invoker = true) as '
        || replace(def, 'COALESCE(fx.cover_thumb, p.cover_url) AS cover_thumb_url', 'COALESCE(p.cover_url, fx.cover_thumb) AS cover_thumb_url');
end $$;
