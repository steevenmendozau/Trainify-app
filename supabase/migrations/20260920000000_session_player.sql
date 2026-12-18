-- ============================================================
-- Modo reproducción (Figma 102:1797) y sesión completada (102:2349)
--   RF-11 reproducir · RF-12 navegar · RF-21 ajustar peso/reps · RF-13 completar
-- ============================================================

-- ---------- Valores de la sesión anterior ("ant. 77.5kg") ----------
-- Últimas series registradas de ese ejercicio en la sesión COMPLETED más reciente.
create or replace function public.get_previous_sets(p_exercise_id uuid)
returns table (set_number int, weight_kg numeric, reps_done int)
language sql
stable
set search_path = ''
as $$
    with last_session as (
        select s.id
        from public.workout_sessions s
        join public.session_set_logs l on l.session_id = s.id
        where s.user_id = (select auth.uid())
          and s.status = 'COMPLETED'
          and l.exercise_id = p_exercise_id
        group by s.id, s.started_at
        order by s.started_at desc
        limit 1
    )
    select l.set_number, l.weight_kg, l.reps_done
    from public.session_set_logs l
    join last_session ls on ls.id = l.session_id
    where l.exercise_id = p_exercise_id
    order by l.set_number;
$$;

-- ---------- Resumen de la sesión terminada ----------
-- Duración, series, volumen (peso × repeticiones) y récords personales:
-- ejercicios donde el peso máximo de esta sesión supera el de todas las anteriores.
create or replace function public.get_session_summary(p_session_id uuid)
returns table (
    duration_sec int,
    total_sets   int,
    volume_kg    numeric,
    records      jsonb
)
language sql
stable
set search_path = ''
as $$
    with s as (
        select * from public.workout_sessions
        where id = p_session_id and user_id = (select auth.uid())
    ),
    logs as (
        select l.* from public.session_set_logs l join s on s.id = l.session_id
    ),
    bests as (
        -- mejor peso de esta sesión por ejercicio
        select l.exercise_id, max(l.weight_kg) as best
        from logs l
        where l.weight_kg is not null
        group by l.exercise_id
    ),
    previous as (
        -- mejor peso histórico anterior del mismo ejercicio
        select b.exercise_id, b.best,
               (select max(pl.weight_kg)
                from public.session_set_logs pl
                join public.workout_sessions ps on ps.id = pl.session_id
                where ps.user_id = (select auth.uid())
                  and ps.status = 'COMPLETED'
                  and ps.id <> p_session_id
                  and ps.started_at < (select started_at from s)
                  and pl.exercise_id = b.exercise_id) as previous_best
        from bests b
    )
    select
        coalesce((select total_duration_sec from s),
                 greatest(0, extract(epoch from (coalesce((select ended_at from s), now()) - (select started_at from s)))::int)),
        (select count(*)::int from logs),
        coalesce((select sum(coalesce(l.weight_kg, 0) * coalesce(l.reps_done, 0)) from logs l), 0),
        coalesce((
            select jsonb_agg(jsonb_build_object(
                       'exercise_id', p.exercise_id,
                       'exercise', e.name,
                       'weight_kg', p.best,
                       'previous_kg', p.previous_best,
                       'delta_kg', p.best - coalesce(p.previous_best, 0)
                   ) order by p.best - coalesce(p.previous_best, 0) desc)
            from previous p
            join public.exercises e on e.id = p.exercise_id
            where p.previous_best is not null and p.best > p.previous_best
        ), '[]'::jsonb);
$$;
