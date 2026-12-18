-- ============================================================
-- duplicate_playlist copia también la portada propia de la rutina original.
-- La imagen sigue en la carpeta del autor original (el bucket es público): no se copia el archivo.
-- ============================================================

do $$
declare def text;
begin
    def := pg_get_functiondef('public.duplicate_playlist(uuid,text)'::regprocedure);
    if position('insert into public.playlists (id, owner_id, name, description, visibility, source_playlist_id)' in def) = 0
       or position('v_src.description, ''PRIVATE'', v_src.id);' in def) = 0 then
        raise exception 'duplicate_playlist cambió';
    end if;
    def := replace(def,
        'insert into public.playlists (id, owner_id, name, description, visibility, source_playlist_id)',
        'insert into public.playlists (id, owner_id, name, description, visibility, source_playlist_id, cover_url)');
    def := replace(def,
        'v_src.description, ''PRIVATE'', v_src.id);',
        'v_src.description, ''PRIVATE'', v_src.id, v_src.cover_url);');
    execute def;
end $$;
