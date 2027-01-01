# Contrato de contenido y assets

## Regla de oro

`public/data/houses.json` es la única fuente de casas, canciones y coleccionables. Añadir una canción consiste en añadir un objeto a `houses` y sus archivos en `public/`. No hay que modificar el motor, el mapa ni la interfaz.

Todos los materiales provisionales llevan `"demo": true` y se identifican como **DEMO** en la interfaz. Para publicar material real hay que sustituirlo y cambiar su marca a `"demo": false`.

## Estructura de una casa

| Campo | Tipo | Uso |
| --- | --- | --- |
| `id` | string único | Guardado, carga diferida y colección. Debe ser estable. |
| `nombreTrack` | string | Nombre visible en el mapa, la casa y el reproductor. |
| `posicion` | `{ x, y }` | Centro de la casa en píxeles del mundo. |
| `audio` | objeto | Canción procedural provisional o archivo real. |
| `artwork` | objeto | Artwork generativo provisional o imagen real. |
| `letra` | objeto | Líneas provisionales o definitivas. |
| `color` | hex RGB | Color de identidad de la casa y su artwork. |
| `bonus` | objeto | Texto o enlace extra para la fase de álbum completo. |

El mundo de F0 mide `1920 × 1080` píxeles lógicos. La posición de cada casa debe quedar dentro de esos límites y separado de los bordes por al menos 120 píxeles.

## Audio real

Sustituir el objeto `audio` por:

```json
{
  "tipo": "archivo",
  "url": "audio/casa-cero.ogg",
  "demo": false
}
```

- Ruta relativa a la raíz publicada; no usar dominios externos.
- Formatos recomendados: Ogg Vorbis y MP3, según los navegadores de destino.
- El archivo se descarga y decodifica solo al entrar por primera vez en esa casa.
- Se reproduce en bucle y con un único analizador FFT.
- La transición dura 2 segundos y cruza canción ↔ ambiente, nunca canción ↔ canción.
- Normalizar el máster para evitar saltos de volumen entre tracks.

Para conservar el placeholder:

```json
{
  "tipo": "procedural",
  "semilla": 41,
  "bpm": 76,
  "root": 50,
  "scale": [0, 3, 5, 7, 10],
  "demo": true
}
```

`root` es una nota MIDI. `scale` contiene intervalos en semitonos. La semilla hace reproducible la melodía.

## Artwork real

Sustituir el objeto `artwork` por:

```json
{
  "tipo": "imagen",
  "url": "artwork/casa-cero.png",
  "demo": false
}
```

- Imagen cuadrada, mínimo 1024 × 1024, PNG o WebP.
- Ruta local relativa a la raíz publicada.
- Se carga solo al abrir su página de colección.
- El placeholder generativo usa `{"tipo": "generativo", "semilla": 73, "demo": true}`.

## Letra y bonus

`letra.lineas` acepta cualquier número de strings. Los saltos de página se deciden en la interfaz, no en el JSON.

Bonus de texto:

```json
{
  "tipo": "texto",
  "titulo": "Postal del desierto",
  "contenido": "Material extra",
  "demo": false
}
```

Bonus de enlace:

```json
{
  "tipo": "enlace",
  "titulo": "Escuchar el álbum",
  "url": "https://example.com/album",
  "demo": false
}
```

Los enlaces de escucha o compra se añadirán en F3; no se inventan URLs en F0.

## Sprites placeholder

Los sprites se dibujan por código en `src/art/sprites.ts`, sin imágenes externas:

| Sprite | Tamaño lógico | Función |
| --- | --- | --- |
| Jugador | 16 × 20 px | `drawPlayer` |
| Casa | 112 × 96 px | `drawHouse` |
| Cactus | 20 × 34 px | `drawCactus` |
| Poste | 12 × 48 px | `drawPole` |

Para sustituirlos por pixel art real, mantener ancla central inferior, tamaño lógico y cuatro direcciones del jugador. Usar una paleta cálida limitada y `image-rendering: pixelated`. La sustitución de sprites es una tarea visual global, no un cambio necesario para añadir canciones.

## Derechos y entrega

Antes de F4, documentar autor, licencia y fuente de cada archivo real. No incluir assets de pago sin licencia, ni credenciales o URLs firmadas en el repositorio.
