# MCXI Play — catálogo objetivo de 30 juegos

## Dirección

El catálogo debe sentirse como una colección de experiencias breves, personales y jugables, no como treinta reskins de tocar objetos. Cada juego nuevo debe tener una mecánica principal distinta, funcionar en canvas 2D, usar arte pixelado generado localmente y poder terminarse con un dedo o teclado.

La investigación de catálogos web muestra que las bibliotecas con mayor variedad separan arcade, puzzle, plataformas, brain games, running, deportes, escape, cartas y estrategia ligera. MCXI Play adapta esas familias a regalos e invitaciones personalizadas, sin copiar personajes, arte o código de terceros.

Referencias de categorías: [Poki](https://poki.com/en/categories), [plataformas web pixel-art en itch.io](https://itch.io/games/top-rated/genre-platformer/platform-web/tag-pixel-art), [Poki plataformas](https://poki.com/en/platform) y [Poki arcade](https://poki.com/en/arcade).

## Juegos existentes

| # | Juego | Tipo | Mecánica | Estado |
|---:|---|---|---|---|
| 1 | Atrapa mi corazón | `catch-hearts` | Movimiento libre, recoger y esquivar | Existente; necesita fases |
| 2 | Encuentra tu sorpresa | `memory-match` | Memorama | Existente |
| 3 | Lluvia de deseos | `star-catcher` | Atrapar objetos que caen | Existente |
| 4 | Rompe la piñata | `pinata-smash` | Golpes rápidos | Existente |
| 5 | Serpiente de regalos | `gift-snake` | Crecimiento y navegación | Existente |
| 6 | Simón dice | `simon-says` | Secuencia de memoria | Existente |
| 7 | Rompe los bloques | `brick-breaker` | Rebote y destrucción | Existente |
| 8 | Globos de fiesta | `balloon-pop` | Toques de precisión | Existente |
| 9 | Laberinto mágico | `tilt-labyrinth` | Movimiento con sensor/táctil | Existente; sensor opcional |
| 10 | Agita tu regalo | `shake-gift` | Sensor/tocar para abrir | Existente; sensor opcional |
| 11 | Salto de estrellas | `pixel-hop` | Plataformas y salto automático | Nuevo |
| 12 | Carrera pixel | `pixel-dash` | Cambio de carril y esquiva | Nuevo |

## Dieciocho juegos nuevos

### Puzzle y lógica

| # | Nombre | `gameType` | Loop principal | Personalización |
|---:|---|---|---|---|
| 13 | Conecta los recuerdos | `memory-connect` | Une puntos del mismo recuerdo sin cruzar líneas | Cada punto puede llevar una inicial o palabra |
| 14 | Ordena la sorpresa | `package-sort` | Clasifica paquetes por color, símbolo y destinatario antes del tiempo | Nombre del destinatario en las etiquetas |
| 15 | Ruta del tesoro | `treasure-route` | Elige casillas seguras para llegar a un cofre | El cofre contiene el mensaje |
| 16 | Gira el camino | `path-rotate` | Rota piezas para conectar inicio y meta | La meta muestra una fecha, nombre o lugar |
| 17 | Encuentra las diferencias | `spot-difference` | Detecta cinco cambios en dos escenas pixeladas | Las escenas incluyen colores y objetos de la ocasión |
| 18 | Rompecarta | `postcard-puzzle` | Arma una postal de 9–16 piezas | La imagen final puede representar el tema del regalo |
| 19 | Sombra secreta | `shadow-match` | Relaciona objetos con su silueta antes de tres errores | Objetos temáticos: pastel, anillo, globo, mapa |
| 20 | Palabras escondidas | `word-trail` | Desliza sobre letras vecinas para formar una palabra sorpresa | Palabras generadas desde nombre, ocasión y evento |

### Habilidad y arcade

| # | Nombre | `gameType` | Loop principal | Personalización |
|---:|---|---|---|---|
| 21 | Pesca de deseos | `wish-fishing` | Lanza y recoge deseos con precisión y ritmo | Cada captura muestra una palabra del mensaje |
| 22 | Imán de estrellas | `magnet-stars` | Activa/desactiva un imán para atraer objetos sin tocar obstáculos | Paleta y objetos según ocasión |
| 23 | Torre de regalos | `gift-stack` | Suelta cajas en el momento exacto para construir una torre | Cada caja tiene una letra del nombre |
| 24 | Vela y deseo | `candle-breeze` | Controla una llama para mantenerla encendida y llegar a la meta | Texto de deseo aparece con el calor acumulado |
| 25 | Salva el pastel | `cake-guard` | Protege un pastel de objetos que caen usando tres posiciones | El pastel lleva nombre y colores del destinatario |
| 26 | Mensajero lunar | `moon-delivery` | Planea saltos cortos entre islas para entregar una carta | La carta final es la dedicatoria |

### Ritmo, timing y party

| # | Nombre | `gameType` | Loop principal | Personalización |
|---:|---|---|---|---|
| 27 | Pulso de fiesta | `party-beat` | Toca cuatro zonas siguiendo pulsos visuales | El ritmo cambia por ocasión y nombre |
| 28 | Cuenta regresiva | `countdown-click` | Detén un marcador en zonas cada vez más pequeñas | La cuenta revela fecha y hora del evento |
| 29 | Foto en movimiento | `snapshot-timing` | Pulsa cuando los elementos encajen para capturar la escena | La captura final forma una tarjeta personalizada |
| 30 | Adivina la ocasión | `occasion-quiz` | Responde tres preguntas visuales para descubrir el evento | Las respuestas se basan en el contenido del anfitrión |

## Oleadas de producción

### Oleada 1 — valor demostrable

Priorizar `path-rotate`, `spot-difference`, `gift-stack`, `wish-fishing`, `party-beat` y `occasion-quiz`. Son fáciles de entender, ligeros y cubren puzzle, precisión, timing, ritmo y contenido personalizado.

### Oleada 2 — variedad de catálogo

Implementar `package-sort`, `treasure-route`, `postcard-puzzle`, `shadow-match`, `magnet-stars` y `countdown-click`.

### Oleada 3 — experiencias con más identidad

Implementar `memory-connect`, `word-trail`, `candle-breeze`, `cake-guard`, `moon-delivery` y `snapshot-timing`.

## Criterios obligatorios

- Primer acierto en menos de cinco segundos.
- Partida Flash de 20–30 segundos, Momento de 45–75 segundos y Experiencia de 2–3 minutos.
- Dificultad y duración independientes.
- Controles táctiles de una mano y teclado equivalente.
- Sin 3D, WebGL obligatorio, CDN ni assets remotos.
- Arte pixelado generado localmente, con paleta por tema.
- Pausa, silencio, reintento y salida clara a la dedicatoria.
- Fallback para sensores y permisos denegados.
- `prefers-reduced-motion` respetado.
- Configuración saneada y compatible con el ZIP offline.
- Demo, regalo activado y exportación deben usar el mismo contrato.
- No se añade un juego al catálogo hasta contar con escena, demo, traducciones, miniatura, migración y prueba de arranque.

## Regla de calidad

El objetivo es tener 30 opciones en el catálogo, pero no necesariamente 30 juegos terminados en una sola tanda. Se producirán por oleadas y cada juego nuevo deberá demostrar una mecánica distinta antes de publicarse.
