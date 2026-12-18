-- ============================================================
-- Recomendaciones que aprenden del historial del usuario
--
-- recommend_playlists: además del perfil (objetivo, nivel, duración, equipamiento)
-- ahora pesa lo que el usuario hizo de verdad:
--   + músculos que no entrenó en los últimos 7 días
--   + parecido (músculos en común) con rutinas que guardó o completó
--   − rutinas que hizo en los últimos 5 días
--   nivel efectivo: si sus últimas sesiones fueron cómodas (RPE medio <= 6) sube un nivel;
--   si fueron muy duras (RPE medio >= 9) baja uno. Hacen falta al menos 2 sesiones con RPE.
-- Sin historial el puntaje es el mismo de antes (solo perfil).
-- Devuelve reason_kind / reason_ref para que la app explique la recomendación:
--   LEVEL_UP | LEVEL_DOWN (ref = nivel)  RESTED (ref = músculo)  SIMILAR (ref = nombre de rutina)
--   GOAL (ref = objetivo)  PROFILE (sin ref)
--
-- suggest_load: en ejercicios sin peso (peso corporal) sugiere repeticiones en lugar de kilos.
-- ============================================================

drop function if exists public.recommend_playlists(int);

create function public.recommend_playlists(p_limit int default 10)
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
               coalesce(p.equipment, '{}')    as equipment
        from (select 1) one
        left join public.user_profiles p on p.user_id = (select auth.uid())
    ),
    -- Esfuerzo de las últimas 5 sesiones valoradas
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
                   when effort.n >= 2 and effort.avg_rpe <= 6 then
                       levels.scale[least(array_position(levels.scale, me.level) + 1, 3)]
                   when effort.n >= 2 and effort.avg_rpe >= 9 then
                       levels.scale[greatest(array_position(levels.scale, me.level) - 1, 1)]
                   else me.level
               end as level
        from me, effort, levels
    ),
    -- Músculos entrenados en los últimos 7 días
    trained as (
        select coalesce(array_agg(distinct e.muscle_group), '{}') as muscles,
               count(*) > 0                                         as has_history
        from public.session_set_logs l
        join public.workout_sessions s on s.id = l.session_id
        join public.exercises e on e.id = l.exercise_id
        where s.user_id = (select auth.uid()) and l.completed_at > now() - interval '7 days'
    ),
    -- Rutinas que le gustaron: guardadas o completadas sin un esfuerzo extremo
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
               -- Músculos de la rutina que descansaron esta semana (solo si hay historial)
               case when trained.has_history then
                   (select array_agg(m) from unnest(s.muscle_groups) m where not (m = any (trained.muscles)))
               end as rested,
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
        -- La rutina favorita más parecida (más músculos en común)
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
             - (case when c.done_recently then 3 else 0 end) as score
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

grant execute on function public.recommend_playlists(int) to authenticated;

-- ------------------------------------------------------------
-- suggest_load con sugerencia de repeticiones para ejercicios sin peso
-- ------------------------------------------------------------
drop function if exists public.suggest_load(uuid);

create function public.suggest_load(p_exercise_id uuid)
returns table (
    last_weight_kg      numeric,
    suggested_weight_kg numeric,
    last_reps           int,
    suggested_reps      int,
    action              text,     -- INCREASE | KEEP | DECREASE | NO_DATA
    reason              text,
    sessions_considered int
)
language sql
stable
set search_path = ''
as $$
    with last_sessions as (
        select s.id, s.rpe, max(s.started_at) as started_at
        from public.workout_sessions s
        join public.session_set_logs l on l.session_id = s.id
        where s.user_id = (select auth.uid())
          and s.status = 'COMPLETED'
          and l.exercise_id = p_exercise_id
        group by s.id, s.rpe
        order by max(s.started_at) desc
        limit 3
    ),
    last_set as (
        -- Última serie registrada del ejercicio: de ahí salen el peso y las reps de referencia
        select l.weight_kg, l.reps_done
        from public.session_set_logs l
        join last_sessions ls on ls.id = l.session_id
        where l.exercise_id = p_exercise_id
        order by ls.started_at desc, l.set_number desc
        limit 1
    ),
    stats as (
        select count(distinct ls.id)::int                                 as n,
               avg(ls.rpe)                                                as avg_rpe,
               sum(l.reps_done)::numeric / nullif(sum(l.planned_reps), 0) as completion,
               (select weight_kg from last_set)                           as last_w,
               (select reps_done from last_set)                           as last_r
        from last_sessions ls
        join public.session_set_logs l on l.session_id = ls.id and l.exercise_id = p_exercise_id
    ),
    step as (
        select case when e.muscle_group in ('arms', 'shoulders') then 1.25 else 2.5 end as inc
        from public.exercises e where e.id = p_exercise_id
    ),
    decision as (
        select st.*, sp.inc,
               case
                   when st.n = 0 or (st.last_w is null and st.last_r is null) then 'NO_DATA'
                   when coalesce(st.completion, 0) >= 1 and coalesce(st.avg_rpe, 7) <= 7 then 'INCREASE'
                   when coalesce(st.completion, 1) < 0.9 or coalesce(st.avg_rpe, 0) >= 9 then 'DECREASE'
                   else 'KEEP'
               end as action
        from stats st
        left join step sp on true
    )
    select d.last_w,
           -- Con peso: se ajustan los kilos y las reps quedan igual
           case when d.last_w is null or d.action = 'NO_DATA' then null
                when d.action = 'INCREASE' then d.last_w + d.inc
                when d.action = 'DECREASE' then round(d.last_w * 0.95 / 0.5) * 0.5
                else d.last_w end,
           d.last_r,
           -- Sin peso (peso corporal): se ajustan las reps
           case when d.last_w is not null or d.last_r is null or d.action = 'NO_DATA' then null
                when d.action = 'INCREASE' then d.last_r + greatest(1, round(d.last_r * 0.1)::int)
                when d.action = 'DECREASE' then greatest(1, round(d.last_r * 0.85)::int)
                else d.last_r end,
           d.action,
           case d.action
               when 'NO_DATA'  then 'Aún no hay suficientes datos de este ejercicio'
               when 'INCREASE' then 'Completaste todas las repeticiones con esfuerzo cómodo'
               when 'DECREASE' then case when coalesce(d.completion, 1) < 0.9
                                         then 'No alcanzaste las repeticiones planificadas'
                                         else 'Tu esfuerzo percibido fue muy alto' end
               else case when d.last_w is null then 'Mantén las repeticiones hasta dominarlas'
                         else 'Mantén la carga hasta dominarla' end
           end,
           coalesce(d.n, 0)
    from decision d;
$$;

grant execute on function public.suggest_load(uuid) to authenticated;
