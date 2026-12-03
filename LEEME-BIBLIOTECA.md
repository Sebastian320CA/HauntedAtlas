# Biblioteca: libros guardados con barra de lectura

Descomprime sobre la raíz del proyecto (ya debes tener el zip anterior de voz e imágenes) y sobrescribe.
Sin dependencias nuevas.

    npm run check    # 120 tests pasan
    npm run dev

## Qué hace
- En la pantalla principal aparece **"Continúa leyendo"** con cada libro leído: título, "Página X de N",
  porcentaje y una barra. La barra muestra la página **más lejana** a la que llegaste (no baja si retrocedes).
- Al tocar un libro se abre **en la última página donde ibas**, al instante: sin volver a subir el PDF y sin repetir OCR.
- La × quita el libro de la biblioteca (pide confirmación). El PDF original nunca se borra.
- Se guarda cada vez que cambias de página, también durante el recorrido narrado.

## Cómo se guarda (y por qué funciona en Vercel)
- Es una web estática, así que todo queda en el navegador, en **IndexedDB** (localStorage es muy chico para un libro).
- Se guarda el **texto** de las páginas (~1 MB por novela), no el PDF. Al reabrir se vuelven a buscar los lugares.
- Se pide `navigator.storage.persist()` para que el navegador no borre los datos por falta de espacio.
- Si el navegador no permite guardar (ventana privada de algunos navegadores), la app sigue funcionando y avisa
  que la biblioteca dura solo hasta cerrar la pestaña.
- Límites que conviene saber: los datos son de **cada navegador y dispositivo** (no se sincronizan entre celular y PC),
  y de **cada dominio** (haunted-atlas.vercel.app y las URL de preview de Vercel no comparten biblioteca).
  Si el usuario borra los datos del sitio, se pierde. Sincronizar entre dispositivos exigiría cuentas y servidor,
  lo que choca con la regla "todo en el navegador" del concurso.

## Archivos
Nuevos: `src/library/` (index, idb, memory, logic, library.test), `src/ui/LibraryShelf.tsx`.
Modificados: `src/app/HauntedAtlas.tsx`, `src/ui/StartPanel.tsx`, `src/i18n/strings.ts`,
`src/contracts/index.ts` (tipos `LibraryEntry`, `StoredPage`, `LibraryStore`) y `src/contracts/contract-tests.ts`
(suite de contrato de la biblioteca, igual que el resto de módulos).
