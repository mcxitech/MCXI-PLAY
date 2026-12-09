# Auditoría integral de MCXI Play

**Fecha:** 2026-12-07  
**Alcance:** Biblia de producto y arquitectura adjunta, código fuente, Worker, D1, frontend, exportación, seguridad, pruebas y documentación del repositorio.  
**Estado:** auditoría inicial previa a la siguiente fase de implementación.

## Resumen ejecutivo

MCXI Play ya tiene una base funcional valiosa: React/Vite, Phaser, Cloudflare Workers, D1, catálogo administrable, pedidos, activación manual, enlaces separados para destinatario/comprador, exportación ZIP y ocho juegos. La arquitectura actual es un monolito modular ligero, compatible con la recomendación de la Biblia de empezar sin microservicios.

El principal problema no es falta de ideas sino falta de contratos de producto y seguridad que conecten los módulos. La visión describe una fábrica de experiencias con publicación, licencia, vigencia, sesiones, recompensas y automatización; el código actual todavía opera principalmente como catálogo de juegos personalizados y un flujo de pedido manual.

### Hallazgos críticos para el lanzamiento

1. **Eventos grupales incompletos:** `order_items` guarda invitados, pero `activateOrderAtomically()` crea un único `gift` usando la personalización del primer invitado. La promesa de “un enlace por persona” no está implementada de extremo a extremo.
2. **Precio y duración no son autoridad única:** el servidor calcula el pedido, pero el frontend también calcula el total y la duración actualmente modifica principalmente el precio; no existe un contrato de runtime que fuerce duración, límites o contenido desbloqueado.
3. **No existe aún ciclo de vida de licencia:** no hay expiración comprobada en cada acceso, estado de publicación/versionado, limpieza, renovación ni retención automatizada.
4. **El pago automático no existe:** el flujo actual es manual. La activación depende de una acción administrativa, no de un webhook verificado e idempotente.
5. **Cobertura de pruebas insuficiente para “lanzamiento impecable”:** existen pruebas API útiles, pero requieren un entorno y secreto local; no hay suite E2E reproducible, pruebas de expiración, aislamiento de eventos grupales, URLs de mapas, límites de payload ni retención.
6. **Regresión de exportación y edición pagada:** el repositorio contiene dos caminos de exportación. `download-zip.ts`/`export-game.ts` es el camino usado por la interfaz y carga Phaser desde CDN; `exportGift.ts` apunta a endpoints `engine.js` que no existen actualmente. Debe elegirse y probarse un único contrato antes del lanzamiento.
7. **La suite registrada no está alineada con el código:** `tests/api.test.mjs` espera rutas y respuestas que no coinciden con `worker/src/routes/admin.ts` y `worker/src/routes/public.ts`. El test log histórico no puede considerarse evidencia actual hasta ejecutarse contra el commit auditado.
8. **El estado remoto no está probado para el árbol actual:** `docs/HANDOFF.md` indica migraciones 0001–0005 en producción, mientras el árbol actual requiere 0007–0008 para pedidos de eventos y rate limits. No se debe desplegar la interfaz de eventos hasta verificar/aplicar la cadena de migraciones con un procedimiento reversible.
9. **El total grupal no coincide entre cliente y servidor:** el constructor suma los juegos por invitado y vuelve a aplicar la lógica de cantidad/descuento, mientras `Repo.createEventOrder()` suma los templates una sola vez. Un pedido puede mostrar un total distinto al importe persistido. Esto es un bloqueador comercial, no sólo un detalle visual.

## Matriz de capacidades

| Capacidad de la Biblia | Estado real | Evidencia | Prioridad |
|---|---|---|---|
| Catálogo de juegos reutilizable | Parcialmente implementado | `src/game/createGame.ts`, `src/lib/constants.ts`, migraciones de templates | P0 |
| Experiencia publicada con juego obligatorio | Parcial | `gifts` entrega juego, pero no hay entidad/versionado de Experience | P0 |
| Editor y preview privado | Parcial | `CustomizePage`, `DemoPage`; no existe preview privado con licencia separada | P0 |
| Pedido y activación | Implementado manualmente | `worker/src/routes/admin.ts`, `Repo.confirmPaymentAtomically` | P0 |
| Stripe/webhook/idempotencia | Ausente | no hay endpoint de webhook ni verificación de firma | P0 |
| Vigencia y caducidad | Ausente | `gifts.active` existe, pero no hay `expires_at` ni validación temporal | P0 |
| Eventos grupales | Parcial/inconsistente | `order_items` se crea; activación sólo crea un `gift` | P0 |
| Invitación, fecha, lugar y mapa | Parcial | se almacenan en personalización y se muestran; faltan validaciones de URL y flujo RSVP | P1 |
| Sesiones, progreso y recompensas autoritativas | Ausente | Phaser ejecuta lógica local; no existen sesiones/nonce/complete server-side | P1 |
| Temporadas y calendarios | Ausente | no hay colecciones, slots ni cron/lifecycle | P2 |
| Asset Manager/Vault | Ausente por diseño actual | no hay R2 ni URLs firmadas; política de media deshabilita uploads | P2 |
| Administración por roles | Ausente | una sesión administrativa global basada en secreto | P2 |
| Analytics operacional | Básico | play count y audit log; sin eventos agregados ni costos | P2 |
| Exportación independiente | Implementada con riesgo aceptado | `src/lib/exportGift.ts`, endpoint de engine autorizado | P1 |

## Arquitectura real

```text
React/Vite + Phaser
  ├─ catálogo y personalización
  ├─ runtime de regalo
  └─ exportación ZIP en navegador
          │ /api
Cloudflare Worker
  ├─ rutas públicas y admin
  ├─ Repo D1
  ├─ validación y auth
  └─ engineResponse
          │
Cloudflare D1
  ├─ templates / template_versions
  ├─ buyers / orders / gifts
  ├─ order_items
  ├─ rate_limits / audit_log
  └─ sin experiencia versionada, licencia, sesión o expiración
```

La decisión correcta por ahora es conservar este despliegue único y extraer módulos internos con contratos explícitos. No se justifica dividir en servicios hasta que el dominio de licencias, experiencias, pagos y eventos esté probado.

## Hallazgos de producto y UX

- **Posicionamiento dividido:** la portada ya habla de eventos y ocasiones, pero parte del copy y del primer juego siguen presentando MCXI Play como un producto romántico. La categoría romántica debe ser una familia dentro de una marca más amplia de experiencias jugables.
- **Catálogo dependiente de hover:** las tarjetas tienen una mejor demostración en escritorio que en móvil. Debe existir un CTA o preview visible sin hover.
- **Revelación incompleta:** `GiftPlayPage` entra directamente al juego, mientras `GiftPage` contiene una entrada emocional más adecuada pero no está conectada a una ruta. Debe existir un único flujo de destinatario: saludo breve, remitente, acción de jugar, juego, revelación y acceso posterior.
- **Capacidad declarada mayor que la entrega:** el constructor permite grupo, juegos y duración, pero backend y runtime todavía no materializan todos esos conceptos. La UI debe mostrar sólo capacidades que tengan contrato server-side.
- **El primer juego/ocasión no se conserva de forma consistente:** el constructor inicia con el primer template disponible aunque el usuario haya llegado desde una tarjeta concreta; el anfitrión tampoco tiene todavía una preview fiel de un invitado seleccionado.
- **Idioma incompleto:** el selector puede cambiar navegación, pero parte del copy principal y textos de juego permanecen en español. Debe cerrarse la cobertura i18n antes de comercializar una versión bilingüe.

## Riesgos de seguridad y copia

### Confirmados por lectura estática

- **CSRF potencial en mutaciones:** `worker/src/index.ts` rechaza un `Origin` distinto, pero permite solicitudes sin `Origin`. La documentación y algunas pruebas describen un control más estricto del que realmente existe.
- **Precio no es contrato de compra:** el servidor sí recalcula el evento, pero todavía no hay una entidad de cotización congelada ni verificación de moneda/impuestos/pago externo.
- **Token de comprador sin expiración:** el token de 32 caracteres funciona como enlace privado permanente hasta rotación; si se filtra, la ventana de acceso no termina sola.
- **Contador de reproducciones sin protección de abuso:** cada GET público incrementa D1. Un bot puede inflar escrituras y métricas; debe separarse analítica de lectura crítica y añadirse limitación/idempotencia apropiada.
- **URL de mapa no validada como URL segura:** `eventMapUrl` sólo se sanea por longitud. Antes de renderizar enlaces externos debe aceptarse una allowlist de `https:` y, si aplica, dominios de mapas permitidos.
- **Payload de eventos incompatible con el límite:** `readJson()` limita a 8 KB, mientras el constructor permite hasta 100 invitados. El producto promete una capacidad que el transporte puede rechazar.
- **Contenido secreto expuesto antes de completar:** el endpoint público de regalo entrega la configuración completa y la victoria se decide en Phaser. Para mensajes o recompensas que deban permanecer ocultos, el servidor necesita separar configuración pública, sesión y recompensa.

### Limitaciones inevitables, no vulnerabilidades por sí mismas

- Todo JavaScript, gráficos y reglas necesarias para jugar en navegador pueden copiarse. Ofuscación y minificación sólo elevan el costo casual.
- El endpoint de engine entrega el motor completo a un usuario autorizado para exportar. La protección real debe estar en licencias, términos, versiones, recursos privados y servicios de producto, no en ocultar código que el cliente debe ejecutar.
- Los enlaces públicos opacos reducen enumeración, pero quien posea un enlace puede compartirlo. La plataforma necesita revocación, vigencia y permisos por recurso.

## Deuda de calidad

- `npm run lint` está bloqueado por la incompatibilidad de `typescript-eslint` con TypeScript 7.0.2.
- El test API requiere `ADMIN_PASSWORD` y un Worker local; no es un comando reproducible sin preparación de entorno.
- Existen migraciones históricas duplicadas de rate limits (`0002_rate_limits.sql` y `0004_rate_limits.sql`), además de la corrección posterior. La cadena debe probarse sobre una base nueva y una base existente antes de producción.
- La documentación histórica contiene afirmaciones de seguridad y pruebas que no siempre coinciden con el código actual. A partir de esta auditoría, los estados deben referirse a evidencia ejecutable y fecha.
- Hay señales de codificación de texto mojibake en varios archivos y mensajes. Debe corregirse antes de una revisión comercial/legal definitiva.

## Decisión de alcance inmediato

La siguiente fase no debe construir Seasons, Marketplace, álbumes o multijugador. Debe cerrar un vertical publicable: una experiencia individual y una experiencia grupal correctamente activadas, con licencia, expiración, preview, pago verificable, logs y pruebas reproducibles.

## Decisiones pendientes que bloquean implementación

1. Mantener exportación ZIP perpetua o adoptar la licencia con vigencia de la Biblia; no se pueden mezclar ambos contratos sin actualizar producto y términos.
2. Elegir pasarela y definir si el pago manual queda sólo como fallback operativo.
3. Decidir si la primera versión comercial requiere trivia o si los motores actuales cubren el MVP.
4. Resolver si 180/300 segundos son planes reales o sólo multiplicadores de precio; ningún plan debe anunciar una duración que el runtime no aplica.
