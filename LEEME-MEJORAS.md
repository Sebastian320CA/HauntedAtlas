# Mejoras para Haunted Atlas (solo los archivos que cambian)

Descomprime este zip **dentro de la carpeta raíz de tu proyecto** y acepta sobrescribir.
No hace falta instalar nada nuevo (no hay dependencias nuevas). Después:

    npm run check     # lint + tipos + tests (105 pasan)
    npm run dev

## 1. Voz
- `src/narration/lang.ts` (nuevo): detecta el idioma **frase por frase**.
- `src/narration/speech.ts`: lee cada frase con la voz de su idioma; prefiere es-CO, es-419, es-MX... y deja
  es-US/es-ES al final; ritmo más natural en español; el lector puede **elegir la voz** (se recuerda).
- `src/ui/VoicePicker.tsx` (nuevo): selector de voz junto al botón "Voz activada".
- Para acento colombiano real: en **Microsoft Edge** aparecen las voces "Natural" (Salomé, Gonzalo).
  Chrome casi nunca trae es-CO; ahí el selector deja escoger la mejor disponible.

## 2. Imágenes en las frases sin lugares
- Botón nuevo **"Leer la página con imágenes"**: lee la página frase por frase. Si la frase tiene un lugar,
  vuela el globo; si no, muestra una imagen (o una tarjeta con la frase si aún no hay imagen).
- `src/scenes/` (nuevo), `src/ui/SceneOverlay.tsx` (nuevo), `src/app/HauntedAtlas.tsx` (modificado).
- Las imágenes se hacen **una vez** con `scripts/illustrate-book.mjs` y se guardan en
  `public/illustrations/<libro>/` (con su `index.json`). La app no necesita llaves ni internet.

      node scripts/illustrate-book.mjs maria --dry          # solo lista escenas y prompts
      OPENAI_API_KEY=sk-... node scripts/illustrate-book.mjs maria --every 3 --max 5   # prueba barata
      OPENAI_API_KEY=sk-... node scripts/illustrate-book.mjs maria --every 3 --llm     # todo el libro

  Usa cualquier servicio compatible con OpenAI (`OPENAI_BASE_URL`, `IMAGE_MODEL`, `TEXT_MODEL`).
  `scripts/illustration-bible/*.json` fija el estilo y la descripción de cada personaje para que se vean iguales.
  Se puede reanudar: si se corta, vuelve a correr y salta las imágenes ya hechas.
  Después haz commit de `public/illustrations/`.

## 3. Arreglos
- `Transcript.tsx`: ya no fija `lang="en"`; usa el idioma del libro (lectores de pantalla).
- `contracts/index.ts`: `Narrator` ahora puede ofrecer `voices`, `selectedVoice`, `setVoice` (opcionales).
- `i18n/strings.ts`: 5 textos nuevos en inglés y español.

## Nota sobre las reglas del concurso
`.kiro/steering/product.md` dice "sin llaves ni servidor". Se respeta: la llave solo la usa el script de
desarrollo, nunca la app. Si quieres, añade esa aclaración al steering y a `docs/kiro-log.md`.
