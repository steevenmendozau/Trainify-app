# Trainify — Sprint Backlogs

> Frente: Gestión · Responsable: Steeven Mendoza (Scrum Master)
> Backlog del **producto (MVP)** organizado en 3 sprints según las dependencias técnicas del documento de alcance.
> Estimación en Story Points (escala Fibonacci: 1, 2, 3, 5, 8, 13). Cada historia lleva criterios de aceptación.

## Roles del equipo
| Rol | Integrante |
|---|---|
| Scrum Master | Steeven Mendoza |
| Product Owner | Alejandro Tapia |
| Equipo de Desarrollo | Gerardo Ordoñez |

## Definición de "Terminado" (Definition of Done)
Una historia está terminada cuando: (1) cumple todos sus criterios de aceptación, (2) el código está en la rama principal del repo, (3) fue probada en dispositivo (Expo Go), (4) no rompe historias previas.

---

## Sprint 1 — Fundamentos (Autenticación + Banco de ejercicios)
**Objetivo del sprint:** un usuario puede registrarse, iniciar sesión y explorar el banco de ejercicios.

| ID | Historia de usuario | SP | Prioridad |
|----|---------------------|----|-----------|
| HU-01 | Como usuario nuevo, quiero registrarme con email y contraseña para tener una cuenta. | 5 | Alta |
| HU-02 | Como usuario, quiero iniciar y mantener sesión (JWT + refresh) para no re-loguearme cada vez. | 5 | Alta |
| HU-03 | Como usuario, quiero recuperar mi contraseña por email para no perder el acceso. | 3 | Baja |
| HU-04 | Como usuario, quiero editar mi perfil (nombre, foto, métricas) para personalizar mi cuenta. | 3 | Media |
| HU-05 | Como usuario, quiero ver un banco de ejercicios con imagen y dificultad para elegir. | 5 | Alta |
| HU-06 | Como usuario, quiero buscar y filtrar ejercicios por grupo muscular, equipo y dificultad. | 5 | Alta |
| | **Total Sprint 1** | **26** | |

**Criterios de aceptación (ejemplos):**
- *HU-01:* rechaza emails duplicados; contraseña mínima 8 caracteres; tras registro entra al onboarding.
- *HU-02:* al reabrir la app con token vencido, la sesión se restaura vía refresh token sin pedir login.
- *HU-05:* el banco carga los ejercicios del seed (free-exercise-db); cada tarjeta muestra imagen, nombre y nivel.
- *HU-06:* filtrar por "pecho" + "mancuerna" + "intermedio" devuelve solo ejercicios que cumplen los tres.

---

## Sprint 2 — Playlists y Reproducción
**Objetivo del sprint:** un usuario puede crear una playlist configurable y entrenarla en modo reproducción.

| ID | Historia de usuario | SP | Prioridad |
|----|---------------------|----|-----------|
| HU-07 | Como usuario, quiero crear una playlist con nombre, descripción y visibilidad. | 3 | Alta |
| HU-08 | Como usuario, quiero configurar series, reps/duración y descanso por ejercicio. | 8 | Alta |
| HU-09 | Como usuario, quiero reordenar los bloques arrastrándolos. | 5 | Media |
| HU-10 | Como usuario, quiero insertar bloques especiales (descanso, hidratación). | 5 | Media |
| HU-11 | Como usuario, quiero reproducir la playlist viendo un ejercicio a la vez con timer. | 8 | Alta |
| HU-12 | Como usuario, quiero avanzar, retroceder y pausar el entrenamiento. | 5 | Alta |
| HU-13 | Como usuario, quiero ajustar peso/reps por serie y que quede registrado. | 5 | Media |
| | **Total Sprint 2** | **39** | |

**Criterios de aceptación (ejemplos):**
- *HU-08:* cada bloque acepta series + (reps O duración) + descanso; se validan valores positivos.
- *HU-11:* el modo reproducción muestra GIF, series/reps y timer; registra tiempo total, por ejercicio y por serie.
- *HU-12:* cada pausa queda registrada con duración y momento (insumo del descanso adaptativo v2).

> ⚠️ **Riesgo R-06:** HU-08 (8 SP) puede estar subestimada. Buffer y re-estimación en el planning.

---

## Sprint 3 — Calendario e Historial
**Objetivo del sprint:** un usuario puede planificar entrenamientos y ver su progreso.

| ID | Historia de usuario | SP | Prioridad |
|----|---------------------|----|-----------|
| HU-14 | Como usuario, quiero ver un calendario mensual/semanal con mis playlists asignadas. | 5 | Media |
| HU-15 | Como usuario, quiero asignar playlists a fechas, incluyendo recurrentes. | 8 | Alta |
| HU-16 | Como usuario, quiero crear ejercicios personalizados propios. | 5 | Media |
| HU-17 | Como usuario, quiero marcar un entrenamiento como completado. | 3 | Media |
| HU-18 | Como usuario, quiero ver en el calendario un indicador de los días entrenados. | 3 | Media |
| | **Total Sprint 3** | **24** | |

**Criterios de aceptación (ejemplos):**
- *HU-15:* asignación recurrente "todos los lunes" pinta la playlist en todos los lunes futuros del calendario.
- *HU-16:* el ejercicio custom solo aparece en el banco del usuario que lo creó, nunca en el de otros (RNF-05).
- *HU-18:* un día con sesión COMPLETED muestra el indicador; uno solo asignado se ve como pendiente.

---

## Resumen de velocidad
| Sprint | Story Points | Foco |
|--------|--------------|------|
| Sprint 1 | 26 | Auth + banco |
| Sprint 2 | 39 | Playlists + reproducción |
| Sprint 3 | 24 | Calendario + historial |
| **Total MVP** | **89 SP** | |

> Fuera del MVP (v2): capa social RF-17 a RF-20 (seguir, feed, copiar, compartir). Ya estimadas como esfuerzo Alto en el documento de espacio de mejora.
