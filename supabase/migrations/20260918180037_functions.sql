-- ============================================================
-- Lógica en la base (RPC). Todas son SECURITY INVOKER: corren con
-- los permisos del usuario que llama, así que RLS sigue aplicando.
-- Desde Expo: supabase.rpc('<nombre>', { ...params })
-- ============================================================

-- ------------------------------------------------------------
-- RF-05 · Buscar y filtrar ejercicios
-- ------------------------------------------------------------
create or replace function public.search_exercises(
    p_query      text default null,
    p_muscle     text default null,
    p_equipment  text default null,
    p_difficulty text default null,
    p_only_custom boolean default false,
    p_limit      int  default 20,
    p_offset     int  default 0
)
returns setof public.exercises
language sql
stable
set search_path = ''
as $$
    select e.*
    from public.exercises e
    where (p_query is null or p_query = '' or e.name ilike '%' || p_query || '%')
      and (p_muscle is null or e.muscle_group = p_muscle)
      and (p_equipment is null or e.equipment = p_equipment)
      and (p_difficulty is null or e.difficulty = p_difficulty)
      and (not p_only_custom or e.owner_id = (select auth.uid()))
      and (e.owner_id is null or e.owner_id = (select auth.uid()))
    order by
      case when p_query is null or p_query = '' then 0
           else extensions.similarity(e.name, p_query) end desc,
      e.name
    limit least(greatest(p_limit, 1), 100)
    offset greatest(p_offset, 0);
$$;

-- Valores disponibles para los chips de filtro
create or replace function public.exercise_filter_options()
returns table (muscle_groups text[], equipment text[], difficulties text[])
language sql
stable
set search_path = ''
as $$
    select array_agg(distinct muscle_group order by muscle_group),
           array_agg(distinct equipment order by equipment) filter (where equipment is not null),
           array['beginner','intermediate','advanced']
    from public.exercises;
$$;

-- ------------------------------------------------------------
-- RF-07 / RF-08 / RF-09 · Guardar playlist completa (cabecera + bloques)
-- p_playlist: { id?, name, description?, visibility? }
-- p_items:    [ { id?, kind, exercise_id?, sets?, reps?, duration_sec?,
--                 rest_sec?, weight_kg?, notes? }, ... ]  (en orden)
-- Los bloques que ya no vienen en p_items se eliminan; los que traen id
-- se actualizan (así el historial de series sigue apuntando a ellos).
-- ------------------------------------------------------------
create or replace function public.save_playlist(p_playlist jsonb, p_items jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
    v_id  uuid := coalesce((p_playlist ->> 'id')::uuid, gen_random_uuid());
begin
    if v_uid is null then
        raise exception 'No autenticado' using errcode = '28000';
    end if;
    if jsonb_typeof(p_items) is distinct from 'array'
       or not exists (select 1 from jsonb_array_elements(p_items) i where i ->> 'kind' = 'EXERCISE') then
        -- CU-07 FE-1
        raise exception 'La playlist debe tener al menos un ejercicio' using errcode = '22023';
    end if;

    insert into public.playlists (id, owner_id, name, description, visibility)
    values (
        v_id, v_uid,
        p_playlist ->> 'name',
        p_playlist ->> 'description',
        coalesce(p_playlist ->> 'visibility', 'PRIVATE')
    )
    on conflict (id) do update
        set name        = excluded.name,
            description = excluded.description,
            visibility  = excluded.visibility
        where public.playlists.owner_id = v_uid;

    if not exists (select 1 from public.playlists where id = v_id and owner_id = v_uid) then
        raise exception 'Playlist no encontrada o no te pertenece' using errcode = '42501';
    end if;

    -- quitar los bloques que ya no están
    delete from public.playlist_items pi
    where pi.playlist_id = v_id
      and pi.id not in (
          select (i ->> 'id')::uuid from jsonb_array_elements(p_items) i where i ? 'id'
      );

    -- insertar / actualizar en el orden recibido (position es diferible)
    insert into public.playlist_items
        (id, playlist_id, position, kind, exercise_id, sets, reps, duration_sec, rest_sec, weight_kg, notes)
    select
        coalesce((i ->> 'id')::uuid, gen_random_uuid()),
        v_id,
        (ord - 1)::int,
        i ->> 'kind',
        (i ->> 'exercise_id')::uuid,
        (i ->> 'sets')::int,
        (i ->> 'reps')::int,
        (i ->> 'duration_sec')::int,
        (i ->> 'rest_sec')::int,
        (i ->> 'weight_kg')::numeric,
        i ->> 'notes'
    from jsonb_array_elements(p_items) with ordinality as t(i, ord)
    on conflict (id) do update
        set position     = excluded.position,
            kind         = excluded.kind,
            exercise_id  = excluded.exercise_id,
            sets         = excluded.sets,
            reps         = excluded.reps,
            duration_sec = excluded.duration_sec,
            rest_sec     = excluded.rest_sec,
            weight_kg    = excluded.weight_kg,
            notes        = excluded.notes
        where public.playlist_items.playlist_id = excluded.playlist_id;

    -- tocar updated_at aunque solo cambien los bloques
    update public.playlists set updated_at = now() where id = v_id;
    return v_id;
end;
$$;

-- ------------------------------------------------------------
-- RF-08 · Reordenar bloques (drag & drop)
-- p_item_ids debe contener TODOS los bloques de la playlist en el nuevo orden.
-- ------------------------------------------------------------
create or replace function public.reorder_playlist_items(p_playlist_id uuid, p_item_ids uuid[])
returns void
language plpgsql
set search_path = ''
as $$
begin
    if not exists (select 1 from public.playlists where id = p_playlist_id and owner_id = auth.uid()) then
        raise exception 'Playlist no encontrada o no te pertenece' using errcode = '42501';
    end if;
    if (select array_agg(id order by id) from public.playlist_items where playlist_id = p_playlist_id)
       is distinct from (select array_agg(x order by x) from unnest(p_item_ids) x) then
        raise exception 'La lista de bloques no coincide con la playlist' using errcode = '22023';
    end if;

    update public.playlist_items pi
    set position = (t.ord - 1)::int
    from unnest(p_item_ids) with ordinality as t(id, ord)
    where pi.id = t.id and pi.playlist_id = p_playlist_id;

    update public.playlists set updated_at = now() where id = p_playlist_id;
end;
$$;

-- ------------------------------------------------------------
-- RF-10 / RF-19 · Duplicar una playlist propia o pública (copia independiente)
-- ------------------------------------------------------------
create or replace function public.duplicate_playlist(p_source_id uuid, p_name text default null)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
    v_src public.playlists;
    v_new uuid := gen_random_uuid();
begin
    select * into v_src from public.playlists where id = p_source_id;  -- RLS: propia o pública
    if not found then
        raise exception 'Playlist no encontrada' using errcode = 'P0002';
    end if;

    insert into public.playlists (id, owner_id, name, description, visibility, source_playlist_id)
    values (v_new, auth.uid(), coalesce(p_name, left(v_src.name || ' (copia)', 80)),
            v_src.description, 'PRIVATE', v_src.id);

    insert into public.playlist_items
        (playlist_id, position, kind, exercise_id, sets, reps, duration_sec, rest_sec, weight_kg, notes)
    select v_new, position, kind, exercise_id, sets, reps, duration_sec, rest_sec, weight_kg, notes
    from public.playlist_items
    where playlist_id = p_source_id;

    return v_new;
end;
$$;

-- ------------------------------------------------------------
-- RF-11 · Iniciar sesión de entrenamiento
-- p_session_id permite que el cliente genere el UUID offline (RNF-01):
-- llamar dos veces con el mismo id no crea duplicados.
-- ------------------------------------------------------------
create or replace function public.start_session(
    p_playlist_id          uuid,
    p_scheduled_workout_id uuid default null,
    p_session_id           uuid default null,
    p_started_at           timestamptz default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
    v_id   uuid := coalesce(p_session_id, gen_random_uuid());
    v_name text;
begin
    select name into v_name from public.playlists where id = p_playlist_id;  -- RLS
    if v_name is null then
        raise exception 'Playlist no encontrada' using errcode = 'P0002';
    end if;

    insert into public.workout_sessions (id, user_id, playlist_id, playlist_name, scheduled_workout_id, started_at)
    values (v_id, auth.uid(), p_playlist_id, v_name, p_scheduled_workout_id, coalesce(p_started_at, now()))
    on conflict (id) do nothing;

    return v_id;
end;
$$;

-- ------------------------------------------------------------
-- RF-13 / RF-25 · Finalizar sesión (máquina de estados, patrón State)
-- IN_PROGRESS → COMPLETED | ABANDONED. Cualquier otra transición falla.
-- ------------------------------------------------------------
create or replace function public.finish_session(
    p_session_id uuid,
    p_status     text default 'COMPLETED',
    p_rpe        int  default null,
    p_note       text default null,
    p_ended_at   timestamptz default null
)
returns public.workout_sessions
language plpgsql
set search_path = ''
as $$
declare
    v_row public.workout_sessions;
    v_end timestamptz := coalesce(p_ended_at, now());
begin
    if p_status not in ('COMPLETED','ABANDONED') then
        raise exception 'Estado final inválido: %', p_status using errcode = '22023';
    end if;

    update public.workout_sessions
    set status             = p_status,
        ended_at           = v_end,
        total_duration_sec = greatest(0, extract(epoch from (v_end - started_at))::int),
        rpe                = p_rpe,
        feedback_note      = p_note
    where id = p_session_id
      and user_id = auth.uid()
      and status = 'IN_PROGRESS'
    returning * into v_row;

    if not found then
        -- idempotencia para el sync offline: si ya estaba cerrada, devolverla tal cual
        select * into v_row from public.workout_sessions
        where id = p_session_id and user_id = auth.uid();
        if not found then
            raise exception 'Sesión no encontrada' using errcode = 'P0002';
        end if;
    end if;
    return v_row;
end;
$$;

-- Protege la máquina de estados también ante UPDATE directos por la API.
create or replace function public.guard_session_state()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if old.status <> 'IN_PROGRESS' and new.status <> old.status then
        raise exception 'Una sesión % no puede pasar a %', old.status, new.status using errcode = '22023';
    end if;
    return new;
end;
$$;

create trigger trg_guard_session_state before update on public.workout_sessions
    for each row execute function public.guard_session_state();

-- ------------------------------------------------------------
-- RF-21 · Completar datos de la serie a partir del bloque planificado
-- El cliente solo manda session_id, playlist_item_id, set_number y lo realizado;
-- aquí se copian el ejercicio y lo planificado para poder medir el ajuste.
-- ------------------------------------------------------------
create or replace function public.fill_set_log_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    v_item public.playlist_items;
begin
    if new.playlist_item_id is not null then
        select * into v_item from public.playlist_items where id = new.playlist_item_id;
        new.exercise_id       := coalesce(new.exercise_id, v_item.exercise_id);
        new.planned_reps      := coalesce(new.planned_reps, v_item.reps);
        new.planned_weight_kg := coalesce(new.planned_weight_kg, v_item.weight_kg);
    end if;
    return new;
end;
$$;

create trigger trg_fill_set_log_defaults before insert on public.session_set_logs
    for each row execute function public.fill_set_log_defaults();

create or replace function public.fill_pause_defaults()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if new.exercise_id is null and new.playlist_item_id is not null then
        select exercise_id into new.exercise_id
        from public.playlist_items where id = new.playlist_item_id;
    end if;
    return new;
end;
$$;

create trigger trg_fill_pause_defaults before insert on public.session_pauses
    for each row execute function public.fill_pause_defaults();

-- ------------------------------------------------------------
-- RF-22 · Descanso adaptativo
-- Para cada bloque EXERCISE de la playlist devuelve el descanso planificado
-- y la mediana del descanso REAL que el usuario tomó en ese ejercicio
-- (últimas 20 pausas REST_BLOCK). Con menos de 3 muestras no sugiere nada.
-- El cliente registra en session_pauses (reason = 'REST_BLOCK') el tiempo
-- que el usuario efectivamente descansó después de cada serie.
-- ------------------------------------------------------------
create or replace function public.get_adaptive_rest(p_playlist_id uuid)
returns table (
    playlist_item_id   uuid,
    exercise_id        uuid,
    planned_rest_sec   int,
    suggested_rest_sec int,
    samples            int
)
language sql
stable
set search_path = ''
as $$
    select pi.id,
           pi.exercise_id,
           pi.rest_sec,
           case when h.n >= 3 then h.median_sec end,
           coalesce(h.n, 0)
    from public.playlist_items pi
    left join lateral (
        select count(*)::int as n,
               round(percentile_cont(0.5) within group (order by p.duration_sec))::int as median_sec
        from (
            select sp.duration_sec
            from public.session_pauses sp
            join public.workout_sessions s on s.id = sp.session_id
            where s.user_id = (select auth.uid())
              and sp.exercise_id = pi.exercise_id
              and sp.reason = 'REST_BLOCK'
            order by sp.started_at desc
            limit 20
        ) p
    ) h on true
    where pi.playlist_id = p_playlist_id
      and pi.kind = 'EXERCISE'
    order by pi.position;
$$;

-- ------------------------------------------------------------
-- RF-14 / RF-15 / RF-16 · Calendario
-- Expande las asignaciones recurrentes dentro del rango y marca si ese día
-- hubo una sesión COMPLETED de esa playlist. También devuelve entrenamientos
-- completados que no estaban programados (kind = 'UNSCHEDULED').
-- p_tz: zona horaria del usuario para decidir a qué día pertenece una sesión.
-- ------------------------------------------------------------
create or replace function public.get_calendar(
    p_from date,
    p_to   date,
    p_tz   text default 'America/Guayaquil'
)
returns table (
    day                  date,
    kind                 text,   -- SCHEDULED | UNSCHEDULED
    scheduled_workout_id uuid,
    playlist_id          uuid,
    playlist_name        text,
    session_id           uuid,
    completed            boolean
)
language plpgsql
stable
set search_path = ''
as $$
begin
    if p_to < p_from or p_to - p_from > 366 then
        raise exception 'Rango de fechas inválido (máximo 366 días)' using errcode = '22023';
    end if;

    return query
    with occurrences as (
        select sw.id as sw_id, sw.playlist_id, d::date as day
        from public.scheduled_workouts sw
        cross join lateral generate_series(
            greatest(p_from, sw.scheduled_date),
            case when sw.recurrence_weekdays is null then least(p_to, sw.scheduled_date)
                 else least(p_to, coalesce(sw.until_date, p_to)) end,
            interval '1 day'
        ) d
        where sw.user_id = (select auth.uid())
          and (sw.recurrence_weekdays is null
               or extract(isodow from d)::smallint = any (sw.recurrence_weekdays))
    ),
    done as (
        select s.id, s.playlist_id, s.playlist_name, s.scheduled_workout_id,
               (s.started_at at time zone p_tz)::date as day
        from public.workout_sessions s
        where s.user_id = (select auth.uid())
          and s.status = 'COMPLETED'
          and (s.started_at at time zone p_tz)::date between p_from and p_to
    ),
    scheduled as (
        select o.day, 'SCHEDULED'::text as kind, o.sw_id, o.playlist_id, p.name,
               m.id as session_id, m.id is not null as completed
        from occurrences o
        join public.playlists p on p.id = o.playlist_id
        left join lateral (
            select d.id from done d
            where d.day = o.day and d.playlist_id = o.playlist_id
            order by (d.scheduled_workout_id = o.sw_id) desc nulls last
            limit 1
        ) m on true
    )
    select * from scheduled
    union all
    select d.day, 'UNSCHEDULED', null, d.playlist_id, d.playlist_name, d.id, true
    from done d
    where not exists (select 1 from scheduled sc where sc.session_id = d.id)
    order by 1, 2, 5;
end;
$$;
