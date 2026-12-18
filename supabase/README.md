# Backend de Trainify (Supabase)

Proyecto Supabase: **Trainify** (`wwshvkqknuaaoiutcdso`, us-west-2).
No hay servidor propio: todo corre en Supabase (Auth + PostgreSQL con RLS + Storage + 1 Edge Function).

```
supabase/
├── config.toml                 # config local (JWT 15 min, password ≥ 8, redirects a la app)
├── migrations/                 # esquema versionado (ya aplicado en el proyecto remoto)
├── (seed)                      # el banco se carga en la migración *_seed_free_exercise_db.sql (876 ejercicios)
├── tests/rls_cross_access.test.sql   # RNF-05: 18 pruebas de acceso cruzado (pgTAP)
├── functions/delete-account/   # RNF-06: borrar cuenta + archivos
└── types/database.types.ts     # tipos TypeScript para createClient<Database>()
```

## Guía rápida para el frontend (Expo)

| Pantalla / RF | Llamada |
|---|---|
| Registro (RF-01) | `supabase.auth.signUp({ email, password, options: { data: { username } } })`. El perfil se crea solo (trigger). |
| Validar username | `supabase.rpc('is_username_available', { p_username })` |
| Login / refresh (RF-01, RNF-03) | `supabase.auth.signInWithPassword(...)`. El SDK refresca el token solo; guardar la sesión en `expo-secure-store`. |
| Reset de contraseña (RF-03) | `supabase.auth.resetPasswordForEmail(email, { redirectTo: 'trainify://reset-password' })` |
| Perfil (RF-02) | `from('user_profiles').select().single()` / `.update({...})`. La foto se sube a `avatars/<uid>/avatar.webp`. |
| Banco + filtros (RF-04, RF-05) | `rpc('search_exercises', { p_query, p_muscle, p_equipment, p_difficulty, p_limit, p_offset })`, chips con `rpc('exercise_filter_options')` |
| Ejercicio propio (RF-06) | `from('exercises').insert({ owner_id: uid, source: 'CUSTOM', name, muscle_group, ... })`, imagen en `exercise-media/<uid>/` |
| Crear / editar playlist (RF-07..09) | `rpc('save_playlist', { p_playlist: {id?, name, description, visibility}, p_items: [...] })`: todo en una transacción |
| Reordenar (RF-08) | `rpc('reorder_playlist_items', { p_playlist_id, p_item_ids })` |
| Duplicar (RF-10) | `rpc('duplicate_playlist', { p_source_id })` |
| Reproducir (RF-11) | `rpc('start_session', { p_playlist_id, p_session_id: uuid() })`. El UUID lo genera el cliente para el modo offline. |
| Registrar serie (RF-21) | `from('session_set_logs').insert({ session_id, playlist_item_id, set_number, reps_done, weight_kg })`. Lo planificado se copia solo. |
| Pausas / descansos (RF-12, RF-22) | `from('session_pauses').insert({ session_id, playlist_item_id, duration_sec, reason: 'USER_PAUSE' \| 'REST_BLOCK' })` |
| Descanso adaptativo (RF-22) | `rpc('get_adaptive_rest', { p_playlist_id })` → `suggested_rest_sec` por bloque (null si hay < 3 muestras) |
| Completar / abandonar (RF-13, RF-25) | `rpc('finish_session', { p_session_id, p_status: 'COMPLETED', p_rpe, p_note })` |
| Asignar al calendario (RF-15) | `from('scheduled_workouts').insert({ playlist_id, scheduled_date, recurrence_weekdays: [1] /* lunes */, until_date })` |
| Calendario + historial (RF-14, RF-16) | `rpc('get_calendar', { p_from, p_to })` → días con `SCHEDULED` / `UNSCHEDULED` y `completed` |
| Recomendaciones | `rpc('recommend_exercises', { p_limit: 10 })`, `rpc('suggest_load', { p_exercise_id })` |
| Borrar cuenta (RNF-06) | `supabase.functions.invoke('delete-account', { method: 'POST' })` |

Tipos de bloque (`playlist_items.kind`): `EXERCISE`, `REST`, `HYDRATION`, `WARMUP`, `STRETCH`.
Un bloque `EXERCISE` usa `reps` **o** `duration_sec`, nunca ambos.

## Comandos

```bash
# Opcional: generar un seed.sql estático (100 ejercicios; --all para los 876)
node scripts/build-exercise-seed.mjs

# Entorno local con Docker
npx supabase start          # aplica migrations/ (incluye la carga del banco)
npx supabase test db        # corre las pruebas de RLS

# Proyecto remoto
npx supabase login
npx supabase link --project-ref wwshvkqknuaaoiutcdso
npx supabase db push
```

## Recomendaciones personalizadas

- **Nivel 1 (implementado, MVP):** reglas en SQL. `recommend_exercises` prioriza los músculos que no entrenaste en la semana, tu nivel y tu equipamiento. `suggest_load` aplica sobrecarga progresiva según tus repeticiones y el RPE. `get_adaptive_rest` aprende tu descanso real.
- **Nivel 2 (v2):** pgvector + embeddings `gte-small` en una Edge Function para "playlists similares" y "gente como tú".
- **Nivel 3 (v2):** Edge Function `generate-plan` que llama a un LLM (key en los secrets de Supabase) y devuelve una playlist restringida a ejercicios existentes.
