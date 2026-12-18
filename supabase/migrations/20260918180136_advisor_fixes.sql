-- ============================================================
-- Correcciones de Supabase Advisors
-- ============================================================

-- handle_new_user es una función de trigger: no debe exponerse como RPC.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- is_username_available SÍ se expone a anon a propósito: el formulario de
-- registro valida el username antes de que exista la cuenta (CU-01 FA-1).
-- Solo devuelve true/false.

-- Una sola política SELECT por tabla (evita evaluar varias políticas permisivas).
drop policy "ejercicios: banco general y propios" on public.exercises;
drop policy "ejercicios: usados en playlists públicas" on public.exercises;
create policy "ejercicios: visibles" on public.exercises
    for select to authenticated
    using (
        owner_id is null
        or owner_id = (select auth.uid())
        -- personalizado de otro usuario usado en una playlist pública (para reproducirla/duplicarla)
        or exists (
            select 1 from public.playlist_items pi
            join public.playlists p on p.id = pi.playlist_id
            where pi.exercise_id = exercises.id and p.visibility = 'PUBLIC'
        )
    );

drop policy "bloques: escribir en playlists propias" on public.playlist_items;
create policy "bloques: crear en playlists propias" on public.playlist_items
    for insert to authenticated
    with check (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ));
create policy "bloques: editar en playlists propias" on public.playlist_items
    for update to authenticated
    using (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ))
    with check (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ));
create policy "bloques: borrar en playlists propias" on public.playlist_items
    for delete to authenticated
    using (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ));
