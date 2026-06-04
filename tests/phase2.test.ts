import { describe, expect, it } from "vitest";
import { findCategoryById } from "../src/operations/findCategoryById.js";
import { sampleStructure } from "./fixtures.js";

describe("Fase 2 — findCategoryById", () => {
  it("búsqueda exitosa en profundidad (Laptops)", () => {
    expect(findCategoryById(sampleStructure(), 5)).toEqual({
      node: { id: 5, name: "Laptops", active: true, subcategories: [] },
      path: "Electrónica/Computadoras/Laptops",
      depth: 2,
      parentId: 2,
      isLeaf: true,
    });
  });

  it("la raíz tiene depth 0 y parentId null", () => {
    const result = findCategoryById(sampleStructure(), 1);
    expect(result).toMatchObject({ depth: 0, parentId: null, isLeaf: false });
  });

  it("un nodo intermedio no es hoja", () => {
    const result = findCategoryById(sampleStructure(), 2);
    expect(result?.isLeaf).toBe(false);
    expect(result?.path).toBe("Electrónica/Computadoras");
    expect(result?.parentId).toBe(1);
  });

  it("encuentra también nodos inactivos (Desktops)", () => {
    const result = findCategoryById(sampleStructure(), 6);
    expect(result?.node.name).toBe("Desktops");
    expect(result?.node.active).toBe(false);
  });

  it("búsqueda sin resultado: devuelve null", () => {
    expect(findCategoryById(sampleStructure(), 999)).toBeNull();
  });
});
