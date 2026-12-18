-- ============================================================
-- Onboarding ampliado + datos para el Home (Figma 210:255)
-- ============================================================

-- ---------- 1. Perfil: preguntas del onboarding ----------
alter table public.user_profiles
    add column training_days_per_week smallint check (training_days_per_week between 1 and 7),
    add column session_minutes smallint check (session_minutes in (15, 30, 45, 60, 90)),
    add column birth_year smallint check (birth_year between 1920 and 2020),
    add column sex text check (sex in ('MALE', 'FEMALE', 'OTHER'));

-- ---------- 2. Playlists: portada, categoría y nivel ----------
alter table public.playlists
    add column cover_url text,
    add column goal text check (goal in ('HYPERTROPHY','STRENGTH','WEIGHT_LOSS','MOBILITY','ENDURANCE','GENERAL_FITNESS')),
    add column level text check (level in ('beginner','intermediate','advanced'));

create index idx_playlists_public_goal on public.playlists (goal, updated_at desc) where visibility = 'PUBLIC';

-- ---------- 3. Resumen de cada playlist (tarjetas) ----------
-- security_invoker: respeta RLS (solo propias o públicas).
create view public.playlist_summaries with (security_invoker = true) as
select
    p.id,
    p.owner_id,
    p.name,
    p.description,
    p.visibility,
    p.goal,
    p.level,
    p.updated_at,
    coalesce(p.cover_url, fx.cover_url)   as cover_url,
    coalesce(fx.cover_thumb, p.cover_url) as cover_thumb_url,
    coalesce(st.exercise_count, 0)::int   as exercise_count,
    coalesce(st.est_minutes, 0)::int      as est_minutes,
    coalesce(mg.muscle_groups, '{}')      as muscle_groups
from public.playlists p
left join lateral (
    -- duración estimada: series × (trabajo + descanso); 3 s por repetición si no hay duración
    select count(*) filter (where pi.kind = 'EXERCISE') as exercise_count,
           ceil(sum(case
               when pi.kind = 'EXERCISE'
                   then coalesce(pi.sets, 1) * (coalesce(pi.duration_sec, coalesce(pi.reps, 10) * 3) + coalesce(pi.rest_sec, 60))
               else coalesce(pi.duration_sec, pi.rest_sec, 60)
           end) / 60.0) as est_minutes
    from public.playlist_items pi
    where pi.playlist_id = p.id
) st on true
left join lateral (
    -- portada por defecto: imagen del primer ejercicio
    select e.media_urls[1] as cover_url, e.thumbnail_url as cover_thumb
    from public.playlist_items pi
    join public.exercises e on e.id = pi.exercise_id
    where pi.playlist_id = p.id
    order by pi.position
    limit 1
) fx on true
left join lateral (
    select array_agg(x.muscle_group order by x.n desc, x.muscle_group) as muscle_groups
    from (
        select e.muscle_group, count(*) as n
        from public.playlist_items pi
        join public.exercises e on e.id = pi.exercise_id
        where pi.playlist_id = p.id
        group by e.muscle_group
        order by count(*) desc, e.muscle_group
        limit 3
    ) x
) mg on true;

grant select on public.playlist_summaries to authenticated;

-- ---------- 4. Perfil público mínimo de autores ----------
-- user_profiles solo es legible por su dueño (tiene peso, altura…). Para mostrar "@usuario"
-- en tarjetas de playlists públicas se exponen SOLO username, display_name y foto.
create or replace function public.get_public_profiles(p_ids uuid[])
returns table (user_id uuid, username text, display_name text, photo_url text)
language sql
stable
security definer
set search_path = ''
as $$
    select up.user_id, up.username, up.display_name, up.photo_url
    from public.user_profiles up
    where up.user_id = any (p_ids)
      and (
          up.user_id = (select auth.uid())
          or exists (select 1 from public.playlists p where p.owner_id = up.user_id and p.visibility = 'PUBLIC')
      );
$$;

revoke all on function public.get_public_profiles(uuid[]) from public, anon;
grant execute on function public.get_public_profiles(uuid[]) to authenticated;

-- ---------- 5. Racha: días seguidos con un entrenamiento completado ----------
-- Cuenta hacia atrás desde hoy (o desde ayer si hoy aún no entrenó).
create or replace function public.get_streak(p_tz text default 'America/Guayaquil')
returns int
language sql
stable
set search_path = ''
as $$
    with days as (
        select distinct (s.started_at at time zone p_tz)::date as d
        from public.workout_sessions s
        where s.user_id = (select auth.uid()) and s.status = 'COMPLETED'
    ),
    anchor as (
        select case
            when exists (select 1 from days where d = (now() at time zone p_tz)::date) then (now() at time zone p_tz)::date
            else (now() at time zone p_tz)::date - 1
        end as a
    ),
    numbered as (
        select d, (select a from anchor) - d as offset_days,
               row_number() over (order by d desc) - 1 as rn
        from days
        where d <= (select a from anchor)
    )
    select count(*)::int from numbered where offset_days = rn;
$$;

-- ---------- 6. "Tus Rutinas": propias + progreso de la sesión en curso ----------
create or replace function public.get_my_routines(p_limit int default 10)
returns table (
    playlist_id       uuid,
    name              text,
    cover_url         text,
    exercise_count    int,
    est_minutes       int,
    muscle_groups     text[],
    session_id        uuid,
    exercises_done    int,
    remaining_minutes int
)
language sql
stable
set search_path = ''
as $$
    select s.id, s.name, s.cover_url, s.exercise_count, s.est_minutes, s.muscle_groups,
           cur.id,
           coalesce(prog.done, 0)::int,
           case when cur.id is null then null
                else greatest(0, s.est_minutes - round(s.est_minutes * coalesce(prog.done, 0)::numeric / nullif(s.exercise_count, 0)))::int
           end
    from public.playlist_summaries s
    left join lateral (
        select ws.id, ws.started_at
        from public.workout_sessions ws
        where ws.playlist_id = s.id and ws.user_id = (select auth.uid()) and ws.status = 'IN_PROGRESS'
        order by ws.started_at desc
        limit 1
    ) cur on true
    left join lateral (
        select count(distinct l.playlist_item_id) as done
        from public.session_set_logs l
        where l.session_id = cur.id
    ) prog on true
    where s.owner_id = (select auth.uid())
    order by (cur.id is not null) desc, coalesce(cur.started_at, s.updated_at) desc
    limit least(greatest(p_limit, 1), 30);
$$;

-- ---------- 7. "Exclusivo para ti": playlists públicas recomendadas ----------
-- Puntaje: objetivo (+3), nivel (+2), duración parecida a la preferida (hasta +2),
-- porcentaje de ejercicios que puede hacer con su equipamiento (hasta +2).
create or replace function public.recommend_playlists(p_limit int default 10)
returns table (
    id              uuid,
    owner_id        uuid,
    name            text,
    goal            text,
    level           text,
    cover_url       text,
    cover_thumb_url text,
    exercise_count  int,
    est_minutes     int,
    muscle_groups   text[],
    score           numeric
)
language sql
stable
set search_path = ''
as $$
    with me as (
        select coalesce(p.goals, '{}') as goals,
               coalesce(p.level, 'beginner') as level,
               p.session_minutes,
               coalesce(p.equipment, '{}') as equipment
        from (select 1) one
        left join public.user_profiles p on p.user_id = (select auth.uid())
    )
    select s.id, s.owner_id, s.name, s.goal, s.level, s.cover_url, s.cover_thumb_url,
           s.exercise_count, s.est_minutes, s.muscle_groups,
           round((
               (case when s.goal = any (me.goals) then 3 else 0 end)
             + (case when s.level = me.level then 2 else 0 end)
             + (case when me.session_minutes is null then 0
                     else greatest(0, 2 - abs(s.est_minutes - me.session_minutes) / 15.0) end)
             + 2 * coalesce(eq.fit, 1)
           )::numeric, 2) as score
    from public.playlist_summaries s
    cross join me
    left join lateral (
        select avg(case
                   when e.equipment is null or e.equipment in ('body only', 'other') then 1
                   when cardinality(me.equipment) = 0 then 0.5
                   when e.equipment = any (me.equipment) then 1
                   else 0 end) as fit
        from public.playlist_items pi
        join public.exercises e on e.id = pi.exercise_id
        where pi.playlist_id = s.id
    ) eq on true
    where s.visibility = 'PUBLIC'
      and s.owner_id <> (select auth.uid())
      and s.exercise_count > 0
    order by score desc, s.updated_at desc
    limit least(greatest(p_limit, 1), 30);
$$;
