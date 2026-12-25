# LAVA JUMP — versión final del prototipo

## Archivos
- `index.html`: estructura y menú.
- `styles.css`: diseño adaptable a móvil y computadora.
- `game.js`: juego 2D, controles y multijugador.

## Publicar en GitHub Pages
1. Sube los tres archivos a la raíz del repositorio (los tres al mismo nivel).
2. En GitHub abre Settings → Pages.
3. Selecciona Deploy from a branch, la rama principal y `/ (root)`.
4. Guarda y abre la URL de Pages.

## Cómo jugar
1. Elige Un jugador o Multijugador.
2. En multijugador, el anfitrión pulsa Crear partida y comparte el código.
3. La otra persona abre la misma página, elige Multijugador, escribe el código y pulsa Unirse.
4. Usa los botones táctiles o A/D, flechas y espacio.
5. Si mueres, aparece el aviso y puedes volver al principio.

## Datos móviles y conexión
- El modo de un jugador funciona sin Internet después de cargar los archivos.
- Multijugador requiere Internet. La página usa PeerJS desde un CDN y el servicio público de señalización de PeerJS.
- Los movimientos se envían aproximadamente 10 veces por segundo y el estado del juego unas 5–6 veces por segundo para reducir tráfico. Es una optimización, no una garantía de consumo mínimo.
- No existe una conexión multijugador de consumo cero: abrir la página, señalizar y sincronizar jugadores utiliza datos. El consumo real depende de la red, duración y número de jugadores.
- WebRTC intenta conectar los teléfonos directamente. Algunas redes móviles o Wi-Fi pueden bloquear conexiones directas; este prototipo no incluye un servidor TURN propio, por lo que no funcionará en todas las redes.
- GitHub Pages solo aloja archivos estáticos; no ejecuta un servidor JavaScript. No se necesita un servidor Node separado para este prototipo. Si se necesita TURN o señalización propia más adelante, eso sí requiere un servicio desplegado aparte.

## Limitaciones
Es un prototipo. No incluye cuentas, chat, recuperación de conexión, servidor TURN propio ni protección antitrampas. El anfitrión debe mantener la página abierta.
