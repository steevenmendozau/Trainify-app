-- ============================================================
-- Row Level Security (RNF-05): toda tabla con datos de usuario
-- tiene RLS habilitado. Se usa (select auth.uid()) para que
-- Postgres evalúe el uid una sola vez por consulta.
-- ============================================================

alter table public.user_profiles      enable row level security;
alter table public.exercises          enable row level security;
alter table public.playlists          enable row level security;
alter table public.playlist_items     enable row level security;
alter table public.scheduled_workouts enable row level security;
alter table public.workout_sessions   enable row level security;
alter table public.session_set_logs   enable row level security;
alter table public.session_pauses     enable row level security;

-- ---------- user_profiles ----------
create policy "perfil: leer el propio" on public.user_profiles
    for select to authenticated using (user_id = (select auth.uid()));
create policy "perfil: editar el propio" on public.user_profiles
    for update to authenticated
    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- INSERT lo hace el trigger handle_new_user; DELETE ocurre en cascada al borrar la cuenta.

-- ---------- exercises ----------
create policy "ejercicios: banco general y propios" on public.exercises
    for select to authenticated
    using (owner_id is null or owner_id = (select auth.uid()));
-- Un ejercicio personalizado usado en una playlist pública debe verse para poder reproducirla/duplicarla.
create policy "ejercicios: usados en playlists públicas" on public.exercises
    for select to authenticated
    using (exists (
        select 1 from public.playlist_items pi
        join public.playlists p on p.id = pi.playlist_id
        where pi.exercise_id = exercises.id and p.visibility = 'PUBLIC'
    ));
create policy "ejercicios: crear personalizados" on public.exercises
    for insert to authenticated
    with check (owner_id = (select auth.uid()) and source = 'CUSTOM');
create policy "ejercicios: editar propios" on public.exercises
    for update to authenticated
    using (owner_id = (select auth.uid()))
    with check (owner_id = (select auth.uid()) and source = 'CUSTOM');
create policy "ejercicios: borrar propios" on public.exercises
    for delete to authenticated using (owner_id = (select auth.uid()));

-- ---------- playlists ----------
create policy "playlists: propias o públicas" on public.playlists
    for select to authenticated
    using (owner_id = (select auth.uid()) or visibility = 'PUBLIC');
create policy "playlists: crear" on public.playlists
    for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "playlists: editar propias" on public.playlists
    for update to authenticated
    using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "playlists: borrar propias" on public.playlists
    for delete to authenticated using (owner_id = (select auth.uid()));

-- ---------- playlist_items (heredan de la playlist) ----------
create policy "bloques: de playlists visibles" on public.playlist_items
    for select to authenticated
    using (exists (
        select 1 from public.playlists p
        where p.id = playlist_id
          and (p.owner_id = (select auth.uid()) or p.visibility = 'PUBLIC')
    ));
create policy "bloques: escribir en playlists propias" on public.playlist_items
    for all to authenticated
    using (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ))
    with check (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ));

-- ---------- scheduled_workouts ----------
create policy "calendario: solo el dueño" on public.scheduled_workouts
    for all to authenticated
    using (user_id = (select auth.uid()))
    with check (
        user_id = (select auth.uid())
        and exists (
            select 1 from public.playlists p
            where p.id = playlist_id
              and (p.owner_id = (select auth.uid()) or p.visibility = 'PUBLIC')
        )
    );

-- ---------- workout_sessions ----------
create policy "sesiones: leer propias" on public.workout_sessions
    for select to authenticated using (user_id = (select auth.uid()));
create policy "sesiones: crear propias" on public.workout_sessions
    for insert to authenticated
    with check (
        user_id = (select auth.uid())
        and (playlist_id is null or exists (
            select 1 from public.playlists p
            where p.id = playlist_id
              and (p.owner_id = (select auth.uid()) or p.visibility = 'PUBLIC')
        ))
    );
create policy "sesiones: editar propias" on public.workout_sessions
    for update to authenticated
    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "sesiones: borrar propias" on public.workout_sessions
    for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- session_set_logs / session_pauses (heredan de la sesión) ----------
create policy "series: solo el dueño de la sesión" on public.session_set_logs
    for all to authenticated
    using (exists (
        select 1 from public.workout_sessions s
        where s.id = session_id and s.user_id = (select auth.uid())
    ))
    with check (exists (
        select 1 from public.workout_sessions s
        where s.id = session_id and s.user_id = (select auth.uid())
    ));

create policy "pausas: solo el dueño de la sesión" on public.session_pauses
    for all to authenticated
    using (exists (
        select 1 from public.workout_sessions s
        where s.id = session_id and s.user_id = (select auth.uid())
    ))
    with check (exists (
        select 1 from public.workout_sessions s
        where s.id = session_id and s.user_id = (select auth.uid())
    ));

-- Los usuarios anónimos no acceden a nada de public.
revoke all on all tables in schema public from anon;
