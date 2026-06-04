/**
 * Benchmark de volumen (bonus).
 *
 * Genera árboles grandes y profundos y mide el tiempo de las operaciones
 * principales. Sirve para verificar que el enfoque iterativo + trails
 * enlazados resiste datos de tamaño realista sin desbordar la pila ni
 * degradarse a O(n²).
 *
 * Ejecutar:  npm run bench
 */
import { type Category } from "../src/domain/types.js";
import { getActiveLeafPaths } from "../src/operations/getActiveLeafPaths.js";
import { findCategoryById } from "../src/operations/findCategoryById.js";
import { analyzeStructure } from "../src/operations/analyzeStructure.js";
import { moveCategory } from "../src/operations/moveCategory.js";

/** Árbol balanceado de `breadth` hijos por nodo y `depth` niveles. */
function buildWideTree(breadth: number, depth: number): { tree: Category; count: number } {
  let nextId = 0;
  let count = 0;
  function build(level: number): Category {
    const id = nextId++;
    count++;
    const node: Category = {
      id,
      name: `n${id}`,
      active: level === 0 || id % 7 !== 0, // raíz activa; ~1 de cada 7 inactivo
      subcategories: [],
    };
    if (level < depth) {
      for (let i = 0; i < breadth; i++) node.subcategories.push(build(level + 1));
    }
    return node;
  }
  return { tree: build(0), count };
}

/** Cadena lineal de `depth` nodos (caso "muy profundo"). */
function buildDeepChain(depth: number): Category {
  const root: Category = { id: 0, name: "n0", active: true, subcategories: [] };
  let cursor = root;
  for (let i = 1; i < depth; i++) {
    const next: Category = { id: i, name: `n${i}`, active: true, subcategories: [] };
    cursor.subcategories.push(next);
    cursor = next;
  }
  return root;
}

function time(label: string, fn: () => unknown): void {
  const start = process.hrtime.bigint();
  fn();
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  console.log(`  ${label.padEnd(34)} ${ms.toFixed(2)} ms`);
}

function main(): void {
  console.log("== Árbol ancho (breadth=8, depth=6) ==");
  const { tree: wide, count } = buildWideTree(8, 6);
  console.log(`  nodos: ${count.toLocaleString()}`);
  const deepestId = count - 1;
  time("getActiveLeafPaths", () => getActiveLeafPaths(wide));
  time("findCategoryById (peor caso)", () => findCategoryById(wide, deepestId));
  time("analyzeStructure", () => analyzeStructure(wide));
  time("moveCategory (inmutable)", () => moveCategory(wide, deepestId, 1));

  console.log("\n== Cadena profunda (depth=200.000) ==");
  const deep = buildDeepChain(200_000);
  console.log("  nodos: 200.000");
  time("analyzeStructure", () => analyzeStructure(deep));
  time("findCategoryById (hoja final)", () => findCategoryById(deep, 199_999));
}

main();
