# Capa de dominio – Estructuras jerárquicas de categorías

Capa de dominio en **TypeScript** para analizar, consultar y modificar árboles
de categorías que llegan desde integraciones externas (y por lo tanto pueden
estar incompletos, duplicados, con ramas inactivas o referencias circulares).

No es una API HTTP: es un conjunto de funciones puras, modulares y testeadas,
pensadas para integrarse a un backend real.

## Fases completadas

| Fase | Operación | Estado |
|------|-----------|--------|
| 1 | `getActiveLeafPaths(structure)` — rutas de hojas activas, ordenadas | ✅ |
| 2 | `findCategoryById(structure, id)` — búsqueda con metadatos | ✅ |
| 3 | `analyzeStructure(structure)` — reporte + detección de anomalías | ✅ |
| 4 | `moveCategory(structure, id, newParentId)` — mover inmutable | ✅ |

Las cuatro fases están implementadas y con tests. La fase estable de referencia
es la **Fase 4** (con la 3 como núcleo del trabajo sobre datos no confiables).

> Bonus incluido: script de **benchmark de volumen** (`npm run bench`).

## Requisitos

- Node.js ≥ 18 (probado en Node 24). Se usa `structuredClone`, disponible
  nativamente desde Node 17.

## Instrucciones de ejecución

```bash
npm install        # instalar dependencias
npm test           # correr todos los tests (vitest)
npm run typecheck  # chequeo de tipos (tsc --noEmit)
npm run bench      # benchmark de volumen (bonus)
```

No hace falta compilar para usar la librería: los tests y el benchmark corren
TypeScript directamente con `vitest` / `tsx`.

### Uso de la API

```ts
import {
  getActiveLeafPaths,
  findCategoryById,
  analyzeStructure,
  moveCategory,
} from "./src/index.js";

getActiveLeafPaths(structure);
// -> ["Electrónica/Accesorios", "Electrónica/Celulares", "Electrónica/Computadoras/Laptops"]

findCategoryById(structure, 5);
// -> { node, path: "Electrónica/Computadoras/Laptops", depth: 2, parentId: 2, isLeaf: true }
// -> null si no se encuentra

analyzeStructure(maybeMessyStructure);
// -> { activeLeafPaths, totalValidNodes, activeCount, inactiveCount, maxDepth, anomalies }

moveCategory(structure, 4, 2);
// -> nuevo árbol (no muta el original); lanza MoveError ante operaciones inválidas
```

## Estructura del proyecto

```
src/
  domain/
    types.ts            # tipos de dominio: Category, FindResult, Anomaly, AnalysisReport
  core/
    validation.ts       # predicados de validación de bajo nivel (isPlainNode, isValidId, ...)
    traversal.ts        # utilidades de recorrido: Trail (lista enlazada) + trailToPath
  operations/
    getActiveLeafPaths.ts   # Fase 1
    findCategoryById.ts     # Fase 2
    analyzeStructure.ts     # Fase 3
    moveCategory.ts         # Fase 4 (+ MoveError)
  index.ts              # API pública
tests/
  fixtures.ts
  phase1.test.ts ... phase4.test.ts
bench/
  benchmark.ts          # bonus: medición de volumen
```

La separación sigue lo pedido: **validación** (`core/validation`), **recorrido**
(`core/traversal`) y **reglas de negocio** (cada archivo en `operations/`) están
desacoplados. Ninguna operación es una función monolítica.

## Decisiones principales

- **TypeScript con tipos de dominio explícitos.** Se distinguen dos vistas: el
  `Category` ya validado (Fases 1–2, que asumen estructura válida) y `unknown`
  en la entrada de Fase 3, porque la data externa no es confiable.

- **Recorridos iterativos (pila explícita), nunca recursión.** Garantiza que
  no se desborde la pila de llamadas en árboles muy profundos.

- **`Trail` como lista enlazada hacia el padre.** En vez de arrastrar y copiar
  un `string[]` de ancestros en cada nodo (que daría **O(n²)** en cadenas
  profundas), extender el trail es O(1) y la ruta sólo se materializa al
  emitirla. Esta decisión surgió de medir: el primer enfoque con copia de
  arreglos tardaba **~44 s** en una cadena de 50.000 niveles; con el trail
  enlazado bajó a **~0,4 s**.

- **`findCategoryById` devuelve `null` cuando no encuentra.** "No existe" es un
  resultado esperable de una consulta, no una excepción; el llamador decide.

- **`analyzeStructure` es tolerante a fallos.** Un dato inválido se reporta como
  anomalía y el recorrido continúa; nunca aborta por un nodo malo.

- **Detección de ciclos por referencia de objeto.** Se registra cada objeto
  visitado en un `Set`. Si una referencia reaparece, se reporta
  `CYCLE_DETECTED` y no se vuelve a expandir. El enunciado indica que los ciclos
  provienen de *reutilización de objetos en memoria*, así que tratar cualquier
  referencia repetida como ciclo garantiza terminación en todos los casos.

- **`moveCategory` es inmutable.** Valida primero sobre el árbol original (falla
  rápido y barato) y recién entonces clona (`structuredClone`) y aplica el
  cambio sobre la copia, dejando el nodo al final de las subcategorías del nuevo
  padre. Los errores son de un tipo `MoveError` con códigos estables.

## Complejidad (Fases 3 y 4)

Con `n` = cantidad de nodos alcanzables y `d` = profundidad máxima:

| Operación | Tiempo | Espacio |
|-----------|--------|---------|
| `getActiveLeafPaths` | O(n) + O(k log k) por el orden de k rutas | O(n) |
| `findCategoryById` | O(n) | O(n) |
| `analyzeStructure` | O(n) | O(n) (set de visitados + pila + ids vistos) |
| `moveCategory` | O(n) (clon + recorridos) | O(n) (la copia) |

El factor por nodo es O(1) gracias al `Trail` enlazado; las rutas se construyen
en O(d) sólo cuando se emiten (hojas/anomalías), no en cada nodo.

## Árboles muy profundos — cómo se mitiga

1. **Sin recursión:** todos los recorridos usan una pila explícita, así que la
   profundidad del árbol no consume la pila de llamadas del motor (no hay
   `Maximum call stack size exceeded`).
2. **Sin O(n²) por las rutas:** el `Trail` enlazado evita copiar el camino en
   cada nodo.
3. **Verificado con benchmark:** `npm run bench` procesa un árbol de ~300.000
   nodos y una cadena lineal de 200.000 niveles sin desbordar la pila. Ejemplo
   de salida (varía según la máquina):

   ```
   == Árbol ancho (breadth=8, depth=6) ==   nodos: 299.593
     getActiveLeafPaths        ~82 ms
     analyzeStructure          ~181 ms
     moveCategory (inmutable)  ~595 ms   (incluye el clon profundo)
   == Cadena profunda (depth=200.000) ==
     analyzeStructure          ~110 ms
     findCategoryById          ~30 ms
   ```

## Supuestos tomados

- **Profundidad de la raíz = 0** (coincide con el ejemplo de Fase 2: Laptops
  está a `depth: 2`).
- **Hoja** = nodo sin subcategorías (`subcategories` vacío, ausente o inválido).
- **`active`:** en Fase 3 sólo `active === true` cuenta como activo; cualquier
  otro valor (`false`, ausente, no booleano) se considera inactivo.
- **Nodo "válido" (Fase 3):** un objeto plano no nulo que pudo procesarse (no
  null, no basura, no ciclo). Las anomalías de campo (id/nombre/subcategorías)
  se reportan pero el nodo igual cuenta y se siguen recorriendo sus hijos.
- **Id válido:** número finito. Ids string u otros se reportan como
  `INVALID_ID`.
- **Nombres:** se recortan espacios; vacíos o no-string son `INVALID_NAME`.
  Para no perder la ruta parcial se usa un placeholder (`#<id>` o `?`).
- **Reutilización de objetos = ciclo:** ver "Decisiones principales".
- **`moveCategory`** deja el nodo movido como **último** hijo del nuevo padre.

## Posibles extensiones (no implementadas por tiempo)

- Exponer las operaciones como endpoints HTTP (otro bonus del enunciado).
- En `moveCategory`, *path copying* (clonar sólo el camino afectado) en lugar de
  clonar todo el árbol, para árboles enormes donde el clon domina el costo.
