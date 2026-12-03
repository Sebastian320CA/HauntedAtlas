# Corrección: título correcto de cada libro en la biblioteca

Descomprime sobre la raíz del proyecto y sobrescribe (encima de los zips anteriores).

Antes: la biblioteca ponía el nombre del libro "reconocido" (por ejemplo "Dracula") a cualquier PDF parecido,
así que dos archivos distintos se veían iguales.

Ahora el título sale de:
1. el título guardado dentro del PDF (metadatos), si dice algo; si no,
2. el nombre del archivo, limpio (sin .pdf, sin "_", sin "(1)").

Los títulos basura como "Untitled" o "Microsoft Word - cap1.docx" se ignoran.
Cada archivo distinto sigue siendo su propia tarjeta.

Importante: las tarjetas que ya guardaste conservan el título viejo. Vuelve a abrir ese PDF una vez
(o quítalo con la × y ábrelo de nuevo) y se actualiza; tu avance se conserva al reabrir el mismo archivo.

Archivos: src/library/logic.ts, src/library/index.ts, src/library/library.test.ts, src/app/HauntedAtlas.tsx
