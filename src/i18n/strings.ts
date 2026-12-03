/**
 * Every piece of interface text, in English and Spanish. Placeholders: {name}.
 * Book text, quotes and place names come from the books, not from here.
 */
export const STRINGS = {
  // Header
  "app.tagline": { en: "A living map for printed books", es: "Un mapa vivo para libros impresos" },
  "app.home": { en: "Haunted Atlas, home", es: "Haunted Atlas, inicio" },
  "header.book": { en: "Book", es: "Libro" },
  "header.anyBook": { en: "Any book", es: "Cualquier libro" },
  "header.about": { en: "About", es: "Acerca de" },
  "header.aboutLabel": { en: "About and credits", es: "Acerca de y créditos" },
  "header.language": { en: "Language", es: "Idioma" },

  // Atlas legend
  "atlas.of": { en: "The atlas of {title}", es: "El atlas de {title}" },
  "atlas.ofAny": { en: "The atlas of any book", es: "El atlas de cualquier libro" },
  "atlas.allRevealed": { en: "All {n} places revealed", es: "Los {n} lugares a la vista" },
  "atlas.found": { en: "{found} of {total} places found", es: "{found} de {total} lugares hallados" },
  "atlas.cities": { en: "{n} places found", es: "{n} lugares hallados" },
  "atlas.hideRest": { en: "Hide the rest", es: "Ocultar el resto" },
  "atlas.revealBook": { en: "Reveal the whole book", es: "Revelar todo el libro" },
  "atlas.revealShort": { en: "Reveal all", es: "Revelar todo" },
  "atlas.reset": { en: "Reset the atlas", es: "Reiniciar el atlas" },
  "atlas.region": { en: "The atlas", es: "El atlas" },
  "atlas.dayNight": { en: "Day and night now · {time}", es: "Día y noche ahora · {time}" },
  "atlas.mapLabel": { en: "Map of the places in the book", es: "Mapa de los lugares del libro" },
  "atlas.noWebglTitle": { en: "This browser cannot draw the globe", es: "Este navegador no puede dibujar el globo" },
  "atlas.noWebglText": {
    en: "The globe needs WebGL, which is turned off or blocked in this browser. Turn on hardware acceleration in the browser settings (in Chrome: Settings, System, Use graphics acceleration when available), then reload. Reading pages still works, and the places are listed on the page.",
    es: "El globo necesita WebGL, que está apagado o bloqueado en este navegador. Activa la aceleración por hardware en la configuración (en Chrome: Configuración, Sistema, Usar aceleración gráfica cuando esté disponible) y recarga. La lectura de páginas sigue funcionando y los lugares aparecen en la página.",
  },
  "atlas.loadFailTitle": { en: "The globe did not load", es: "El globo no cargó" },
  "atlas.loadFailText": {
    en: "Its map data or worker could not be loaded. Reload the page. When running the app locally, start it with the npm dev or build script, which copies the files the map needs.",
    es: "No se pudieron cargar sus datos o su worker. Recarga la página. Si ejecutas la app en tu computador, iníciala con el script dev o build de npm, que copia los archivos que necesita el mapa.",
  },
  "atlas.reload": { en: "Reload", es: "Recargar" },

  // Start panel
  "start.anyBook": { en: "Any printed book", es: "Cualquier libro impreso" },
  "start.title": { en: "Hold a page up to the light.", es: "Acerca una página a la luz." },
  "start.intro": {
    en: "Point your camera at a printed page, or open a whole book as a PDF. Haunted Atlas reads it, finds the real places in it, and sails the globe there while a voice reads you the passage.",
    es: "Apunta la cámara a una página impresa o abre un libro entero en PDF. Haunted Atlas lo lee, encuentra los lugares reales que nombra y navega el globo hasta ellos mientras una voz te lee el pasaje.",
  },
  "start.camera": { en: "Open the camera", es: "Abrir la cámara" },
  "start.upload": { en: "Photo or PDF", es: "Foto o PDF" },
  "start.uploadLabel": { en: "Upload a photo of a page, or a PDF of a book", es: "Sube una foto de una página o el PDF de un libro" },
  "start.wholeTitle": { en: "Read the whole novel", es: "Leer la novela completa" },
  "start.wholeText": {
    en: "Open the complete {title} as a PDF and watch all {n} places light up, page by page.",
    es: "Abre {title} completo en PDF y mira encenderse sus {n} lugares, página por página.",
  },
  "start.samplesTitle": { en: "No book at hand? Try a page.", es: "¿Sin libro a mano? Prueba una página." },
  "start.print": { en: "Print them (PDF)", es: "Imprimirlas (PDF)" },
  "start.how": { en: "How it works", es: "Cómo funciona" },
  "start.read": { en: "Read.", es: "Leer." },
  "start.readText": {
    en: "Photos are read by an OCR engine inside your browser, in English or Spanish. PDFs are read from their own text, and scanned PDFs page by page with OCR.",
    es: "Las fotos las lee un motor de OCR dentro de tu navegador, en inglés o en español. Los PDF se leen desde su propio texto, y los escaneados página por página con OCR.",
  },
  "start.find": { en: "Find.", es: "Encontrar." },
  "start.findBook": {
    en: "{n} places of {title}, even in old spellings and with OCR typos, plus major world cities.",
    es: "{n} lugares de {title}, aun con grafías antiguas y errores del OCR, además de las grandes ciudades del mundo.",
  },
  "start.findAny": {
    en: "{n} places: world cities, every country, and the cities of Colombia and the Spanish-speaking world, in English or Spanish. Prepared books are recognized on their own.",
    es: "{n} lugares: ciudades del mundo, todos los países y las ciudades de Colombia y del mundo hispano, en inglés o en español. Los libros preparados se reconocen solos.",
  },
  "start.travel": { en: "Travel.", es: "Viajar." },
  "start.travelText": {
    en: "A red thread stitches each word to its place, and the journeys of the book are sewn across the globe.",
    es: "Un hilo rojo cose cada palabra a su lugar, y los viajes del libro se van cosiendo sobre el globo.",
  },
  "start.privacy": {
    en: "Everything happens on your device. Pages and books are never uploaded.",
    es: "Todo ocurre en tu dispositivo. Las páginas y los libros nunca se suben a ningún lado.",
  },
  "start.bookLine": { en: "{title} · {author} · {year}", es: "{title} · {author} · {year}" },
  "start.inSpanish": { en: "Read in Spanish", es: "Se lee en español" },

  // Camera
  "camera.eyebrow": { en: "The camera", es: "La cámara" },
  "camera.title": { en: "Fill the frame with the page.", es: "Llena el cuadro con la página." },
  "camera.hint": { en: "Hold steady, in good light, with the text straight.", es: "Mantén el pulso firme, con buena luz y el texto derecho." },
  "camera.preview": { en: "Camera preview", es: "Vista de la cámara" },
  "camera.waking": { en: "Waking the camera…", es: "Despertando la cámara…" },
  "camera.read": { en: "Read this page", es: "Leer esta página" },
  "camera.cancel": { en: "Cancel", es: "Cancelar" },
  "camera.tap": { en: "Tap to start the camera", es: "Toca para encender la cámara" },
  "camera.nativeHint": { en: "Preview not working?", es: "¿No se ve la cámara?" },
  "camera.native": { en: "Take a photo with the camera app", es: "Toma una foto con la app de cámara" },
  "camera.blocked.title": { en: "The camera is blocked", es: "La cámara está bloqueada" },
  "camera.blocked.detail": {
    en: "Allow camera access in your browser settings, or upload a photo of the page instead.",
    es: "Permite el acceso a la cámara en la configuración del navegador, o sube una foto de la página.",
  },
  "camera.none.title": { en: "No camera found", es: "No se encontró una cámara" },
  "camera.none.detail": {
    en: "This device has no usable camera. Upload a photo of the page instead.",
    es: "Este dispositivo no tiene una cámara disponible. Sube una foto de la página.",
  },
  "camera.busy.title": { en: "The camera is busy", es: "La cámara está ocupada" },
  "camera.busy.detail": {
    en: "Another app may be using it. Close it and try again, or upload a photo.",
    es: "Puede que otra app la esté usando. Ciérrala e inténtalo de nuevo, o sube una foto.",
  },
  "camera.inapp.title": { en: "Open this page in your browser", es: "Abre esta página en tu navegador" },
  "camera.inapp.detail": {
    en: "This app's built-in browser cannot use the camera. Open the link in Chrome or Safari, or take a photo with the camera app.",
    es: "El navegador integrado de esta app no puede usar la cámara. Abre el enlace en Chrome o Safari, o toma una foto con la app de cámara.",
  },
  "camera.unsupported.title": { en: "No camera in this browser", es: "Este navegador no tiene cámara" },
  "camera.unsupported.detail": {
    en: "This browser cannot open the camera here (it needs HTTPS). Upload a photo instead.",
    es: "Este navegador no puede abrir la cámara aquí (necesita HTTPS). Sube una foto.",
  },
  "camera.failed.title": { en: "The camera did not open", es: "La cámara no se abrió" },
  "camera.failed.detail": {
    en: "Try again, or upload a photo of the page instead.",
    es: "Inténtalo de nuevo, o sube una foto de la página.",
  },

  // Reading
  "reading.eyebrow": { en: "Reading", es: "Leyendo" },
  "reading.of": { en: "Reading {name}", es: "Leyendo {name}" },
  "reading.page": { en: "Page {page} of {pages}", es: "Página {page} de {pages}" },
  "reading.textLayer": { en: "Reading the text printed in the PDF.", es: "Leyendo el texto impreso en el PDF." },
  "reading.scanned": { en: "A scanned page: reading it with OCR ({stage}).", es: "Una página escaneada: leyéndola con OCR ({stage})." },
  "reading.preview": { en: "The page being read", es: "La página que se está leyendo" },
  "reading.soFar": { en: "places so far", es: "lugares hasta ahora" },
  "reading.latest": { en: "Latest places found", es: "Últimos lugares hallados" },
  "reading.scanHint": {
    en: "Scanned pages are read with OCR, about 2 seconds each{count}.",
    es: "Las páginas escaneadas se leen con OCR, unos 2 segundos cada una{count}.",
  },
  "reading.scanCount": { en: " ({n} so far)", es: " ({n} hasta ahora)" },
  "reading.textHint": { en: "Text pages take a few milliseconds each.", es: "Las páginas con texto tardan unos milisegundos cada una." },
  "reading.photoHint": {
    en: "The first page takes a few seconds while the reading engine loads. Later pages are faster.",
    es: "La primera página tarda unos segundos mientras carga el motor de lectura. Las siguientes son más rápidas.",
  },
  "reading.stop": { en: "Stop here and explore", es: "Parar aquí y explorar" },
  "stage.prepare": { en: "Preparing the image", es: "Preparando la imagen" },
  "stage.wake": { en: "Waking the reading engine", es: "Despertando el motor de lectura" },
  "stage.alphabet": { en: "Learning the alphabet", es: "Aprendiendo el alfabeto" },
  "stage.open": { en: "Opening the book", es: "Abriendo el libro" },
  "stage.read": { en: "Reading the page", es: "Leyendo la página" },
  "stage.done": { en: "Done", es: "Listo" },

  // Results
  "result.pageRead": { en: "Page read · {pct}% sure", es: "Página leída · {pct}% de seguridad" },
  "result.bookLine": { en: "{name} · {pages} pages · {secs} s", es: "{name} · {pages} páginas · {secs} s" },
  "result.partOf": { en: "{read} of {total}", es: "{read} de {total}" },
  "result.inBookOne": { en: "1 place in this book", es: "1 lugar en este libro" },
  "result.inBook": { en: "{n} places in this book", es: "{n} lugares en este libro" },
  "result.none": { en: "No known places here", es: "No hay lugares conocidos aquí" },
  "result.one": { en: "One place on this page", es: "Un lugar en esta página" },
  "result.many": { en: "{n} places on this page", es: "{n} lugares en esta página" },
  "result.nextPage": { en: "Next page", es: "Otra página" },
  "result.back": { en: "Back", es: "Volver" },
  "result.recognized": { en: "Recognized {title}. Using its prepared atlas.", es: "Reconocí {title}. Uso su atlas preparado." },
  "result.partial": {
    en: "You stopped after page {n}. The map shows the places up to there.",
    es: "Paraste en la página {n}. El mapa muestra los lugares hasta ahí.",
  },
  "result.allScanned": { en: "All {n} pages are scans, so each one was read with OCR.", es: "Las {n} páginas son escaneadas, así que cada una se leyó con OCR." },
  "result.someScanned": {
    en: "{n} scanned pages were read with OCR; the rest came from the PDF's own text.",
    es: "{n} páginas escaneadas se leyeron con OCR; el resto salió del texto del propio PDF.",
  },
  "result.lowConfidence": {
    en: "The photo looks blurry or dark, so some words may be wrong. Try again in better light, closer to the page.",
    es: "La foto se ve borrosa u oscura, así que algunas palabras pueden estar mal. Inténtalo con mejor luz y más cerca de la página.",
  },
  "result.noneBook": {
    en: "None of the places of this book appear on this page. Try another page, or reveal the whole book on the map.",
    es: "Ninguno de los lugares de este libro aparece en esta página. Prueba otra página o revela todo el libro en el mapa.",
  },
  "result.noneAny": {
    en: "No known place is named on this page. Try another page.",
    es: "Esta página no nombra ningún lugar conocido. Prueba otra.",
  },
  "journey.stop": { en: "Stop the journey", es: "Detener el viaje" },
  "journey.book": { en: "Journey through the book", es: "Viajar por el libro" },
  "journey.bookContinue": { en: "Continue through the book", es: "Seguir por el libro" },
  "journey.begin": { en: "Begin the journey", es: "Empezar el viaje" },
  "journey.continue": { en: "Continue the journey", es: "Seguir el viaje" },
  "journey.thisPage": { en: "This page", es: "Esta página" },
  "journey.voiceOn": { en: "Voice on", es: "Voz activada" },
  "journey.voiceOff": { en: "Voice off", es: "Voz apagada" },
  "journey.readPage": { en: "Read the page, illustrated", es: "Leer la página con imágenes" },
  "voice.label": { en: "Voice", es: "Voz" },
  "voice.auto": { en: "Automatic (best accent)", es: "Automática (mejor acento)" },
  "scene.label": { en: "Illustration of the passage being read", es: "Ilustración del pasaje que se lee" },
  "scene.close": { en: "Back to the globe", es: "Volver al globo" },
  "journey.noVoice": { en: "No voice here", es: "Sin voz aquí" },
  "journey.noVoiceTitle": { en: "This browser has no voice. The journey still plays.", es: "Este navegador no tiene voz. El viaje sigue igual." },
  "journey.step": { en: "Step {i} of {n}", es: "Paso {i} de {n}" },
  "page.title": { en: "The page", es: "La página" },
  "page.number": { en: "Page {n}", es: "Página {n}" },
  "page.scanned": { en: "scanned · {pct}% sure", es: "escaneada · {pct}% de seguridad" },
  "page.textLayer": { en: "text of the PDF", es: "texto del PDF" },
  "page.places": { en: "Places on this page", es: "Lugares en esta página" },

  // Book navigator
  "nav.prev": { en: "Previous page", es: "Página anterior" },
  "nav.next": { en: "Next page", es: "Página siguiente" },
  "nav.page": { en: "Page", es: "Página" },
  "nav.goTo": { en: "Go to page", es: "Ir a la página" },
  "nav.of": { en: "of {n}", es: "de {n}" },
  "nav.turn": { en: "turn pages", es: "pasar páginas" },
  "nav.left": { en: "Left arrow", es: "Flecha izquierda" },
  "nav.right": { en: "Right arrow", es: "Flecha derecha" },
  "nav.prevPlace": { en: "Previous page with places", es: "Página anterior con lugares" },
  "nav.nextPlace": { en: "Next page with places", es: "Página siguiente con lugares" },
  "nav.spine": { en: "Every page of the book. Click to open a page.", es: "Cada página del libro. Haz clic para abrir una." },
  "nav.index": { en: "Places in this book", es: "Lugares de este libro" },
  "nav.show": { en: "Show", es: "Ver" },
  "nav.pages": { en: "p. {pages}", es: "pág. {pages}" },

  // Place card
  "kind.city": { en: "City", es: "Ciudad" },
  "kind.town": { en: "Town", es: "Pueblo" },
  "kind.district": { en: "District of London", es: "Barrio de Londres" },
  "kind.region": { en: "Region", es: "Región" },
  "kind.mountains": { en: "Mountain range", es: "Cordillera" },
  "kind.sea": { en: "Sea route", es: "Ruta por mar" },
  "kind.river": { en: "River", es: "Río" },
  "kind.landmark": { en: "Landmark", es: "Lugar" },
  "card.firstIn": { en: " · first in Chapter {n}", es: " · aparece en el capítulo {n}" },
  "card.pages": { en: " · pages {pages}", es: " · páginas {pages}" },
  "card.fictional": { en: "Fictional place", es: "Lugar ficticio" },
  "card.approximate": { en: "Approximate location", es: "Ubicación aproximada" },

  // Announcements (screen readers)
  "say.reading": { en: "Reading the page.", es: "Leyendo la página." },
  "say.found": { en: "Found {n} places on this page.", es: "Encontré {n} lugares en esta página." },
  "say.none": { en: "No known places on this page.", es: "No hay lugares conocidos en esta página." },
  "say.opening": { en: "Opening {name}.", es: "Abriendo {name}." },
  "say.readBook": { en: "Read {pages} pages. Found {n} places.", es: "Leí {pages} páginas. Encontré {n} lugares." },
  "say.step": { en: "{place}{page}. Step {i} of {n}.", es: "{place}{page}. Paso {i} de {n}." },
  "say.onPage": { en: ", page {n}", es: ", página {n}" },

  // Problems
  "problem.readTitle": { en: "The page could not be read", es: "No se pudo leer la página" },
  "problem.readDetail": {
    en: "Something went wrong while reading the image. Try again, or try another photo.",
    es: "Algo falló al leer la imagen. Inténtalo de nuevo o prueba otra foto.",
  },
  "problem.pdfTitle": { en: "This PDF could not be opened", es: "No se pudo abrir este PDF" },
  "problem.pdfDetail": {
    en: "It may be damaged or protected with a password. Try another file, or a photo of a page.",
    es: "Puede estar dañado o protegido con contraseña. Prueba otro archivo o una foto de una página.",
  },
  "problem.sampleTitle": { en: "The sample page did not load", es: "La página de muestra no cargó" },
  "problem.bookTitle": { en: "The book did not load", es: "El libro no cargó" },
  "problem.connection": { en: "Check your connection and try again.", es: "Revisa tu conexión e inténtalo de nuevo." },
  "problem.dismiss": { en: "Dismiss", es: "Cerrar" },

  // About
  "about.eyebrow": { en: "Kiroween 2026 · Frankenstein", es: "Kiroween 2026 · Frankenstein" },
  "about.title": { en: "About Haunted Atlas", es: "Acerca de Haunted Atlas" },
  "about.close": { en: "Close", es: "Cerrar" },
  "about.p1": {
    en: "Haunted Atlas keeps the printed book and gives it what a screen does well. It stitches together things that were never meant to meet: paper, an OCR engine compiled to WebAssembly, a PDF engine, a 3D globe and a synthetic voice, in English and Spanish.",
    es: "Haunted Atlas conserva el libro impreso y le da lo que una pantalla hace bien. Cose cosas que nunca debieron encontrarse: el papel, un motor de OCR compilado a WebAssembly, un motor de PDF, un globo 3D y una voz sintética, en inglés y en español.",
  },
  "about.p2": {
    en: "Private by design. The camera image, the OCR, the PDF reader and the globe all run in your browser. No page, photo, PDF or text is ever sent anywhere. There are no accounts and no tracking.",
    es: "Privado por diseño. La imagen de la cámara, el OCR, el lector de PDF y el globo funcionan en tu navegador. Ninguna página, foto, PDF ni texto se envía a ningún lado. No hay cuentas ni rastreo.",
  },
  "about.p3": {
    en: "Prepared books have every place checked against the original text, with old spellings, the chapter of the first mention, and a note when a place is fictional or its location is approximate. Any other book is matched against world cities, countries and the cities of Colombia, and a prepared book is recognized on its own.",
    es: "En los libros preparados cada lugar está verificado contra el texto original, con grafías antiguas, el capítulo donde aparece por primera vez y una nota cuando el lugar es ficticio o su ubicación es aproximada. Cualquier otro libro se compara con ciudades del mundo, países y las ciudades de Colombia, y un libro preparado se reconoce solo.",
  },
  "about.credits": { en: "Credits", es: "Créditos" },
  "about.footer": {
    en: "Built with Kiro for Kiroween 2026. Source code under the MIT license.",
    es: "Hecho con Kiro para Kiroween 2026. Código fuente bajo la licencia MIT.",
  },
} as const satisfies Record<string, { en: string; es: string }>;

export type StringKey = keyof typeof STRINGS;
