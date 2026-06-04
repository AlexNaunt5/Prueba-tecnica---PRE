import { type AnalysisReport, type Anomaly } from "../domain/types.js";
import { isPlainNode, isValidId, isValidName, normalizeName } from "../core/validation.js";
import { extendTrail, type Trail, trailToPath } from "../core/traversal.js";

interface Frame {
  /** Valor crudo (no confiable) tomado de la estructura externa. */
  value: unknown;
  /** Ancestros del nodo (lista enlazada), para reconstruir rutas. */
  trail: Trail | null;
  depth: number;
  /** `true` si el nodo y todos sus ancestros están activos. */
  branchActive: boolean;
}

/**
 * Fase 3 — Analizar la estructura y reportar anomalías.
 *
 * Recorre una estructura *no confiable* (puede traer nodos null, ids
 * duplicados, `subcategories` inválido, ciclos por reutilización de objetos,
 * etc.) y produce un reporte sin abortar ante el primer dato malo.
 *
 * Decisiones clave:
 *  - **Sin recursión**: usamos una pila explícita para no desbordar la pila
 *    de llamadas en árboles muy profundos.
 *  - **Detección de ciclos**: registramos cada referencia de objeto ya
 *    visitada en un `Set`. Si reaparece, lo reportamos como `CYCLE_DETECTED`
 *    y no volvemos a expandirlo. Esto garantiza terminación tanto ante ciclos
 *    reales como ante reutilización de objetos en memoria (que el enunciado
 *    señala como la fuente de las referencias circulares).
 *  - **Tolerancia a fallos**: un nodo inválido se reporta como anomalía pero
 *    no detiene el recorrido del resto del árbol.
 *
 * "Nodo válido" = objeto plano no nulo que pudo procesarse (no null, no
 * basura, no ciclo). Las anomalías de campo (id/nombre/subcategorías) se
 * informan, pero el nodo igual se cuenta y se siguen recorriendo sus hijos.
 *
 * Complejidad: O(n) en tiempo y O(n) en espacio (set de visitados + pila),
 * con n = cantidad de nodos alcanzables.
 */
export function analyzeStructure(root: unknown): AnalysisReport {
  const anomalies: Anomaly[] = [];
  const activeLeafPaths: string[] = [];
  const seenIds = new Set<number>();
  const visited = new Set<object>();

  let totalValidNodes = 0;
  let activeCount = 0;
  let inactiveCount = 0;
  let maxDepth = 0;

  const partialPath = (trail: Trail | null): string | undefined =>
    trail !== null ? trailToPath(trail) : undefined;

  const stack: Frame[] = [{ value: root, trail: null, depth: 0, branchActive: true }];

  while (stack.length > 0) {
    const { value, trail, depth, branchActive } = stack.pop()!;

    // 1) Hijos null/undefined.
    if (value === null || value === undefined) {
      anomalies.push({
        code: "NULL_CHILD",
        path: partialPath(trail),
        detail: "Se encontró un nodo null o undefined.",
      });
      continue;
    }

    // 2) Valor que no es un nodo procesable (string, número, array, etc.).
    if (!isPlainNode(value)) {
      anomalies.push({
        code: "INVALID_NODE",
        path: partialPath(trail),
        detail: `Se esperaba un objeto de categoría y se recibió ${typeof value}.`,
      });
      continue;
    }

    // 3) Ciclo / reutilización de referencia: no reexpandir.
    if (visited.has(value)) {
      const maybeId = (value as { id?: unknown }).id;
      anomalies.push({
        code: "CYCLE_DETECTED",
        id: isValidId(maybeId) ? maybeId : undefined,
        path: partialPath(trail),
        detail: "Referencia a un nodo ya visitado (ciclo o reutilización de objeto).",
      });
      continue;
    }
    visited.add(value);

    // A partir de acá el nodo cuenta como "válido procesado".
    totalValidNodes += 1;

    const rawId = value.id;
    const rawName = value.name;
    const rawActive = value.active;
    const rawSubs = value.subcategories;

    // 4) Validación de campos (se reporta, no se aborta).
    const idForReport = isValidId(rawId)
      ? rawId
      : typeof rawId === "string"
        ? rawId
        : undefined;

    if (!isValidId(rawId)) {
      anomalies.push({
        code: "INVALID_ID",
        id: idForReport,
        path: partialPath(trail),
        detail: "El id es inexistente o no es un número finito.",
      });
    } else if (seenIds.has(rawId)) {
      anomalies.push({
        code: "DUPLICATE_ID",
        id: rawId,
        path: partialPath(trail),
        detail: `El id ${rawId} ya había aparecido en la estructura.`,
      });
    } else {
      seenIds.add(rawId);
    }

    let displayName: string;
    if (isValidName(rawName)) {
      displayName = normalizeName(rawName);
    } else {
      displayName = isValidId(rawId) ? `#${rawId}` : "?";
      anomalies.push({
        code: "INVALID_NAME",
        id: idForReport,
        path: partialPath(trail),
        detail: "El nombre está vacío, sólo tiene espacios o no es un string.",
      });
    }

    const nodeTrail = extendTrail(trail, displayName);

    // active: sólo `true` cuenta como activo; cualquier otra cosa es inactivo.
    const isActive = rawActive === true;
    if (isActive) activeCount += 1;
    else inactiveCount += 1;

    // subcategories: debe ser un array. Si falta, lo tratamos como hoja ([]).
    let children: unknown[];
    if (rawSubs === undefined) {
      children = [];
    } else if (Array.isArray(rawSubs)) {
      children = rawSubs;
    } else {
      children = [];
      anomalies.push({
        code: "INVALID_SUBCATEGORIES",
        id: idForReport,
        path: partialPath(trail),
        detail: "El campo subcategories existe pero no es un array.",
      });
    }

    if (depth > maxDepth) maxDepth = depth;

    const nodeBranchActive = branchActive && isActive;

    // Hoja activa con toda su rama activa => ruta válida.
    if (children.length === 0 && nodeBranchActive) {
      activeLeafPaths.push(trailToPath(nodeTrail));
    }

    for (const child of children) {
      stack.push({
        value: child,
        trail: nodeTrail,
        depth: depth + 1,
        branchActive: nodeBranchActive,
      });
    }
  }

  return {
    activeLeafPaths: activeLeafPaths.sort((a, b) => a.localeCompare(b)),
    totalValidNodes,
    activeCount,
    inactiveCount,
    maxDepth,
    anomalies,
  };
}
