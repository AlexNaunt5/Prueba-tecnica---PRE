/** Punto de entrada de la capa de dominio: re-exporta la API pública. */
export * from "./domain/types.js";
export { getActiveLeafPaths } from "./operations/getActiveLeafPaths.js";
export { findCategoryById } from "./operations/findCategoryById.js";
export { analyzeStructure } from "./operations/analyzeStructure.js";
export { moveCategory, MoveError, type MoveErrorCode } from "./operations/moveCategory.js";
