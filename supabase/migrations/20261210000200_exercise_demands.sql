-- ============================================================
-- Exigencias físicas de cada ejercicio y recomendaciones según edad y nivel
--
-- exercises.demands: lo que pide el ejercicio además del esfuerzo
--   STRENGTH     fuerza relativa alta: mover el propio peso (dominadas, fondos, pistol) o cargas de
--                strongman y halterofilia
--   FLEXIBILITY  rango de movimiento al límite (sentadilla con barra sobre la cabeza, pistol, get-up)
--   BALANCE      apoyo en una pierna, superficies inestables, zancadas
--   FLOOR        bajar y subir del piso dentro del ejercicio (burpees, get-ups, gateos)
-- Se clasificó por nombre, categoría y equipamiento. El campo difficulty de free-exercise-db no sirve
-- para esto: marca dominadas como principiante y estiramientos asistidos como avanzado.
--
-- recommend_playlists suma:
--   60 años o más, o 50 o más con nivel principiante → resta según la proporción de ejercicios
--   exigentes (fuerza, flexibilidad, equilibrio). El nivel compensa: intermedio pesa 0,7 y avanzado 0,4.
--   Si más de la mitad de la rutina es exigente y el nivel no es avanzado, se descarta.
--   Principiantes de menos de 50 → resta por ejercicios de fuerza relativa alta.
--   65 o más → resta por ejercicios que obligan a bajar al piso y levantarse.
-- Motivo nuevo: ADAPTED (reason_ref = AGE), rutina sin ejercicios exigentes ni transiciones al piso.
-- ============================================================

alter table public.exercises
    add column demands text[] not null default '{}';

alter table public.exercises
    add constraint exercises_demands_valid check (demands <@ array['STRENGTH', 'FLEXIBILITY', 'BALANCE', 'FLOOR']);

comment on column public.exercises.demands is
    'Exigencias físicas: STRENGTH, FLEXIBILITY, BALANCE, FLOOR. Vacío en ejercicios propios y en los que no exigen nada de eso';

-- Carga: external_id:códigos (S fuerza, X flexibilidad, B equilibrio, F piso). Solo los que tienen alguna.
update public.exercises e
set demands = array(select case ch when 'S' then 'STRENGTH' when 'X' then 'FLEXIBILITY'
                                   when 'B' then 'BALANCE' when 'F' then 'FLOOR' end
                    from regexp_split_to_table(split_part(line, ':', 2), '') ch)
from unnest(string_to_array('Ab_Roller:S;Advanced_Kettlebell_Windmill:BX;Alternate_Leg_Diagonal_Bound:B;Alternating_Hang_Clean:X;Atlas_Stone_Trainer:S;Atlas_Stones:S;Axle_Deadlift:S;Backward_Drag:S;Balance_Board:B;Barbell_Ab_Rollout:S;Barbell_Ab_Rollout_-_On_Knees:S;Barbell_Full_Squat:X;Barbell_Lunge:B;Barbell_Rollout_from_Bench:S;Barbell_Side_Split_Squat:B;Barbell_Step_Ups:B;Barbell_Walking_Lunge:B;Bear_Crawl_Sled_Drags:FS;Body-Up:S;Bodyweight_Walking_Lunge:B;Bottoms-Up_Clean_From_The_Hang_Position:X;Burpees:F;Car_Deadlift:S;Carioca_Quick_Step:B;Chin-Up:S;Circus_Bell:S;Clean:XS;Clean_Deadlift:XS;Clean_Pull:XS;Clean_Shrug:XS;Clean_and_Jerk:XS;Clean_and_Press:X;Clean_from_Blocks:XS;Conans_Wheel:S;Crucifix:S;Deficit_Deadlift:X;Dips_-_Chest_Version:S;Dips_-_Triceps_Version:S;Double_Kettlebell_Alternating_Hang_Clean:X;Double_Kettlebell_Jerk:X;Double_Kettlebell_Snatch:X;Double_Kettlebell_Windmill:BX;Downward_Facing_Balance:B;Dumbbell_Clean:X;Dumbbell_Lunges:B;Dumbbell_Rear_Lunge:B;Dumbbell_Step_Ups:B;Elevated_Back_Lunge:B;Exercise_Ball_Pull-In:B;Farmers_Walk:S;Floor_Glute-Ham_Raise:S;Forward_Drag_with_Press:S;Frankenstein_Squat:S;Front_Barbell_Squat:X;Front_Barbell_Squat_To_A_Bench:X;Front_Cone_Hops_or_hurdle_hops:B;Front_Squat_Clean_Grip:X;Gironda_Sternum_Chins:S;Glute_Ham_Raise:S;Gorilla_Chin_Crunch:S;Groiners:F;Handstand_Push-Ups:S;Hang_Clean:XS;Hang_Clean_-_Below_the_Knees:XS;Hang_Snatch:XS;Hang_Snatch_-_Below_Knees:XS;Hanging_Bar_Good_Morning:S;Hanging_Leg_Raise:S;Hanging_Pike:S;Heaving_Snatch_Balance:BXS;Hurdle_Hops:B;Inchworm:F;Iron_Cross:S;Jefferson_Squats:X;Jerk_Balance:BXS;Jerk_Dip_Squat:XS;Keg_Load:S;Kettlebell_Dead_Clean:X;Kettlebell_Hang_Clean:X;Kettlebell_One-Legged_Deadlift:B;Kettlebell_Pistol_Squat:BXS;Kettlebell_Turkish_Get-Up_Lunge_style:BXF;Kettlebell_Turkish_Get-Up_Squat_style:BXF;Kettlebell_Windmill:BX;Kipping_Muscle_Up:S;Kneeling_Jump_Squat:S;Lateral_Bound:B;Lateral_Cone_Hops:B;Log_Lift:S;Lunge_Pass_Through:B;Lunge_Sprint:B;Mixed_Grip_Chin:S;Muscle_Snatch:XS;Muscle_Up:S;Natural_Glute_Ham_Raise:S;Olympic_Squat:XS;One-Arm_Kettlebell_Clean:X;One-Arm_Kettlebell_Clean_and_Jerk:X;One-Arm_Kettlebell_Jerk:X;One-Arm_Kettlebell_Snatch:X;One-Arm_Kettlebell_Split_Jerk:BX;One-Arm_Kettlebell_Split_Snatch:BX;One-Arm_Open_Palm_Kettlebell_Clean:X;One_Arm_Chin-Up:S;One_Leg_Barbell_Squat:B;Open_Palm_Kettlebell_Clean:X;Overhead_Squat:BXS;Parallel_Bar_Dip:S;Plyo_Kettlebell_Pushups:S;Plyo_Push-up:S;Power_Clean:X;Power_Clean_from_Blocks:XS;Power_Jerk:XS;Power_Snatch:XS;Power_Snatch_from_Blocks:XS;Power_Stairs:S;Pullups:S;Push-Ups_With_Feet_On_An_Exercise_Ball:B;Push_Press:S;Push_Press_-_Behind_the_Neck:XS;Push_Up_to_Side_Plank:F;Rack_Delivery:S;Rickshaw_Carry:S;Rickshaw_Deadlift:S;Ring_Dips:S;Romanian_Deadlift_from_Deficit:XS;Rope_Climb:S;Sandbag_Load:S;Side_Hop-Sprint:B;Side_To_Side_Chins:S;Single-Arm_Push-Up:S;Single-Leg_High_Box_Squat:B;Single-Leg_Hop_Progression:B;Single-Leg_Lateral_Hop:B;Single-Leg_Stride_Jump:B;Single_Leg_Butt_Kick:B;Single_Leg_Push-off:B;Skating:B;Sled_Drag_-_Harness:S;Sled_Push:S;Smith_Machine_Hang_Power_Clean:X;Smith_Machine_Pistol_Squat:X;Snatch:XS;Snatch_Balance:BXS;Snatch_Deadlift:XS;Snatch_Pull:X;Snatch_Shrug:XS;Snatch_from_Blocks:XS;Spider_Crawl:F;Split_Clean:BXS;Split_Jerk:BXS;Split_Jump:B;Split_Snatch:BXS;Split_Squat_with_Dumbbells:B;Squat_Jerk:X;Standing_Barbell_Press_Behind_Neck:X;Step-up_with_Knee_Raise:B;Suspended_Split_Squat:B;The_Straddle:X;Tire_Flip:S;Two-Arm_Kettlebell_Clean:X;Two-Arm_Kettlebell_Jerk:X;V-Bar_Pullup:S;Weighted_Pull_Ups:S;Weighted_Sissy_Squat:XS;Wide-Grip_Pulldown_Behind_The_Neck:X;Wide-Grip_Rear_Pull-Up:S;Wide_Stance_Stiff_Legs:S;Windmills:X;Yoke_Walk:BS;Zercher_Squats:X', ';')) line
where e.external_id = split_part(line, ':', 1) and e.source = 'FREE_EXERCISE_DB';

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
               -- Fuerza, flexibilidad y equilibrio bajan con la edad; quien recién empieza a los 50 también
               -- parte de menos. El nivel declarado compensa: un avanzado de 62 no se trata igual
               (coalesce(me.age, 0) >= 60 or (coalesce(me.age, 0) >= 50 and me.level = 'beginner')) as senior,
               case me.level when 'advanced' then 0.4 when 'intermediate' then 0.7 else 1 end as demand_factor,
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
               coalesce(ex.demand_share, 0)    as demand_share,
               coalesce(ex.strength_share, 0)  as strength_share,
               coalesce(ex.floor_share, 0)     as floor_share,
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
                   avg(('MOBILITY' = any (e.fit_goals))::int)                          as mobility_share,
                   avg((e.demands && array['STRENGTH', 'FLEXIBILITY', 'BALANCE'])::int) as demand_share,
                   avg(('STRENGTH' = any (e.demands))::int)                            as strength_share,
                   avg(('FLOOR' = any (e.demands))::int)                               as floor_share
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
          -- Mayoría de ejercicios exigentes en fuerza, flexibilidad o equilibrio, salvo nivel avanzado
          and not (prefs.senior and prefs.level <> 'advanced' and c.demand_share > 0.5)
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
             - (case when prefs.senior then 5 * prefs.demand_factor * c.demand_share else 0 end)
             - (case when prefs.level = 'beginner' and not prefs.senior then 3 * c.strength_share else 0 end)
             - (case when prefs.age >= 65 then 3 * c.floor_share else 0 end)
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
               when prefs.senior and s.demand_share = 0 and s.floor_share = 0 then 'ADAPTED'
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
               when prefs.senior and s.demand_share = 0 and s.floor_share = 0 then 'AGE'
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
