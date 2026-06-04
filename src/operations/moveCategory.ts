import { type Category } from "../domain/types.js";

/** Códigos de error de la operación de mover. */
export type MoveErrorCode =
  | "CANNOT_MOVE_ROOT"
  | "NODE_NOT_FOUND"
  | "TARGET_NOT_FOUND"
  | "MOVE_INTO_SELF"
  | "MOVE_INTO_DESCENDANT";

/** Error de dominio con un código estable, fácil de mapear a HTTP o logs. */
export class MoveError extends Error {
  constructor(
    public readonly code: MoveErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "MoveError";
  }
}

/** Recolecta los ids de un subárbol (incluido su raíz). */
function collectSubtreeIds(node: Category, into: Set<number>): void {
  const stack: Category[] = [node];
  while (stack.length > 0) {
    const current = stack.pop()!;
    into.add(current.id);
    for (const child of current.subcategories ?? []) stack.push(child);
  }
}

interface Located {
  node: Category;
  parent: Category | null;
}

/** Busca un nodo por id devolviendo también su padre. */
function locate(root: Category, id: number): Located | null {
  const stack: Array<{ node: Category; parent: Category | null }> = [
    { node: root, parent: null },
  ];
  while (stack.length > 0) {
    const { node, parent } = stack.pop()!;
    if (node.id === id) return { node, parent };
    for (const child of node.subcategories) stack.push({ node: child, parent: node });
  }
  return null;
}

/**
 * Localiza dos nodos en un único recorrido del árbol.
 * Útil después del clon: sabemos que ambos ids existen, así que no se necesita
 * comprobación de nulos.
 */
function locateTwo(
  root: Category,
  idA: number,
  idB: number,
): [Located, Located] {
  let a: Located | null = null;
  let b: Located | null = null;
  const stack: Array<{ node: Category; parent: Category | null }> = [
    { node: root, parent: null },
  ];
  while (stack.length > 0) {
    const { node, parent } = stack.pop()!;
    if (node.id === idA) a = { node, parent };
    if (node.id === idB) b = { node, parent };
    if (a !== null && b !== null) break;
    for (const child of node.subcategories) stack.push({ node: child, parent: node });
  }
  return [a!, b!];
}

/**
 * Fase 4 — Mover una categoría a otro padre, de forma **inmutable**.
 *
 * Reglas:
 *  - No se puede mover la raíz.
 *  - No se puede mover un nodo dentro de sí mismo ni de uno de sus
 *    descendientes (evita ciclos).
 *  - No se puede mover a un padre inexistente.
 *  - No muta el árbol original: se trabaja sobre una copia profunda.
 *  - El nodo movido queda al final de `subcategories` del nuevo padre.
 *
 * Estrategia inmutable: clonamos todo el árbol (`structuredClone`) y operamos
 * sobre la copia. Para árboles enormes, una alternativa más fina sería clonar
 * sólo el camino afectado (path copying); se eligió la copia completa por
 * claridad y porque garantiza que el original nunca se toca.
 *
 * Complejidad: O(n) en tiempo y espacio por el clon + recorridos lineales.
 */
export function moveCategory(
  root: Category,
  nodeId: number,
  newParentId: number,
): Category {
  if (root.id === nodeId) {
    throw new MoveError("CANNOT_MOVE_ROOT", "No se puede mover la categoría raíz.");
  }
  if (nodeId === newParentId) {
    throw new MoveError("MOVE_INTO_SELF", "No se puede mover un nodo dentro de sí mismo.");
  }

  // Validamos sobre el original antes de clonar (falla rápido y barato).
  const originalNode = locate(root, nodeId);
  if (originalNode === null) {
    throw new MoveError("NODE_NOT_FOUND", `No existe una categoría con id ${nodeId}.`);
  }
  if (locate(root, newParentId) === null) {
    throw new MoveError(
      "TARGET_NOT_FOUND",
      `No existe el padre destino con id ${newParentId}.`,
    );
  }

  const descendantIds = new Set<number>();
  collectSubtreeIds(originalNode.node, descendantIds);
  if (descendantIds.has(newParentId)) {
    throw new MoveError(
      "MOVE_INTO_DESCENDANT",
      "No se puede mover un nodo debajo de sí mismo o de un descendiente.",
    );
  }

  // A partir de acá la operación es válida: clonamos y aplicamos.
  const clone = structuredClone(root);

  // Localizamos ambos nodos en un único recorrido del clon.
  const [located, targetLocated] = locateTwo(clone, nodeId, newParentId);
  const parent = located.parent!; // no es la raíz, siempre tiene padre

  // Desconectar del padre actual.
  parent.subcategories = parent.subcategories.filter((c) => c.id !== nodeId);

  // Conectar al final del nuevo padre.
  targetLocated.node.subcategories.push(located.node);

  return clone;
}
