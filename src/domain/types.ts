/**
 * Tipos de dominio.
 *
 * Distinguimos dos vistas del mismo concepto:
 *  - `Category`: nodo *confiable*, ya validado (Fases 1 y 2 lo asumen).
 *  - `unknown` en las entradas de Fase 3+, porque la data llega de
 *    integraciones externas y puede estar corrupta.
 */

/** Separador usado para construir las rutas (`Padre/Hijo/Nieto`). */
export const PATH_SEPARATOR = "/";

/** Nodo válido del árbol de categorías. */
export interface Category {
  id: number;
  name: string;
  active: boolean;
  subcategories: Category[];
}

/** Resultado de `findCategoryById` (Fase 2). */
export interface FindResult {
  node: Category;
  /** Ruta completa desde la raíz hasta el nodo, ej. "Electrónica/Computadoras/Laptops". */
  path: string;
  /** Profundidad respecto de la raíz (la raíz es 0). */
  depth: number;
  /** Id del padre, o `null` si el nodo es la raíz. */
  parentId: number | null;
  /** `true` si el nodo no tiene subcategorías. */
  isLeaf: boolean;
}

/** Códigos de anomalía detectables al analizar una estructura (Fase 3). */
export type AnomalyCode =
  | "INVALID_NODE"
  | "INVALID_ID"
  | "DUPLICATE_ID"
  | "INVALID_NAME"
  | "INVALID_SUBCATEGORIES"
  | "NULL_CHILD"
  | "CYCLE_DETECTED";

/** Una anomalía detectada durante el análisis. */
export interface Anomaly {
  code: AnomalyCode;
  /** Id del nodo afectado, si pudo leerse. */
  id?: number | string;
  /** Ruta parcial reconstruida hasta el nodo afectado, si fue posible. */
  path?: string;
  /** Detalle legible de la anomalía. */
  detail: string;
}

/** Reporte producido por `analyzeStructure` (Fase 3). */
export interface AnalysisReport {
  /** Rutas completas de hojas activas (ramas con todos sus ancestros activos), ordenadas. */
  activeLeafPaths: string[];
  /** Cantidad de nodos válidos (objetos procesables) recorridos. */
  totalValidNodes: number;
  /** Nodos válidos con `active === true`. */
  activeCount: number;
  /** Nodos válidos con `active !== true`. */
  inactiveCount: number;
  /** Profundidad máxima alcanzada (la raíz es 0). */
  maxDepth: number;
  /** Lista de anomalías detectadas, sin interrumpir el procesamiento. */
  anomalies: Anomaly[];
}
