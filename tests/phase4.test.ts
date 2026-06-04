import { describe, expect, it } from "vitest";
import { moveCategory, MoveError } from "../src/operations/moveCategory.js";
import { findCategoryById } from "../src/operations/findCategoryById.js";
import { sampleStructure } from "./fixtures.js";

describe("Fase 4 — moveCategory", () => {
  it("movimiento válido: Accesorios (4) pasa a ser hijo de Computadoras (2), al final", () => {
    const original = sampleStructure();
    const result = moveCategory(original, 4, 2);

    // El nuevo padre lo tiene como último hijo.
    const computadoras = findCategoryById(result, 2)!;
    const childIds = computadoras.node.subcategories.map((c) => c.id);
    expect(childIds[childIds.length - 1]).toBe(4);

    // Ya no cuelga de la raíz.
    const rootChildIds = result.subcategories.map((c) => c.id);
    expect(rootChildIds).not.toContain(4);

    // La ruta nueva refleja el cambio.
    expect(findCategoryById(result, 4)!.path).toBe(
      "Electrónica/Computadoras/Accesorios",
    );
  });

  it("inmutabilidad: no muta el árbol original", () => {
    const original = sampleStructure();
    const snapshot = structuredClone(original);

    moveCategory(original, 4, 2);

    expect(original).toEqual(snapshot);
  });

  it("rechaza mover la raíz", () => {
    expect(() => moveCategory(sampleStructure(), 1, 2)).toThrow(MoveError);
    expect(() => moveCategory(sampleStructure(), 1, 2)).toThrowError(/raíz/i);
  });

  it("rechaza mover un nodo debajo de un descendiente suyo", () => {
    // Computadoras (2) no puede ir debajo de Laptops (5), su descendiente.
    try {
      moveCategory(sampleStructure(), 2, 5);
      throw new Error("debería haber lanzado");
    } catch (err) {
      expect(err).toBeInstanceOf(MoveError);
      expect((err as MoveError).code).toBe("MOVE_INTO_DESCENDANT");
    }
  });

  it("rechaza mover a un padre inexistente", () => {
    expect(() => moveCategory(sampleStructure(), 4, 999)).toThrowError(MoveError);
  });

  it("rechaza mover un nodo dentro de sí mismo", () => {
    try {
      moveCategory(sampleStructure(), 4, 4);
      throw new Error("debería haber lanzado");
    } catch (err) {
      expect((err as MoveError).code).toBe("MOVE_INTO_SELF");
    }
  });

  it("rechaza mover un nodo inexistente", () => {
    try {
      moveCategory(sampleStructure(), 999, 2);
      throw new Error("debería haber lanzado");
    } catch (err) {
      expect((err as MoveError).code).toBe("NODE_NOT_FOUND");
    }
  });
});
