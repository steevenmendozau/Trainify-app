# Trainify — Modelo de datos relacional (MVP)

> Entregable derivado del documento *Alcance MVP y Espacio de Mejora* (junio 2026).
> Cubre todas las entidades necesarias para los Sprints 1–3 del MVP y deja preparado el terreno para el descanso adaptativo y el resumen semanal (espacio de mejora).
> Equipo: AdomStudio · Materia: Ingeniería de Software 1

---

## 1. Resumen de decisiones de diseño

Antes del diagrama, las decisiones que conviene defender frente a la profe / cliente:

1. **Un único banco de ejercicios** (`exercises`) con `owner_id NULL` para los del banco general y `owner_id = user.id` para los personalizados (RF-04 + RF-06). Evita duplicar tabla y permite que una playlist mezcle ejercicios propios y del banco.
2. **Bloques de playlist polimórficos** (`playlist_items.kind`): un mismo ítem puede ser `EXERCISE`, `REST` (descanso especial con timer) o `HYDRATION` (recordatorio de hidratación). Así RF-08 y RF-09 viven en una sola tabla ordenada por `position`.
3. **Separación entre la *plantilla* (`playlists` + `playlist_items`) y la *ejecución* (`workout_sessions` + `session_set_logs` + `session_pauses`)**. La plantilla es estable; la sesión guarda lo que realmente pasó (peso/reps ajustados, pausas, tiempos). Soporta RF-11, RF-12, RF-13 y deja listo el dato para el descanso adaptativo.
4. **Calendario por asignación, no por sesión** (`scheduled_workouts`). Una asignación puede ser recurrente (`recurrence_rule` tipo iCal RRULE) y una `workout_session` se vincula opcionalmente a la asignación que la originó. Esto cubre RF-14, RF-15 y RF-13 sin acoplar el historial al calendario.
5. **Autenticación con `refresh_tokens` aparte** para soportar RNF-03 (JWT + refresh en Secure Storage) sin guardar nada sensible en `users`.
6. **Visibilidad de playlist** queda como enum en el MVP (`PRIVATE`/`PUBLIC`) aunque toda la capa social esté fuera. Esto evita una migración cuando v2 active "seguir" y "feed" (RF-17–RF-20).

---

## 2. Diagrama ER

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--o| USER_PROFILES : has
    USERS ||--o{ EXERCISES : "owns (custom)"
    USERS ||--o{ PLAYLISTS : creates
    USERS ||--o{ SCHEDULED_WORKOUTS : schedules
    USERS ||--o{ WORKOUT_SESSIONS : performs

    EXERCISES ||--o{ PLAYLIST_ITEMS : "used in"

    PLAYLISTS ||--o{ PLAYLIST_ITEMS : contains
    PLAYLISTS ||--o{ SCHEDULED_WORKOUTS : assigned
    PLAYLISTS ||--o{ WORKOUT_SESSIONS : "executed as"

    SCHEDULED_WORKOUTS ||--o{ WORKOUT_SESSIONS : "originates"

    WORKOUT_SESSIONS ||--o{ SESSION_SET_LOGS : "logs sets"
    WORKOUT_SESSIONS ||--o{ SESSION_PAUSES : "logs pauses"
    PLAYLIST_ITEMS ||--o{ SESSION_SET_LOGS : "for item"

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string username UK
        timestamp created_at
        timestamp updated_at
    }

    USER_PROFILES {
        uuid user_id PK_FK
        string display_name
        string photo_url
        decimal weight_kg "nullable"
        decimal height_cm "nullable"
        string goal "nullable, enum"
        timestamp updated_at
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash
        timestamp expires_at
        timestamp revoked_at "nullable"
        string device_label "nullable"
    }

    EXERCISES {
        uuid id PK
        uuid owner_id FK "NULL = banco general"
        string name
        text description
        string muscle_group "enum"
        string equipment "enum, nullable"
        string difficulty "enum: beg/int/adv"
        string media_url "GIF o imagen"
        string source "API_EXTERNAL | CUSTOM"
        timestamp created_at
    }

    PLAYLISTS {
        uuid id PK
        uuid owner_id FK
        string name
        text description
        string visibility "PRIVATE | PUBLIC"
        timestamp created_at
        timestamp updated_at
    }

    PLAYLIST_ITEMS {
        uuid id PK
        uuid playlist_id FK
        int position "orden arrastrable"
        string kind "EXERCISE | REST | HYDRATION"
        uuid exercise_id FK "NULL si REST/HYDRATION"
        int sets "NULL si no aplica"
        int reps "NULL si usa duración"
        int duration_sec "NULL si usa reps"
        int rest_sec "descanso entre series"
        text notes
    }

    SCHEDULED_WORKOUTS {
        uuid id PK
        uuid user_id FK
        uuid playlist_id FK
        date scheduled_date
        string recurrence_rule "RRULE iCal, nullable"
        timestamp created_at
    }

    WORKOUT_SESSIONS {
        uuid id PK
        uuid user_id FK
        uuid playlist_id FK
        uuid scheduled_workout_id FK "nullable"
        timestamp started_at
        timestamp ended_at "nullable hasta terminar"
        int total_duration_sec "nullable"
        string status "IN_PROGRESS | COMPLETED | ABANDONED"
        int rpe "1-10, nullable (espacio mejora)"
        text feedback_note "nullable"
    }

    SESSION_SET_LOGS {
        uuid id PK
        uuid session_id FK
        uuid playlist_item_id FK
        int set_number
        int reps_done "nullable"
        decimal weight_kg "nullable"
        int duration_sec "nullable"
        timestamp completed_at
    }

    SESSION_PAUSES {
        uuid id PK
        uuid session_id FK
        uuid playlist_item_id FK "nullable"
        timestamp started_at
        int duration_sec
        string reason "USER_PAUSE | REST_BLOCK"
    }
```

---

## 3. Mapeo requerimiento → tabla

Tabla de trazabilidad para que Eureka / cliente / profe vean que **todo RF del MVP tiene soporte de datos**.

| RF       | Funcionalidad                | Entidades involucradas                                            |
|----------|------------------------------|-------------------------------------------------------------------|
| RF-01    | Autenticación                | `users`, `refresh_tokens`                                         |
| RF-02    | Perfil básico                | `user_profiles`                                                   |
| RF-04    | Banco de ejercicios          | `exercises` (con `owner_id NULL`, `source = API_EXTERNAL`)        |
| RF-05    | Búsqueda y filtros           | `exercises` (índices en `muscle_group`, `equipment`, `difficulty`)|
| RF-06    | Ejercicios personalizados    | `exercises` (con `owner_id` del usuario, `source = CUSTOM`)       |
| RF-07    | Crear playlists              | `playlists`                                                       |
| RF-08    | Bloques configurables        | `playlist_items` (kind=EXERCISE, sets/reps/duration/rest, position) |
| RF-09    | Bloques especiales           | `playlist_items` (kind=REST, kind=HYDRATION)                      |
| RF-11    | Modo reproducción            | `workout_sessions`, `session_set_logs`                            |
| RF-12    | Navegación / pausas          | `session_pauses`                                                  |
| RF-13    | Historial de completado      | `workout_sessions.status = COMPLETED`                             |
| RF-14    | Vista de calendario          | `scheduled_workouts` + `workout_sessions` (para el check visual)  |
| RF-15    | Asignar playlist a un día    | `scheduled_workouts` (con `recurrence_rule` para recurrentes)     |

**RNF cubiertos por el modelo:**
- RNF-03 (JWT + refresh seguros) → `refresh_tokens` con `token_hash` y `revoked_at`.
- RNF-05 (autorización por recurso) → todas las entidades de usuario llevan `owner_id`/`user_id` para validación server-side.
- RNF-07 (arquitectura por capas) → se respeta en código, no en el modelo; pero el modelo está en 3FN para soportarlo limpio.

---

## 4. Índices recomendados (para defender ante la profe)

```sql
-- Búsqueda de ejercicios (RF-05)
CREATE INDEX idx_exercises_muscle  ON exercises(muscle_group);
CREATE INDEX idx_exercises_filters ON exercises(muscle_group, equipment, difficulty);
CREATE INDEX idx_exercises_name_trgm ON exercises USING gin (name gin_trgm_ops); -- búsqueda por nombre

-- Listado de playlists del usuario
CREATE INDEX idx_playlists_owner ON playlists(owner_id, updated_at DESC);

-- Orden de bloques dentro de una playlist
CREATE UNIQUE INDEX uq_playlist_items_order ON playlist_items(playlist_id, position);

-- Vista de calendario (RF-14)
CREATE INDEX idx_scheduled_user_date ON scheduled_workouts(user_id, scheduled_date);

-- Historial / indicador visual en calendario (RF-13)
CREATE INDEX idx_sessions_user_date ON workout_sessions(user_id, started_at DESC);
```

---

## 5. Lo que este modelo deja **listo** para el "espacio de mejora"

| Mejora futura                 | Por qué ya está soportada                                                                                  |
|-------------------------------|------------------------------------------------------------------------------------------------------------|
| Descanso adaptativo           | `session_pauses` ya registra duración y momento por ejercicio → se promedia para pre-cargar en sesiones futuras. |
| Resumen semanal               | `workout_sessions` + `session_set_logs` tienen volumen, duración y peso por sesión.                       |
| Registro de sensación (RPE)   | Columnas `rpe` y `feedback_note` en `workout_sessions` (nullable, no se usan en el MVP pero el campo existe). |
| Capa social (seguir/feed)     | `playlists.visibility = PUBLIC` ya existe; v2 solo añade `follows(follower_id, followee_id)` y queries.    |
| Login social (OAuth)          | `users.password_hash` queda nullable en v2; se añade tabla `auth_providers(user_id, provider, provider_uid)`. |

---

## 6. Lo que **no** está en este modelo (y por qué)

- **Follows / feed / likes** → fuera del MVP por decisión del alcance.
- **Notificaciones push** → es un tópico de infraestructura (FCM/APNs), no necesita tabla propia hasta v2.
- **Métricas agregadas** (volumen semanal, tendencia de peso) → se calculan on-the-fly desde `session_set_logs`. Si performance lo exige en v2, se materializa una tabla `weekly_summaries`.

---

## 7. Próximos entregables sugeridos (en orden)

1. **Diagrama de casos de uso UML** — un actor (Usuario MVP) y los 13 RF del MVP como casos. Lo exige la profe.
2. **Diagrama de clases** — derivado 1:1 de este ER, agregando comportamiento (servicios). Lo exige la profe.
3. **Decisión de stack + diagrama de arquitectura** — documento corto: BaaS (Supabase) vs Build (Node/Express + Postgres). Recomendación inicial: **Supabase + Expo (React Native)** para que el equipo de 4 personas pueda enfocarse en producto y no en infra. Justificar con: Auth+DB+Storage out-of-the-box cubren RNF-03/04/05 con menos código, y `pg` puro permite levantar este mismo ER sin fricciones.
4. **Wireframes** de 5 pantallas críticas: registro, banco/búsqueda, editor de playlist, modo reproducción, calendario.
5. **Backlog Scrum** — las 13 RF como historias de usuario con criterios de aceptación, organizadas en los 3 sprints ya definidos.
