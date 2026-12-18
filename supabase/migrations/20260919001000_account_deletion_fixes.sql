-- ============================================================
-- Fix definitivo RNF-06: borrar una cuenta fallaba con
--   "update or delete on table exercises violates foreign key constraint
--    playlist_items_exercise_id_fkey"
-- cuando el usuario tenía un ejercicio personalizado dentro de su propia
-- playlist: la cascada desde auth.users borra exercises antes de llegar a
-- playlist_items, y la FK se validaba en ese paso intermedio.
--
-- 1) La FK se valida al confirmar la transacción (cuando la cascada ya terminó).
--    Borrar un ejercicio que siga en uso fuera de la cascada sigue fallando.
-- 2) Un bloque solo puede usar ejercicios del banco general o propios, así
--    ningún usuario depende de los ejercicios personalizados de otro.
-- 3) duplicate_playlist (RF-10) clona los ejercicios personalizados ajenos
--    para que la copia sea realmente independiente del original.
-- ============================================================

-- 1) FK diferida
alter table public.playlist_items
    drop constraint playlist_items_exercise_id_fkey,
    add constraint playlist_items_exercise_id_fkey
        foreign key (exercise_id) references public.exercises(id)
        on delete no action deferrable initially deferred;

-- 2) Bloques: solo ejercicios del banco general o propios
drop policy "bloques: crear en playlists propias" on public.playlist_items;
drop policy "bloques: editar en playlists propias" on public.playlist_items;

create policy "bloques: crear en playlists propias" on public.playlist_items
    for insert to authenticated
    with check (
        exists (
            select 1 from public.playlists p
            where p.id = playlist_id and p.owner_id = (select auth.uid())
        )
        and (exercise_id is null or exists (
            select 1 from public.exercises e
            where e.id = exercise_id
              and (e.owner_id is null or e.owner_id = (select auth.uid()))
        ))
    );
create policy "bloques: editar en playlists propias" on public.playlist_items
    for update to authenticated
    using (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ))
    with check (
        exists (
            select 1 from public.playlists p
            where p.id = playlist_id and p.owner_id = (select auth.uid())
        )
        and (exercise_id is null or exists (
            select 1 from public.exercises e
            where e.id = exercise_id
              and (e.owner_id is null or e.owner_id = (select auth.uid()))
        ))
    );

-- 3) Duplicar clona los ejercicios personalizados de otros usuarios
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
    delete from pg_temp.exercise_map;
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
