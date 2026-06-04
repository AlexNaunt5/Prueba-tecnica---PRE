/**
 * Predicados de validación de bajo nivel.
 *
 * Se mantienen puros y sin dependencias: deciden si un valor *individual*
 * cumple las invariantes del dominio. La lógica de "qué hacer" ante un valor
 * inválido vive en las operaciones (p. ej. `analyzeStructure`), no acá.
 */

/** Un nodo procesable es un objeto plano no nulo (excluye arrays). */
export function isPlainNode(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Un id válido es un número finito. */
export function isValidId(id: unknown): id is number {
  return typeof id === "number" && Number.isFinite(id);
}

/** Un nombre válido es un string con contenido tras recortar espacios. */
export function isValidName(name: unknown): name is string {
  return typeof name === "string" && name.trim().length > 0;
}

/** Devuelve el nombre normalizado (sin espacios sobrantes). */
export function normalizeName(name: string): string {
  return name.trim();
}
