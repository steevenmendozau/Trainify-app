-- RNF-05 · Suite de acceso cruzado: el usuario A intenta leer/modificar
-- recursos privados del usuario B y debe fallar en todos los casos.
-- Ejecutar con: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- ---------- Datos de prueba (como superusuario) ----------
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@test.dev', '{"username":"usuario_a"}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@test.dev', '{"username":"usuario_b"}');

insert into public.exercises (id, name, muscle_group, source) values
  ('eeeeeeee-0000-0000-0000-000000000001', 'Press banca test', 'chest', 'FREE_EXERCISE_DB');
insert into public.exercises (id, owner_id, name, muscle_group, source) values
  ('eeeeeeee-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', 'Ejercicio privado B', 'core', 'CUSTOM');

insert into public.playlists (id, owner_id, name, visibility) values
  ('11111111-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', 'Privada de B', 'PRIVATE'),
  ('22222222-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', 'Pública de B', 'PUBLIC');
insert into public.playlist_items (id, playlist_id, position, kind, exercise_id, sets, reps) values
  ('33333333-0000-0000-0000-00000000000b', '11111111-0000-0000-0000-00000000000b', 0, 'EXERCISE', 'eeeeeeee-0000-0000-0000-000000000001', 3, 10),
  ('44444444-0000-0000-0000-00000000000b', '22222222-0000-0000-0000-00000000000b', 0, 'EXERCISE', 'eeeeeeee-0000-0000-0000-000000000001', 3, 10);
insert into public.scheduled_workouts (id, user_id, playlist_id, scheduled_date) values
  ('55555555-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', '11111111-0000-0000-0000-00000000000b', current_date);
insert into public.workout_sessions (id, user_id, playlist_id, playlist_name) values
  ('66666666-0000-0000-0000-00000000000b', 'bbbbbbbb-0000-0000-0000-000000000002', '11111111-0000-0000-0000-00000000000b', 'Privada de B');
insert into public.session_set_logs (session_id, playlist_item_id, set_number, reps_done, weight_kg) values
  ('66666666-0000-0000-0000-00000000000b', '33333333-0000-0000-0000-00000000000b', 1, 10, 60);

-- ---------- Actuar como el usuario A ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true),
       set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', true);
select is(auth.uid(), 'aaaaaaaa-0000-0000-0000-000000000001'::uuid, '0. La sesión de prueba es el usuario A');

-- Lecturas: A no ve nada privado de B
select is((select count(*) from public.user_profiles where user_id = 'bbbbbbbb-0000-0000-0000-000000000002')::int, 0, '1. A no ve el perfil de B');
select is((select count(*) from public.exercises where id = 'eeeeeeee-0000-0000-0000-00000000000b')::int, 0, '2. A no ve el ejercicio personalizado de B');
select is((select count(*) from public.playlists where id = '11111111-0000-0000-0000-00000000000b')::int, 0, '3. A no ve la playlist privada de B');
select is((select count(*) from public.playlist_items where playlist_id = '11111111-0000-0000-0000-00000000000b')::int, 0, '4. A no ve los bloques de la playlist privada de B');
select is((select count(*) from public.scheduled_workouts)::int, 0, '5. A no ve el calendario de B');
select is((select count(*) from public.workout_sessions)::int, 0, '6. A no ve las sesiones de B');
select is((select count(*) from public.session_set_logs)::int, 0, '7. A no ve las series de B');

-- Escrituras: A no modifica nada de B (RLS filtra → 0 filas afectadas)
with u as (update public.playlists set name = 'hackeada' where id = '22222222-0000-0000-0000-00000000000b' returning 1)
select is((select count(*) from u)::int, 0, '8. A no puede editar la playlist pública de B');
with d as (delete from public.playlist_items where playlist_id = '22222222-0000-0000-0000-00000000000b' returning 1)
select is((select count(*) from d)::int, 0, '9. A no puede borrar bloques de la playlist pública de B');
with u as (update public.user_profiles set bio = 'x' where user_id = 'bbbbbbbb-0000-0000-0000-000000000002' returning 1)
select is((select count(*) from u)::int, 0, '10. A no puede editar el perfil de B');

select throws_ok(
  $$ insert into public.playlist_items (playlist_id, position, kind, exercise_id, sets) values ('22222222-0000-0000-0000-00000000000b', 5, 'EXERCISE', 'eeeeeeee-0000-0000-0000-000000000001', 3) $$,
  '42501', null, '11. A no puede agregar bloques a la playlist de B');
select throws_ok(
  $$ insert into public.playlists (owner_id, name) values ('bbbbbbbb-0000-0000-0000-000000000002', 'suplantación') $$,
  '42501', null, '12. A no puede crear playlists a nombre de B');
select throws_ok(
  $$ insert into public.exercises (name, muscle_group, source) values ('falso banco', 'chest', 'FREE_EXERCISE_DB') $$,
  '42501', null, '13. A no puede insertar en el banco general');
select throws_ok(
  $$ insert into public.session_set_logs (session_id, set_number) values ('66666666-0000-0000-0000-00000000000b', 2) $$,
  '42501', null, '14. A no puede registrar series en la sesión de B');
select throws_ok(
  $$ select public.reorder_playlist_items('22222222-0000-0000-0000-00000000000b', array['44444444-0000-0000-0000-00000000000b']::uuid[]) $$,
  '42501', null, '15. A no puede reordenar la playlist de B');

-- Lo que SÍ debe poder hacer A
select is((select count(*) from public.playlists where id = '22222222-0000-0000-0000-00000000000b')::int, 1, '16. A ve la playlist pública de B');
select isnt(public.duplicate_playlist('22222222-0000-0000-0000-00000000000b'), null, '17. A puede duplicar la playlist pública de B');
select is((select count(*) from public.playlists where owner_id = 'aaaaaaaa-0000-0000-0000-000000000001')::int, 1, '18. La copia pertenece a A');

select * from finish();
rollback;
