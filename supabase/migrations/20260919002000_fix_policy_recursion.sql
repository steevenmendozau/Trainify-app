-- ============================================================
-- Fix: "infinite recursion detected in policy for relation playlist_items"
-- La política de playlist_items consultaba exercises, cuya política SELECT
-- consulta playlist_items. Se rompe el ciclo con una función SECURITY DEFINER
-- en un esquema privado (no expuesto por la API REST).
-- ============================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ¿El usuario actual puede usar este ejercicio en sus playlists?
-- (banco general o personalizado propio)
create or replace function private.can_use_exercise(p_exercise_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1 from public.exercises e
        where e.id = p_exercise_id
          and (e.owner_id is null or e.owner_id = (select auth.uid()))
    );
$$;

revoke all on function private.can_use_exercise(uuid) from public, anon;
grant execute on function private.can_use_exercise(uuid) to authenticated;

drop policy "bloques: crear en playlists propias" on public.playlist_items;
drop policy "bloques: editar en playlists propias" on public.playlist_items;

create policy "bloques: crear en playlists propias" on public.playlist_items
    for insert to authenticated
    with check (
        exists (
            select 1 from public.playlists p
            where p.id = playlist_id and p.owner_id = (select auth.uid())
        )
        and (exercise_id is null or private.can_use_exercise(exercise_id))
    );
create policy "bloques: editar en playlists propias" on public.playlist_items
    for update to authenticated
    using (exists (
        select 1 from public.playlists p
        where p.id = playlist_id and p.owner_id = (select auth.uid())
    ))
    with check (
        exists (
            select 1 from public.playlists p
            where p.id = playlist_id and p.owner_id = (select auth.uid())
        )
        and (exercise_id is null or private.can_use_exercise(exercise_id))
    );
