-- ============================================================
-- Recomendaciones personalizadas — Nivel 1 (reglas en SQL, MVP)
-- Sin APIs externas ni costo. Se basan en el perfil (objetivo, nivel,
-- equipamiento) y en el historial real del usuario.
-- Niveles 2 (pgvector) y 3 (LLM en Edge Function) quedan para la v2.
-- ============================================================

-- ------------------------------------------------------------
-- Ejercicios recomendados para hoy
-- Puntaje:
--   + grupos musculares que el usuario NO entrenó en los últimos 7 días
--   + dificultad acorde a su nivel
--   + equipamiento que tiene disponible (o peso corporal)
--   − ejercicios que ya hizo en los últimos 3 días
-- ------------------------------------------------------------
create or replace function public.recommend_exercises(p_limit int default 10)
returns table (
    exercise_id  uuid,
    name         text,
    muscle_group text,
    equipment    text,
    difficulty   text,
    media_url    text,
    score        numeric,
    reason       text
)
language sql
stable
set search_path = ''
as $$
    with me as (
        select coalesce(p.level, 'beginner') as level,
               coalesce(p.equipment, '{}')  as equipment
        from (select 1) one
        left join public.user_profiles p on p.user_id = (select auth.uid())
    ),
    recent as (
        select e.muscle_group, max(l.completed_at) as last_trained
        from public.session_set_logs l
        join public.workout_sessions s on s.id = l.session_id
        join public.exercises e on e.id = l.exercise_id
        where s.user_id = (select auth.uid())
          and l.completed_at > now() - interval '7 days'
        group by e.muscle_group
    ),
    recent_exercises as (
        select distinct l.exercise_id
        from public.session_set_logs l
        join public.workout_sessions s on s.id = l.session_id
        where s.user_id = (select auth.uid())
          and l.completed_at > now() - interval '3 days'
    ),
    scored as (
        select e.*,
               (case when r.muscle_group is null then 3 else 0 end)
             + (case when e.difficulty = me.level then 2
                     when me.level = 'advanced' and e.difficulty = 'intermediate' then 1
                     when me.level = 'intermediate' and e.difficulty = 'beginner' then 1
                     else 0 end)
             + (case when e.equipment is null or e.equipment = 'body only' then 1
                     when e.equipment = any (me.equipment) then 1.5
                     when cardinality(me.equipment) = 0 then 0.5
                     else -2 end)
             - (case when re.exercise_id is not null then 3 else 0 end)
             + random() * 0.5                     as score,   -- desempate para variar
               r.muscle_group is null             as muscle_rested
        from public.exercises e
        cross join me
        left join recent r on r.muscle_group = e.muscle_group
        left join recent_exercises re on re.exercise_id = e.id
        where e.owner_id is null or e.owner_id = (select auth.uid())
    )
    select id, name, muscle_group, equipment, difficulty, media_url,
           round(score::numeric, 2),
           case when muscle_rested then 'No has entrenado ' || muscle_group || ' esta semana'
                else 'Acorde a tu nivel y equipamiento' end
    from scored
    order by score desc
    limit least(greatest(p_limit, 1), 50);
$$;

-- ------------------------------------------------------------
-- RF-26 · Sugerencia de carga (sobrecarga progresiva)
-- Mira las últimas 3 sesiones COMPLETED donde el usuario hizo el ejercicio:
--   * cumplió todas las reps planificadas y RPE <= 7  → subir peso (+2.5 kg, +1.25 en brazos/hombros)
--   * falló reps (< 90 % de lo planificado) o RPE >= 9 → bajar 5 %
--   * en otro caso                                     → mantener
-- Es solo una sugerencia: la decisión final es del usuario.
-- ------------------------------------------------------------
create or replace function public.suggest_load(p_exercise_id uuid)
returns table (
    last_weight_kg      numeric,
    suggested_weight_kg numeric,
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
    stats as (
        select count(distinct ls.id)::int                                   as n,
               avg(ls.rpe)                                                  as avg_rpe,
               sum(l.reps_done)::numeric / nullif(sum(l.planned_reps), 0)   as completion,
               (select l2.weight_kg
                  from public.session_set_logs l2
                  join last_sessions ls2 on ls2.id = l2.session_id
                 where l2.exercise_id = p_exercise_id and l2.weight_kg is not null
                 order by ls2.started_at desc, l2.set_number desc
                 limit 1)                                                   as last_w
        from last_sessions ls
        join public.session_set_logs l on l.session_id = ls.id and l.exercise_id = p_exercise_id
    ),
    step as (
        select case when e.muscle_group in ('arms','shoulders') then 1.25 else 2.5 end as inc
        from public.exercises e where e.id = p_exercise_id
    )
    select st.last_w,
           case
               when st.n = 0 or st.last_w is null then null
               when coalesce(st.completion, 0) >= 1 and coalesce(st.avg_rpe, 7) <= 7 then st.last_w + sp.inc
               when coalesce(st.completion, 1) < 0.9 or coalesce(st.avg_rpe, 0) >= 9
                   then round(st.last_w * 0.95 / 0.5) * 0.5
               else st.last_w
           end,
           case
               when st.n = 0 or st.last_w is null then 'NO_DATA'
               when coalesce(st.completion, 0) >= 1 and coalesce(st.avg_rpe, 7) <= 7 then 'INCREASE'
               when coalesce(st.completion, 1) < 0.9 or coalesce(st.avg_rpe, 0) >= 9 then 'DECREASE'
               else 'KEEP'
           end,
           case
               when st.n = 0 or st.last_w is null then 'Aún no hay suficientes datos de este ejercicio'
               when coalesce(st.completion, 0) >= 1 and coalesce(st.avg_rpe, 7) <= 7
                   then 'Completaste todas las repeticiones con esfuerzo cómodo'
               when coalesce(st.completion, 1) < 0.9 then 'No alcanzaste las repeticiones planificadas'
               when coalesce(st.avg_rpe, 0) >= 9 then 'Tu esfuerzo percibido fue muy alto'
               else 'Mantén la carga hasta dominarla'
           end,
           st.n
    from stats st
    cross join step sp;
$$;
