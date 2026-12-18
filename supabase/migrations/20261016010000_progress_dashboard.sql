-- ============================================================
-- Dashboard de progreso y logros
--
-- get_progress(p_tz) devuelve en un solo JSON todo lo que muestra la pantalla "Tu progreso":
--   week      sesiones, minutos, series y volumen de la semana actual (lunes a domingo) y la meta
--   weeks     sesiones y minutos de las últimas 8 semanas, de la más vieja a la actual
--   streak    racha actual (get_streak) y la mejor racha de días seguidos
--   totals    acumulados para los logros: sesiones, minutos, volumen, sesiones valoradas con RPE,
--             rutinas creadas, récords personales y semanas seguidas cumpliendo la meta
--   records   los 3 récords personales más recientes (peso máximo de una sesión que supera
--             el de todas las sesiones anteriores de ese ejercicio)
-- Solo cuenta sesiones COMPLETED del usuario que llama. Las fechas van en la zona horaria del
-- dispositivo para que "hoy" y "esta semana" coincidan con lo que ve el usuario.
-- La duración de cada sesión se limita a 3 horas (sesiones que el usuario olvidó terminar).
-- ============================================================

create or replace function public.get_progress(p_tz text default 'America/Guayaquil')
returns jsonb
language sql
stable
set search_path = ''
as $$
    with sessions as (
        select s.id, (s.started_at at time zone p_tz)::date as day,
               -- Una sesión que quedó abierta días no debe inflar los minutos: máximo 3 horas
               least(coalesce(s.total_duration_sec, 0), 3 * 3600) as duration_sec, s.rpe
        from public.workout_sessions s
        where s.user_id = (select auth.uid()) and s.status = 'COMPLETED'
    ),
    logs as (
        select l.session_id, l.exercise_id, l.weight_kg, l.reps_done
        from public.session_set_logs l
        join sessions s on s.id = l.session_id
    ),
    per_session as (
        select s.id, s.day, s.duration_sec,
               count(l.session_id)                                   as sets,
               coalesce(sum(l.weight_kg * l.reps_done), 0)           as volume_kg
        from sessions s
        left join logs l on l.session_id = s.id
        group by s.id, s.day, s.duration_sec
    ),
    today as (
        select (now() at time zone p_tz)::date as d,
               date_trunc('week', (now() at time zone p_tz))::date as week_start
    ),
    goal as (
        select coalesce(p.training_days_per_week, 3) as days
        from (select 1) one
        left join public.user_profiles p on p.user_id = (select auth.uid())
    ),
    -- Semanas: lunes de cada semana, con sesiones y minutos
    week_stats as (
        select date_trunc('week', ps.day)::date as week_start,
               count(*)                         as sessions,
               sum(ps.duration_sec) / 60        as minutes
        from per_session ps
        group by 1
    ),
    last_weeks as (
        select g.week_start::date,
               coalesce(ws.sessions, 0)::int as sessions,
               coalesce(ws.minutes, 0)::int  as minutes
        from today t
        cross join generate_series(t.week_start - interval '7 weeks', t.week_start, interval '1 week') g(week_start)
        left join week_stats ws on ws.week_start = g.week_start::date
    ),
    -- Semanas seguidas cumpliendo la meta. La semana en curso solo suma si ya la cumplió.
    goal_weeks as (
        select g.week_start::date,
               coalesce(ws.sessions, 0) >= (select days from goal) as met,
               g.week_start::date = (select week_start from today)  as is_current
        from today t
        cross join generate_series(t.week_start - interval '52 weeks', t.week_start, interval '1 week') g(week_start)
        left join week_stats ws on ws.week_start = g.week_start::date
    ),
    goal_streak as (
        select count(*)::int as weeks
        from (
            select gw.*, sum(case when not gw.met then 1 else 0 end) over (order by gw.week_start desc) as breaks
            from goal_weeks gw
            where not (gw.is_current and not gw.met)
        ) x
        where x.breaks = 0
    ),
    -- Mejor racha de días seguidos (islas de fechas consecutivas)
    days as (select distinct day from sessions),
    islands as (
        select count(*) as len
        from (select day, day - (row_number() over (order by day))::int as grp from days) d
        group by grp
    ),
    -- Récords personales: el máximo de una sesión supera al de todas las sesiones anteriores
    session_max as (
        select l.exercise_id, s.id as session_id, s.day, max(l.weight_kg) as best
        from logs l
        join sessions s on s.id = l.session_id
        where l.weight_kg is not null
        group by l.exercise_id, s.id, s.day
    ),
    prs as (
        select sm.*,
               max(sm.best) over (partition by sm.exercise_id order by sm.day, sm.session_id
                                  rows between unbounded preceding and 1 preceding) as previous
        from session_max sm
    ),
    records as (
        select p.exercise_id, e.name, p.best, p.previous, p.day
        from prs p
        join public.exercises e on e.id = p.exercise_id
        where p.previous is not null and p.best > p.previous
    )
    select jsonb_build_object(
        'week', (
            select jsonb_build_object(
                'start',     t.week_start,
                'goal',      (select days from goal),
                'sessions',  count(ps.id),
                'minutes',   coalesce(sum(ps.duration_sec), 0) / 60,
                'sets',      coalesce(sum(ps.sets), 0),
                'volume_kg', round(coalesce(sum(ps.volume_kg), 0))
            )
            from today t
            left join per_session ps on ps.day >= t.week_start and ps.day <= t.d
            group by t.week_start
        ),
        'weeks', (select jsonb_agg(jsonb_build_object('start', week_start, 'sessions', sessions, 'minutes', minutes)
                                   order by week_start) from last_weeks),
        'streak', jsonb_build_object(
            'current', public.get_streak(p_tz),
            'best',    coalesce((select max(len) from islands), 0)
        ),
        'totals', jsonb_build_object(
            'sessions',          (select count(*) from per_session),
            'minutes',           (select coalesce(sum(duration_sec), 0) / 60 from per_session),
            'volume_kg',         (select round(coalesce(sum(volume_kg), 0)) from per_session),
            'rated_sessions',    (select count(*) from sessions where rpe is not null),
            'routines_created',  (select count(*) from public.playlists p where p.owner_id = (select auth.uid())),
            'personal_records',  (select count(*) from records),
            'goal_weeks_streak', (select weeks from goal_streak)
        ),
        'records', coalesce((
            select jsonb_agg(jsonb_build_object('exercise_id', r.exercise_id, 'name', r.name, 'weight_kg', r.best,
                                                'previous_kg', r.previous, 'day', r.day) order by r.day desc)
            from (select * from records order by day desc limit 3) r
        ), '[]'::jsonb)
    );
$$;

grant execute on function public.get_progress(text) to authenticated;
