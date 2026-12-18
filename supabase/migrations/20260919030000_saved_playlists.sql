-- ============================================================
-- Detalle de rutina (Figma 210:529): guardar playlists (❤) y contadores.
-- saved_playlists alimenta la pestaña "Guardadas" de la Biblioteca.
-- ============================================================

create table public.saved_playlists (
    user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
    playlist_id uuid not null references public.playlists(id) on delete cascade,
    created_at  timestamptz not null default now(),
    primary key (user_id, playlist_id)
);

create index idx_saved_playlists_playlist on public.saved_playlists (playlist_id);

alter table public.saved_playlists enable row level security;

create policy "guardadas: leer las propias" on public.saved_playlists
    for select to authenticated using (user_id = (select auth.uid()));
-- Solo se puede guardar una playlist propia o pública
create policy "guardadas: guardar" on public.saved_playlists
    for insert to authenticated
    with check (
        user_id = (select auth.uid())
        and exists (
            select 1 from public.playlists p
            where p.id = playlist_id and (p.owner_id = (select auth.uid()) or p.visibility = 'PUBLIC')
        )
    );
create policy "guardadas: quitar" on public.saved_playlists
    for delete to authenticated using (user_id = (select auth.uid()));

-- Contadores públicos de una playlist: veces guardada y veces duplicada (RF-10/RF-19).
-- SECURITY DEFINER para contar filas de otros usuarios, pero solo devuelve números
-- y solo para playlists que el usuario puede ver.
create or replace function public.get_playlist_stats(p_playlist_id uuid)
returns table (saves int, copies int, saved_by_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
    select
        (select count(*) from public.saved_playlists s where s.playlist_id = p.id)::int,
        (select count(*) from public.playlists c where c.source_playlist_id = p.id)::int,
        exists (select 1 from public.saved_playlists s where s.playlist_id = p.id and s.user_id = (select auth.uid()))
    from public.playlists p
    where p.id = p_playlist_id
      and (p.owner_id = (select auth.uid()) or p.visibility = 'PUBLIC');
$$;

revoke all on function public.get_playlist_stats(uuid) from public, anon;
grant execute on function public.get_playlist_stats(uuid) to authenticated;
