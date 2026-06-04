import { type Category } from "../domain/types.js";
import { extendTrail, type Trail, trailToPath } from "../core/traversal.js";

/**
 * Fase 1 — Rutas completas de las hojas activas.
 *
 * Reglas:
 *  - Sólo aparecen nodos hoja (sin subcategorías) que estén activos.
 *  - Si un nodo o cualquiera de sus ancestros está inactivo, toda esa rama
 *    queda excluida.
 *  - El resultado se devuelve ordenado alfabéticamente.
 *
 * Asume una estructura válida (garantizado para Fases 1 y 2).
 *
 * Recorrido DFS *iterativo* con pila explícita + trail enlazado: O(n) en
 * tiempo y stack-safe ante árboles profundos.
 */
export function getActiveLeafPaths(root: Category): string[] {
  const paths: string[] = [];
  const stack: Array<{ node: Category; trail: Trail | null }> = [
    { node: root, trail: null },
  ];

  while (stack.length > 0) {
    const { node, trail } = stack.pop()!;

    // Ancestro/nodo inactivo: podamos la rama completa al no apilar sus hijos.
    if (!node.active) continue;

    const nodeTrail = extendTrail(trail, node.name);
    const children = node.subcategories ?? [];

    if (children.length === 0) {
      paths.push(trailToPath(nodeTrail));
    } else {
      for (const child of children) {
        stack.push({ node: child, trail: nodeTrail });
      }
    }
  }

  return paths.sort((a, b) => a.localeCompare(b));
}
