-- ============================================================
-- RNF-02 · Miniaturas de ejercicios
-- Convención de medios para el banco general (exercise-media/bank/<external_id>/):
--   media_url     → anim.webp   (WebP animado de 2 fotogramas: "GIF demostrativo" de RF-04)
--   media_urls    → {0.webp, 1.webp}  (posición inicial y final, ≤ 800 px)
--   thumbnail_url → thumb.webp  (≤ 50 KB, para listados y tarjetas)
-- Los archivos los sube scripts/migrate-exercise-media.mjs.
-- ============================================================

alter table public.exercises add column thumbnail_url text;

-- recommend_exercises devuelve también la miniatura (cambia el tipo de retorno → drop + create)
drop function public.recommend_exercises(int);

create function public.recommend_exercises(p_limit int default 10)
returns table (
    exercise_id   uuid,
    name          text,
    muscle_group  text,
    equipment     text,
    difficulty    text,
    media_url     text,
    thumbnail_url text,
    score         numeric,
    reason        text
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
    select id, name, muscle_group, equipment, difficulty, media_url, thumbnail_url,
           round(score::numeric, 2),
           case when muscle_rested then 'No has entrenado ' || muscle_group || ' esta semana'
                else 'Acorde a tu nivel y equipamiento' end
    from scored
    order by score desc
    limit least(greatest(p_limit, 1), 50);
$$;
