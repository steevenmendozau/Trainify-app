-- ============================================================
-- Banco general de ejercicios (RF-04) desde free-exercise-db
-- (Unlicense / dominio público, ~876 ejercicios). Ver db/seed-exercises.md.
-- La base descarga el JSON con la extensión http, lo mapea al esquema y
-- desactiva la extensión al terminar. Idempotente: ON CONFLICT (external_id).
-- ============================================================

create extension if not exists http with schema extensions;

with src as (
    select jsonb_array_elements(content::jsonb) as e
    from extensions.http_get('https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json')
    where status = 200
),
mapped as (
    select
        e ->> 'id' as external_id,
        e ->> 'name' as name,
        (select string_agg(i, E'\n' order by ord)
           from jsonb_array_elements_text(e -> 'instructions') with ordinality as t(i, ord)) as description,
        case e -> 'primaryMuscles' ->> 0
            when 'abdominals' then 'core'
            when 'chest' then 'chest'
            when 'lats' then 'back' when 'middle back' then 'back'
            when 'lower back' then 'back' when 'traps' then 'back'
            when 'shoulders' then 'shoulders'
            when 'biceps' then 'arms' when 'triceps' then 'arms' when 'forearms' then 'arms'
            when 'quadriceps' then 'legs' when 'hamstrings' then 'legs' when 'glutes' then 'legs'
            when 'calves' then 'legs' when 'adductors' then 'legs' when 'abductors' then 'legs'
            when 'neck' then 'neck'
        end as muscle_group,
        coalesce(array(select jsonb_array_elements_text(e -> 'secondaryMuscles')), '{}') as secondary_muscles,
        e ->> 'equipment' as equipment,
        case e ->> 'level' when 'expert' then 'advanced' when 'intermediate' then 'intermediate' else 'beginner' end as difficulty,
        e ->> 'category' as category,
        coalesce(array(
            select 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/' || img
            from jsonb_array_elements_text(e -> 'images') with ordinality as t(img, ord)
            order by ord
        ), '{}') as media_urls
    from src
)
insert into public.exercises
    (external_id, name, description, muscle_group, secondary_muscles, equipment,
     difficulty, category, media_url, media_urls, source)
select external_id, name, description, muscle_group, secondary_muscles, equipment,
       difficulty, category, media_urls[1], media_urls, 'FREE_EXERCISE_DB'
from mapped
where muscle_group is not null
on conflict (external_id) do update set
    name              = excluded.name,
    description       = excluded.description,
    muscle_group      = excluded.muscle_group,
    secondary_muscles = excluded.secondary_muscles,
    equipment         = excluded.equipment,
    difficulty        = excluded.difficulty,
    category          = excluded.category,
    media_url         = excluded.media_url,
    media_urls        = excluded.media_urls;

-- La extensión solo hacía falta para la carga.
drop extension if exists http;
