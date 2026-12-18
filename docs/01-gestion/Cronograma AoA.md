# Trainify — Cronograma y diagrama Activity-on-Arrow (AoA)

> Frente: Gestión · Responsable: Steeven Mendoza (Scrum Master)
> Cronograma del **proyecto de la materia** (entregables de documentación), no de las features.
> El AoA muestra las dependencias entre actividades y la **ruta crítica**.

---

## 1. Lista de actividades

| Act. | Descripción | Predecesora | Dur. (sem) | Responsable |
|------|-------------|-------------|-----------|-------------|
| A | Ratificar stack + crear repo público | — | 0.5 | Equipo |
| B | Diagrama de casos de uso + documentación | A | 1.5 | Gerardo |
| C | RNF Sommerville + criterios de validación | A | 1 | Alejandro |
| D | Prototipo Figma alta fidelidad | B | 2 | Alejandro |
| E | Diagrama de clases (SOLID + patrones) | B | 1.5 | Gerardo |
| F | Diagramas de actividad | B | 1 | Steeven |
| G | Diagramas de secuencia | E | 1.5 | Steeven |
| H | Diagramas de estado | E | 0.5 | Steeven |
| I | Objetos + componentes + despliegue | E | 1 | Gerardo |
| J | Sprint backlogs + cronograma + AoA | A | 1 | Steeven |
| K | Acta de conformidad con Erick | D | 0.5 | Alejandro |
| L | Ensamblar SRS final en PDF + QA cruzado | C,D,F,G,H,I,J,K | 1 | Equipo |

---

## 2. Grafo de dependencias (Activity-on-Arrow)

Cada arista es una actividad; los nodos son eventos (hitos). La **ruta crítica** está resaltada.

```mermaid
flowchart LR
    N0(("1<br/>Inicio")) -->|A: stack+repo 0.5| N1(("2"))
    N1 -->|B: casos de uso 1.5| N2(("3"))
    N1 -->|C: RNF Sommerville 1| N7(("8"))
    N1 -->|J: backlogs+AoA 1| N7
    N2 -->|D: prototipo 2| N3(("4"))
    N2 -->|E: clases 1.5| N4(("5"))
    N2 -->|F: actividad 1| N7
    N4 -->|G: secuencia 1.5| N7
    N4 -->|H: estado 0.5| N7
    N4 -->|I: obj+comp+despliegue 1| N7
    N3 -->|K: acta Erick 0.5| N7
    N7 -->|L: SRS+QA 1| N8(("9<br/>Entrega"))

    classDef crit fill:#b91c1c,stroke:#7f1d1d,color:#fff;
    class N0,N1,N2,N3,N7,N8 crit;
```

> Nodos en rojo = eventos de la **ruta crítica**.

---

## 3. Cálculo de la ruta crítica

Se evalúan los caminos desde Inicio hasta Entrega (duración en semanas):

| Camino | Actividades | Duración |
|--------|-------------|----------|
| 1 | A → B → D → K → L | 0.5+1.5+2+0.5+1 = **5.5** ← **crítica** |
| 2 | A → B → E → G → L | 0.5+1.5+1.5+1.5+1 = 6.0 |
| 3 | A → B → E → I → L | 0.5+1.5+1.5+1+1 = 5.5 |
| 4 | A → B → F → L | 0.5+1.5+1+1 = 4.0 |
| 5 | A → C → L | 0.5+1+1 = 2.5 |

**Ruta crítica = Camino 2: A → B → E → G → L = 6.0 semanas.**
(El prototipo D y sus dependientes suman 5.5; la cadena de diagramas técnicos secuencia G es la más larga.)

**Lectura para el SM:**
- **La cadena crítica es Gerardo → Steeven** (casos de uso → clases → secuencia). Si Gerardo se atrasa en B o E, toda la entrega se corre. Prioriza desbloquear a Gerardo.
- Actividades **C (RNF)** y **J (backlogs)** tienen holgura: pueden hacerse en paralelo sin presionar la fecha final.
- **El acta con Erick (K)** depende del prototipo (D). Agéndala en cuanto D esté al 80%, no esperes a que esté perfecto.

---

## 4. Diagrama de Gantt (vista de calendario)

```mermaid
gantt
    title Cronograma Trainify — entregables de documentación
    dateFormat YYYY-MM-DD
    axisFormat %d-%b
    section Coordinación
    Ratificar stack + repo (A)      :a, 2026-07-14, 3d
    Backlogs + cronograma (J)       :j, after a, 7d
    section Requerimientos (Alejandro)
    RNF Sommerville (C)             :c, after a, 7d
    Prototipo Figma (D)            :d, after b, 14d
    Acta con Erick (K)             :k, after d, 4d
    section Estática (Gerardo)
    Casos de uso (B)               :b, after a, 10d
    Diagrama de clases (E)         :e, after b, 10d
    Objetos+Componentes+Despliegue (I) :i, after e, 7d
    section Comportamiento (Steeven)
    Diagramas de actividad (F)     :f, after b, 7d
    Diagramas de secuencia (G)     :g, after e, 10d
    Diagramas de estado (H)        :h, after e, 4d
    section Cierre
    Ensamblar SRS + QA (L)         :l, after k g i, 7d
```

---

### Notas
- Duraciones asumen ~15 h/semana de equipo (5h × 3). Ajustar a la fecha real de entrega.
- El buffer del riesgo R-02 (ausencias) se absorbe en la holgura de C y J.
- Este documento cubre: **sprint backlogs, cronograma y diagrama activity-on-arrow** de la rúbrica.
