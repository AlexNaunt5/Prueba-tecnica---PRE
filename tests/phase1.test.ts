import { describe, expect, it } from "vitest";
import { getActiveLeafPaths } from "../src/operations/getActiveLeafPaths.js";
import { sampleStructure } from "./fixtures.js";

describe("Fase 1 — getActiveLeafPaths", () => {
  it("caso base: devuelve las hojas activas ordenadas alfabéticamente", () => {
    expect(getActiveLeafPaths(sampleStructure())).toEqual([
      "Electrónica/Accesorios",
      "Electrónica/Celulares",
      "Electrónica/Computadoras/Laptops",
    ]);
  });

  it("excluye la hoja inactiva (Desktops)", () => {
    const paths = getActiveLeafPaths(sampleStructure());
    expect(paths).not.toContain("Electrónica/Computadoras/Desktops");
  });

  it("rama con ancestro inactivo: no aparece ninguna de sus hojas", () => {
    const structure = sampleStructure();
    // Desactivamos "Computadoras": sus hijos (Laptops) deben desaparecer.
    structure.subcategories[0]!.active = false;

    const paths = getActiveLeafPaths(structure);
    expect(paths).toEqual(["Electrónica/Accesorios", "Electrónica/Celulares"]);
  });

  it("raíz inactiva: resultado vacío", () => {
    const structure = sampleStructure();
    structure.active = false;
    expect(getActiveLeafPaths(structure)).toEqual([]);
  });

  it("una sola hoja activa", () => {
    const single = { id: 1, name: "Solo", active: true, subcategories: [] };
    expect(getActiveLeafPaths(single)).toEqual(["Solo"]);
  });
});
