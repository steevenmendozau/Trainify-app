-- ============================================================
-- Trainify — Esquema relacional sobre Supabase
-- Reemplaza a db/schema.sql. Las cuentas, contraseñas y refresh
-- tokens viven en auth.users / auth.refresh_tokens (Supabase Auth,
-- RF-01 / RNF-03), por eso no se modelan aquí.
-- ============================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------- Perfil (RF-02) ----------
create table public.user_profiles (
    user_id      uuid primary key references auth.users(id) on delete cascade,
    username     text not null unique
                 check (username ~ '^[a-z0-9_.]{3,30}$'),
    display_name text,
    bio          text check (char_length(bio) <= 160),
    photo_url    text,
    weight_kg    numeric(5,2) check (weight_kg between 20 and 400),
    height_cm    numeric(5,2) check (height_cm between 80 and 260),
    goal         text check (goal in ('STRENGTH','HYPERTROPHY','ENDURANCE','WEIGHT_LOSS','GENERAL_FITNESS')),
    level        text not null default 'beginner'
                 check (level in ('beginner','intermediate','advanced')),
    equipment    text[] not null default '{}',   -- equipamiento disponible (recomendaciones)
    created_at   timestamptz not null default now(),
    updated_at   timestamptz not null default now()
);

-- ---------- Banco de ejercicios (RF-04, RF-05, RF-06) ----------
create table public.exercises (
    id                uuid primary key default gen_random_uuid(),
    owner_id          uuid references auth.users(id) on delete cascade,  -- NULL = banco general
    external_id       text unique,
    name              text not null,
    description       text,
    muscle_group      text not null
                      check (muscle_group in ('chest','back','legs','shoulders','arms','core','neck','full_body')),
    secondary_muscles text[] not null default '{}',
    equipment         text,
    difficulty        text not null default 'beginner'
                      check (difficulty in ('beginner','intermediate','advanced')),
    category          text,
    media_url         text,
    media_urls        text[] not null default '{}',
    source            text not null check (source in ('FREE_EXERCISE_DB','CUSTOM')),
    created_at        timestamptz not null default now(),
    constraint exercises_source_owner check (
        (source = 'CUSTOM' and owner_id is not null) or
        (source <> 'CUSTOM' and owner_id is null)
    )
);

-- ---------- Playlists (plantilla) (RF-07..RF-10) ----------
create table public.playlists (
    id             uuid primary key default gen_random_uuid(),
    owner_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
    name           text not null check (char_length(name) between 1 and 80),
    description    text,
    visibility     text not null default 'PRIVATE' check (visibility in ('PRIVATE','PUBLIC')),
    source_playlist_id uuid references public.playlists(id) on delete set null,  -- RF-10 duplicado
    created_at     timestamptz not null default now(),
    updated_at     timestamptz not null default now()
);

create table public.playlist_items (
    id           uuid primary key default gen_random_uuid(),
    playlist_id  uuid not null references public.playlists(id) on delete cascade,
    position     int  not null check (position >= 0),
    kind         text not null check (kind in ('EXERCISE','REST','HYDRATION','WARMUP','STRETCH')),
    exercise_id  uuid references public.exercises(id) on delete restrict,
    sets         int check (sets between 1 and 50),
    reps         int check (reps between 1 and 500),
    duration_sec int check (duration_sec between 1 and 7200),
    rest_sec     int check (rest_sec between 0 and 3600),
    weight_kg    numeric(6,2) check (weight_kg >= 0),   -- peso planificado (RF-21)
    notes        text,
    -- EXERCISE necesita ejercicio; los bloques especiales no llevan ejercicio (RF-09)
    constraint playlist_items_kind_exercise check (
        (kind = 'EXERCISE' and exercise_id is not null and sets is not null) or
        (kind <> 'EXERCISE' and exercise_id is null)
    ),
    -- CU-08 FA-1: repeticiones O duración, nunca ambas
    constraint playlist_items_reps_xor_duration check (not (reps is not null and duration_sec is not null)),
    -- el orden es único, pero diferido para poder reordenar en una transacción
    constraint uq_playlist_items_order unique (playlist_id, position) deferrable initially deferred
);

-- ---------- Calendario (RF-14, RF-15) ----------
create table public.scheduled_workouts (
    id                  uuid primary key default gen_random_uuid(),
    user_id             uuid not null default auth.uid() references auth.users(id) on delete cascade,
    playlist_id         uuid not null references public.playlists(id) on delete cascade,
    scheduled_date      date not null,          -- fecha única o inicio de la recurrencia
    recurrence_weekdays smallint[],             -- ISO: 1=lunes … 7=domingo; NULL = asignación única
    until_date          date,                   -- fin de la recurrencia (NULL = sin fin)
    created_at          timestamptz not null default now(),
    constraint scheduled_weekdays_valid check (
        recurrence_weekdays is null or
        (cardinality(recurrence_weekdays) between 1 and 7 and recurrence_weekdays <@ '{1,2,3,4,5,6,7}'::smallint[])
    ),
    constraint scheduled_until_after_start check (until_date is null or until_date >= scheduled_date)
);

-- ---------- Ejecución (RF-11..RF-13, RF-21, RF-22, RF-25) ----------
create table public.workout_sessions (
    id                   uuid primary key default gen_random_uuid(),
    user_id              uuid not null default auth.uid() references auth.users(id) on delete cascade,
    playlist_id          uuid references public.playlists(id) on delete set null,
    playlist_name        text not null,   -- copia para que el historial sobreviva si se borra la playlist
    scheduled_workout_id uuid references public.scheduled_workouts(id) on delete set null,
    started_at           timestamptz not null default now(),
    ended_at             timestamptz,
    total_duration_sec   int check (total_duration_sec >= 0),
    status               text not null default 'IN_PROGRESS'
                         check (status in ('IN_PROGRESS','COMPLETED','ABANDONED')),
    rpe                  int check (rpe between 1 and 10),
    feedback_note        text,
    constraint sessions_end_consistency check (
        (status = 'IN_PROGRESS' and ended_at is null) or
        (status <> 'IN_PROGRESS' and ended_at is not null)
    )
);

create table public.session_set_logs (
    id                uuid primary key default gen_random_uuid(),
    session_id        uuid not null references public.workout_sessions(id) on delete cascade,
    playlist_item_id  uuid references public.playlist_items(id) on delete set null,
    exercise_id       uuid references public.exercises(id) on delete set null,  -- copia para métricas
    set_number        int not null check (set_number >= 1),
    planned_reps      int,
    planned_weight_kg numeric(6,2),
    reps_done         int check (reps_done >= 0),
    weight_kg         numeric(6,2) check (weight_kg >= 0),
    duration_sec      int check (duration_sec >= 0),
    completed_at      timestamptz not null default now(),
    unique (session_id, playlist_item_id, set_number)
);

create table public.session_pauses (
    id               uuid primary key default gen_random_uuid(),
    session_id       uuid not null references public.workout_sessions(id) on delete cascade,
    playlist_item_id uuid references public.playlist_items(id) on delete set null,
    exercise_id      uuid references public.exercises(id) on delete set null,  -- para descanso adaptativo
    started_at       timestamptz not null default now(),
    duration_sec     int not null check (duration_sec >= 0),
    reason           text not null default 'USER_PAUSE' check (reason in ('USER_PAUSE','REST_BLOCK'))
);

-- ---------- Índices ----------
create index idx_exercises_filters   on public.exercises (muscle_group, equipment, difficulty);
create index idx_exercises_owner     on public.exercises (owner_id) where owner_id is not null;
create index idx_exercises_name_trgm on public.exercises using gin (name extensions.gin_trgm_ops);
create index idx_playlists_owner     on public.playlists (owner_id, updated_at desc);
create index idx_playlists_public    on public.playlists (updated_at desc) where visibility = 'PUBLIC';
create index idx_playlist_items_exercise on public.playlist_items (exercise_id);
create index idx_scheduled_user_date on public.scheduled_workouts (user_id, scheduled_date);
create index idx_scheduled_playlist  on public.scheduled_workouts (playlist_id);
create index idx_sessions_user_date  on public.workout_sessions (user_id, started_at desc);
create index idx_sessions_playlist   on public.workout_sessions (playlist_id);
create index idx_sessions_scheduled  on public.workout_sessions (scheduled_workout_id);
create index idx_set_logs_session    on public.session_set_logs (session_id);
create index idx_set_logs_item       on public.session_set_logs (playlist_item_id);
create index idx_set_logs_exercise   on public.session_set_logs (exercise_id);
create index idx_pauses_session      on public.session_pauses (session_id);
create index idx_pauses_item         on public.session_pauses (playlist_item_id);
create index idx_pauses_exercise     on public.session_pauses (exercise_id);
create index idx_playlists_source    on public.playlists (source_playlist_id);

-- ---------- updated_at automático ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

create trigger trg_user_profiles_updated_at before update on public.user_profiles
    for each row execute function public.set_updated_at();
create trigger trg_playlists_updated_at before update on public.playlists
    for each row execute function public.set_updated_at();

-- ---------- Perfil automático al registrarse (CU-01) ----------
-- El cliente envía el username en options.data.username de supabase.auth.signUp().
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_username text := lower(coalesce(
        nullif(new.raw_user_meta_data ->> 'username', ''),
        'user_' || substr(replace(new.id::text, '-', ''), 1, 10)
    ));
begin
    insert into public.user_profiles (user_id, username, display_name)
    values (new.id, v_username, coalesce(new.raw_user_meta_data ->> 'display_name', v_username));
    return new;
end;
$$;

create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function public.handle_new_user();

-- Username disponible (validación en línea del registro, CU-01 FA-1)
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select not exists (select 1 from public.user_profiles where username = lower(p_username));
$$;
