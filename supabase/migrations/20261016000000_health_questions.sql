-- ============================================================
-- Preguntas de salud del onboarding
--
-- user_profiles.injuries          zonas lesionadas o a cuidar
-- user_profiles.health_conditions condiciones que piden entrenar con precaución
-- Son datos de salud: la RLS de user_profiles ya limita la lectura al propio usuario y
-- get_public_profiles solo expone usuario, nombre y foto.
--
-- recommend_playlists los usa así:
--   − rutinas que cargan la zona lesionada, en proporción a cuánto la cargan (rodilla/tobillo/cadera → piernas, espalda baja → espalda,
--     hombro → hombros y pecho, muñeca → brazos, cuello → cuello y hombros)
--   esos músculos no cuentan como "descansados" para el motivo RESTED
--   con una condición de precaución (cardíaca, hipertensión, embarazo, cirugía reciente)
--   nunca se recomienda subir de nivel
-- ============================================================

alter table public.user_profiles
    add column injuries text[] not null default '{}',
    add column health_conditions text[] not null default '{}';

alter table public.user_profiles
    add constraint user_profiles_injuries_valid check (
        injuries <@ array['KNEE', 'LOWER_BACK', 'SHOULDER', 'WRIST', 'ANKLE', 'NECK', 'HIP']
    ),
    add constraint user_profiles_health_conditions_valid check (
        health_conditions <@ array['HYPERTENSION', 'HEART', 'ASTHMA', 'DIABETES', 'PREGNANCY', 'RECENT_SURGERY']
    );

comment on column public.user_profiles.injuries is 'Zonas lesionadas o a cuidar (onboarding, paso de salud)';
comment on column public.user_profiles.health_conditions is 'Condiciones que piden entrenar con precaución (onboarding, paso de salud)';

-- Músculos que conviene no cargar según las lesiones declaradas
create or replace function public.muscles_to_protect(p_injuries text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
    select coalesce(array_agg(distinct m), '{}')
    from unnest(p_injuries) i
    cross join lateral unnest(case i
        when 'KNEE'       then array['legs']
        when 'ANKLE'      then array['legs']
        when 'HIP'        then array['legs']
        when 'LOWER_BACK' then array['back']
        when 'SHOULDER'   then array['shoulders', 'chest']
        when 'WRIST'      then array['arms']
        when 'NECK'       then array['neck', 'shoulders']
        else array[]::text[]
    end) m;
$$;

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
    score           numeric,
    reason_kind     text,
    reason_ref      text
)
language sql
stable
set search_path = ''
as $$
    with me as (
        select coalesce(p.goals, '{}')        as goals,
               coalesce(p.level, 'beginner')  as level,
               p.session_minutes,
               coalesce(p.equipment, '{}')    as equipment,
               public.muscles_to_protect(coalesce(p.injuries, '{}')) as protect,
               coalesce(p.health_conditions, '{}')
                   && array['HEART', 'HYPERTENSION', 'PREGNANCY', 'RECENT_SURGERY'] as cautious
        from (select 1) one
        left join public.user_profiles p on p.user_id = (select auth.uid())
    ),
    effort as (
        select count(*) as n, avg(rpe) as avg_rpe
        from (
            select s.rpe
            from public.workout_sessions s
            where s.user_id = (select auth.uid()) and s.status = 'COMPLETED' and s.rpe is not null
            order by s.started_at desc
            limit 5
        ) last
    ),
    levels as (
        select array['beginner', 'intermediate', 'advanced'] as scale
    ),
    target as (
        select me.level as profile_level,
               case
                   when effort.n >= 2 and effort.avg_rpe <= 6 and not me.cautious then
                       levels.scale[least(array_position(levels.scale, me.level) + 1, 3)]
                   when effort.n >= 2 and effort.avg_rpe >= 9 then
                       levels.scale[greatest(array_position(levels.scale, me.level) - 1, 1)]
                   else me.level
               end as level
        from me, effort, levels
    ),
    trained as (
        select coalesce(array_agg(distinct e.muscle_group), '{}') as muscles,
               count(*) > 0                                         as has_history
        from public.session_set_logs l
        join public.workout_sessions s on s.id = l.session_id
        join public.exercises e on e.id = l.exercise_id
        where s.user_id = (select auth.uid()) and l.completed_at > now() - interval '7 days'
    ),
    liked as (
        select ps.id, ps.name, ps.muscle_groups
        from public.playlist_summaries ps
        where ps.id in (
            select sp.playlist_id from public.saved_playlists sp where sp.user_id = (select auth.uid())
            union
            select s.playlist_id from public.workout_sessions s
            where s.user_id = (select auth.uid()) and s.status = 'COMPLETED'
              and s.playlist_id is not null and coalesce(s.rpe, 7) <= 8
        )
    ),
    recent_done as (
        select distinct s.playlist_id
        from public.workout_sessions s
        where s.user_id = (select auth.uid()) and s.started_at > now() - interval '5 days'
    ),
    candidates as (
        select s.*,
               coalesce(eq.fit, 1) as equipment_fit,
               -- Músculos descansados esta semana, sin contar los que hay que proteger
               case when trained.has_history then
                   (select array_agg(m) from unnest(s.muscle_groups) m
                    where not (m = any (trained.muscles)) and not (m = any (me.protect)))
               end as rested,
               cardinality(array(select unnest(s.muscle_groups) intersect select unnest(me.protect))) as protected_hits,
               sim.name   as similar_name,
               sim.shared as similar_shared,
               (s.id in (select playlist_id from recent_done)) as done_recently
        from public.playlist_summaries s
        cross join me
        cross join trained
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
        left join lateral (
            select l.name, cardinality(array(select unnest(l.muscle_groups) intersect select unnest(s.muscle_groups))) as shared
            from liked l
            where l.id <> s.id
            order by 2 desc
            limit 1
        ) sim on true
        where s.visibility = 'PUBLIC'
          and s.owner_id <> (select auth.uid())
          and s.exercise_count > 0
          and s.id not in (select sp.playlist_id from public.saved_playlists sp where sp.user_id = (select auth.uid()))
    ),
    scored as (
        select c.*, t.level as target_level, t.profile_level,
               (case when c.goal = any (me.goals) then 3 else 0 end)
             + (case when c.level = t.level then 2 else 0 end)
             + (case when me.session_minutes is null then 0
                     else greatest(0, 2 - abs(c.est_minutes - me.session_minutes) / 15.0) end)
             + 2 * c.equipment_fit
             + least(coalesce(cardinality(c.rested), 0), 3)
             + least(coalesce(c.similar_shared, 0) * 0.5, 2)
             - (case when c.done_recently then 3 else 0 end)
             -- Proporcional a cuánto de la rutina carga la zona: solo piernas resta 6, cuerpo completo 2
             - 6 * c.protected_hits::numeric / greatest(cardinality(c.muscle_groups), 1) as score
        from candidates c
        cross join me
        cross join target t
    )
    select s.id, s.owner_id, s.name, s.goal, s.level, s.cover_url, s.cover_thumb_url,
           s.exercise_count, s.est_minutes, s.muscle_groups,
           round(s.score::numeric, 2),
           case
               when s.target_level <> s.profile_level and s.level = s.target_level
                    and array_position(array['beginner','intermediate','advanced'], s.target_level)
                      > array_position(array['beginner','intermediate','advanced'], s.profile_level) then 'LEVEL_UP'
               when s.target_level <> s.profile_level and s.level = s.target_level then 'LEVEL_DOWN'
               when cardinality(s.rested) > 0 then 'RESTED'
               when s.similar_shared > 0 then 'SIMILAR'
               when s.goal = any (me.goals) then 'GOAL'
               else 'PROFILE'
           end,
           case
               when s.target_level <> s.profile_level and s.level = s.target_level then s.target_level
               when cardinality(s.rested) > 0 then s.rested[1]
               when s.similar_shared > 0 then s.similar_name
               when s.goal = any (me.goals) then s.goal
           end
    from scored s
    cross join me
    order by s.score desc, s.updated_at desc
    limit least(greatest(p_limit, 1), 30);
$$;
