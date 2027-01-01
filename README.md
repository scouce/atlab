# MAI ATMO

Prototipo jugable de un minijuego web de road trip audio-reactivo. La primera entrega es **F0 — Casa cero**: una casa, una canción procedural y una memoria coleccionable. Todo el material provisional está marcado como `DEMO`; no se presenta como el álbum definitivo.

## Jugar

La demo se publica con GitHub Pages. Cuando el despliegue esté activo, abrir la URL de Pages y pulsar **Comenzar el viaje**. El primer gesto inicializa Web Audio, requisito de navegadores móviles.

- **WASD o flechas:** mover al jugador.
- **E, Enter o Espacio:** entrar en la casa cuando aparece el aviso; dentro, salir junto a la puerta inferior.
- **C:** abrir o cerrar la colección.
- **M:** silenciar o recuperar el sonido.
- **Escape:** cerrar una ventana.
- **Móvil:** usar la cruz direccional y el botón de acción táctiles.

El recorrido de prueba es: avanzar hacia la casa, entrar, escuchar el track, abrir la colección con `C`, comprobar artwork y letra, salir por la puerta y recargar la página. La colección debe conservar `1/1` en el mismo navegador.

## Desarrollo local

Requiere Node.js 22 y npm.

```bash
npm ci
npm run dev
```

Vite imprime la URL local. Para probar el resultado de producción:

```bash
npm run build
npm run preview
```

## Verificación

```bash
npm run typecheck
npm test
npm run build
```

La suite cubre el contrato de `houses.json`, ids duplicados, límites del mundo, assets reales, progreso y persistencia, bandas FFT, colisiones, cámara y puerta interior. En la validación de este prototipo también se ejecutó Chromium contra el build de producción en viewports de escritorio y móvil: inicio, movimiento, entrada, desbloqueo, FFT, colección, salida y persistencia terminaron sin errores de consola.

La reproducción de audio y la sensación artística deben validarse además en dispositivos reales; un análisis FFT en navegador no sustituye esa escucha.

## Contenido y assets

`public/data/houses.json` es la fuente de casas, tracks, posiciones, audio, artwork, letras, color y bonus. El parser valida el contenido al arrancar. El contrato para sustituir los placeholders por material real está en [docs/ASSETS.md](docs/ASSETS.md).

- Audio procedural o archivo, cargado solo al entrar en su casa.
- Artwork generativo o imagen, cargado al abrir la colección.
- Una sola canción activa; crossfade de 2 segundos entre canción y ambiente exterior.
- AnalyserNode nativo para terrain pulse, partículas y color de cielo/ventana.
- Progreso en `localStorage`, con alternativa en memoria si el navegador lo bloquea.
- Manifiesto PWA y service worker para instalación y recarga offline después de la primera carga.

No hay motor de juego, librerías de audio, assets de pago ni combate en esta entrega.

## Despliegue en GitHub Pages

El workflow [.github/workflows/pages.yml](.github/workflows/pages.yml) instala, comprueba, construye y publica `dist/` con Actions. En el repositorio, **Settings → Pages → Build and deployment → Source** debe estar configurado como **GitHub Actions**. El workflow se ejecuta en `main` y en ramas `vibe/**` para permitir una demo de prototipo antes de fusionar.

La URL habitual de un proyecto es `https://<owner>.github.io/<repo>/`. La URL exacta la devuelve el job `deploy` de Actions.

## Estado y siguientes decisiones

Esta es una **prueba jugable de casa cero**, no el juego completo. Quedan fuera de esta entrega las 4–6 casas definitivas, rivals/diálogos, pantalla final de álbum, enlaces reales de escucha/compra y la dirección artística y sonora definitiva.

Para la siguiente pasada se necesita que dirección confirme:

1. Track, artwork y letra reales o definitivamente provisionales de la casa cero.
2. Paleta, tipografía, encuadre y nivel de detalle pixel art.
3. Ambiente exterior, SFX de pasos/puertas/interfaz y mezcla objetivo en móvil.
4. Si la demo de Pages debe publicarse desde la rama de prototipo o esperando a merge en `main`.

No se implementan mezcla entre tracks ni combate.
