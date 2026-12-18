# Trainify — Plan de avance del proyecto
> Preparado para el Scrum Master (Steeven) · 14 de julio de 2026
> Equipo: Steeven Mendoza (SM), Alejandro Tapia (PO), Gerardo Ordoñez (Dev) · ~5h/semana c/u · Reuniones ma/ju 18:30

---

## 1. Diagnóstico: dónde estamos

### Lo que YA tenemos ✅
| Artefacto | Estado | Cubre en rúbrica |
|---|---|---|
| Alcance MVP + espacio de mejora | ✅ Completo | Estructura del SRS (parcial) |
| RFTrainify (RF-01 a RF-20 con prioridades) | ✅ Completo, falta formato SRS | Especificación RF (15 pts, parcial) |
| Riesgos (6 riesgos, matriz, planificación) | ✅ Completo | Documentación de riesgos (3 pts) |
| Taller Puntos de Función | ✅ Resuelto | Soporte de estimación |
| Modelo ER relacional (12 tablas + índices) | ✅ Completo | Modelado de BD (10 pts, casi cerrado) |
| Organización del equipo | ✅ Completo | — |
| PoC técnico: Postgres + ingest banco ejercicios | ✅ Probado en Docker | Evidencia para repo (3 pts, parcial) |
| Decisión fuente de datos ejercicios | ✅ Tomada (ver §3) | Gestión de riesgo R-01 |

### Lo que FALTA ❌ (ordenado por peso en la nota)
| Pendiente | Pts rúbrica | Esfuerzo est. |
|---|---|---|
| **Ensamblar el documento SRS en PDF** (portada, índices, RF formateados) | 15 + 3 + 3 | Medio |
| **Prototipo de ALTA fidelidad** (Figma) + capturas + flujo de ventanas | 12 | Alto |
| **Diagramas de secuencia** (algoritmos transaccionales) | 10 | Medio |
| **RNF clasificados según Sommerville + criterios de validación** | 8 | Bajo-Medio |
| **Diagramas de casos de uso + documentación completa de cada caso** | 6 | Medio |
| **Diagrama de clases** (SOLID + patrones de diseño justificados) | 6 | Medio-Alto |
| **Diagramas de actividad** (todos los procesos) | 6 | Medio |
| **Diagramas de estado** (objetos pertinentes: sesión, playlist) | 3 | Bajo |
| **Diagrama de objetos** (aspectos medulares) | 3 | Bajo |
| **Diagrama de componentes** | 3 | Bajo |
| **Diagrama de despliegue** | 3 | Bajo |
| **Sprint backlogs + diagrama activity-on-arrow + cronograma** | 3 + (parte del 3 de doc) | Bajo |
| **Repo público en GitHub con evidencias** | 3 | Bajo |
| **Acta de conformidad firmada por Erick** | requisito, sin pts propios | Bajo (gestión) |
| **Definición arquitectónica** (EXTRA) | +4 | Bajo (ya casi la tenemos) |
| Código del MVP | **0 pts en rúbrica** | Alto |

**Lectura estratégica:** la nota se gana con documentos y diagramas (100/100). El código solo aporta indirectamente: alimenta el prototipo, el repo de evidencias y la satisfacción de Eureka/cliente. Con 15h/semana de equipo, **la documentación va primero y el código se acota a un vertical slice demostrable.**

---

## 2. Decisiones técnicas — resueltas y pendientes

### Resueltas (documentar y no reabrir)
1. **Fuente de ejercicios: `free-exercise-db` (GitHub, MIT, 873 ejercicios).**
   MuscleWiki API queda descartada para el MVP: se probó con API key real y el tier free (BASIC, 500 calls/mes) solo permite su playground web — todo endpoint directo devuelve 403 y exige TESTING ($10/mes). Esto además ejecuta la estrategia del riesgo R-01 (aislar el proveedor tras una capa de servicio propia). El ingest ya está probado contra el schema ER en Postgres local.
2. **Base de datos: PostgreSQL.** El ER ya está diseñado para Postgres (uuid, arrays, pg_trgm para búsqueda). Validado en Docker.
3. **Herramientas ya acordadas:** GitHub (repo), Notion (docs de trabajo), Figma (mockups — lo sugiere la propia especificación).

### Pendientes (decidir en la reunión del martes — 30 min máximo)
| Decisión | Recomendación | Por qué |
|---|---|---|
| **BaaS vs backend propio** | **Supabase** (Postgres gestionado + Auth + Storage, free tier) | Es Postgres → el ER se aplica tal cual. Auth con JWT/refresh cubre RNF-03 sin escribir crypto. Con 1 solo dev, construir un backend Express desde cero consume el semestre. La "arquitectura por capas" (RNF-07) se documenta en la capa de servicios del cliente + Edge Functions. |
| **Framework móvil** | **Expo (React Native)** | Cross-platform iOS 14+/Android 10+ (RNF-10) con un solo código. JS/TS es el stack más probable que el equipo conozca. Expo Go permite demo en el teléfono del cliente sin cuentas de developer. Flutter es la alternativa si alguien del equipo ya domina Dart (nadie lo indicó). |
| **Alcance del código para la entrega** | **Vertical slice: login → ver banco de ejercicios → crear playlist → modo reproducción básico** | Es el "criterio de éxito" literal del documento de alcance. Demostrable en 3 minutos ante Eureka. Todo lo demás (calendario, historial) se muestra en el prototipo Figma. |
| **Herramienta de diagramas UML** | **Mermaid en el repo** (casos de uso/clases/estados/secuencia) + **draw.io** para los que Mermaid no cubre bien (objetos, despliegue, activity-on-arrow) | Mermaid queda versionado en GitHub = evidencia gratis para los 3 pts de repo. |

**Stack propuesto completo:** Expo (React Native + TypeScript) · Supabase (Postgres + Auth + Storage) · free-exercise-db como seed · GitHub + GitHub Projects para el backlog visible.

---

## 3. Plan por semanas (asumiendo ~6 semanas hasta la entrega — ajustar al ver la fecha real)

> Regla de reparto: cada semana tiene un dueño por frente, pero los diagramas los revisa todo el equipo en la reunión del jueves. SM = Steeven, PO = Alejandro, Dev = Gerardo.

### Semana 1 (14–20 jul) — "Cerrar decisiones y abrir frentes"
- [ ] **Reunión martes:** ratificar stack (Supabase + Expo), congelar RF del MVP. *(Equipo, 1h)*
- [ ] Crear **repo público GitHub** con estructura: `/docs`, `/diagrams`, `/app`, `/backend`. Subir todo lo existente (alcance, RF, riesgos, ER, evidencias del test de API). *(SM)*
- [ ] **RNF según Sommerville**: clasificar los RNF existentes (producto/organizacional/externo) y escribir criterio de validación medible para cada uno. *(PO — 8 pts casi regalados)*
- [ ] **Casos de uso**: diagrama general + plantilla de documentación (actor, pre/post condiciones, flujo principal, alternos). Documentar los 4 primeros. *(Dev)*
- [ ] Con el cliente (jueves): mostrar hallazgo MuscleWiki + decisión free-exercise-db, y **pedir cita para el acta de conformidad** de la semana 5. *(PO)*

### Semana 2 (21–27 jul) — "Prototipo + casos de uso"
- [ ] **Figma alta fidelidad, parte 1**: design system básico (colores, tipografía, componentes) + pantallas de auth, banco de ejercicios, detalle de ejercicio. *(PO + SM)*
- [ ] Terminar **documentación de los ~13 casos de uso** del MVP. *(Dev)*
- [ ] **Diagramas de actividad** de los 4 procesos núcleo: registro/login, crear playlist, reproducir entrenamiento, asignar al calendario. *(SM)*
- [ ] Iniciar app Expo: proyecto base + Supabase conectado + pantallas de auth funcionales. *(Dev, si le queda margen — si no, pasa a semana 3)*

### Semana 3 (28 jul–3 ago) — "Diagramas pesados"
- [ ] **Figma parte 2**: editor de playlist, modo reproducción, calendario, perfil. Exportar **flujo de ventanas** (conexiones en Figma). *(PO)*
- [ ] **Diagrama de clases** con lógica de negocio: entidades del ER como modelos + capa de servicios (AuthService, PlaylistService, WorkoutSessionService, CalendarService). Justificar SOLID por escrito y aplicar/nombrar patrones: **Repository** (acceso a datos), **Strategy** (bloques EXERCISE/REST/HYDRATION), **Observer o State** (modo reproducción), **Factory** (creación de bloques). *(SM + Dev — 6 pts y es lo que más revisan)*
- [ ] **Diagramas de secuencia** (10 pts — el diagrama que más pesa): login con JWT/refresh, crear playlist con bloques, flujo completo de sesión de entrenamiento (start → sets → pausas → complete), asignación recurrente al calendario. *(Dev)*
- [ ] Código: banco de ejercicios en la app (lista + búsqueda + filtros) usando el seed ya probado. *(quien tenga margen)*

### Semana 4 (4–10 ago) — "Cerrar diagramas + slice de código"
- [ ] **Diagramas de estado**: `WorkoutSession` (IN_PROGRESS → PAUSED → COMPLETED/ABANDONED) y `Playlist` (draft → private → public). *(SM)*
- [ ] **Diagrama de objetos** (instancia real: un usuario con una playlist de 3 bloques en sesión). *(Dev)*
- [ ] **Diagrama de componentes + despliegue** (app Expo ↔ Supabase: Auth/Postgres/Storage ↔ CDN de imágenes). Con esto se arma también la **definición arquitectónica (+4 extra)**. *(SM)*
- [ ] Código: crear playlist + modo reproducción básico (el vertical slice completo). *(Dev)*
- [ ] **Sprint backlogs retroactivos y prospectivos + cronograma + diagrama activity-on-arrow** de las tareas del proyecto. *(SM — es tu rol y son 3 pts + soporte del doc)*

### Semana 5 (11–17 ago) — "Ensamblar el SRS"
- [ ] **Armar el documento SRS completo en PDF**: portada con integrantes, tabla de contenido, índice de tablas y figuras, RF, RNF Sommerville, riesgos, sprint backlogs, cronograma, enlace al repo, capturas del prototipo + flujo de ventanas como apéndice. *(SM + PO)*
- [ ] **Reunión con Erick: firma del acta de conformidad.** Llevar el prototipo Figma y el slice funcionando para que firme viendo algo real. *(PO agenda, va todo el equipo)*
- [ ] Insertar todos los diagramas exportados en el documento. *(Dev)*
- [ ] QA cruzado: cada integrante revisa una sección que no escribió contra la rúbrica, punto por punto. *(Equipo)*

### Semana 6 (18–24 ago) — "Buffer y pulido"
- [ ] Corregir observaciones del QA cruzado, regenerar PDF final.
- [ ] Verificar repo público: README con evidencias de levantamiento de requerimientos (fotos/minutas de reuniones con Erick), metodología, prototipo enlazado.
- [ ] Demo interna completa: simular la presentación final.
- [ ] Colchón para el riesgo R-02 (atrasos por trabajo) — no planificar nada nuevo aquí.

---

## 3.5 División de pendientes por integrante (acordada 14-jul)

| Frente | Dueño | Contenido | Pts |
|---|---|---|---|
| Requerimientos + cliente | Alejandro (PO) | Lista de integrantes, RNF Sommerville + criterios, integrar riesgos, prototipo Figma alta fidelidad, acta de conformidad | ~26 |
| Parte estática (UML) | Gerardo (Dev) | Casos de uso + documentación, clases (SOLID + patrones), objetos, componentes, despliegue | ~21 (+4) |
| Comportamiento (UML) + gestión | Steeven (SM) | Actividad, secuencia, estado + sprint backlogs, cronograma, activity-on-arrow, repo público con evidencias | ~25 |

**Dependencias críticas (vigila el SM):**
1. Casos de uso (Gerardo) es la PRIMERA tarea — alimenta actividad (Steeven) y prototipo (Alejandro).
2. Nombres de la capa de servicios (Gerardo) se acuerdan en semana 2 aunque el diagrama de clases no esté listo — los necesita secuencia (Steeven).
3. El ER es la fuente de verdad compartida: entidades, estados y tipos de bloque no se cambian sin anunciarlo.
4. Apoyo flotante: si el prototipo (12 pts) se atasca, Steeven entra a Figma con Alejandro.
5. Revisión cruzada rotativa cada jueves contra la rúbrica; las minutas van al repo como evidencia.

## 4. Reglas de operación para ti como Scrum Master

1. **Cada reunión de martes = sprint planning micro**: 3 tareas por persona máximo, escritas en GitHub Projects (eso genera evidencia de metodología para la rúbrica sin esfuerzo extra).
2. **Cada jueves = review de 30 min con checklist de rúbrica**: "¿esto ya suma puntos? ¿qué punto de la rúbrica sigue en cero?"
3. **Congela requisitos dentro de la semana** (tu propio plan de riesgos lo dice — R-03): pedidos nuevos de Erick van a backlog de la semana siguiente.
4. **El acta de conformidad se gestiona DESDE YA** (semana 1 se agenda, semana 5 se firma). Es el típico requisito que se vuelve crisis el último día porque depende de un tercero.
5. **Todo diagrama nace en el repo**, no en el chat de WhatsApp: la rúbrica pide evidencias en repo público (3 pts) y esto las genera automáticamente.

## 5. Riesgo principal de este plan
Con 15 h/semana totales, **el código es lo primero que se sacrifica si algo se atrasa** — y está bien: la rúbrica no lo puntúa. El orden de sacrificio es: (1) features del slice fuera del criterio de éxito, (2) pulido visual de la app, (3) nunca los diagramas de secuencia (10 pts), el prototipo (12 pts) ni el SRS (21 pts).
