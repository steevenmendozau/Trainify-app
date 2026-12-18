-- ============================================================
-- Buscador de rutinas y de usuarios, perfil público y usuarios de ejemplo
--
-- search_playlists(q)  rutinas públicas por nombre, descripción o autor. Sin texto devuelve las más
--                      guardadas. No distingue tildes ni mayúsculas.
-- search_users(q)      usuarios por @usuario o nombre. Solo expone lo que ya es público (nombre,
--                      usuario, foto, bio); nunca datos de salud ni del cuerpo. Sin texto devuelve
--                      los que más rutinas públicas tienen.
-- get_user_profile(id) cabecera del perfil público: datos anteriores + rutinas públicas y cuántas
--                      veces las guardaron otros.
-- get_public_profiles  ahora también devuelve a cualquiera con el onboarding terminado (antes solo a
--                      quien tenía rutinas públicas), para que el perfil de un usuario sin rutinas no
--                      quede en blanco.
--
-- Usuarios de ejemplo: seis cuentas demo-*@example.com con perfil y dos rutinas públicas cada una.
-- La contraseña es aleatoria y no se guarda en ningún lado: no se puede iniciar sesión con ellas.
-- ============================================================

-- Normaliza para comparar: minúsculas y sin tildes
create or replace function public.search_norm(p text)
returns text
language sql
immutable
set search_path = ''
as $$
    select translate(lower(coalesce(p, '')), 'áàäâéèëêíìïîóòöôúùüûñ', 'aaaaeeeeiiiioooouuuun');
$$;

create or replace function public.search_playlists(p_query text default '', p_limit int default 30)
returns table (
    id              uuid,
    owner_id        uuid,
    name            text,
    description     text,
    goal            text,
    level           text,
    cover_url       text,
    cover_thumb_url text,
    exercise_count  int,
    est_minutes     int,
    muscle_groups   text[],
    saves           int
)
language sql
stable
security definer
set search_path = ''
as $$
    with q as (select public.search_norm(trim(p_query)) as t)
    select s.id, s.owner_id, s.name, s.description, s.goal, s.level, s.cover_url, s.cover_thumb_url,
           s.exercise_count, s.est_minutes, s.muscle_groups,
           (select count(*)::int from public.saved_playlists sp where sp.playlist_id = s.id) as saves
    from public.playlist_summaries s
    join public.user_profiles up on up.user_id = s.owner_id
    cross join q
    where s.visibility = 'PUBLIC'
      and s.exercise_count > 0
      and (q.t = ''
           or public.search_norm(s.name) like '%' || q.t || '%'
           or public.search_norm(s.description) like '%' || q.t || '%'
           or public.search_norm(up.username) like '%' || q.t || '%'
           or public.search_norm(up.display_name) like '%' || q.t || '%')
    order by
        -- Primero las que empiezan con el texto, después las que lo tienen en el nombre
        (q.t <> '' and public.search_norm(s.name) like q.t || '%') desc,
        (q.t <> '' and public.search_norm(s.name) like '%' || q.t || '%') desc,
        saves desc,
        s.updated_at desc
    limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.search_users(p_query text default '', p_limit int default 30)
returns table (
    user_id          uuid,
    username         text,
    display_name     text,
    photo_url        text,
    bio              text,
    public_playlists int
)
language sql
stable
security definer
set search_path = ''
as $$
    with q as (select public.search_norm(trim(ltrim(p_query, '@'))) as t),
    found as (
        select up.user_id, up.username, up.display_name, up.photo_url, up.bio,
               (select count(*)::int from public.playlists p
                where p.owner_id = up.user_id and p.visibility = 'PUBLIC') as public_playlists
        from public.user_profiles up
        cross join q
        where up.onboarding_completed_at is not null
          and up.user_id <> (select auth.uid())
          and (q.t = ''
               or public.search_norm(up.username) like '%' || q.t || '%'
               or public.search_norm(up.display_name) like '%' || q.t || '%')
    )
    select f.* from found f cross join q
    -- Sin texto solo se sugieren quienes tienen rutinas públicas
    where q.t <> '' or f.public_playlists > 0
    order by
        (q.t <> '' and public.search_norm(f.username) like q.t || '%') desc,
        f.public_playlists desc,
        f.username
    limit least(greatest(p_limit, 1), 50);
$$;

create or replace function public.get_user_profile(p_user_id uuid)
returns table (
    user_id          uuid,
    username         text,
    display_name     text,
    photo_url        text,
    bio              text,
    public_playlists int,
    saves_received   int
)
language sql
stable
security definer
set search_path = ''
as $$
    select up.user_id, up.username, up.display_name, up.photo_url, up.bio,
           (select count(*)::int from public.playlists p
            where p.owner_id = up.user_id and p.visibility = 'PUBLIC'),
           (select count(*)::int from public.saved_playlists sp
            join public.playlists p on p.id = sp.playlist_id
            where p.owner_id = up.user_id and p.visibility = 'PUBLIC' and sp.user_id <> up.user_id)
    from public.user_profiles up
    where up.user_id = p_user_id
      and (up.user_id = (select auth.uid()) or up.onboarding_completed_at is not null);
$$;

create or replace function public.get_public_profiles(p_ids uuid[])
returns table (user_id uuid, username text, display_name text, photo_url text)
language sql
stable
security definer
set search_path = ''
as $$
    select up.user_id, up.username, up.display_name, up.photo_url
    from public.user_profiles up
    where up.user_id = any (p_ids)
      and (
          up.user_id = (select auth.uid())
          or up.onboarding_completed_at is not null
          or exists (select 1 from public.playlists p where p.owner_id = up.user_id and p.visibility = 'PUBLIC')
      );
$$;

revoke execute on function public.search_playlists(text, int) from anon;
revoke execute on function public.search_users(text, int) from anon;
revoke execute on function public.get_user_profile(uuid) from anon;

-- ------------------------------------------------------------
-- Usuarios de ejemplo
-- ------------------------------------------------------------
do $seed$
declare
    v_users jsonb := $json$[
      {"email": "demo-valeria@example.com", "username": "valeria.movilidad", "name": "Valeria Andrade",
       "bio": "Fisioterapeuta. Movilidad y estiramientos para quienes pasan el día sentados.",
       "level": "intermediate", "goals": ["MOBILITY", "GENERAL_FITNESS"], "birth": 1991,
       "playlists": [
         {"name": "Movilidad para la oficina", "goal": "MOBILITY", "level": "beginner",
          "desc": "Diez minutos para soltar cuello, espalda y muñecas entre reuniones.",
          "items": [["Chin_To_Chest_Stretch", 2, 30], ["Shoulder_Circles", 2, 15], ["Cat_Stretch", 2, 10],
                    ["Chair_Lower_Back_Stretch", 2, 30], ["Standing_Hip_Circles", 2, 10], ["Wrist_Circles", 2, 15]]},
         {"name": "Estiramiento antes de dormir", "goal": "MOBILITY", "level": "beginner",
          "desc": "Suave, en el piso y sin prisa. Para bajar las revoluciones al final del día.",
          "items": [["Childs_Pose", 2, 40], ["Hug_Knees_To_Chest", 2, 30], ["Seated_Floor_Hamstring_Stretch", 2, 30],
                    ["Spinal_Stretch", 2, 30], ["Upper_Back_Stretch", 2, 30]]}
       ]},
      {"email": "demo-diego@example.com", "username": "diego.powerlifting", "name": "Diego Paredes",
       "bio": "Powerlifter. Sentadilla, banca y peso muerto, nada más (y nada menos).",
       "level": "advanced", "goals": ["STRENGTH"], "birth": 1994,
       "playlists": [
         {"name": "Sentadilla y peso muerto", "goal": "STRENGTH", "level": "advanced",
          "desc": "Día pesado de pierna: series cortas y descansos largos.",
          "items": [["Barbell_Squat", 5, 5], ["Barbell_Deadlift", 5, 3], ["Romanian_Deadlift", 3, 8],
                    ["Leg_Press", 3, 10], ["Plank", 3, 45]]},
         {"name": "Banca pesada", "goal": "STRENGTH", "level": "intermediate",
          "desc": "Press de banca con accesorios para tríceps y hombro.",
          "items": [["Barbell_Bench_Press_-_Medium_Grip", 5, 5], ["Close-Grip_Barbell_Bench_Press", 4, 6],
                    ["Incline_Dumbbell_Press", 3, 10], ["Barbell_Shoulder_Press", 3, 8], ["Triceps_Pushdown", 3, 12]]}
       ]},
      {"email": "demo-camila@example.com", "username": "camila.corre", "name": "Camila Torres",
       "bio": "Corredora de 10K y medio maratón. Fuerza para correr sin lesiones.",
       "level": "intermediate", "goals": ["ENDURANCE", "WEIGHT_LOSS"], "birth": 1997,
       "playlists": [
         {"name": "Piernas para correr", "goal": "ENDURANCE", "level": "intermediate",
          "desc": "Glúteo, pantorrilla y estabilidad: lo que más se nota en los últimos kilómetros.",
          "items": [["Bodyweight_Walking_Lunge", 3, 12], ["Single_Leg_Glute_Bridge", 3, 12], ["Standing_Calf_Raises", 3, 20],
                    ["Dumbbell_Step_Ups", 3, 10], ["Bodyweight_Squat", 3, 20], ["Plank", 3, 40]]},
         {"name": "Cardio sin saltos", "goal": "WEIGHT_LOSS", "level": "beginner",
          "desc": "Caminadora, elíptica y bicicleta: sube el pulso sin impacto en las rodillas.",
          "items": [["Walking_Treadmill", 1, 600], ["Elliptical_Trainer", 1, 600], ["Bicycling_Stationary", 1, 600],
                    ["Recumbent_Bike", 1, 600]]}
       ]},
      {"email": "demo-jorge@example.com", "username": "don.jorge", "name": "Jorge Salazar",
       "bio": "64 años, jubilado. Empecé a entrenar a los 60 y no paro.",
       "level": "beginner", "goals": ["GENERAL_FITNESS", "MOBILITY"], "birth": 1962,
       "playlists": [
         {"name": "Fuerza después de los 60", "goal": "GENERAL_FITNESS", "level": "beginner",
          "desc": "Con silla y máquinas. Sin saltos ni ejercicios en el piso.",
          "items": [["Chair_Squat", 3, 10], ["Incline_Push-Up", 3, 8], ["Seated_Cable_Rows", 3, 12],
                    ["Seated_Dumbbell_Press", 3, 10], ["Standing_Calf_Raises", 3, 15], ["Band_Pull_Apart", 3, 15]]},
         {"name": "Postura y espalda sana", "goal": "MOBILITY", "level": "beginner",
          "desc": "Para la espalda baja y los hombros caídos.",
          "items": [["Standing_Pelvic_Tilt", 2, 12], ["Band_Pull_Apart", 3, 15], ["Superman", 3, 10],
                    ["Pelvic_Tilt_Into_Bridge", 3, 12], ["Standing_Hip_Circles", 2, 10]]}
       ]},
      {"email": "demo-sofia@example.com", "username": "sofi.hiit", "name": "Sofía Mena",
       "bio": "Entrenadora de HIIT y glúteos. Rutinas cortas para gente ocupada.",
       "level": "intermediate", "goals": ["WEIGHT_LOSS", "HYPERTROPHY"], "birth": 1998,
       "playlists": [
         {"name": "HIIT de 20 minutos", "goal": "WEIGHT_LOSS", "level": "intermediate",
          "desc": "Seis ejercicios, 40 segundos de trabajo y 20 de descanso.",
          "items": [["Star_Jump", 4, 12], ["Split_Jump", 4, 20], ["Mountain_Climbers", 4, 20],
                    ["Freehand_Jump_Squat", 4, 15], ["Rope_Jumping", 4, 60], ["Plank", 3, 40]]},
         {"name": "Glúteos con bandas", "goal": "HYPERTROPHY", "level": "beginner",
          "desc": "Solo con una banda elástica, en casa o en el gimnasio.",
          "items": [["Squats_-_With_Bands", 3, 15], ["Hip_Extension_with_Bands", 3, 15], ["Monster_Walk", 3, 20],
                    ["Butt_Lift_Bridge", 3, 15], ["Glute_Kickback", 3, 15], ["Band_Hip_Adductions", 3, 15]]}
       ]},
      {"email": "demo-andres@example.com", "username": "andres.calistenia", "name": "Andrés Villacís",
       "bio": "Calistenia en el parque. Barra, paralelas y el propio peso.",
       "level": "advanced", "goals": ["STRENGTH", "HYPERTROPHY"], "birth": 1999,
       "playlists": [
         {"name": "Calistenia básica", "goal": "STRENGTH", "level": "intermediate",
          "desc": "Dominadas, fondos y flexiones: la base para todo lo demás.",
          "items": [["Pullups", 4, 8], ["Dips_-_Triceps_Version", 4, 10], ["Pushups", 4, 15],
                    ["Inverted_Row", 3, 12], ["Bodyweight_Squat", 3, 20], ["Hanging_Leg_Raise", 3, 10]]},
         {"name": "Core avanzado", "goal": "STRENGTH", "level": "advanced",
          "desc": "Rueda, colgado y antirrotación. No es para empezar.",
          "items": [["Ab_Roller", 4, 10], ["Hanging_Pike", 4, 8], ["Russian_Twist", 3, 20],
                    ["Side_Jackknife", 3, 15], ["Plank", 3, 60]]}
       ]}
    ]$json$;
    v_user jsonb;
    v_pl jsonb;
    v_item jsonb;
    v_uid uuid;
    v_pid uuid;
    v_ex uuid;
    v_cat text;
    v_secs boolean;
    v_pos int;
begin
    for v_user in select * from jsonb_array_elements(v_users) loop
        if exists (select 1 from auth.users where email = v_user ->> 'email') then
            continue;
        end if;
        v_uid := gen_random_uuid();

        insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                                raw_app_meta_data, raw_user_meta_data, created_at, updated_at, is_sso_user, is_anonymous)
        values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_user ->> 'email',
                extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
                '{"provider": "email", "providers": ["email"]}',
                jsonb_build_object('username', v_user ->> 'username', 'display_name', v_user ->> 'name',
                                   'email_verified', true),
                now(), now(), false, false);

        insert into auth.identities (id, provider_id, user_id, identity_data, provider, created_at, updated_at)
        values (gen_random_uuid(), v_uid::text, v_uid,
                jsonb_build_object('sub', v_uid::text, 'email', v_user ->> 'email', 'email_verified', true),
                'email', now(), now());

        -- handle_new_user ya creó el perfil con usuario y nombre
        update public.user_profiles
        set bio = v_user ->> 'bio',
            level = v_user ->> 'level',
            goals = array(select jsonb_array_elements_text(v_user -> 'goals')),
            birth_year = (v_user ->> 'birth')::int,
            training_days_per_week = 4,
            session_minutes = 45,
            onboarding_completed_at = now()
        where user_id = v_uid;

        for v_pl in select * from jsonb_array_elements(v_user -> 'playlists') loop
            insert into public.playlists (owner_id, name, description, visibility, goal, level)
            values (v_uid, v_pl ->> 'name', v_pl ->> 'desc', 'PUBLIC', v_pl ->> 'goal', v_pl ->> 'level')
            returning id into v_pid;

            v_pos := 0;
            for v_item in select * from jsonb_array_elements(v_pl -> 'items') loop
                select e.id, e.category into v_ex, v_cat from public.exercises e
                where e.external_id = v_item ->> 0 and e.source = 'FREE_EXERCISE_DB';
                if v_ex is null then
                    raise exception 'No existe el ejercicio %', v_item ->> 0;
                end if;
                v_pos := v_pos + 1;
                -- El tercer valor son segundos en estiramientos, cardio e isométricos; si no, repeticiones
                v_secs := v_cat in ('stretching', 'cardio')
                          or v_item ->> 0 in ('Plank', 'Side_Bridge', 'Rope_Jumping', 'Chair_Lower_Back_Stretch');
                insert into public.playlist_items (playlist_id, position, kind, exercise_id, sets, reps, duration_sec, rest_sec)
                values (v_pid, v_pos, 'EXERCISE', v_ex, (v_item ->> 1)::int,
                        case when not v_secs then (v_item ->> 2)::int end,
                        case when v_secs then (v_item ->> 2)::int end,
                        case when (v_item ->> 1)::int >= 5 then 150 else 60 end);
            end loop;
        end loop;
    end loop;
end
$seed$;

-- Algunas rutinas guardadas entre ellos, para que el orden por "más guardadas" tenga sentido
insert into public.saved_playlists (user_id, playlist_id)
select u.id, p.id
from auth.users u
join public.playlists p on p.owner_id <> u.id
join auth.users owner on owner.id = p.owner_id
where u.email like 'demo-%@example.com' and owner.email like 'demo-%@example.com'
  and (p.name, u.email) in (
      ('Movilidad para la oficina', 'demo-jorge@example.com'),
      ('Movilidad para la oficina', 'demo-camila@example.com'),
      ('Movilidad para la oficina', 'demo-sofia@example.com'),
      ('Fuerza después de los 60', 'demo-valeria@example.com'),
      ('Calistenia básica', 'demo-diego@example.com'),
      ('Calistenia básica', 'demo-sofia@example.com'),
      ('HIIT de 20 minutos', 'demo-camila@example.com'),
      ('Piernas para correr', 'demo-sofia@example.com'),
      ('Sentadilla y peso muerto', 'demo-andres@example.com'))
on conflict do nothing;

-- Portada de las rutinas de ejemplo: la primera imagen fija del primer ejercicio que tenga miniatura
-- (sin esto, playlist_summaries toma el primer ejercicio aunque no tenga imagen y la fila sale en blanco)
update public.playlists p
set cover_url = (select e.media_urls[1] from public.playlist_items pi join public.exercises e on e.id = pi.exercise_id
                 where pi.playlist_id = p.id and e.thumbnail_url is not null and cardinality(e.media_urls) > 0
                 order by pi.position limit 1)
from auth.users u
where u.id = p.owner_id
  and u.email in ('demo-valeria@example.com', 'demo-diego@example.com', 'demo-camila@example.com',
                  'demo-jorge@example.com', 'demo-sofia@example.com', 'demo-andres@example.com');
