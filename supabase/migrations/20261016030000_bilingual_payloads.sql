-- ============================================================
-- Datos para mostrar la app en español o inglés
--
-- suggest_load:        agrega reason_code, para que la app muestre el motivo en el idioma del usuario
--                      (reason sigue en español para quien consulte la base directamente)
-- get_session_summary: los récords incluyen exercise_es (nombre en español del ejercicio)
-- get_progress:        los récords incluyen name_es
-- ============================================================

drop function if exists public.suggest_load(uuid);

create function public.suggest_load(p_exercise_id uuid)
returns table (
    last_weight_kg      numeric,
    suggested_weight_kg numeric,
    last_reps           int,
    suggested_reps      int,
    action              text,     -- INCREASE | KEEP | DECREASE | NO_DATA
    reason              text,
    reason_code         text,     -- COMFORTABLE | MISSED_REPS | HIGH_RPE | KEEP | NO_DATA (la app elige el texto)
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
           case d.action
               when 'NO_DATA'  then 'NO_DATA'
               when 'INCREASE' then 'COMFORTABLE'
               when 'DECREASE' then case when coalesce(d.completion, 1) < 0.9 then 'MISSED_REPS' else 'HIGH_RPE' end
               else 'KEEP'
           end,
           coalesce(d.n, 0)
    from decision d;
$$;

grant execute on function public.suggest_load(uuid) to authenticated;

do $$
declare def text;
begin
    def := pg_get_functiondef('public.get_session_summary(uuid)'::regprocedure);
    if position('''exercise'', e.name,' in def) = 0 then raise exception 'get_session_summary cambió'; end if;
    execute replace(def, '''exercise'', e.name,', '''exercise'', e.name, ''exercise_es'', e.name_es,');

    def := pg_get_functiondef('public.get_progress(text)'::regprocedure);
    if position('select p.exercise_id, e.name, p.best' in def) = 0 then raise exception 'get_progress cambió'; end if;
    def := replace(def, 'select p.exercise_id, e.name, p.best', 'select p.exercise_id, e.name, e.name_es, p.best');
    def := replace(def, '''name'', r.name,', '''name'', r.name, ''name_es'', r.name_es,');
    execute def;
end $$;
