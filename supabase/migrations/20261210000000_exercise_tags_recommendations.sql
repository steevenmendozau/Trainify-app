-- ============================================================
-- Etiquetas de ejercicio y recomendaciones según el perfil completo
--
-- Cada ejercicio del banco lleva ahora:
--   stress_joints     articulaciones que carga (mismos códigos que user_profiles.injuries)
--   impact            low | medium | high: saltos, carrera, golpes contra el suelo
--   intensity         low | moderate | high: exigencia cardiovascular y de esfuerzo máximo
--   fit_goals         objetivos a los que sirve (mismos códigos que user_profiles.goals)
--   contraindications condiciones de user_profiles.health_conditions en las que no conviene
-- Los valores del banco salen de clasificar free-exercise-db por categoría, mecánica, equipamiento,
-- músculos y nombre (la carga de datos va en la migración siguiente). Los ejercicios propios quedan
-- sin etiquetas: el recomendador los trata como neutros.
--
-- recommend_playlists usa todo lo que pregunta el onboarding:
--   lesiones         por articulación, con la proporción de ejercicios de la rutina que la cargan
--                    (antes se aproximaba por grupo muscular). Más de la mitad → se descarta.
--   condiciones      con embarazo, condición cardíaca o cirugía reciente se descarta la rutina si
--                    un ejercicio contraindicado es de impacto o intensidad alta, o si más de un
--                    tercio de la rutina está contraindicado; si no, resta puntos. Hipertensión,
--                    asma y diabetes solo restan puntos.
--   edad e IMC       55 años o más, IMC 30 o más, o lesión de rodilla, tobillo o cadera →
--                    se prefieren rutinas sin impacto; con 55 o más o la lesión, una rutina con la
--                    mitad o más de saltos se descarta. 60 o más, o una condición cardiovascular o
--                    asma → se prefieren rutinas de intensidad baja o moderada. 50 o más → suma
--                    movilidad. Menores de 16 → se evita el nivel avanzado.
--   días por semana  1–2 días → rutinas de cuerpo completo; 5 o más → rutinas enfocadas.
--   objetivos        además del objetivo declarado de la rutina, cuenta qué parte de sus
--                    ejercicios sirve a los objetivos del usuario.
-- Motivos nuevos (reason_kind): SAFE (sin ejercicios que carguen la lesión o que la condición
-- desaconseje; reason_ref = la lesión o condición), LOW_IMPACT (reason_ref = AGE | BMI | JOINT),
-- SCHEDULE (reason_ref = FULL_BODY | FOCUSED).
-- ============================================================

alter table public.exercises
    add column stress_joints     text[] not null default '{}',
    add column impact            text,
    add column intensity         text,
    add column fit_goals         text[] not null default '{}',
    add column contraindications text[] not null default '{}';

alter table public.exercises
    add constraint exercises_stress_joints_valid check (
        stress_joints <@ array['KNEE', 'LOWER_BACK', 'SHOULDER', 'WRIST', 'ANKLE', 'NECK', 'HIP']
    ),
    add constraint exercises_impact_valid check (impact in ('low', 'medium', 'high')),
    add constraint exercises_intensity_valid check (intensity in ('low', 'moderate', 'high')),
    add constraint exercises_fit_goals_valid check (
        fit_goals <@ array['STRENGTH', 'HYPERTROPHY', 'WEIGHT_LOSS', 'MOBILITY', 'ENDURANCE', 'GENERAL_FITNESS']
    ),
    add constraint exercises_contraindications_valid check (
        contraindications <@ array['HYPERTENSION', 'HEART', 'ASTHMA', 'DIABETES', 'PREGNANCY', 'RECENT_SURGERY']
    );

comment on column public.exercises.stress_joints is 'Articulaciones que carga el ejercicio (códigos de user_profiles.injuries)';
comment on column public.exercises.impact is 'Impacto: low | medium | high (saltos, carrera). NULL en ejercicios propios';
comment on column public.exercises.intensity is 'Exigencia cardiovascular y de esfuerzo: low | moderate | high. NULL en ejercicios propios';
comment on column public.exercises.fit_goals is 'Objetivos a los que sirve (códigos de user_profiles.goals)';
comment on column public.exercises.contraindications is 'Condiciones de salud en las que no conviene (códigos de user_profiles.health_conditions)';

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
        select coalesce(p.goals, '{}')             as goals,
               coalesce(p.level, 'beginner')       as level,
               p.session_minutes,
               p.training_days_per_week            as days,
               coalesce(p.equipment, '{}')         as equipment,
               coalesce(p.injuries, '{}')          as injuries,
               coalesce(p.health_conditions, '{}') as conditions,
               public.muscles_to_protect(coalesce(p.injuries, '{}')) as protect,
               extract(year from current_date)::int - p.birth_year as age,
               case when p.weight_kg is not null and p.height_cm is not null
                    then p.weight_kg / power(p.height_cm / 100.0, 2) end as bmi
        from (select 1) one
        left join public.user_profiles p on p.user_id = (select auth.uid())
    ),
    prefs as (
        select me.*,
               me.conditions && array['HEART', 'HYPERTENSION', 'PREGNANCY', 'RECENT_SURGERY'] as cautious,
               array(select unnest(me.conditions)
                     intersect select unnest(array['PREGNANCY', 'HEART', 'RECENT_SURGERY'])) as strict_conditions,
               case when me.age >= 55 then 'AGE'
                    when me.bmi >= 30 then 'BMI'
                    when me.injuries && array['KNEE', 'ANKLE', 'HIP'] then 'JOINT'
               end as low_impact_reason,
               (coalesce(me.age, 0) >= 60
                or me.conditions && array['HEART', 'HYPERTENSION', 'ASTHMA', 'PREGNANCY', 'RECENT_SURGERY']) as gentle,
               -- Lo que se cuida, en orden de importancia: primero condiciones, después lesiones
               (array(select c from unnest(array['PREGNANCY', 'HEART', 'RECENT_SURGERY', 'HYPERTENSION', 'ASTHMA',
                                                  'DIABETES']) c where c = any (me.conditions))
                || array(select i from unnest(array['KNEE', 'LOWER_BACK', 'SHOULDER', 'HIP', 'ANKLE', 'WRIST',
                                                     'NECK']) i where i = any (me.injuries))) as cared
        from me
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
        select prefs.level as profile_level,
               case
                   when effort.n >= 2 and effort.avg_rpe <= 6 and not prefs.cautious then
                       levels.scale[least(array_position(levels.scale, prefs.level) + 1, 3)]
                   when effort.n >= 2 and effort.avg_rpe >= 9 then
                       levels.scale[greatest(array_position(levels.scale, prefs.level) - 1, 1)]
                   else prefs.level
               end as level
        from prefs, effort, levels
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
               coalesce(ex.equipment_fit, 1)   as equipment_fit,
               coalesce(ex.joint_share, 0)     as joint_share,
               coalesce(ex.contra_share, 0)    as contra_share,
               coalesce(ex.strict_share, 0)    as strict_share,
               coalesce(ex.strict_hard, false) as strict_hard,
               coalesce(ex.high_impact, 0)     as high_impact,
               coalesce(ex.medium_impact, 0)   as medium_impact,
               coalesce(ex.high_intensity, 0)  as high_intensity,
               coalesce(ex.goal_share, 0)      as goal_share,
               coalesce(ex.mobility_share, 0)  as mobility_share,
               -- Músculos descansados esta semana, sin contar los que hay que proteger
               case when trained.has_history then
                   (select array_agg(m) from unnest(s.muscle_groups) m
                    where not (m = any (trained.muscles)) and not (m = any (prefs.protect)))
               end as rested,
               sim.name   as similar_name,
               sim.shared as similar_shared,
               (s.id in (select playlist_id from recent_done)) as done_recently
        from public.playlist_summaries s
        cross join prefs
        cross join trained
        left join lateral (
            select avg(case
                       when e.equipment is null or e.equipment in ('body only', 'other') then 1
                       when cardinality(prefs.equipment) = 0 then 0.5
                       when e.equipment = any (prefs.equipment) then 1
                       else 0 end)                                                     as equipment_fit,
                   avg((e.stress_joints && prefs.injuries)::int)                       as joint_share,
                   avg((e.contraindications && prefs.conditions)::int)                 as contra_share,
                   avg((e.contraindications && prefs.strict_conditions)::int)          as strict_share,
                   bool_or(e.contraindications && prefs.strict_conditions
                           and (e.impact = 'high' or e.intensity = 'high'))            as strict_hard,
                   avg((e.impact = 'high')::int)                                       as high_impact,
                   avg((e.impact = 'medium')::int)                                     as medium_impact,
                   avg((e.intensity = 'high')::int)                                    as high_intensity,
                   avg((e.fit_goals && prefs.goals)::int)                              as goal_share,
                   avg(('MOBILITY' = any (e.fit_goals))::int)                          as mobility_share
            from public.playlist_items pi
            join public.exercises e on e.id = pi.exercise_id
            where pi.playlist_id = s.id
        ) ex on true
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
    safe as (
        -- Descartes: con embarazo, condición cardíaca o cirugía reciente, un ejercicio contraindicado
        -- que además es intenso o de impacto, o más de un tercio de la rutina contraindicada. Una
        -- abdominal boca arriba no debería tumbar una rutina entera; un peso muerto pesado sí.
        -- También la rutina que en su mayoría carga la zona lesionada, y la de saltos para quien
        -- tiene 55 años o más o una lesión de tren inferior.
        select c.* from candidates c
        cross join prefs
        where not c.strict_hard
          and c.strict_share <= 0.34
          and c.joint_share <= 0.5
          and not (coalesce(prefs.low_impact_reason in ('AGE', 'JOINT'), false) and c.high_impact >= 0.5)
    ),
    scored as (
        select c.*, t.level as target_level, t.profile_level,
               (case when c.goal = any (prefs.goals) then 3 else 0 end)
             + 3 * c.goal_share
             + (case when c.level = t.level then 2 else 0 end)
             + (case when prefs.session_minutes is null then 0
                     else greatest(0, 2 - abs(c.est_minutes - prefs.session_minutes) / 15.0) end)
             + 2 * c.equipment_fit
             + least(coalesce(cardinality(c.rested), 0), 3)
             + least(coalesce(c.similar_shared, 0) * 0.5, 2)
             - (case when c.done_recently then 3 else 0 end)
             -- Lesiones y condiciones: proporcional a cuántos ejercicios de la rutina las afectan
             - 8 * c.joint_share
             - 6 * c.contra_share
             - 4 * c.strict_share
             - (case when prefs.low_impact_reason is not null then 8 * c.high_impact + 3 * c.medium_impact else 0 end)
             - (case when prefs.gentle then 3 * c.high_intensity else 0 end)
             + (case when prefs.age >= 50 then 1.5 * c.mobility_share else 0 end)
             - (case when prefs.age < 16 and c.level = 'advanced' then 3 else 0 end)
             + (case when prefs.days <= 2 and cardinality(c.muscle_groups) >= 4 then 1.5
                     when prefs.days >= 5 and cardinality(c.muscle_groups) <= 2 then 1
                     else 0 end) as score
        from safe c
        cross join prefs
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
               when cardinality(prefs.cared) > 0 and s.joint_share = 0 and s.contra_share = 0 then 'SAFE'
               when prefs.low_impact_reason is not null and s.high_impact = 0 and s.medium_impact <= 0.2 then 'LOW_IMPACT'
               when s.similar_shared > 0 then 'SIMILAR'
               when prefs.days <= 2 and cardinality(s.muscle_groups) >= 4 then 'SCHEDULE'
               when prefs.days >= 5 and cardinality(s.muscle_groups) <= 2 then 'SCHEDULE'
               when s.goal = any (prefs.goals) or s.goal_share >= 0.6 then 'GOAL'
               else 'PROFILE'
           end,
           case
               when s.target_level <> s.profile_level and s.level = s.target_level then s.target_level
               when cardinality(s.rested) > 0 then s.rested[1]
               when cardinality(prefs.cared) > 0 and s.joint_share = 0 and s.contra_share = 0 then prefs.cared[1]
               when prefs.low_impact_reason is not null and s.high_impact = 0 and s.medium_impact <= 0.2
                   then prefs.low_impact_reason
               when s.similar_shared > 0 then s.similar_name
               when prefs.days <= 2 and cardinality(s.muscle_groups) >= 4 then 'FULL_BODY'
               when prefs.days >= 5 and cardinality(s.muscle_groups) <= 2 then 'FOCUSED'
               when s.goal = any (prefs.goals) then s.goal
               when s.goal_share >= 0.6 then prefs.goals[1]
           end
    from scored s
    cross join prefs
    order by s.score desc, s.updated_at desc
    limit least(greatest(p_limit, 1), 30);
$$;
