# Uso de IA

Sí usé IA en esta entrega. Dejo el detalle para que sea verificable y
defendible en la revisión técnica.

## Herramienta

- **Claude Code** (asistente de programación de Anthropic) como par de
  programación.

## Para qué la usé

- Analizar el enunciado y proponer una estrategia por fases dentro del límite
  de tiempo.
- Generar el andamiaje del proyecto (`package.json`, `tsconfig.json`,
  configuración de `vitest`/`tsx`).
- Escribir una primera versión de las operaciones, los tests y la documentación,
  sobre la base del diseño que decidí (separar validación / recorrido / reglas
  de negocio; recorridos iterativos).
- Redactar el benchmark de volumen.

## Qué revisé y corregí manualmente

- **Decisiones de diseño y modelado:** la separación de módulos, el tipo de
  retorno de `findCategoryById` (`null` vs. excepción) y el criterio de
  detección de ciclos fueron decisiones propias; la IA las implementó según
  esas indicaciones.
- **Bug de rendimiento O(n²):** la primera versión arrastraba un `string[]` de
  ancestros y hacía `[...trail, name]` en cada nodo. Al correr el test de árbol
  profundo detecté que tardaba ~44 s. Diagnostiqué la causa (copia de arreglo
  por nodo) y dirigí el refactor a un `Trail` como lista enlazada, que llevó el
  tiempo a ~0,4 s. Luego unifiqué ese enfoque en las cuatro operaciones.
- **Artefacto del benchmark:** la primera corrida marcaba la raíz como inactiva
  (id 0 con `id % 7`), por lo que `getActiveLeafPaths` podaba todo y daba un
  tiempo engañosamente bajo; lo corregí para obtener números honestos.
- **Revisión de tests:** verifiqué que cada test refleje una regla real del
  enunciado (cobertura mínima por fase) y que los casos de error comprueben los
  códigos correctos.

Entiendo y puedo explicar cada decisión del código entregado.
