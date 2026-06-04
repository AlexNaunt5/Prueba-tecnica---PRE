import { describe, expect, it } from "vitest";
import { analyzeStructure } from "../src/operations/analyzeStructure.js";
import { type AnomalyCode } from "../src/domain/types.js";
import { sampleStructure } from "./fixtures.js";

const codes = (anomalies: { code: AnomalyCode }[]): AnomalyCode[] =>
  anomalies.map((a) => a.code);

describe("Fase 3 — analyzeStructure", () => {
  it("estructura válida: reporte coherente y sin anomalías", () => {
    const report = analyzeStructure(sampleStructure());

    expect(report.anomalies).toEqual([]);
    expect(report.activeLeafPaths).toEqual([
      "Electrónica/Accesorios",
      "Electrónica/Celulares",
      "Electrónica/Computadoras/Laptops",
    ]);
    expect(report.totalValidNodes).toBe(6);
    expect(report.activeCount).toBe(5); // todos menos Desktops
    expect(report.inactiveCount).toBe(1);
    expect(report.maxDepth).toBe(2);
  });

  it("dato inválido: nodo null, nombre vacío y subcategories inválido se reportan sin romper", () => {
    const structure: any = {
      id: 1,
      name: "Raíz",
      active: true,
      subcategories: [
        null, // NULL_CHILD
        { id: 2, name: "   ", active: true, subcategories: [] }, // INVALID_NAME
        { id: 3, name: "Mala", active: true, subcategories: "no-soy-array" }, // INVALID_SUBCATEGORIES
        { id: 4, name: "OK", active: true, subcategories: [] },
      ],
    };

    const report = analyzeStructure(structure);
    const found = codes(report.anomalies);

    expect(found).toContain("NULL_CHILD");
    expect(found).toContain("INVALID_NAME");
    expect(found).toContain("INVALID_SUBCATEGORIES");
    // El procesamiento continúa: el nodo "OK" sigue contando como hoja activa.
    expect(report.activeLeafPaths).toContain("Raíz/OK");
    // 4 objetos válidos (Raíz + 3 hijos objeto); el null no cuenta.
    expect(report.totalValidNodes).toBe(4);
  });

  it("id inválido y id duplicado", () => {
    const structure: any = {
      id: 1,
      name: "Raíz",
      active: true,
      subcategories: [
        { id: 1, name: "Duplicado", active: true, subcategories: [] }, // DUPLICATE_ID
        { name: "SinId", active: true, subcategories: [] }, // INVALID_ID
      ],
    };

    const found = codes(analyzeStructure(structure).anomalies);
    expect(found).toContain("DUPLICATE_ID");
    expect(found).toContain("INVALID_ID");
  });

  it("ciclo por reutilización de objeto: no entra en loop infinito", () => {
    const child: any = { id: 2, name: "Hijo", active: true, subcategories: [] };
    const root: any = { id: 1, name: "Raíz", active: true, subcategories: [child] };
    // Creamos el ciclo: el hijo se referencia a sí mismo a través de la raíz.
    child.subcategories.push(root);

    const report = analyzeStructure(root); // no debe colgarse
    expect(codes(report.anomalies)).toContain("CYCLE_DETECTED");
  });

  it("nodo raíz inválido (no objeto): se reporta INVALID_NODE", () => {
    const report = analyzeStructure(42 as unknown);
    expect(codes(report.anomalies)).toContain("INVALID_NODE");
    expect(report.totalValidNodes).toBe(0);
  });

  it("árbol muy profundo: no desborda la pila", () => {
    // 50.000 niveles encadenados.
    const root: any = { id: 0, name: "n0", active: true, subcategories: [] };
    let cursor = root;
    for (let i = 1; i < 50_000; i++) {
      const next = { id: i, name: `n${i}`, active: true, subcategories: [] };
      cursor.subcategories.push(next);
      cursor = next;
    }

    const report = analyzeStructure(root);
    expect(report.totalValidNodes).toBe(50_000);
    expect(report.maxDepth).toBe(49_999);
  });
});
