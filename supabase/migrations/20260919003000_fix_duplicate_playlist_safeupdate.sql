-- ============================================================
-- Fix: Supabase (pg_safeupdate) rechaza DELETE sin WHERE, incluso sobre la
-- tabla temporal de duplicate_playlist → se usa TRUNCATE.
-- ============================================================

create or replace function public.duplicate_playlist(p_source_id uuid, p_name text default null)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_src public.playlists;
    v_new uuid := gen_random_uuid();
begin
    select * into v_src from public.playlists where id = p_source_id;  -- RLS: propia o pública
    if not found then
        raise exception 'Playlist no encontrada' using errcode = 'P0002';
    end if;

    insert into public.playlists (id, owner_id, name, description, visibility, source_playlist_id)
    values (v_new, v_uid, coalesce(p_name, left(v_src.name || ' (copia)', 80)),
            v_src.description, 'PRIVATE', v_src.id);

    -- ejercicios personalizados de otro dueño usados en la playlist → copia propia
    create temp table if not exists pg_temp.exercise_map (old_id uuid primary key, new_id uuid) on commit drop;
    truncate pg_temp.exercise_map;
    insert into pg_temp.exercise_map (old_id, new_id)
    select distinct e.id, gen_random_uuid()
    from public.playlist_items pi
    join public.exercises e on e.id = pi.exercise_id
    where pi.playlist_id = p_source_id
      and e.owner_id is not null
      and e.owner_id <> v_uid;

    insert into public.exercises
        (id, owner_id, name, description, muscle_group, secondary_muscles, equipment,
         difficulty, category, media_url, media_urls, thumbnail_url, source)
    select m.new_id, v_uid, e.name, e.description, e.muscle_group, e.secondary_muscles, e.equipment,
           e.difficulty, e.category, e.media_url, e.media_urls, e.thumbnail_url, 'CUSTOM'
    from pg_temp.exercise_map m
    join public.exercises e on e.id = m.old_id;

    insert into public.playlist_items
        (playlist_id, position, kind, exercise_id, sets, reps, duration_sec, rest_sec, weight_kg, notes)
    select v_new, pi.position, pi.kind, coalesce(m.new_id, pi.exercise_id),
           pi.sets, pi.reps, pi.duration_sec, pi.rest_sec, pi.weight_kg, pi.notes
    from public.playlist_items pi
    left join pg_temp.exercise_map m on m.old_id = pi.exercise_id
    where pi.playlist_id = p_source_id;

    return v_new;
end;
$$;
