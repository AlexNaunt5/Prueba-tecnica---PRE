import { PATH_SEPARATOR } from "../domain/types.js";

/**
 * Utilidades de recorrido compartidas por las operaciones.
 *
 * El punto central es el `Trail`: una lista enlazada hacia el padre que
 * representa los ancestros de un nodo. Sirve para construir rutas
 * (`Padre/Hijo/...`) **sin** copiar un arreglo en cada paso.
 *
 * Por qué importa: si arrastráramos un `string[]` y en cada nodo hiciéramos
 * `[...trail, name]`, cada copia costaría O(profundidad), dando O(n²) en
 * árboles muy profundos. Con la lista enlazada, extender el trail hacia un
 * hijo es O(1) y sólo materializamos el string cuando de verdad lo
 * necesitamos (al emitir una ruta). Combinado con recorridos iterativos
 * (pila explícita en lugar de recursión), las operaciones quedan O(n) en
 * tiempo y stack-safe ante árboles profundos.
 */
export interface Trail {
  name: string;
  parent: Trail | null;
}

/** Extiende un trail con un nuevo nombre (O(1)). */
export function extendTrail(parent: Trail | null, name: string): Trail {
  return { name, parent };
}

/** Materializa la ruta completa caminando la lista hacia la raíz. */
export function trailToPath(trail: Trail | null): string {
  const parts: string[] = [];
  for (let t = trail; t !== null; t = t.parent) parts.push(t.name);
  return parts.reverse().join(PATH_SEPARATOR);
}
