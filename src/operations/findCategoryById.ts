import { type Category, type FindResult } from "../domain/types.js";
import { extendTrail, type Trail, trailToPath } from "../core/traversal.js";

/**
 * Fase 2 — Buscar una categoría por ID a cualquier profundidad.
 *
 * Devuelve el nodo encontrado junto con metadatos útiles (ruta, profundidad,
 * id del padre y si es hoja).
 *
 * Comportamiento ante "no encontrado": devuelve `null`. Se eligió `null`
 * (en lugar de lanzar) porque "no existe" es un resultado esperable de una
 * consulta, no un error excepcional; el llamador decide cómo reaccionar.
 *
 * Recorrido DFS iterativo (pila explícita) + trail enlazado: O(n) en tiempo
 * y stack-safe.
 */
export function findCategoryById(root: Category, id: number): FindResult | null {
  const stack: Array<{
    node: Category;
    trail: Trail | null;
    depth: number;
    parentId: number | null;
  }> = [{ node: root, trail: null, depth: 0, parentId: null }];

  while (stack.length > 0) {
    const { node, trail, depth, parentId } = stack.pop()!;
    const nodeTrail = extendTrail(trail, node.name);

    if (node.id === id) {
      const children = node.subcategories ?? [];
      return {
        node,
        path: trailToPath(nodeTrail),
        depth,
        parentId,
        isLeaf: children.length === 0,
      };
    }

    for (const child of node.subcategories ?? []) {
      stack.push({ node: child, trail: nodeTrail, depth: depth + 1, parentId: node.id });
    }
  }

  return null;
}
