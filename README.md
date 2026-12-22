# Kotoba: extensión para aprender japonés con anime, videos y música

**Kotoba** (言葉, «palabra») es una extensión gratuita para **Brave, Opera GX, Chrome y Edge** que convierte cualquier anime, video de YouTube o canción en una clase de japonés. Muestra **subtítulos en japonés con furigana arriba y en español abajo**, explica **cada palabra, partícula, conjugación y tiempo verbal**, traduce **carteles, chats y letreros** de la pantalla, y guarda todo en una **biblioteca de estudio** con filtros por **JLPT N5 a N1**, frecuencia, hiragana, katakana y kanji, lista para exportar a **Anki**.

> Funciona con **Crunchyroll**, sitios de anime con reproductores incrustados (por ejemplo AnimeAV1), (vía subtítulos de [Jimaku](https://jimaku.cc)), **YouTube**, **YouTube Music**, **Spotify**, **Apple Music** y cualquier página con video o texto en japonés.

![Subtítulos en japonés con furigana y español debajo en Crunchyroll](docs/img/subtitulos-japones-espanol-crunchyroll-jimaku.png)

## Descargar

**[⬇ Descargar Kotoba (.zip)](https://github.com/minninaa/Kotoba-extension/archive/refs/heads/main.zip)** (descomprime y usa la carpeta **`extension`**) · Instalación en 1 minuto: [Brave](docs/instalar-kotoba-en-brave.md) · [Opera GX](docs/instalar-kotoba-en-opera-gx.md) · [Chrome, Edge y Vivaldi](docs/instalar-kotoba-en-chrome-edge.md)

Solo para navegadores de computador (Windows, Mac, Linux, ChromeOS). Los navegadores de celular no permiten extensiones.

## Qué hace

### Subtítulos japonés + español sobre el video
- Japonés arriba con **furigana** y romaji opcional; español debajo. El subtítulo del sitio se oculta solo.
- Tamaño, altura, fondo y posición ajustables; se arrastra con el mouse. Funciona en pantalla completa.
- Subrayado de color por nivel **JLPT** (N5 verde, N4 azul, N3 amarillo, N2 naranja, N1 rojo).

### Cada frase, parte por parte
Al hacer clic en el subtítulo, la frase se separa en sus piezas y se explica **cómo funciona**, no solo qué significa:
- **Partículas y conectores** (は, が, を, から, けど, のに…): qué papel cumplen en esa frase.
- **Conjugaciones paso a paso**: 食べる + て + い + ます → «forma básica + conexión + en curso + cortés».
- **Tiempo verbal**: presente, pasado, en curso, futuro (y por qué el japonés no tiene terminación de futuro), obligación, órdenes.
- **131 puntos de gramática** de N5 a N1 reconocidos automáticamente, con ejemplo.
- Ficha de cada palabra: lectura, significado, kanji que la forman, **tabla de conjugación** y **sonido de cada carácter**. 🔊 en cada parte.

![Desglose de una frase japonesa: partículas, conjugación y tiempo verbal](docs/img/desglose-frase-japonesa-gramatica-conjugacion.png)

### De dónde sale el japonés
| Fuente | Cómo funciona |
|---|---|
| **YouTube** | Carga sola los subtítulos japoneses del video, también los automáticos. |
| **Crunchyroll** | Japonés desde **Jimaku** (con tu clave gratuita) sincronizado con el **español oficial de Crunchyroll**. [Guía](docs/jimaku-subtitulos-japoneses-crunchyroll.md). |
| **Canciones** | Letra sincronizada desde LRCLIB en YouTube, YouTube Music, Spotify y Apple Music web. |
| **Archivos** | Arrastra un `.srt`, `.ass`, `.vtt` o `.lrc` sobre el video. |
| **Audio** | Transcripción local con Whisper: automática en videos no protegidos, capítulo completo de antemano si el video es un archivo directo, o desde la ventana de «audio del sistema» en sitios protegidos. |

### Carteles, chats y letreros en pantalla
Lee y traduce **panaderías, señales de «止まれ», paraderos, teléfonos, chats de mensajería y nombres** que aparecen en el video, en vivo mientras se reproduce o en una zona que marques con el mouse. En sitios protegidos se puede pegar una captura de pantalla del sistema.

![Traducción de carteles y chats de anime con OCR japonés](docs/img/traducir-carteles-anime-ocr-japones.png)

### Páginas web en japonés
Modo lectura (**Alt+R**): haz clic en cualquier palabra de una página japonesa para ver su ficha, guardarla o escucharla. **Alt+clic** funciona siempre. También se puede seleccionar texto y pulsar «Analizar selección».

### Biblioteca de estudio
- **Historial** ordenado como «Anime, Temporada, Capítulo, Nombre del capítulo», «Youtuber, Nombre del video» o «Artista, Canción», en **cuadrícula estilo YouTube o en fila**.
- **Frases**, **Palabras**, **Diccionario** (gramática, vocabulario, kanji y búsqueda en más de 100.000 palabras) y **Favoritos** (palabras, frases y gramática).
- Filtros: por video o capítulo, más comunes / menos comunes, hiragana / katakana / kanji, **N5 a N1**, orden de la A a la Z o por kana.
- **Resumen de cada capítulo**: palabras y gramática que más se repiten, palabras nuevas, y «Repasar todo» con tarjetas.
- **Cartas de Anki**: directo con AnkiConnect (con audio) o como archivo para importar. [Guía](docs/crear-cartas-anki-desde-anime.md).

![Resumen de un capítulo: palabras más usadas en el anime](docs/img/biblioteca-resumen-palabras-capitulo-anime.png)

## Letras de canciones
En la biblioteca, la pestaña «Letras» busca canciones en japonés por título o artista (en japonés o romaji) y las guarda para estudiarlas frase por frase, sin reproducirlas. Mientras escuchas una canción, «Buscar otra letra» abre el buscador si Kotoba no encontró la letra correcta.

## Actualizaciones desde GitHub
Kotoba revisa este repositorio cada 6 horas. Al final del panel del icono ves tu versión, si está actualizada, y los botones «Revisar ahora» y «Actualizar» para hacerlo a mano. Cuando hay una versión nueva, el icono muestra **NEW** y se instala con un clic (o sola, si le diste permiso permanente a su carpeta). Interruptor general en el icono para apagarla cuando quieras ver un video sin ayudas.

## Guías
- [Instalar en Brave (Windows, Mac, Linux)](docs/instalar-kotoba-en-brave.md)
- [Instalar en Opera GX (Windows, Mac)](docs/instalar-kotoba-en-opera-gx.md)
- [Instalar en Chrome, Edge o Vivaldi](docs/instalar-kotoba-en-chrome-edge.md)
- [Conectar Jimaku: japonés para Crunchyroll y cualquier anime](docs/jimaku-subtitulos-japoneses-crunchyroll.md)
- [Crear cartas de Anki desde anime](docs/crear-cartas-anki-desde-anime.md)
- [Atajos de teclado](docs/atajos-de-teclado.md)
- [Preguntas frecuentes y problemas comunes](docs/preguntas-frecuentes.md)

## Privacidad
El historial, la transcripción de voz y la lectura de carteles se procesan **en tu computador**. Se envían a servicios externos solo: las frases a Google Traductor para traducirlas, el nombre de la canción a LRCLIB, el nombre del anime a Jimaku (si pusiste tu clave) y las cartas a tu propio Anki.

## Compilar desde el código
```bash
npm install
npm test        # pruebas del analizador, conjugaciones, sincronía y subtítulos
npm run build   # genera la carpeta extension/
```
`build-data.py` regenera el diccionario (`extension/data/`) a partir de JMdict, KANJIDIC2 y las listas JLPT; espera los paquetes de origen en `raw/` (ver comentarios del archivo).

## Créditos y licencias de datos
JMdict y KANJIDIC2 © EDRDG, [CC BY-SA 4.0](https://www.edrdg.org/edrdg/licence.html) (vía @langle/ja); niveles JLPT de tanos.co.uk (open-anki-jlpt-decks); frecuencias de FrequencyWords (CC BY-SA 4.0); kuromoji.js e IPADIC; PP-OCRv5 (Apache 2.0); ONNX Runtime (MIT); Transformers.js y Whisper; fuente Barlow (OFL). Los archivos de `extension/data/` son una adaptación y conservan la licencia CC BY-SA 4.0. Los niveles JLPT son estimaciones de la comunidad: el JLPT no publica listas oficiales.

---
*Palabras clave: aprender japonés con anime, subtítulos japonés español, furigana, extensión Crunchyroll japonés, Jimaku, Anki, JLPT N5 N4 N3 N2 N1, hiragana, katakana, kanji, gramática japonesa, conjugación de verbos japoneses, traducir carteles anime, Brave, Opera GX, Chrome. Learn Japanese with anime: Japanese and Spanish dual subtitles browser extension.*
